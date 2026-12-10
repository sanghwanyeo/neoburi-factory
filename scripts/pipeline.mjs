import fs from "node:fs";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { syncManifest } from "./sync_manifest.mjs";
import { evaluatePromotionReadiness } from "./promote_checks.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const repoRoot = path.resolve(__dirname, "..");
export const registryPath = path.join(repoRoot, "registry.json");

const ID_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SPEC_THRESHOLD = Number(process.env.SPEC_THRESHOLD) || 80;
const GITHUB_OWNER = process.env.GITHUB_OWNER || "sanghwanyeo";
const WORKER_SUBDOMAIN = process.env.WORKER_SUBDOMAIN || "racoon.workers.dev";
const HUB_BASE = process.env.HUB_BASE || `https://neoburi.${WORKER_SUBDOMAIN}`;
const HUB_REPO_DIR = path.resolve(process.env.HUB_REPO_DIR || path.join(repoRoot, "..", "minigame-hub"));

export function loadRegistry() {
  const raw = fs.readFileSync(registryPath, "utf8");
  const data = JSON.parse(raw);
  if (!Array.isArray(data.items)) data.items = [];
  return data;
}

export function saveRegistry(data) {
  data.updatedAt = new Date().toISOString();
  fs.writeFileSync(registryPath, JSON.stringify(data, null, 2) + "\n", "utf8");
}

function assertId(id) {
  if (!id || !ID_RE.test(id)) {
    throw new Error(`유효하지 않은 게임 ID입니다(kebab-case 필요): ${id}`);
  }
  return id;
}

function ensureTool(bin, installHint) {
  const cmd = process.platform === "win32" ? "where" : "which";
  const res = spawnSync(cmd, [bin], { stdio: "ignore" });
  if (res.status !== 0) {
    throw new Error(`필수 CLI '${bin}'를 찾을 수 없습니다. ${installHint}`);
  }
}

function runProcess(bin, args, cwd = repoRoot) {
  return new Promise((resolve, reject) => {
    const child = spawn(bin, args, { cwd, env: process.env, shell: false });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => {
      const text = chunk.toString();
      stdout += text;
      process.stdout.write(text);
    });
    child.stderr.on("data", (chunk) => {
      const text = chunk.toString();
      stderr += text;
      process.stderr.write(text);
    });
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) {
        resolve({ stdout, stderr });
      } else {
        reject(new Error(`${bin} ${args.join(" ")} exited with code ${code}\n${stderr}`));
      }
    });
  });
}

async function runAgy(prompt) {
  ensureTool("agy", "Oracle VM에서는 scripts/setup_oci.sh 또는 https://antigravity.google/cli/install.sh 로 agy CLI를 설치하고 로그인하세요.");
  console.log(`[agy] executing prompt (${prompt.length} chars)...`);
  return runProcess("agy", ["-p", prompt], repoRoot);
}

async function maybeCommitAndPush(message) {
  syncManifest();
  if (process.env.AUTO_PUSH !== "1") {
    console.log(`[git] AUTO_PUSH != 1 이므로 커밋/푸시를 건너뜁니다. (${message})`);
    return;
  }
  await runProcess("git", ["add", "registry.json", "ideas", "reviews", "specs", "prototypes"], repoRoot);
  const status = spawnSync("git", ["diff", "--cached", "--quiet"], { cwd: repoRoot });
  if (status.status === 0) {
    console.log("[git] 변경사항이 없어 커밋을 건너뜁니다.");
    return;
  }
  await runProcess("git", ["commit", "-m", message], repoRoot);
  await runProcess("git", ["push", "origin", "main"], repoRoot);
  console.log("[git] origin/main 푸시 완료");
}

function readExistingContext(registry) {
  return registry.items.map((item) => ({
    id: item.id,
    number: item.number,
    title: item.title,
    platform: item.platform,
    genre: item.genre,
    summary: item.summary,
    status: item.status,
    total: item.scores?.total ?? null,
    grade: item.grade || null,
  }));
}

async function cmdIdea() {
  const registry = loadRegistry();
  const nextNumber = registry.items.reduce((max, it) => Math.max(max, it.number || 0), 0) + 1;
  const existingSummary = JSON.stringify(readExistingContext(registry), null, 2);

  const prompt = `당신은 인디 게임 기획 에이전트입니다. 작업 디렉토리는 ${repoRoot} 입니다.

기존 registry.json 목록:
${existingSummary}

요구사항:
1. 기존 게임들과 컨셉·메카닉이 겹치지 않는 참신한 1인 개발용 게임 아이디어 2개를 만드세요.
2. 제약 조건:
   - 정적 파일 프로토타입(index.html 진입점 + 상대 경로 에셋)으로 핵심 루프를 1차 검증할 수 있는 규모
   - 서버 유지비 0원~최소화 (100% 로컬 싱글 또는 무료 티어 비동기)
   - NEOBURI 허브(웹/모바일 브라우저)에서 즉시 플레이 가능하거나 스팀 직행 가능한 구조
3. 각 아이디어마다 고유한 kebab-case ID (예: signal-mirror)를 정하고, ideas/<id>.md 파일을 작성하세요.
4. registry.json의 items 배열 끝에 새 항목을 추가하세요.
   필드 형식:
   {
     "id": "<kebab-case>",
     "number": ${nextNumber} (및 ${nextNumber + 1}),
     "title": "<제목>",
     "platform": "<웹 / 모바일 또는 PC (Steam)>",
     "genre": "<장르>",
     "summary": "<한 줄 요약>",
     "architecture": "<아키텍처/서버비>",
     "bm": "<수익 모델>",
     "scores": null,
     "grade": null,
     "status": "idea",
     "createdAt": "${new Date().toISOString().slice(0, 10)}",
     "parentIds": [],
     "ideaPath": "ideas/<id>.md",
     "reviewPath": null,
     "specPath": null,
     "protoPath": null,
     "protoUrl": null,
     "promotedRepo": null,
     "promotedWorker": null,
     "hubUrl": null,
     "notes": ""
   }
5. 기존 파일/아이템은 삭제하거나 변조하지 마세요.`;

  await runAgy(prompt);
  await maybeCommitAndPush("chore(factory): generate new game ideas");
}

async function cmdBrainstorm() {
  const registry = loadRegistry();
  if (registry.items.length < 2) {
    throw new Error("교차 브레인스토밍을 하려면 최소 2개 이상의 아이디어가 필요합니다.");
  }
  const nextNumber = registry.items.reduce((max, it) => Math.max(max, it.number || 0), 0) + 1;
  const existingSummary = JSON.stringify(readExistingContext(registry), null, 2);

  const prompt = `당신은 게임 메카닉 융합 브레인스토밍 디렉터입니다. 작업 디렉토리는 ${repoRoot} 입니다.

현재 registry.json 목록:
${existingSummary}

요구사항:
1. 위 목록에서 서로 다른 장점/메카닉을 가진 아이디어 2~3개를 선정하고, ideas/<id>.md 파일을 읽어 핵심 메카닉을 파악하세요.
2. 선정한 아이디어들의 핵심 재미 요소를 결합하거나 비틀어 완전히 새로운 융합 게임 아이디어 1개를 도출하세요.
3. 새 kebab-case ID를 정해 ideas/<new-id>.md를 작성하고, 어떤 아이디어들을 어떻게 융합했는지 명시하세요.
4. registry.json의 items 배열 끝에 새 항목(number: ${nextNumber}, status: "idea", parentIds: ["<source-id-1>", "<source-id-2>"], ideaPath: "ideas/<new-id>.md")을 추가하세요.
5. 기존 항목은 유지하세요.`;

  await runAgy(prompt);
  await maybeCommitAndPush("chore(factory): cross-brainstorm hybrid idea");
}

async function cmdReview(targetId) {
  const registry = loadRegistry();
  const targets = targetId
    ? registry.items.filter((it) => it.id === assertId(targetId))
    : registry.items.filter((it) => it.status === "idea");

  if (targets.length === 0) {
    console.log("검토할 대상 아이디어가 없습니다.");
    return;
  }

  const targetList = targets.map((t) => `- ${t.id} (${t.title}): ${t.ideaPath}`).join("\n");
  const prompt = `당신은 게임 사업성/기술 심층 검토자입니다. 작업 디렉토리는 ${repoRoot} 입니다.

검토 대상:
${targetList}

요구사항:
1. 각 대상의 ideaPath 문서를 읽고 아래 4개 항목 각 25점(총 100점)으로 엄격히 채점하세요:
   - originality (독창성, 25점)
   - techCost (기술/서버 비용 효율성, 25점)
   - monetization (수익성/BM, 25점)
   - viral (바이럴/트렌드, 25점)
2. 각 대상마다 reviews/<id>.md에 강점, 리스크, 보완 제안, 항목별 점수와 총점을 기록하세요.
3. 총점이 ${SPEC_THRESHOLD}점 이상이면 즉시 specs/<id>.md에 세부 기획서 초안(코어 루프, 화면/UI 흐름, 상태/데이터 스키마, NEOBURI 웹 프로토 구현 범위, MVP 마일스톤)을 작성하고 registry.json 해당 항목의 status를 "spec_ready", specPath를 "specs/<id>.md"로 업데이트하세요.
4. 총점이 ${SPEC_THRESHOLD}점 미만이면 status를 "reviewed"로 업데이트하세요.
5. registry.json의 scores({ originality, techCost, monetization, viral, total }), grade(S/A/B/C), reviewPath("reviews/<id>.md")를 정확히 업데이트하세요.`;

  await runAgy(prompt);
  await maybeCommitAndPush(`chore(factory): review ideas${targetId ? ` (${targetId})` : ""}`);
}

async function cmdSpec(targetId) {
  const id = assertId(targetId);
  const registry = loadRegistry();
  const item = registry.items.find((it) => it.id === id);
  if (!item) throw new Error(`아이템을 찾을 수 없습니다: ${id}`);

  const prompt = `작업 디렉토리 ${repoRoot}에서 '${item.title}' (${id})의 세부 기획서를 작성/보강하세요.
참고 파일: ${item.ideaPath || "없음"}, ${item.reviewPath || "없음"}, ${item.specPath || "없음"}

요구사항:
1. specs/${id}.md에 다음을 포함한 상세 기획서를 작성하세요:
   - 코어 게임 루프 & 조작 명세 (데스크톱/모바일 모두 대응)
   - 화면/UI 구성 및 상태 전환
   - 정적 파일 프로토타입 아키텍처 (빌드 도구 없이 index.html 진입점으로 실행 가능; CSS/JS/이미지 분리 가능, 상대 경로 참조, 생성 이미지는 prototypes/<id>/assets/ 권장)
   - 저장소 네임스페이스 규칙: localStorage/IndexedDB 키는 반드시 'neoburi:${id}:' 접두사 사용
   - MVP 검증 체크리스트
2. registry.json에서 id === "${id}" 항목의 specPath를 "specs/${id}.md"로, status를 (이미 proto_ready/promoted가 아니면) "spec_ready"로 업데이트하세요.`;

  await runAgy(prompt);
  await maybeCommitAndPush(`docs(factory): update spec for ${id}`);
}

async function cmdProto(targetId) {
  const id = assertId(targetId);
  const registry = loadRegistry();
  const item = registry.items.find((it) => it.id === id);
  if (!item) throw new Error(`아이템을 찾을 수 없습니다: ${id}`);

  const prevStatus = item.status;
  item.status = "proto_building";
  saveRegistry(registry);

  const prompt = `작업 디렉토리 ${repoRoot}에서 '${item.title}' (${id})의 실행 가능한 웹 프로토타입을 제작하세요.
기획서: ${item.specPath || item.ideaPath}

필수 규칙 (NEOBURI 호환 + 1GB RAM 서버 친화):
1. prototypes/${id}/index.html을 진입점으로 구현하세요. CSS/JS/이미지는 필요하면 분리해 상대 경로(./...)로 불러오고, 생성 이미지는 prototypes/${id}/assets/에 두세요. 단일 HTML 파일을 고집하지 않아도 됩니다. npm/Vite 등 무거운 빌드 도구는 사용하지 마세요.
2. 게임 자체 에셋·링크 경로는 반드시 상대 경로(./...)만 사용하세요. 단, NEOBURI 공용 저장·랭킹 SDK는 <script src="/neoburi-sdk.js"></script> 로 불러오고, window.Neoburi가 존재할 때만 옵셔널하게 호출하세요(독립 실행·앱 패키징 호환 유지).
3. window.Neoburi 연동:
   - 초기화: window.Neoburi?.init({ gameId: "${id}", position: "bottom-right" })
   - 진행 저장/복원: window.Neoburi?.save(stateObj), await window.Neoburi?.load()
   - 점수/기록 제출: 게임 종료·스테이지 클리어 시 window.Neoburi?.submitScore(score, meta)
4. 브라우저 저장소(localStorage 등) 키는 반드시 'neoburi:${id}:' 접두사를 사용하세요.
5. 데스크톱과 모바일 터치 화면 모두에서 플레이 가능하도록 반응형 UI/조작을 넣으세요.
6. 타이틀 → 플레이 → 결과/재도전 핵심 루프가 실제로 동작하고 오류가 없어야 합니다.
7. 완료 후 registry.json에서 id === "${id}" 항목의 status를 "proto_ready", protoPath를 "prototypes/${id}/index.html", protoUrl을 "${HUB_BASE}/proto/${id}/"로 업데이트하세요.`;

  try {
    await runAgy(prompt);
    const updated = loadRegistry();
    const target = updated.items.find((it) => it.id === id);
    if (target && fs.existsSync(path.join(repoRoot, "prototypes", id, "index.html"))) {
      target.status = "proto_ready";
      target.protoPath = `prototypes/${id}/index.html`;
      target.protoUrl = `${HUB_BASE}/proto/${id}/`;
      saveRegistry(updated);
    }
    await maybeCommitAndPush(`feat(proto): build prototype ${id}`);
  } catch (err) {
    const rollback = loadRegistry();
    const target = rollback.items.find((it) => it.id === id);
    if (target && target.status === "proto_building") {
      target.status = prevStatus;
      saveRegistry(rollback);
    }
    throw err;
  }
}

async function cmdRevise(targetId, feedback) {
  const id = assertId(targetId);
  if (!feedback || !feedback.trim()) {
    throw new Error("수정 피드백 내용이 필요합니다.");
  }
  const registry = loadRegistry();
  const item = registry.items.find((it) => it.id === id);
  if (!item) throw new Error(`아이템을 찾을 수 없습니다: ${id}`);

  const prompt = `작업 디렉토리 ${repoRoot}에서 기존 프로토타입 prototypes/${id}/index.html 을 다음 사용자 피드백에 맞게 개선하세요.
피드백: "${feedback}"

규칙:
- 상대 경로(./)와 'neoburi:${id}:' 저장소 키 접두사를 유지하세요.
- 기존 코어 게임플레이를 망가뜨리지 말고 피드백 사항을 정확히 반영하세요.`;

  await runAgy(prompt);
  await maybeCommitAndPush(`fix(proto): revise ${id}`);
}

function printReadinessReport(report) {
  console.log(`\n=== NEOBURI 승격 사전 검증 (${report.id}) ===`);
  for (const c of report.checks) {
    const icon = c.pass ? "PASS" : c.required ? "FAIL" : "WARN";
    const reqTag = c.required ? "[필수]" : "[권장]";
    console.log(`  [${icon}] ${reqTag} ${c.label} — ${c.detail}`);
  }
  console.log(
    report.ok
      ? `=> 결과: 승격 가능 (필수 통과, 권장 미충족 ${report.recommendedFailedCount}건)\n`
      : `=> 결과: 승격 불가 (필수 미충족 ${report.requiredFailedCount}건)\n`,
  );
}

async function cmdCheckPromote(targetId) {
  const id = assertId(targetId);
  const registry = loadRegistry();
  const item = registry.items.find((it) => it.id === id);
  if (!item) throw new Error(`아이템을 찾을 수 없습니다: ${id}`);

  const report = evaluatePromotionReadiness(repoRoot, id, item);
  printReadinessReport(report);
  if (!report.ok) {
    process.exitCode = 1;
  }
  return report;
}

async function cmdPromote(targetId, flags = []) {
  const id = assertId(targetId);
  const force = flags.includes("--force");
  ensureTool("gh", "GitHub CLI(gh)를 설치하고 gh auth login을 완료하세요.");

  const registry = loadRegistry();
  const item = registry.items.find((it) => it.id === id);
  if (!item) throw new Error(`아이템을 찾을 수 없습니다: ${id}`);

  const report = evaluatePromotionReadiness(repoRoot, id, item);
  printReadinessReport(report);
  if (!report.ok && !force) {
    throw new Error(`승격 필수 기준 ${report.requiredFailedCount}건 미충족. 수정 후 재실행하거나 --force 로 강제 진행하세요.`);
  }

  const protoDir = path.join(repoRoot, "prototypes", id);
  const repoName = `neoburi-${id}`;
  const targetDir = path.resolve(repoRoot, "..", repoName);
  if (fs.existsSync(targetDir)) {
    throw new Error(`대상 디렉토리가 이미 존재합니다(기존 폴더 보호를 위해 중단): ${targetDir}`);
  }

  fs.mkdirSync(targetDir, { recursive: true });
  fs.cpSync(protoDir, targetDir, { recursive: true });

  const workerWrangler = {
    name: repoName,
    compatibility_date: new Date().toISOString().slice(0, 10),
    assets: { directory: "." },
    observability: {
      enabled: true,
      head_sampling_rate: 1,
      logs: { enabled: true, invocation_logs: true },
      traces: { enabled: true, head_sampling_rate: 1 },
    },
  };
  fs.writeFileSync(path.join(targetDir, "wrangler.jsonc"), JSON.stringify(workerWrangler, null, 2) + "\n", "utf8");

  const readme = `# ${item.title}\n\n${item.summary || ""}\n\n- Factory ID: \`${id}\`\n- Worker: \`${repoName}\`\n- Upstream: https://${repoName}.${WORKER_SUBDOMAIN}\n- Hub Path: ${HUB_BASE}/games/${id}/\n`;
  fs.writeFileSync(path.join(targetDir, "README.md"), readme, "utf8");

  await runProcess("git", ["init", "-b", "main"], targetDir);
  await runProcess("git", ["add", "."], targetDir);
  await runProcess("git", ["commit", "-m", `Promote ${id} from neoburi-factory`], targetDir);
  await runProcess("gh", ["repo", "create", `${GITHUB_OWNER}/${repoName}`, "--public", "--source=.", "--remote=origin", "--push"], targetDir);

  item.status = "promoting";
  item.promotedRepo = `https://github.com/${GITHUB_OWNER}/${repoName}`;
  item.promotedWorker = repoName;
  item.hubUrl = `${HUB_BASE}/games/${id}/`;
  item.hubRegistered = false;
  saveRegistry(registry);

  await maybeCommitAndPush(`chore(factory): promote ${id} to ${repoName} (awaiting hub publish)`);
  console.log(`\n[1/2 완료] 독립 리포 생성됨: ${item.promotedRepo}`);
  console.log(`[다음 단계]`);
  console.log(`  1) Cloudflare Workers에서 '${repoName}' 리포를 연결·배포 (https://${repoName}.${WORKER_SUBDOMAIN}/ 확인)`);
  console.log(`  2) 실행: node scripts/pipeline.mjs publish-hub ${id}\n`);
}

function parseJsonc(raw) {
  const cleaned = raw
    .replace(/^\s*\/\/.*$/gm, "")
    .replace(/\/\*[\s\S]*?\*\//g, "");
  return JSON.parse(cleaned);
}

function toServiceBinding(id) {
  return `GAME_${id.toUpperCase().replace(/-/g, "_")}`;
}

async function cmdPublishHub(targetId, flags = []) {
  const id = assertId(targetId);
  const skipLiveCheck = flags.includes("--skip-live-check");
  const noBinding = flags.includes("--no-binding");
  const featured = flags.includes("--featured");

  const registry = loadRegistry();
  const item = registry.items.find((it) => it.id === id);
  if (!item) throw new Error(`아이템을 찾을 수 없습니다: ${id}`);

  const workerName = item.promotedWorker || `neoburi-${id}`;
  const upstreamUrl = `https://${workerName}.${WORKER_SUBDOMAIN}`;
  const bindingName = toServiceBinding(id);

  if (!skipLiveCheck) {
    console.log(`업스트림 Worker 응답 확인 중: ${upstreamUrl}/`);
    let res;
    try {
      res = await fetch(`${upstreamUrl}/`, { method: "GET", redirect: "follow" });
    } catch (err) {
      throw new Error(`업스트림 Worker에 연결할 수 없습니다 (${upstreamUrl}): ${err.message}\n먼저 Cloudflare에서 '${workerName}' Worker를 배포한 뒤 다시 실행하세요.`);
    }
    if (!res.ok) {
      throw new Error(`업스트림 Worker가 HTTP ${res.status}를 반환했습니다 (${upstreamUrl}). 배포 상태를 확인하세요.`);
    }
    console.log(`업스트림 Worker 정상 (HTTP ${res.status})`);
  }

  const gamesJsonPath = path.join(HUB_REPO_DIR, "public", "games.json");
  const hubWranglerPath = path.join(HUB_REPO_DIR, "wrangler.jsonc");
  if (!fs.existsSync(gamesJsonPath) || !fs.existsSync(hubWranglerPath)) {
    throw new Error(`minigame-hub 저장소를 찾을 수 없습니다: ${HUB_REPO_DIR} (HUB_REPO_DIR 환경변수로 지정 가능)`);
  }

  const games = JSON.parse(fs.readFileSync(gamesJsonPath, "utf8"));
  if (!Array.isArray(games)) throw new Error("minigame-hub/public/games.json 형식이 배열이 아닙니다.");

  const koTitle = item.title || id;
  const enTitle = item.enTitle || koTitle;
  const koTag = [item.platform, item.genre].filter(Boolean).join(" · ") || "아케이드";
  const enTag = item.enTag || item.genre || "Arcade";
  const koSummary = item.summary || "";
  const enSummary = item.enSummary || koSummary;

  const entry = {
    id,
    title: enTitle,
    tag: enTag,
    summary: enSummary,
    upstream: upstreamUrl,
    ...(noBinding ? {} : { serviceBinding: bindingName }),
    path: `/games/${id}/`,
    enabled: true,
    featured,
    i18n: {
      en: { title: enTitle, tag: enTag, summary: enSummary },
      ko: { title: koTitle, tag: koTag, summary: koSummary },
    },
  };

  const existingIdx = games.findIndex((g) => g && g.id === id);
  if (existingIdx >= 0) {
    games[existingIdx] = { ...games[existingIdx], ...entry };
  } else {
    games.push(entry);
  }
  fs.writeFileSync(gamesJsonPath, JSON.stringify(games, null, 2) + "\n", "utf8");

  if (!noBinding) {
    const wrangler = parseJsonc(fs.readFileSync(hubWranglerPath, "utf8"));
    if (!Array.isArray(wrangler.services)) wrangler.services = [];
    const svcIdx = wrangler.services.findIndex((s) => s && s.binding === bindingName);
    if (svcIdx >= 0) {
      wrangler.services[svcIdx].service = workerName;
    } else {
      wrangler.services.push({ binding: bindingName, service: workerName });
    }
    fs.writeFileSync(hubWranglerPath, JSON.stringify(wrangler, null, 2) + "\n", "utf8");
  }

  const hubStatus = spawnSync("git", ["status", "--porcelain"], { cwd: HUB_REPO_DIR, encoding: "utf8" });
  if ((hubStatus.stdout || "").trim()) {
    await runProcess("git", ["add", "public/games.json", "wrangler.jsonc"], HUB_REPO_DIR);
    await runProcess("git", ["commit", "-m", `Publish promoted game ${id} to NEOBURI hub`], HUB_REPO_DIR);
    if (process.env.AUTO_PUSH !== "0") {
      await runProcess("git", ["push", "origin", "HEAD"], HUB_REPO_DIR);
    }
  }

  item.status = "promoted";
  item.promotedWorker = workerName;
  item.hubUrl = `${HUB_BASE}/games/${id}/`;
  item.hubRegistered = true;
  item.promotedAt = new Date().toISOString();
  saveRegistry(registry);

  await maybeCommitAndPush(`chore(factory): publish ${id} to NEOBURI hub and graduate from Proto Lab`);
  console.log(`\n[2/2 완료] NEOBURI 허브 정식 등록 완료: ${item.hubUrl}`);
  console.log(`- Proto Lab 목록(manifest.json)에서 중복 노출이 자동 정리되었습니다.`);
  console.log(`- 기존 /proto/${id}/ 저장·랭킹 데이터는 동일한 gameId('${id}')로 그대로 이어집니다.\n`);
}

async function main() {
  const [, , cmd, arg1, ...rest] = process.argv;
  switch (cmd) {
    case "idea":
      await cmdIdea();
      break;
    case "brainstorm":
      await cmdBrainstorm();
      break;
    case "review":
      await cmdReview(arg1);
      break;
    case "spec":
      await cmdSpec(arg1);
      break;
    case "proto":
      await cmdProto(arg1);
      break;
    case "revise":
      await cmdRevise(arg1, rest.join(" "));
      break;
    case "check-promote":
      await cmdCheckPromote(arg1);
      break;
    case "promote":
      await cmdPromote(arg1, rest);
      break;
    case "publish-hub":
      await cmdPublishHub(arg1, rest);
      break;
    case "sync":
      syncManifest();
      break;
    default:
      console.error(
        "Usage: node scripts/pipeline.mjs <idea|brainstorm|review [id]|spec <id>|proto <id>|revise <id> <feedback>|check-promote <id>|promote <id> [--force]|publish-hub <id> [--featured|--no-binding|--skip-live-check]|sync>",
      );
      process.exit(1);
  }
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
