import fs from "node:fs";
import path from "node:path";

const ALLOWED_ROOT_PATHS = new Set(["/", "/proto/", "/neoburi-sdk.js"]);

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
    detail: hasIndex ? `prototypes/${id}/index.html 확인` : "index.html 파일이 없습니다",
  });

  let html = "";
  if (hasIndex) {
    html = fs.readFileSync(indexPath, "utf8");
  }

  // 2. Inline JS syntax validation
  let jsOk = false;
  let jsDetail = "index.html 없음";
  if (hasIndex) {
    try {
      const scripts = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)];
      if (scripts.length === 0) {
        jsOk = true;
        jsDetail = "인라인 스크립트 없음 (외부 스크립트 사용)";
      } else {
        for (const [, code] of scripts) {
          // eslint-disable-next-line no-new-func
          new Function(code);
        }
        jsOk = true;
        jsDetail = `인라인 스크립트 ${scripts.length}개 문법 정상`;
      }
    } catch (err) {
      jsOk = false;
      jsDetail = `JS 문법 오류: ${err.message}`;
    }
  }
  checks.push({
    key: "js_syntax",
    label: "JavaScript 문법 오류 없음",
    pass: jsOk,
    required: true,
    detail: jsDetail,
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
  const badRootRefs = [];
  if (hasIndex) {
    for (const m of html.matchAll(/\b(?:src|href)=["'](\/[^"'#?]+)["']/gi)) {
      const ref = m[1];
      if (ref.startsWith("//")) continue;
      if (!ALLOWED_ROOT_PATHS.has(ref)) {
        badRootRefs.push(ref);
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
  const hasSdkInit = /Neoburi\s*\??\.\s*init\s*\(/.test(html);
  checks.push({
    key: "sdk_init",
    label: "NEOBURI SDK 초기화 (Neoburi.init)",
    pass: hasSdkInit,
    required: true,
    detail: hasSdkInit ? "Neoburi.init() 호출 확인" : "Neoburi.init() 호출 누락",
  });

  // 7. Score submission (leaderboard)
  const hasScoreSubmit = /Neoburi\s*\??\.\s*submitScore\s*\(/.test(html);
  checks.push({
    key: "sdk_score",
    label: "랭킹 점수 제출 연동 (Neoburi.submitScore)",
    pass: hasScoreSubmit,
    required: true,
    detail: hasScoreSubmit ? "Neoburi.submitScore() 연동 확인" : "Neoburi.submitScore() 호출 누락",
  });

  // 8. Save / Load (recommended)
  const hasSave = /Neoburi\s*\??\.\s*(?:save|load|loadLocal)\s*\(/.test(html);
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
