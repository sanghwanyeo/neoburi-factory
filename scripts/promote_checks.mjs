import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";

const ALLOWED_ROOT_PATHS = new Set(["/", "/proto/", "/neoburi-sdk.js"]);

// 다파일 구조: prototypes/<id>/index.html이 진입점이고, CSS/JS/이미지 에셋은
// 상대 경로로 분리할 수 있다. 생성 이미지는 prototypes/<id>/assets/에 둔다.

function isLocalRelativeRef(ref) {
  if (!ref) return false;
  if (/^(?:https?:)?\/\//i.test(ref)) return false; // 외부 URL
  if (ref.startsWith("/")) return false; // 루트 절대 경로
  if (ref.startsWith("data:")) return false;
  if (ref.startsWith("#")) return false;
  return true;
}

function resolveLocalFile(protoDir, ref) {
  const clean = ref.split(/[?#]/)[0];
  if (!clean) return null;
  const resolved = path.resolve(protoDir, clean);
  if (!resolved.startsWith(protoDir + path.sep) && resolved !== protoDir) return null;
  return resolved;
}

function checkJsSyntax(code, label) {
  try {
    // eslint-disable-next-line no-new-func
    new Function(code);
    return null;
  } catch (err) {
    return `${label}: ${err.message}`;
  }
}

function checkJsFile(filePath) {
  // node --check (클래식 스크립트) → 실패하면 .mjs 복사본으로 ESM 문법 재검사
  const direct = spawnSync("node", ["--check", filePath], { encoding: "utf8" });
  if (direct.status === 0) return null;
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "neoburi-jscheck-"));
  try {
    const tmpFile = path.join(tmpDir, "check.mjs");
    fs.copyFileSync(filePath, tmpFile);
    const asModule = spawnSync("node", ["--check", tmpFile], { encoding: "utf8" });
    if (asModule.status === 0) return null;
    const detail = (direct.stderr || direct.error?.message || "문법 오류").trim().split("\n")[0];
    return `${path.basename(filePath)}: ${detail}`;
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

function validateCss(text, label) {
  if ((text.match(/\/\*/g) || []).length !== (text.match(/\*\//g) || []).length) {
    return `${label}: 닫히지 않은 주석 있음`;
  }
  const stripped = text
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, '""');
  const pairs = { "}": "{", ")": "(", "]": "[" };
  const stack = [];
  for (const ch of stripped) {
    if (ch === "{" || ch === "(" || ch === "[") stack.push(ch);
    else if (pairs[ch]) {
      if (stack.pop() !== pairs[ch]) return `${label}: 괄호 불일치 (${ch})`;
    }
  }
  if (stack.length > 0) return `${label}: 닫히지 않은 괄호 있음`;
  return null;
}

export function evaluatePromotionReadiness(repoRoot, id, item) {
  const checks = [];
  const protoDir = path.join(repoRoot, "prototypes", id);
  const indexPath = path.join(protoDir, "index.html");

  const hasIndex = fs.existsSync(indexPath);
  checks.push({
    key: "entry_file",
    label: "프로토타입 진입 파일 (prototypes/<id>/index.html)",
    pass: hasIndex,
    required: true,
    detail: hasIndex
      ? `prototypes/${id}/index.html 확인 (다파일 구조 허용: CSS/JS/이미지는 상대 경로로 분리 가능)`
      : "index.html 파일이 없습니다",
  });

  let html = "";
  if (hasIndex) {
    html = fs.readFileSync(indexPath, "utf8");
  }

  // 분리된 로컬 JS/CSS 파일 수집 (index.html에서 참조하는 상대 경로만)
  const localJsFiles = [];
  const localCssFiles = [];
  const seenJs = new Set();
  const seenCss = new Set();
  if (hasIndex) {
    for (const m of html.matchAll(/<script[^>]+src=["']([^"']+)["']/gi)) {
      const ref = m[1];
      if (!isLocalRelativeRef(ref)) continue;
      const resolved = resolveLocalFile(protoDir, ref);
      if (!resolved || !/\.m?js$/i.test(resolved)) continue;
      if (seenJs.has(resolved)) continue;
      seenJs.add(resolved);
      localJsFiles.push(resolved);
    }
    for (const m of html.matchAll(/<link[^>]+href=["']([^"']+)["'][^>]*>/gi)) {
      const ref = m[1];
      if (!isLocalRelativeRef(ref)) continue;
      const resolved = resolveLocalFile(protoDir, ref);
      if (!resolved || !/\.css$/i.test(resolved)) continue;
      if (seenCss.has(resolved)) continue;
      seenCss.add(resolved);
      localCssFiles.push(resolved);
    }
  }

  // 2. JS 문법 검사: 인라인 스크립트 + 분리된 JS 파일
  let jsOk = false;
  let jsDetail = "index.html 없음";
  if (hasIndex) {
    const errors = [];
    try {
      const scripts = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)];
      for (const [, code] of scripts) {
        const err = checkJsSyntax(code, "인라인 스크립트");
        if (err) errors.push(err);
      }
    } catch (err) {
      errors.push(`인라인 스크립트 검사 실패: ${err.message}`);
    }
    for (const file of localJsFiles) {
      if (!fs.existsSync(file)) {
        errors.push(`${path.relative(protoDir, file)}: 파일 없음`);
        continue;
      }
      const err = checkJsFile(file);
      if (err) errors.push(err);
    }
    if (errors.length === 0) {
      jsOk = true;
      const inlineCount = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].length;
      const parts = [];
      if (inlineCount > 0) parts.push(`인라인 스크립트 ${inlineCount}개`);
      if (localJsFiles.length > 0) {
        parts.push(`분리 JS ${localJsFiles.length}개(${localJsFiles.map((f) => path.relative(protoDir, f)).join(", ")})`);
      }
      jsDetail = parts.length > 0 ? `${parts.join(", ")} 문법 정상` : "검사할 스크립트 없음 (외부 스크립트 사용)";
    } else {
      jsOk = false;
      jsDetail = `JS 문법 오류: ${errors.slice(0, 3).join("; ")}`;
    }
  }
  checks.push({
    key: "js_syntax",
    label: "JavaScript 문법 오류 없음 (인라인 + 분리된 JS 파일)",
    pass: jsOk,
    required: true,
    detail: jsDetail,
  });

  // 2b. CSS 문법 검사: 인라인 <style> + 분리된 CSS 파일
  let cssOk = false;
  let cssDetail = "index.html 없음";
  if (hasIndex) {
    const errors = [];
    const styles = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)];
    styles.forEach(([, code], i) => {
      const err = validateCss(code, `인라인 <style> #${i + 1}`);
      if (err) errors.push(err);
    });
    for (const file of localCssFiles) {
      if (!fs.existsSync(file)) {
        errors.push(`${path.relative(protoDir, file)}: 파일 없음`);
        continue;
      }
      const err = validateCss(fs.readFileSync(file, "utf8"), path.relative(protoDir, file));
      if (err) errors.push(err);
    }
    if (errors.length === 0) {
      cssOk = true;
      const parts = [];
      if (styles.length > 0) parts.push(`인라인 <style> ${styles.length}개`);
      if (localCssFiles.length > 0) {
        parts.push(`분리 CSS ${localCssFiles.length}개(${localCssFiles.map((f) => path.relative(protoDir, f)).join(", ")})`);
      }
      cssDetail = parts.length > 0 ? `${parts.join(", ")} 문법 정상` : "검사할 CSS 없음";
    } else {
      cssOk = false;
      cssDetail = `CSS 문법 오류: ${errors.slice(0, 3).join("; ")}`;
    }
  }
  checks.push({
    key: "css_syntax",
    label: "CSS 문법 오류 없음 (인라인 <style> + 분리된 CSS 파일)",
    pass: cssOk,
    required: true,
    detail: cssDetail,
  });

  // 3. Mobile responsive viewport meta
  const hasViewport = /<meta[^>]+name=["']viewport["']/i.test(html);
  checks.push({
    key: "viewport",
    label: "모바일 반응형 viewport 설정",
    pass: hasViewport,
    required: true,
    detail: hasViewport ? "viewport 메타 태그 확인" : '<meta name="viewport" ...> 누락',
  });

  // 4. Relative asset path compatibility (/games/<id>/ reverse-proxy safe)
  // index.html의 src/href + 분리 CSS의 url()까지 검사
  const badRootRefs = [];
  if (hasIndex) {
    for (const m of html.matchAll(/\b(?:src|href)=["'](\/[^"'#?]+)["']/gi)) {
      const ref = m[1];
      if (ref.startsWith("//")) continue;
      if (!ALLOWED_ROOT_PATHS.has(ref)) {
        badRootRefs.push(ref);
      }
    }
    const cssTexts = [
      ...[...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]),
      ...localCssFiles.filter((f) => fs.existsSync(f)).map((f) => fs.readFileSync(f, "utf8")),
    ];
    for (const css of cssTexts) {
      for (const m of css.matchAll(/url\(\s*["']?(\/[^"'#?)]+)["']?\s*\)/gi)) {
        const ref = m[1];
        if (ref.startsWith("//")) continue;
        if (!ALLOWED_ROOT_PATHS.has(ref)) {
          badRootRefs.push(`css url(${ref})`);
        }
      }
    }
  }
  checks.push({
    key: "relative_paths",
    label: "리버스 프록시 호환 경로 (상대 경로 사용)",
    pass: hasIndex && badRootRefs.length === 0,
    required: true,
    detail: !hasIndex
      ? "index.html 없음"
      : badRootRefs.length === 0
        ? "루트 절대 경로 에셋 없음 (/games/<id>/ 안전)"
        : `허브 경로 충돌 위험: ${badRootRefs.slice(0, 3).join(", ")}`,
  });

  // SDK 연동 검사는 index.html + 분리된 JS 파일 전체를 대상으로 한다
  let sdkSearchText = html;
  for (const file of localJsFiles) {
    if (fs.existsSync(file)) sdkSearchText += `\n${fs.readFileSync(file, "utf8")}`;
  }

  // 5. NEOBURI SDK loaded
  const hasSdkScript = /<script[^>]+src=["']\/neoburi-sdk\.js["']/i.test(html);
  checks.push({
    key: "sdk_script",
    label: "NEOBURI 공용 SDK 로드 (/neoburi-sdk.js)",
    pass: hasSdkScript,
    required: true,
    detail: hasSdkScript ? "/neoburi-sdk.js 포함됨" : '<script src="/neoburi-sdk.js"></script> 누락',
  });

  // 6. Neoburi.init()
  const hasSdkInit = /Neoburi\s*\??\.\s*init\s*\(/.test(sdkSearchText);
  checks.push({
    key: "sdk_init",
    label: "NEOBURI SDK 초기화 (Neoburi.init)",
    pass: hasSdkInit,
    required: true,
    detail: hasSdkInit ? "Neoburi.init() 호출 확인" : "Neoburi.init() 호출 누락",
  });

  // 7. Score submission (leaderboard)
  const hasScoreSubmit = /Neoburi\s*\??\.\s*submitScore\s*\(/.test(sdkSearchText);
  checks.push({
    key: "sdk_score",
    label: "랭킹 점수 제출 연동 (Neoburi.submitScore)",
    pass: hasScoreSubmit,
    required: true,
    detail: hasScoreSubmit ? "Neoburi.submitScore() 연동 확인" : "Neoburi.submitScore() 호출 누락",
  });

  // 8. Save / Load (recommended)
  const hasSave = /Neoburi\s*\??\.\s*(?:save|load|loadLocal)\s*\(/.test(sdkSearchText);
  checks.push({
    key: "sdk_save",
    label: "진행도 저장/불러오기 연동 (Neoburi.save/load)",
    pass: hasSave,
    required: false,
    detail: hasSave ? "Neoburi.save/load 연동 확인" : "미연동 (단판 아케이드면 생략 가능, 권장 항목)",
  });

  // 9. Registry metadata
  const missingMeta = [];
  if (!item?.title) missingMeta.push("title");
  if (!item?.genre) missingMeta.push("genre");
  if (!item?.summary) missingMeta.push("summary");
  checks.push({
    key: "metadata",
    label: "카탈로그 메타데이터 완성 (title / genre / summary)",
    pass: missingMeta.length === 0,
    required: true,
    detail: missingMeta.length === 0 ? "메타데이터 준비 완료" : `누락 필드: ${missingMeta.join(", ")}`,
  });

  const requiredFailed = checks.filter((c) => c.required && !c.pass);
  const recommendedFailed = checks.filter((c) => !c.required && !c.pass);

  return {
    ok: requiredFailed.length === 0,
    id,
    requiredFailedCount: requiredFailed.length,
    recommendedFailedCount: recommendedFailed.length,
    checks,
  };
}
