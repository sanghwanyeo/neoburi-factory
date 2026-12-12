# 1분 법정 — 아트 에셋 목록 (Step 2, minute-court-art)

시안: artifact `1bun-beobjeong-ateu-sian` (느와르 서류철). 팔레트: bg #0a0d17,
surface #121826, border #26314a, teal #5eead4, gold #fbbf24, 종이 #f2e8d5,
잉크 #1e1a16, 빨간 실/도장 #c0392b. 게임 내 텍스트는 코드로 오버레이(AI 텍스트 없음).
모든 래스터 이미지는 직접 보고 검증함. 게임 파일(index.html)은 Step 2에서 건드리지 않음.

## 래스터 (내장 이미지 생성, JPG)
- `courtroom-bg.jpg` (1376×459, 89KB) — 빈 법정 야간 일러스트. 타이틀/배경용.
- `juror-j1.jpg` 판석호(원칙주의자, 안경·엄격) / `juror-j2.jpg` 한마음(감성파)
  / `juror-j3.jpg` 김돈만(돈 밝힘) / `juror-j4.jpg` 음모순(음모론자)
  / `juror-j5.jpg` 대충살(귀차니즘) — 각 512×512. 원본 5인(JUROR_POOL j1–j5).
  주의: j6–j9(김수치·강정의·한웃음·문꼼꼼)는 초상 없음 — 기존 모노그램 아바타 유지.
  j3 넥타이핀에 작은 문양이 있으나 34px 표시 크기에서는 안 보임.

## SVG 아이콘 — 증거 6종 (선 아이콘, 크림 #f5eeda + 금 #fbbf24 + 빨강 #c0392b)
- `evidence-cctv.svg` CCTV 녹화본 / `evidence-document.svg` 공식 문서(감정서·계약서)
- `evidence-statement.svg` 진술서 / `evidence-receipt.svg` 영수증·계산서
- `evidence-photo.svg` 사진 / `evidence-diary.svg` 일기·편지
- 게임에 등장하는 서로 다른 증거 제목은 총 58종(고정 사건 21종 + 데일리 풀 40종 +
  연습 템플릿 40종을 합친 서로 다른 제목 수 — 연습 템플릿은 데일리 풀과 제목이
  겹침)이며 종류별 태그가 아니라 제목 기반이라, Step 3에서 제목 키워드로
  이 6종 중 하나로 매핑할 것(매핑 규칙은 Step 3에서 정함).

## SVG 질감 (타일, feTurbulence)
- `paper-texture.svg` (180×180, 종이 #f2e8d5 + 결) — 증거 카드·시간표 조각 배경용.
  게임에 이미 인라인 버전이 있으나 독립 파일로도 준비.
- `cork-texture.svg` (160×160, 코르크 #221a12) — 시간표 트레이 배경용.

## SVG 장식
- `stamp.svg` 평결 도장(원형 빨간 실선, 문자 없음 — "무죄/유죄"는 코드 오버레이)
- `pin.svg` 빨간 핀 (슬롯 고정 표시용) / `thread.svg` 빨간 실 곡선(시간표 연결선용)

## 사운드 (Web Audio 합성, 외부 파일 없음)
- `sounds.js` — `window.CourtAudioExtra` {stamp, paperFlip, bell}.
  `<script src="assets/sounds.js">` 추가 후 호출. 음소거는 CourtAudio.isMuted()를
  따르면 되고, 없으면 localStorage `minute-court.muted`을 본다.
  게임 내 기존 CourtAudio(gavel/flip/chime/win/lose/ambient)와 중복되지 않음.
  `node --check` 통과.

## 기존 에셋 정리
- `gavel.svg`, `jury-box.svg`, `law-book.svg`, `scales.svg`, `witness-stand.svg`의
  옛 금색 #ffd34d를 전부 #fbbf24로 교체 (#ffd34d 잔재 0건 확인). 그 외 내용 유지.

## 검증
- JPG 6장 전부 직접 시각 확인(텍스트·워터마크 없음, 톤 일치).
- SVG 16종 XML 파싱 통과, sounds.js `node --check` 통과.
- 커밋/푸시/PR 없음. Step 3(적용)에서 index.html에 연결할 것.

## Step 3 적용 (minute-court-art, index.html만 수정)
- 배경: 고정 `.court-backdrop` 인라인 SVG와 타이틀 `.court-scene` 인라인 SVG를
  `courtroom-bg.jpg`로 교체(배경 상단 212px + 타이틀 히어로 150px, 390px에서 120px).
- 배심원: `jurorFaceSvg`에서 j1–j5만 `juror-<id>.jpg` 원형 사진(기분별 테두리 색 유지),
  j6–j9는 초상 없어 기존 모노그램 SVG 유지. 시간표 끄덕 행도 같은 함수라 자동 적용.
- 증거 아이콘: `evidenceIconFor(제목)` 키워드 매핑으로 덱 카드·브리핑 목록·슬롯에 표시.
  58종 전수 확인: cctv 3 / receipt 8 / diary 7 / photo 6 / statement 13 / document 21
  (녹취는 진술서로 분류). 키워드 미매칭 기본값 폴백 2건('마법교통법 제12조',
  '추상적 정의론' → document, 둘 다 공식 문서/서류라 의미상 적절).
  아이콘 선색이 크림색이라 종이 카드 위 다크 칩(.ev-icon) 위에 올림.
- 질감: `.ev`/`.tl-frag`의 인라인 feTurbulence data-URI → `paper-texture.svg`,
  `.tl-tray`의 점무늬 → `cork-texture.svg`. 슬롯 핀 CSS 원 → `pin.svg`,
  시간표 목록과 트레이 사이에 `thread.svg` 장식, 평결 3곳(argue/최종/단일)에 `stamp.svg`.
- 사운드: `<script src="assets/sounds.js">` 추가. paperFlip은 조각 배치·카드 배치·빼기·
  카드 공개 때, 평결 확정(step 3) 때 stamp+bell. 기존 CourtAudio 호출은 그대로 두고
  `window.CourtAudioExtra` 존재 검사 후 호출(없어도 동작).
- 로직·수치·타이머·판정·점수·데일리/커리어·시드 미변경. 인라인 스크립트 2개
  `node --check` 통과, sounds.js `node --check` 통과. 금지 문구 0건.

## 검증 피드백 수정 (repair-2 — 지적된 것만)
- ASSETS.md '59종 전수' 정정: 스크립트로 전수 집계(고정 사건 id:e 22건·데일리 풀
  90×8건·연습 템플릿 40종)한 결과 서로 다른 증거 제목은 58종, 매핑은
  cctv 3 / receipt 8 / diary 7 / photo 6 / statement 13 / document 21.
  기본값 폴백은 2건('마법교통법 제12조', '추상적 정의론' → document).
- 월드 밀도(환경 아트 1장 중복 노출): 신규 에셋 없이 크롭 분리 — 고정 배경은
  법정 사진 상단(램프·벽 패널, object-position center 0%), 타이틀 히어로는
  하단(방청석·재판장석, center 100%). 타이틀 히어로 아래에 승인 장식
  `thread.svg` 빨간 실 구분선 추가(기존 `.tl-thread` 클래스 재사용).
- UI 일관성(사진 초상 j1–j5 vs 모노그램 j6–j9 혼재): j6–j9 초상 추가 없음
  (승인 리소스 목록 밖 — 목록 개정 결정 필요), pickJurors 미변경(로직).
  대신 아바타 프레임 언어를 통일 — 모노그램을 어두운 원에서 서류철 종이 명찰
  (종이 #f2e8d5 + 잉크 #1e1a16 이니셜)로 바꿔 사진과 같은 34px 원형·2px 기분 링·
  드롭 섀도우를 공유하게 함. 사진/명찰이 섞여도 같은 프레임 체계로 보인다.
- 로직·수치 미변경(git diff는 CSS/표시 매핑 주석·템플릿 장식 1줄만).
  인라인 스크립트 2개 + sounds.js `node --check` 통과(재확인).

## Step 2 리소스 (minute-court-mobileux, 2026-12-11)

감사 격차 중 "리소스 생성 해결" 7건(배심원 j6–j9 초상 없음 / 환경 아트 1장 재사용 /
시간표 코르크보드 전경 없음 / 변론 배심원석 전경 없음 / 가이드 아이콘 오용 /
웹폰트 없음 / 증거 아이콘 6종 선 아이콘) 대응. Nano Banana 사용 불가(Gemini 한도 0%)라
내장 이미지 생성 사용. index.html은 건드리지 않음.

### 래스터 — 배심원 초상 j6–j9 (내장 이미지 생성, JPG 512×512)
j1–j5와 같은 느와르 유화 톤(짙은 남색 배경 + 상단 호박색 램프광 + 금 림라이트).
- `juror-j6.jpg` 김수치(과학신봉자, 30대 여성, 둥근 안경, 흰 가운, 빈 클립보드) 65,050B
- `juror-j7.jpg` 강정의(정의파, 40대 여성, 쪽머리, 짙은 정장, 금 브로치) 56,293B
- `juror-j8.jpg` 한웃음(유머파, 50대 남성, 환한 웃음, 손 제스처) 65,086B
- `juror-j9.jpg` 문꼼꼼(회의주의자, 50대 후반 여성, 날카로운 눈빛, 빈 노트+연필) 56,349B
- 전원 직접 시각 확인: 텍스트·워터마크 없음, j1–j5와 톤 일치.
  참고: j6 얼굴이 j1–j5보다 약간 작고 j8이 약간 크게 프레이밍됐으나
  34px 원형 크롭(`.face-photo`)에서 얼굴 중심은 유지됨.

### 래스터 — 환경 아트 2종 (내장 이미지 생성, JPG 1376×459, courtroom-bg.jpg와 동일 규격)
- `timeline-board.jpg` (113,801B) — 코르크 수사판 전경: 빈 종이 카드 + 빨간 핀 +
  빨간 실 + 상단 램프. 시간표 화면 전용(기존 `cork-texture.svg` 타일 대체용).
- `jury-box-bg.jpg` (134,179B) — 빈 배심원석: 2단 목재 벤치 + 황동 레일 + 램프.
  변론 화면 전용(기존 `jury-box.svg` 72×54 헤더 아이콘 대체용).
- 둘 다 원본(2736×912) 직접 확인 후 중앙 크롭 → 1376×459, 크롭본 재확인(램프 유지).

### 래스터 — 증거 실물 사진 6종 (내장 이미지 생성, JPG 512×512)
기존 `evidence-*.svg` 30px 선 아이콘 대체용. `evidenceIconFor(제목)` 매핑은 그대로 쓰고
파일만 `ev-<종류>.jpg`로 바꾸면 됨.
- `ev-cctv.jpg` (73,639B) 녹슨 복도 야간 스틸, 녹흑 톤 / `ev-document.jpg` (42,581B)
  빈 공식 문서 + 문자 없는 빨간 왁스 도장 + 검은 리본 / `ev-statement.jpg` (43,267B)
  빈 줄무늬 진술지 + 만년필 / `ev-receipt.jpg` (58,488B) 구겨진 빈 영수증 + 동전 2개 /
  `ev-photo.jpg` (54,843B) 현상 전 빈 즉석 사진 + 클립 / `ev-diary.jpg` (48,811B)
  빈 일기장 + 빨간 리본 + 압화.
- 전원 직접 시각 확인: 종이·사진 전부 비어 있어 AI 텍스트 없음.

### 서체 (번들, 외부 CDN 없음)
- `noto-serif-kr-700-subset.woff2` (13,528B) — Noto Serif KR Bold, Google Fonts css2
  `text=` 서브셋 67글자(제목·평결·버튼용 한글 + 숫자 1 포함). `wOF2` 매직·cmap 검증
  (분/법/무/죄 포함 확인). Step 3에서 `@font-face`로 연결해 h1/h2/`.verdict-stamp` 등에 적용.

### SVG — 가이드 아이콘
- `guide-book.svg` — 사건 서류철: 크림 서류(빈 줄만) + 빨간 리본 띠 + 문자 없는
  빨간 도장 원 + 금 클립 + 금 테두리 폴더. 가이드 오버레이의 `gavel.svg` 오용 대체용
  (의사봉은 평결 연출용으로 남김). XML 파싱 통과 + cairosvg 렌더 직접 확인.
  초안은 빨간 X자 실이라 금지 표시로 보여 리본 띠 형태로 수정함.

### Step 3 연결 메모 (index.html만 수정, 로직·수치 금지)
- `jurorFaceSvg`의 `/^j[1-5]$/` → j1–j9 전원 `juror-<id>.jpg` 사진
  (모노그램 SVG 분기는 삭제; 명찰 프레임 통일 주석도 갱신).
- `evidenceIconImg`의 `evidence-<kind>.svg` → `ev-<kind>.jpg`
  (`.ev-icon`은 30px 칩이 아니라 사진 썸네일 크기로 CSS 조정 필요).
- `guideHtml`의 `assets/gavel.svg` → `assets/guide-book.svg` (alt "사건 서류철").
- 시간표 트레이(`.tl-tray`) 배경에 `timeline-board.jpg`, 변론 헤더에 `jury-box-bg.jpg`.
- `@font-face`로 `noto-serif-kr-700-subset.woff2` 연결(서브셋 밖 글자는 폴백).

### 검증 (Step 2)
- JPG 12종 전부 직접 시각 확인(텍스트·워터마크 없음, 시안 톤 일치).
- SVG 1종 XML 파싱 + 렌더 확인, woff2 매직 바이트 + cmap 확인.
- 커밋/푸시/PR 없음. index.html 미변경.

## 아트 패리티 (minute-court-art-parity, 2026-12-12) — 시안 v2 적용
- `office-lobby.webp` (780×1170, 145KB) — 시안 v2 원본(1280×1920) 리사이즈·품질 조정본. 사무실 로비 씬 풀블리드(index.html에 700px·q75 data URI 임베드 — 바이너리 푸시 경로 제약, 원본 파일은 자산으로 보관), 핫스팟(게시판·책상)+측면 레일(출석·목표)+간판(사무실명·단계·정산) 오버레이.
- SVG 아이콘 신규: `tab-office/codex/case/manage/shop.svg`(하단 탭 5종), `currency-fee/fame/focus.svg`(재화 3종), `hotspot-pin.svg`, `stamp-verdict.svg`, `ui-folder/paper/binder.svg`. 탭·재화 아이콘은 currentColor 상속을 위해 index.html에 인라인 SVG로도 동일 경로를 사용하고, 파일은 자산 원본으로 보관.
- 팔레트: 네이비/슬레이트/청록(#0a0d17·#121826·#1b2438·#26314a·#3b4a68·#94a3b8·#5eead4) 전량 제거 → 갈색 실내(#161009)·surface(#231b11)·종이(#f5eeda)·황금(#fbbf24)·붉은 도장(#c0392b). 셸 폭 430px 상한, 중앙 사건 탭 붉은 원 54px, 서브탭 종이 활성, 모드 카드 세로 목록+serif 한 글자, 준비 파일함 2열 그리드, 타이틀 풀블리드+개정 도장+오늘의 사건 종이 카드+출근 CTA.
- 로직·수치·핸들러·저장 키 무변경. 직원/동료 초상(R3)·변호사 아바타(R4)는 생성 없이 serif 모노그램(법)+종이 카드로 대체.
