# NEOBURI 승격 프로세스 가이드 (Proto → NEOBURI Hub → Store)

아이디어를 빠르게 프로토타입으로 검증하고, 검증된 게임만 NEOBURI 정식 허브(`/games/<id>/`)로 올린 뒤, 최종적으로 Play Store / Steam 별도 앱으로 독립시키는 4단계 표준 파이프라인입니다.

---

## 1. 전체 4단계 정의

| 단계 | 상태 (`registry.json`) | 위치 / URL | 목적 |
|---|---|---|---|
| **1단계 · 기획** | `idea` → `reviewed` → `spec_ready` | `neoburi-factory/ideas/`, `specs/` | 핵심 재미·비용·차별성 1차 필터링 (80점 이상 통과) |
| **2단계 · Proto Lab** | `proto_building` → `proto_ready` | `/proto/<id>/` (`neoburi-proto-lab`) | 빠르게 플레이 가능한 빌드 배포 + 저장·랭킹으로 실제 재미/리플레이 검증 |
| **3단계 · NEOBURI 정식** | `promoting` → `promoted` | `/games/<id>/` (`neoburi-<id>` + `minigame-hub`) | 검증된 게임을 독립 리포·독립 Worker로 분리해 허브 메인에 정식 등재 (Proto Lab에서는 자동 졸업) |
| **4단계 · 스토어 독립** | `store_ready` | 별도 앱 (Play Store / Steam) | 허브에서 완성도·반응이 입증된 게임을 Capacitor/TWA/Electron/네이티브 등으로 패키징해 별도 출시 |

> **데이터 연속성**: `/proto/<id>/`와 `/games/<id>/` 모두 동일한 `gameId`를 쓰므로, Proto Lab에서 쌓인 유저 세이브와 랭킹 기록은 정식 승격 후에도 그대로 이어집니다.

---

## 2. Proto → NEOBURI 정식 승격 기준 (Promotion Gate)

### A. 자동 검증 항목 (`check-promote`로 자동 검사)
- **[필수]** `prototypes/<id>/index.html` 존재 (진입점)
- **[필수]** JavaScript 문법 오류 없음 — 인라인 스크립트와 분리된 JS 파일(`<script src="...">`로 불러오는 상대 경로 파일)까지 검사
- **[필수]** CSS 문법 오류 없음 — 인라인 `<style>`과 분리된 CSS 파일(`<link href="...">`로 불러오는 상대 경로 파일)까지 검사
- **[필수]** 모바일 반응형 `<meta name="viewport">` 포함
- **[필수]** 리버스 프록시 호환 상대 경로 사용 (게임 에셋에 `/assets/...` 같은 루트 절대 경로 금지; `/neoburi-sdk.js` 제외. 분리된 CSS 안의 `url(...)`도 동일 규칙 적용)
- **[필수]** `/neoburi-sdk.js` 로드 + `Neoburi.init()` + `Neoburi.submitScore()` 연동 (호출 위치는 `index.html` 인라인 스크립트든 분리된 JS 파일이든 무관)
- **[필수]** `registry.json` 메타데이터(`title`, `genre`, `summary`) 완성
- **[권장]** `Neoburi.save()` / `Neoburi.load()` 진행도 저장 연동 (단판 아케이드는 생략 가능)

> **다파일 구조 허용**: 프로토타입은 `prototypes/<id>/index.html`을 진입점으로 두고, CSS/JS/이미지를 필요하면 분리할 수 있습니다. 분리된 파일은 반드시 상대 경로(`./...`)로 불러오세요. 생성 이미지 에셋은 `prototypes/<id>/assets/`에 두는 것을 권장합니다. 단일 HTML 파일을 고집하지 않아도 됩니다.

### B. 플레이테스트 정성 기준 (운영자 판단)
- 타이틀 → 플레이 → 결과/재도전 루프가 치명적 버그 없이 완결되는가
- 데스크톱(키보드/마우스)과 모바일(터치/하단 제스처 바 회피) 모두 쾌적한가
- Proto Lab에서 직접 여러 판 돌려봤을 때 "다시 한 판 더" 욕구가 생기는가

### C. 스팀 타겟 판정 (슬롯바운드 기준 — proto 제작 전 검토)
새 proto를 만들기 전, 그리고 기존 proto를 스팀 방향으로 발전시킬 때 `~/workspace/goals/neoburi-proto/references/slotbound-steam-review.md` 체크리스트를 적용한다. 슬롯바운드(Steam 로그라이트, 2026-11-12 출시, 1주일 20만 장)에서 뽑은 요소: 3초 훅, 꽝 없는 자원(실패도 재료/재화로 전환), 운에 대한 개입 수단(리롤·고정·확률 조작), 수치 투명성(확률·스탯 공개), 캠페인+엔딩(6스테이지 × 보스 구조, 최종 스테이지 클리어 = 완결, 이후 엔드리스), 패배 보상(진행도 비례 재화 지급 + 포기 정산), 메타 성장(영구 업그레이드 트리).
- **스팀 타겟(🎯)**: 체크리스트 1~5번 충족 + PC(Steam) 플랫폼 적합. `registry.json` 항목에 `"steamTarget": true`를 넣으면 `sync_manifest.mjs`가 manifest로 전달하고 Proto Lab 페이지에 🎯 스팀 타겟 배지가 표시된다. 스팀 타겟은 캠페인 완결 + 엔드리스가 필수다.
- **스팀 후보(🔭)**: 장르·훅은 스팀에 맞지만 캠페인/분량이 부족한 것. `"steamCandidate": true`만 넣고 페이지 배지는 표시하지 않는다.
- 1분 단판·데일리 퍼즐·수집 SNG는 광고형 모바일/웹으로 간다. 스팀으로 억지로 늘리지 않는다.

---

## 3. 승격 실행 프로세스 (2-Step 표준 절차)

### Step 0. 사전 검증
```bash
node scripts/pipeline.mjs check-promote <id>
```
- 모든 `[필수]` 항목이 `PASS`여야 다음 단계로 넘어갑니다. (Studio 대시보드 승격 모달에서도 자동 검사됩니다.)

### Step 1. 독립 리포 분리 (`promote`)
```bash
node scripts/pipeline.mjs promote <id>
```
자동 수행 내용:
1. 승격 사전 검증(`check-promote`) 재확인
2. 형제 디렉토리에 `neoburi-<id>` 생성 (`prototypes/<id>/` 복사 + `wrangler.jsonc` + `README.md`)
3. GitHub 저장소 `sanghwanyeo/neoburi-<id>` 생성 및 `main` 푸시
4. `registry.json` 상태를 `promoting` (허브 등록 대기)으로 갱신

### Step 1.5. Cloudflare Worker 배포 (수동 1회, 30초)
- Cloudflare Dashboard → Workers → `sanghwanyeo/neoburi-<id>` Git 저장소 연결 및 배포
- `https://neoburi-<id>.racoon.workers.dev/`가 `200 OK`로 열리는지 확인

### Step 2. NEOBURI 허브 정식 등록 + Proto Lab 졸업 (`publish-hub`)
```bash
node scripts/pipeline.mjs publish-hub <id>
# 메인 상단 추천 배지까지 켜려면:
node scripts/pipeline.mjs publish-hub <id> --featured
```
자동 수행 내용:
1. `https://neoburi-<id>.racoon.workers.dev/` 라이브 응답(`HTTP 200`) 확인 (미배포 시 안전 중단)
2. `../minigame-hub/public/games.json`에 정식 게임 메타데이터 자동 등록
3. `../minigame-hub/wrangler.jsonc`에 Service Binding (`GAME_<UPPER_SNAKE>` → `neoburi-<id>`) 자동 등록
4. `minigame-hub` 커밋 & `main` 푸시 (Cloudflare 자동 배포 트리거)
5. `registry.json`을 `status: "promoted"`, `hubRegistered: true`로 갱신
6. `prototypes/manifest.json` 재동기화 → `/proto/` 목록에서 중복 노출 자동 제거

---

## 4. NEOBURI 정식 → Play Store / Steam 독립 (4단계)

개별 게임은 `window.Neoburi`를 **옵셔널**하게 호출하도록 설계되어 있습니다.
1. `sanghwanyeo/neoburi-<id>` 리포를 기반으로 앱 래퍼(Android TWA/Capacitor 또는 Steam Electron/Tauri) 또는 네이티브 포팅 진행
2. 필요 시 `window.Neoburi` 구현체만 Google Play Games / Steamworks / 로컬 파일 저장 어댑터로 교체
3. Studio에서 상태를 `store_ready`("스토어 독립")로 변경 (허브에는 웹 데모/체험판으로 유지하거나 `games.json`에서 스토어 링크 안내 가능)
