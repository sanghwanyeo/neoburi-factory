# NEOBURI Game Factory (`neoburi-factory`)

아이디어 생성 → 교차 브레인스토밍 → 심층 검토/세부기획서 초안 → 웹 프로토타입 제작 → NEOBURI 허브 검증(`/proto/*`) → 개별 리포 승격(`neoburi-<id>`)까지 관리하는 게임 팩토리 저장소입니다.

## 네이밍 정책
- **팩토리 리포**: `sanghwanyeo/neoburi-factory`
- **프로토 Lab Worker**: `neoburi-proto-lab` (`https://neoburi.racoon.workers.dev/proto/`)
- **정식 승격 게임 리포/Worker**: `sanghwanyeo/neoburi-<id>` (`https://neoburi.racoon.workers.dev/games/<id>/`)
- 기존 비게임·타 프로젝트 저장소는 수정하거나 삭제하지 않습니다.

## 디렉토리 구조
```text
neoburi-factory/
├── registry.json        # 전체 게임 파이프라인 단일 상태판
├── wrangler.jsonc       # Cloudflare Worker (neoburi-proto-lab) 설정
├── ideas/               # 신규 및 융합 브레인스토밍 아이디어 (.md)
├── reviews/             # 심층 검토 및 채점 리포트 (.md)
├── specs/               # 기준 점수 이상 세부 기획서 (.md)
├── prototypes/          # 순수 정적 HTML/JS/CSS 프로토타입 (<id>/index.html)
├── studio/              # 경량 관리자 대시보드 (Node.js ESM, 의존성 0)
└── scripts/             # agy CLI 기반 자동화 & OCI 셋업 스크립트
```

## 로컬 실행 (Windows / macOS / Linux)
```bash
node studio/server.mjs
```
- Studio 대시보드: `http://127.0.0.1:8787/`
- 로컬 프로토 프리뷰: `http://127.0.0.1:8787/proto/`

## Oracle Free Tier (`VM.Standard.E2.1.Micro`) 셋업
1GB RAM 환경에 맞춰 **4GB Swap + 1건 직렬 큐 + Tailscale 사설망**으로 구성합니다.
```bash
git clone https://github.com/sanghwanyeo/neoburi-factory.git
cd neoburi-factory
bash scripts/setup_oci.sh
```
자세한 초기 로그인 및 `cron` 등록 안내는 `scripts/setup_oci.sh` 출력 안내를 따르세요.
