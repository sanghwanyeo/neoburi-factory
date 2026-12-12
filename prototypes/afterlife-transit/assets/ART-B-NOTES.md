# Afterlife Transit — Direction B art resources (apply-agent notes)

Branch: `afterlife-transit-art-b`, worktree `~/workspace/neoburi-factory-at-art-b`.
Base: main `3266666`. index.html NOT edited in this step.

## Backgrounds (from approved mockup artifact `jeoseungyi-yagan-minweonsil-ateu-sian`, exported and extracted)
- `title-office.webp` — title screen. 565,500 bytes (manifest match), 2048×1152 px, WebP.
  Note: manifest §07 said PNG 1920×1080; the real file is WebP 2048×1152.
- `ending-office.webp` — ending screen. 500,880 bytes (manifest match), 2048×1152 px, WebP.
- **Shipping form: separate files via GitHub website upload (user decision 2026-12-11).** The GitHub connector's push-files accepts UTF-8 text only and cannot push binaries, so the two WebP backgrounds are uploaded through github.com Add file → Upload files onto the branch (originals backed up in `~/workspace/at-b-bg-originals/`). index.html references them by relative path (`url(./assets/title-office.webp)`). Earlier the backgrounds were embedded as 1280×720 JPEG q80 data URIs (PR #30) as a stopgap; PR #31 restored the file form.
- Desk and settlement screens have NO background image files — do not invent any.
  Desk = CSS gradient desk + paper panels; settlement = one paper settlement form.

## Fix1 — mockup parity (2026-12-11, branch afterlife-transit-art-b-fix1, after live playtest)
Live playtest (1920×959, day 1 all correct, S 990) found the game diverging from this mockup in 3 places; all fixed with CSS/layout only, no logic/number changes:
1. **Title/ending backgrounds full-bleed.** Mockup: the office painting covers the whole 16:9 frame edge to edge. Live: the image was confined to the 1120px `#app` panel with navy gradient + fireflies on the sides. Fix: the backgrounds moved to a fixed full-viewport `body::before` layer switched by `body:has(#screen-title:not([hidden]))` / `body:has(#screen-ending:not([hidden]))`; the two sections are transparent. Harness GFX5 updated to the new form.
2. **Title ledger caption readable.** "장부가 스스로 페이지를 넘긴다" was grey text over the book illustration. Fix: the span now has the same paper backing as the other title labels (`rgba(245,235,215,.95)`, ink border).
3. **Wall-notices visible without scrolling.** The card was last in the desk aside and hidden behind the sticky stamp rail at default scroll. Fix: moved to the top of the aside (mockup shows the notice prominent, top-right of the clue area) + `#screen-game{padding-bottom:120px}` so the sticky rail never covers the aside's last card at max scroll.
- **Intentionally NOT changed:** the stamp rail shows 3 buttons on day 1 (return stamp hidden until day 8, endless excluded) — that is the v0.4 design rule (harness E11/E12/K9), not an art defect; the mockup's 4 stamps are the rail's complete design, shown in full from day 8. No per-stamp settlement modal — by design, results go to the ledger and the settlement card appears at day end. The true final ending (day 14) background uses the same full-bleed layer; a live 14-day playthrough to see it is still owed.

## Icons (SVG, viewBox 0 0 48 48, 2.5px ink #3A3340 stroke, cream paper circle #F5EBD7,
## ink-bleed filter feTurbulence 0.55 / displacement 1.15, no emoji)
- `ico-heaven.svg` — wing, muted paper green #6E9E7C (title/settlement faction tag)
- `ico-rebirth.svg` — cycle arrows, muted paper blue #6E8DB8
- `ico-hell.svg` — flame, muted paper red #A84A3F
- `ico-return.svg` — return arrow, gold paper #B8934A
- `ico-seal-grade.svg` — grade stamp (ring + star, no baked letter; grade letter rendered in code)
- `ico-seal-receipt.svg` — receipt stamp (ending receipt)
- Faction icons reuse the 3 platform stamps (heaven/rebirth/hell).

## Textures / props (SVG; numbers/text are rendered in code, never baked into images)
- `tex-worn-wood.svg` — worn-wood counter texture (240×240, grain + plank seams + knots), wired to `.topbar` and `.call-strip`
- `tex-frosted-glass.svg` — frosted-glass texture for doors/partitions (200×200), wired to the `.glass-partition` band between the platforms and the desk (row of small frosted panes)
- `tex-paper-notice.svg` — blank paper notice: ruled lines + empty photo box, no text, wired to the `.wall-notices` card in the desk-side aside (code-rendered notice text beside the blank form)
- `prop-ticket-machine.svg` — number-ticket machine (blank ticket, no digits)
- `prop-number-board.svg` — call number board with blank paper slips (numbers in code)
- `prop-ledger.svg` — open ruled ledger book, no text
- `prop-rulebook.svg` — rulebook binder
- `prop-bulb.svg` — hanging bulb, glow #FFC978
- `prop-wall-clock.svg` — wall clock (hands fixed ~11:40, no digits)
- `prop-waiting-chairs.svg` — row of 3 wooden waiting chairs
- `portrait-wisp-*` — NOT separate files. The 3 portrait variants are rendered inline by `soulSvg()` in index.html as the wisp glow: bulb-light #FFC978 (default), frosted-glass #B9C4BE (echo passengers, fog kind), dawn #6E8DB8 (heroic death). Standalone portrait files were removed (parent fix 2026-12-11) because the harness requires the avatar to be inline `<svg>` with `class="eye"` — an `<img>` portrait would fail GFX8. Deterministic per passenger, no logic change.

## Sounds — NO audio files. Web Audio synth (implement in code)
- Stamp: sine 150→55 Hz, 0.22 s + noise lowpass 900 Hz, one heavy thud.
- Call bell: sine 1318.5 Hz then 1046.5 Hz after 0.28 s ("ding-dong") + number announcement.

## Fonts (load via Google Fonts; apply agent wires them in)
- Noto Serif KR — title, documents, buttons, icon labels
- Black Han Sans — stamps, numbers, number tickets only
- IBM Plex Mono — numbers, form tables
- Noto Sans KR — UI body

## Palette
- ink #3A3340, cream paper #F5EBD7, paper shadow #E3D7BC, worn wood #8A6B4F,
  dark wood #6B4E35, wall pale green #9DB8A4, night outside #3E4A5C,
  frosted glass #B9C4BE, bulb light #FFC978, gold paper #B8934A, stamp ink #8C2B2B
- faction ink: heaven #4E7A5A, hell #8C2B2B, rebirth #4A6A94, return #8A6D2F

## Unification rules (apply agent)
- Same stroke: icons 2.5px ink line; panels/buttons 2px ink border.
- Same paper texture: muted color inside cream paper circle + ink-bleed.
- Same muted palette: no bright signal colors, no neon, no gradients (except the
  CSS desk gradient and the wisp glow fades, which are part of the approved art).
- Same serif labels: Noto Serif KR, one 6px corner radius.
- Panels: cream paper #F5EBD7 OR wood #8A6B4F only, ink #3A3340, 2px border, one soft shadow.
- No color-only information: name label + icon together. No baked-in text in images.
- One strange thing per scene (mockup: title = ledger page turns by itself;
  desk = rulebook binder page turns; settlement = stamp stamps itself; ending = receipt stamp).

## Existing assets NOT touched
The old assets in this folder (stamp-*.svg, soul-*.svg, spirit.svg, train.svg, etc.)
and the three embedded base64 JPEG backgrounds in index.html are pre-existing /
defective and are replaced by the files above; the apply agent removes their
references from index.html.

## Parent fix-ups (2026-12-11, after workflow verification blocked)
- Wired the 5 unwired manifest files: frosted glass → `.glass-partition` band,
  paper notice → `.wall-notices` card, portraits → `soulSvg()` glow variants
  (see above; standalone portrait files deleted).
- Removed the stale "플랫 퍼플 정체성 유지" comment (now "야간 민원실").
- Deleted 21 dead legacy asset files (soul-*, stamp-*, train, spirit, gate,
  signboard, clock, faction-*, leak-smoke, seal-gold/skull) — verified
  unreferenced anywhere in the proto.

## Parity sweep (2026-12-11, workflow afterlife-transit-art-b-parity, apply stage)
All 11 gaps applied to index.html (CSS/HTML/표시만 — 로직·점수·경제·날짜 게이팅 불변). `node --check` on the extracted inline script passes.
- **T1 타이틀/엔딩 배경:** body::before 균일 워시를 상하단 그라데이션(22%/78% 투명 구간) + 로고 뒤 방사형 음영으로 교체. 사진 중앙은 그대로.
- **T2 타이틀 번호판:** 번호판을 로고 옆 상단 행으로 이동, 숫자는 코드 렌더링 `<span class="board-number">` (Black Han Sans, 캠페인 누적 판정 수 + 1을 3자리로). SVG에는 숫자 없음.
- **T3 상점 버튼:** `#btn-shop`을 종이 태그 '상점' 버튼으로 relabel/restyle, onclick(renderShop) 그대로.
- **D1 책상 상단 HUD:** 수당(campaign.allowance), 호출/대기 범위(처리 완료 수 기준, 현재 호출 = 처리 수 + 1), 날짜판(일차·요일명 + 야간 시계 — 근무 1초 = 소설 속 1분, 밤 11시 시작이라 t=40초에 밤 11:40) 슬립 추가. renderHud에서 매 틱 갱신.
- **D2 벽 안내문:** 2x2 단서 그리드로 교체. 우상단 '오늘의 공지' 문구 정확히 삽입, 하단에 '벽 안내문 · 테이프 자국' 푸터 + 새 `tex-tape-mark.svg`를 푸터 아이콘으로 연결. 빈 공지 배경(tex-paper-notice.svg) 유지, 텍스트는 전부 코드 렌더링.
- **D3 책상 배경:** `#screen-game`에 사진 없이 옅은 초록 벽 → 나무 카운터 그라데이션. `.bg-scene` 안개/불빛은 타이틀·책상·엔딩 화면에서 숨김 (다른 화면에서는 유지).
- **D4 스탬프:** 이름표 Black Han Sans, 지옥 버튼만 스탬프 잉크(#8C2B2B) 이름표. 기존 색상 상단 테두리는 보조 신호로 유지.
- **D5 근무 장부:** `.ledger-card`의 #log 아래 누적 배정 3행(천국/환생/반려, 3자리) 추가 — 정답 배정은 campaign.judgements에서, 반려는 returnedTotal에서 계산. #log 그대로 유지.
- **D6 테두리 통일:** .clue/.rulebox/.campaign-line을 2px 실선 잉크(#3A3340)로 통일.
- **S1 정산:** `#screen-result`를 62cqw(최대 760px) 중앙 종이 서식 + 짙은 파랑→갈색 그라데이션 배경으로 변경. 등급 도장은 서식 우상단 absolute 고정.
- **S2 정산 내용:** endShift stats에 당일 배정 행(천국/환생/지옥/반려, campaign.judgements 당일분) + 금전운 행(등급어 + 현재값 + 미선택 시 하락폭) 추가. 점수·수당·생활비 수치 불변.
- **E1 엔딩 영수증:** 우측 44cqw 종이 영수증 패널 추가 — '마지막 번호를 불렀습니다', 새 `stamp-heaven-accept.svg`, 근무 기록(클리어 일수 / 누적 판정 건수 / 최고 등급, 코드 렌더링), 3개 진영 태그(.ftag 재사용). 기존 엔딩 텍스트·통계 유지.
- **새 리소스 연결:** `stamp-heaven-accept.svg`(엔딩 영수증 도장), `tex-tape-mark.svg`(벽 안내문 푸터 아이콘).
- **의도적으로 남겨둔 것:** 스탬프 4개 중 반려는 8일차부터 표시(기존 게이팅 유지, 엔드리스 제외). 타이틀 번호판 숫자는 목업 예시 014가 아니라 캠페인 누적 판정 기반의 실제 현재 호출 번호(신규 캠페인 001부터). 날짜판의 밤 시간은 근무 시계에서 파생(밤 11시 시작) — 별도 시계 상태는 없음. 정산 금전운 행은 정산 시점에 아직 금전운 선택 전이라 '오늘 선택 전 · 미선택 시 −10(−5 부적)'으로 표시 (선택은 정산 화면의 기존 금전운 박스에서 그대로 진행).

## Fix2 — mockup parity (2026-12-11, branch afterlife-transit-art-b-fix2)
Live playtest (1920×959, day 3, 10/10 correct, S 1150) of the parity build found 7 gaps; all fixed with CSS/HTML/표시만 — 로직·점수·경제·날짜 게이팅·플랫폼 사이클 불변. `node --check` on the extracted inline script passes.
- **F1 타이틀 장부 사진 중앙 가림:** `.ledger-turn`이 타이틀 중앙에 있어 사진 중앙을 덮음. 장부를 타이틀 섹션 최하단 우측 모서리로 이동(HTML을 `#achievements-box` 뒤로), 132px→96px로 축소, 자막은 종이 배경 유지·11.5px로 축소. 사진 중앙은 상하단 그라데이션 + 로고 뒤 방사형 음영만 남음.
- **F2 책상 번호판 빈 쪽지:** `.call-strip`의 `prop-number-board.svg`에 숫자가 없었음. 타이틀 번호판 패턴 그대로 `.number-board-wrap` + `<span class="board-number" id="desk-board-number">`를 추가하고, `renderHud()`에서 `callNumbers()`의 현재 호출 번호(`pad3`)로 매 틱 갱신. 20px로 축소해 56px 높이 판에 맞춤.
- **F3 대기 범위 뒤집힘:** `callNumbers()`가 `end=done+remaining`이라 마지막 승객 후 `011-010`이 됨. `end=Math.max(done+remaining, cur)`로 클램프 — 남은 게 없으면 `011-011` 표시.
- **F4 장부 집계 1씩 적음:** 원인 — `updateLedgerTally()`가 `x.ok && x.chosen===k`로 세는데, 정산(`cntDest`)은 `chosen`만 센다. 밀수(`recordJudgement(p,"heaven", trueDest==="heaven")` — 밀수 영혼은 trueDest가 천국이 아니라서 ok=false)와 오배정이 장부에서 빠졌다. 수정: ok 필터 제거, `chosen`만으로 집계하고 지옥행 행 추가, 반려도 `returnedTotal`(정답 반려만)이 아니라 `chosen==="return"`으로 세어 정산과 완전히 동일하게 맞춤. '정답' 판정 기준은 건드리지 않음.
- **F5 빈 핀 노트 직사각형:** 벽 안내문 우상단은 `.wall-notices` 배경의 `tex-paper-notice.svg`(빈 서식)가 카드 위로 삐져나온 것 — 배경 이미지 제거(해당 SVG는 이제 미연결). 수칙서 우상단은 빈 `.page-flip` 직사각형 — 줄무늬(ruled lines) 배경을 넣어 페이지가 넘어가는 것으로 읽히게 함. 페이지 넘김 애니메이션 유지.
- **F6 정산 등급 글자 위치:** 큰 중앙 `<p class="grade" id="grade">`를 제거하고, 등급 도장(`img.grade-stamp`, 우상단 56px) 위에 겹치는 `<span class="grade-stamp-text" id="grade">`로 이동. `endShift`에서 `grade+"등급"` 대신 등급 문자 한 글자만 렌더링. 도장 위치(상단 12px·우측 12px) 그대로라 표 머리 가림 없음. reduced-motion 처리도 함께 추가.
- **F7 승객 사이 빈 서류 칸:** `#desk`에 점선 테두리의 muted placeholder 카드(`#waiting-card`, '다음 승객을 기다리는 중') 추가. `renderPassenger()`에서 승객이 없을 때만 보이고 승객이 오면 숨김. 새 로직 없음.
- **F8 지옥 플랫폼 타이머 00:00 (진단만, 변경 없음):** idle-behavior. tick은 승강장에 승객이 없어도 eta를 계속 감소시키고, eta≤0에서 `dispatch()`는 탑승자 없음으로 조기 반환하면서 eta를 리셋하지 않아 `fmt()`가 00:00으로 고정 표시되고 버튼은 `n===0`이라 비활성화됨. 지옥 승객이 없어서 출발할 열차가 없는 상태가 정상이며, 지옥 승객이 탑승하면 다음 틱에 자동 출발하므로 사이클이 멈춘 것은 아님(다만 그 경우 40초 카운트다운 없이 즉시 출발한다는 표시상의 한계가 남음).
- **F9 엔딩 접수증:** 손대지 않음. `#screen-ending` 마크업·CSS·`ending-grade` 그대로.

## Frame round — mockup parity (2026-12-11, workflow afterlife-transit-art-b-frame, apply stage)
Structural round only: title + desk FRAMES rebuilt, settlement/ending only the listed fixes. CSS/HTML/표시만 — 로직·점수·경제·날짜 게이팅(반려 8일차부터, 엔드리스 제외)·플랫폼 사이클·정산 설계 불변. 모든 기존 id·버튼 핸들러 유지, v2 기능(상점·수칙·비밀·기록·엔드리스·도전과제·관객) 삭제 없이 재표현. `node --check` 통과, id 중복 0건, 신규 리소스 12종 전부 연결·파일 존재 확인.
- **R1 타이틀 포스터:** `#screen-title`에서 `.card/.sheet` 제거 → `.poster`; 타이틀 화면에서 `#app` 전폭(1120px 제한 해제)이라 title-office.webp 가장자리까지. 크림 박스 제거, 스크롤 컬럼 해제.
- **R2 타이틀 구성:** 번호판 우상단 오버레이, 큰 세리프 로고 사진 위, '출근하기'는 나무 명판(`prop-wood-plaque.svg` 배경) 단일 주버튼, '상점' 종이 태그, 진영 태그 x3·캠페인 라인은 포스터 하단 종이 쪽지. 긴 소개·일/비밀/최고기록·도전과제 목록은 `<details class="title-details">` 안으로 이동(업데이트 함수 그대로 동작).
- **R3 타이틀 서체/여백:** 로고 Noto Serif KR 대형·사진 위 직접(박스 없음), 포스터 여백 확대, 숫자 Black Han Sans.
- **R4 상단 HUD:** `.topbar`를 나무 공지판(`tex-wood-counter.jpg`) + 종이 쪽지 `.stat`로 재구성. 호출번호 Black Han Sans, 수치 IBM Plex Mono.
- **R5 책상 배경:** `#screen-game`을 석고 벽(`tex-wall-plaster.jpg` 상단) + 나무 카운터(`tex-wood-counter.jpg` 하단 320px) 실재질로 교체. 하단 패딩 120px→56px(스탬프 레일 아래 여유 유지, 프레임 바닥에 붙지 않음).
- **R6 승객 서류:** `.passenger`를 줄 친 민원 서식(`tex-ruled-paper.svg` + 종이 섬유)으로 재구성 — 성명/표식/덕행 라벨 행, 사진함 `.photo-box` 테두리.
- **R7 플랫폼:** 나무 머리띠 + 종이 티켓. 데스크톱(821px+)에서는 `prop-ticket-board.svg` 머리띠(종이 쪽지 위 잉크 글씨), 모바일은 나무 결 + 크림 글씨 유지. 유출 바는 눈금 게이지(`ruled-gauge`).
- **R8 스탬프 레일:** 나무 레일 + 도장 모양 버튼 4개 — 행선지별 도장 SVG 배경(`stamp-heaven/rebirth/hell/return-accept.svg`), 이름 Black Han Sans, 지옥만 스탬프 잉크색 이름표. id·8일차 게이팅 그대로.
- **R9 aside 3종:** 벽 안내문 = 나무 공지판 + 종이 쪽지(살짝 기울임, '오늘의 공지' 셀·'벽 안내문 · 테이프 자국' 푸터 유지); 수칙서 = 바인더(`prop-binder.svg` 등뼈+링, 페이지 넘김 유지); 장부 = 줄 친 장부(`tex-ruled-paper.svg`, 모노 집계). 단서 카드가 장부를 덮지 않음.
- **R10 관객 투표:** 스탬프와 분리 — `ico-audience.svg` 헤더 + '관객 투표 — 참고용' 라벨, 점선 종이 투표 버튼(`.vote-btn`, primary/ghost 미사용), 이중선 구분자. 투표 버튼·막대·일치율 문구 그대로.
- **R11 카드 크롬:** `.card` 점무늬·단단한 오프셋 그림자 폐기 → 종이 섬유(`tex-paper-fiber.jpg`) + 부드러운 그림자 1개. 판넬 재질은 종이/나무 2종만, 2px 잉크·6px 모서리.
- **R12 책상 서체:** 서식/라벨/버튼 Noto Serif KR, 스탬프·호출번호·ETA Black Han Sans, 점수/시계/장부 집계 IBM Plex Mono, 짧은 본문만 Noto Sans KR.
- **R13 정산 서식:** `#result-stats`의 `<p>` 나열을 줄 친 서식 표(`.form-table`, 모노, 행: 판정/배정/금전운/출발/관객/비밀/수당/생활비/최종 점수)로 교체 — 수치·문구 동일, 배정 행에 아이콘 x4. 등급 도장 안 글자·표 머리 가림 없음 유지. 손글씨 메모 `#result-review` 추가(등급에서 파생되는 표시 전용 문구).
- **R14 엔딩 구성:** `#screen-ending`에서 `.card/.sheet` 제거 → 우측 영수증 패널 하나만(`.ending-receipt`, `prop-receipt-edge.svg` 하단). h2·등급·본문·통계·진영 태그 전부 영수증 안으로 이동, 사진 위 흰 글씨·별도 크림 박스 제거. 접수 도장은 엔딩 진영별 변경(`showEnding` 표시 전용 선택: 지하/그림자/방황→지옥, 환생/해방→환생, 그 외→천국).
- **R15 엔딩 서체:** 영수증 안 모든 문구 Noto Serif KR(종이 위), 기록 라인은 모노. 사진 위 text-shadow h2·64px 등급 박스 제거.
- **R16 유리 칸막이:** 40px 얇은 막대 → 84px 유리 스크린(서리 유리 + 나무틀 + '유리 칸막이 · 서류는 이쪽으로' 새김 라벨).
- **의도적으로 남겨둔 것:** 반려 스탬프는 8일차부터 표시(기존 게이팅). 타이틀 번호판 숫자는 캠페인 누적 판정 기반 실제 호출 번호(014는 목업 예시). `btn-copy-summary`/`btn-guardian`은 런타임 생성 id라 정적 HTML에 없음(기존 코드가 `if(cb)`/`if(gb)`로 가드 — 변경 없음).

## Frame-fix1 — mockup parity (2026-12-11, branch afterlife-transit-art-b-frame-fix1, audit ~/workspace/at-frame-fix1-audit.json)
All 15 gaps applied to index.html (CSS/HTML/표시만 — 로직·점수·경제·날짜 게이팅·플랫폼 사이클·정산 설계 불변). `node --check` on the extracted inline script passes, id 중복 0건, 신규 리소스 12종 전부 연결·파일 존재 확인. 모든 기존 id·버튼 핸들러 유지, v2 기능(상점·수칙·비밀·기록·엔드리스·도전과제·관객) 삭제 없이 재표현.
- **T1 타이틀 포스터 하단:** `.campaign-line`·`.title-details`의 크림 배경/테두리/패딩을 포스터 오버레이 텍스트(그림자)로 교체. 보조 액션 5개를 하단 작은 종이 태그 버튼 한 줄로 압축. 진영 태그 인라인 유지, 장부 96px 우하단 유지.
- **B1 버튼 일러스트화:** 전역 버튼 → `btn-paper-tag.svg`; primary(출근하기·근무 시작·다음 날 출근하기·근무 재개) → `btn-wood-plaque-primary.svg`(contain, 스트레치 아님); 보조 → `btn-paper-tag.svg`; 판정 스탬프 4종 → 행선지별 `btn-stamp-*.svg`(상단 색 테두리 제거, 도장 일러스트로 대체); 플랫폼 출발 → `btn-ticket-depart.svg`; 관객 투표 → `btn-paper-tag-small.svg`; 음소거·힌트 닫기·밀수/뇌물도 종이 태그. 라벨은 전부 코드 렌더링, id·onclick 불변.
- **D1 책상 압축:** `#screen-game` 하단 패딩 120px/56px → 8px, 유리 칸막이 84px → 28px 얇은 구분선, topbar/call-strip/플랫폼/책상 여백·간격 압축. 스탬프 레일은 sticky bottom:8px 마지막 행 유지. 타이머·플랫폼 사이클·판정 로직 불변.
- **D2 승객 초상:** 사진함 배경 크림 → 밤색 `#3E4A5C` + 나무 카운터 텍스처. `soulSvg()` 그라데이션 불투명도 0.85/0.55 → 0.98/0.92, 경로에 잉크 2px 스트로크, 눈은 잉크 `#3A3340` r 4.5 명시 채움, 안개(fog) 불투명도 0.5 → 0.9 + 잉크 아웃라인.
- **D3 전조등:** 플랫폼 제목 안의 9px 발광 점 → ETA 행 우측 끝의 6px 무발광 점으로 이동.
- **D4 수칙서 바인더:** `prop-binder.svg`(40×50 아이콘) → `prop-binder-v2.svg` 카드 왼쪽 전체 높이(64px 폭·등뼈+링), padding-left 56px → 84px, `.page-flip` 24×32 → 16×22로 축소.
- **D5 장부 표:** 스크롤 전보 `<ul id="log">` → 줄 친 `<table>`(시간/전보 열, 최신 8행, 내부 스크롤 없음). 집계는 표 푸터(`<tfoot>`의 `#ledger-tally`, 동일 합계·동일 기준). `log()`만 행 생성 방식을 `<tr>`로 변경, 메시지·클래스·시점 동일.
- **D6 벽 안내문:** 단서 그리드 2열 → 1열, `.wall-notices .clue/.cdesc`에 `word-break:keep-all` + `line-break:strict`, line-height 1.5, padding 10px.
- **S1 손글씨 메모:** Google Fonts에 Nanum Pen Script 추가, `.hand-review`를 손글씨체·normal·19px로 변경(줄 친 배경·−0.4deg 회전 유지).
- **H1 오늘 번 수당:** HUD에 표시 전용 `<span class="stat">오늘 번 수당 <b id="hud-allowance-today">` 추가, `renderHud()`에서 `G.allowanceEarned`로 갱신. 정산 시 입금 문구 병기. 입금 시점·금액·경제 수치 불변.
- **W1 기능 시트 틀:** 모든 `.sheet`에 `ui-sheet-frame.svg`(종이 서식 틀) + 종이 섬유 배경. 상점·수칙·비밀·기록·일시정지·브리핑·가이드 전부 동일 서식 틀.
- **W2 관객 투표 막대:** CSS 줄무늬 트랙 → `ui-ruled-gauge.svg` 트랙. JS 폭 로직·금색 채움(데이터) 유지.
- **W3 플랫폼 유출 막대:** `ui-ruled-gauge.svg` 트랙으로 교체. JS 폭 로직·빨간 채움(데이터) 유지.
- **W4 서류 태그:** `.ptag`에 `ui-paper-slip-small.svg` 배경. bad/good은 평면 채움 대신 잉크색 굵은 글자로 구분(색상+텍스트, 색상 단독 정보 아님).
- **W5 유리 칸막이 라벨:** 평문 라벨 → `ui-paper-slip-small.svg` 종이 쪽지. 서리 유리 텍스처·나무틀 유지.
- **의도적으로 남겨둔 것:** 반려 스탬프는 8일차부터 표시(기존 게이팅 유지, 엔드리스 제외). 벽 안내문 '덕행 90 이상은 천국 심사' 문구는 의도된 함정이라 그대로. 장부 표의 열은 시간/전보 — 전보 문구가 행선지·수당을 서술형으로 담고 있어 별도 열로 쪼개지 않음(원본 메시지 그대로 표시). `.clues.two-col`을 1열로 바꾼 것은 벽 안내문뿐 아니라 승객 단서 버튼에도 적용됨(단서도 단어 중간 꺾임 없이 한 열로 표시).

## Frame-fix2 — mockup parity (2026-12-11, branch afterlife-transit-art-b-frame-fix2, audit ~/workspace/at-frame-fix2-audit.json)
Live playtest (540×1170 portrait, day 1, 9/9 correct, S 990) found 2 gaps; both fixed with CSS/표시만 — 로직·점수·경제·날짜 게이팅(반려 8일차부터, 엔드리스 제외)·플랫폼 사이클·정산 설계 불변. `node --check` on the extracted inline script passes. D1(1920×959 책상 스크롤 없음)·D3(출발 시 전조등)는 세로 뷰포트라 미확인이라 이번 라운드에서 손대지 않음.
- **F1 도장 버튼 라벨 가림:** 4개 도장 버튼 전부 원형 엠블럼이 가운데에 있어 라벨 가운데 글자를 가림(천[날개]행·환[미소]행·지[불꽃]행). 수정: `btn-stamp-heaven/rebirth/hell/return.svg` 4종 재생성 — 모티프를 ~40×24로 축소해 우상단(x 약 102–140, y 약 8–32)으로 이동, 버튼 중앙(x 20–130, y 28–64)은 빈 크림 종이로 비움. 도장 본체 이중 테두리·B 매니페스트(2.5px 잉크 #3A3340, 6px 모서리, ink-bleed feTurbulence 0.55 / displacement 1.15, baked-in text 없음) 유지. CSS 배선 변경 없음 — 기존 `center/contain no-repeat` 참조(라인 80–83, 332–335) 그대로, 라벨·id·핸들러 불변. 모티프 bbox 실측: 천국 106–139×9–25, 환생 105–137×12–24, 지옥 113.5–128.5×8–26, 반려 118–137×11–26 — 전부 중앙 라벨 존과 겹치지 않음.
- **F2 단어 중간 줄바꿈:** keep-all이 4개 셀렉터에만 있어 수칙서·장부·정산 메모·타이틀 소개 등에서 한국어 단어가 중간에 꺾임(확인하세/요, 집/계합니다, 최/고, 넘긴/다). 수정: `#screen-game`(수칙서·장부 셀·단서 본문·서류 텍스트 포함), `#screen-result .form-table`·`.hand-review`, `#screen-title.poster .title-details`에 `word-break:keep-all` + `line-break:strict` 추가. 기존 keep-all(`.plat h3`, `.campaign-line`)은 건드리지 않음. 레이아웃 변경 없음.
- **의도적으로 남겨둔 것:** 반려 스탬프는 8일차부터 표시(기존 게이팅 유지, 엔드리스 제외). 벽 안내문 함정 문구 그대로. 투표·유출 막대 채움은 코드 구동 데이터 div 그대로(장식이 아님).

## Frame-fix3 — mockup parity (2026-12-11, branch afterlife-transit-art-b-frame-fix3, audit ~/workspace/at-frame-fix3-audit.json)
5 gaps, all applied to index.html (CSS/HTML/표시만 — 로직·점수·경제·날짜 게이팅(반려 8일차부터, 엔드리스 제외)·플랫폼 사이클·정산 설계 불변; L1만 표시 문구의 좁은 조건부 예외). 추출 인라인 스크립트 `node --check` 통과, id 중복 0건, 모든 기존 id·버튼 핸들러 유지, v2 기능(상점·수칙·비밀·기록·엔드리스·도전과제·관객) 삭제 없이 재표현. 주의: 감사서가 말한 "장부가 레일 아래에 있다"는 라이브(fix2) 기준이고, 이 worktree에는 장부가 이미 aside 안에 있었음 — D1에서는 관객·일시정지/퇴근만 이동하고 장부는 4행 압축만 했다.
- **D1 책상 1920×959 스크롤 제거:** 관객 투표(`#audience-panel`)를 `.desk-side` 안 장부 아래로 이동(슬림 스트립 — 헤더·투표 버튼 3개·눈금 게이지·일치율 그대로, margin-top 18px→0, 투표 버튼 min-height 44px→36px 압축); 일시정지(`#btn-pause`)·중도 퇴근(`#btn-giveup`)을 `.topbar` 우측 작은 ghost 버튼(`.topbar-actions`)으로 이동(id·핸들러 불변); 스탬프 레일에서 `position:sticky;bottom:8px;z-index:3` 제거해 일반 흐름 마지막 행으로 변경; 장부 표시 행 8행→4행(`log()` 캡만 변경, G.log·집계 계산 불변). aside가 main 열보다 길어지면 장부를 더 줄이는 대신 관객 버튼을 압축하는 쪽을 택했다.
- **D3 전조등 강화:** `.plat .headlight` 6px `#FFC978` → 8px 진한 앰버 `#D98A2B` + 1px 잉크 테두리(`#3A3340`). 출발 임박(eta≤10) 조건·`.departing` 펄스·금색 ETA 그대로, 플랫폼 제목이 아니라 ETA 행 우측 끝 유지. 라이브에서 10초 출발 창을 잡아 확인하는 것은 검증 단계 몫.
- **F1c 도장 버튼 모티프:** CSS 변경 없음. 재생성된 4종(`btn-stamp-heaven/rebirth/hell/return.svg`, 1205/1118/1121/988B)이 이미 교정본임 — 모티프 bbox 실측: 천국 x 104–132·y 5.6–18, 지옥 x 116–126·y 6–18.7, 환생 x 108–132·y 8–18, 반려 x 119–136·y 6.5–18.5 — 전부 x 100–140·y 4–20 안에 있고 라벨 존(y 28–64)과 겹치지 않음. 기존 `center/contain` 배선·라벨·id·핸들러 그대로.
- **F2r 단어 중간 줄바꿈:** `#app{word-break:keep-all;line-break:strict}` 추가 — `#screen-game`에만 있던 keep-all이 기능 시트(수칙·상점·비밀·기록·일시정지·브리핑)까지 닿지 않던 것이 원인. 기존 셀렉터별 규칙은 그대로 두고 break-all은 어디에도 추가하지 않음.
- **L1 단속령 단서 문구 조건부 표시(표시 전용):** `renderPassenger()`에서 단서 렌더링 시 `truthfulClue()`로 d/hidden만 바로잡는다. 단서가 "단속령"을 주장하면 주장 플래그(문구 키워드 미납 세금/벌금/무면허, 없으면 승객 플래그)를 오늘 `dayCfg.crackdown`과 대조 — 전부 포함이면 원문 유지, 하나라도 빠지면 오늘 단속령 대상이 아님을 밝히는 문구로 교체(오늘 단속령 라벨은 실제 값으로 채움, 예: 7일차 이도현 d → "지방세 120,000원 미납. 금일 단속령 대상이 아니다. (금일 단속령: 벌금 미납)"). 템플릿 승객(tax/fine/unlicensed)은 minDay만으로 뽑혀 단속령 없는 날에도 등장하므로 조건부 처리 필요함을 조립 코드에서 확인. 보스(백회장·한검사·조철민)는 5·14일차에만 등장하고 그날은 단속령 전부 적용이라 원문 유지. 원본 단서 객체는 건드리지 않고 표시 문자열만 계산하므로 `_revealed`/`reveals`·`renderRulecheck`·`computeDest`·점수·경제·게이팅 불변. 이도현 ROSTER의 하드코딩 `trueDest:'rebirth'` 제거 — ROSTER 전원은 buildRoster에서 cloneP+prepPassenger를 거쳐 `p.trueDest=computeDest(p,dayCfg)`로 덮어쓰므로 판정·기록 경로에서 읽히지 않음을 확인(스토리 3명·서연우·보스·고정 슬롯 전부 동일 경로). 15건 단위 테스트로 확인: 단속일 원문 유지, 비단속일 교체, 보스 원문 유지, 단속 무관 문구 untouched.
- **의도적으로 남겨둔 것:** 반려 스탬프는 8일차부터 표시(기존 게이팅 유지, 엔드리스 제외). 벽 안내문 단속 함정 문구 그대로. 투표·유출 막대 채움은 코드 구동 데이터 div 그대로(장식이 아님).

## Frame-fix4 — mockup parity (2026-12-12, branch afterlife-transit-art-b-frame-fix4, audit ~/workspace/at-frame-fix4-audit.json)
4 gaps, all applied to index.html (CSS/HTML/표시만 — 로직·점수·경제·날짜 게이팅(반려 8일차부터, 엔드리스 제외)·플랫폼 사이클/출발 타이밍·정산 설계 불변; B1/T1/P1만 감사서가 지정한 표시 전용 좁은 예외). 추출 인라인 스크립트 `node --check` 통과, 모든 기존 id·버튼 핸들러 유지, v2 기능(상점·수칙·비밀·기록·엔드리스·도전과제·관객·벽 안내문) 삭제 없이 재표현. 실측 게이트 통과: `node ~/workspace/at-measure.mjs index.html 1920 959` → scrollHeight 1820 → 1067 → 944 → **894** (passengerRendered true). 구간 실측(최종): 상단바 40·호출줄 52·승강장 129·유리 20·책상 틀 560(서류 402·우측 열 560)·도장 레일 67. 벽 안내문 139·장부 192는 감사서 목표(110/170)에는 못 미치나 총합이 959 안에 65px 여유로 들어감 — 장부 4행·벽 안내문 4개 공지 전부 유지한 채 더 줄이려면 행을 숨기거나 테두리를 빼야 해서 여기서 멈춤.
- **D1 책상 1920×959 스크롤 제거:** 상단바 한 줄화(스탯 nowrap·폰트 11.5px·여백 축소, '(정산 시 입금)' 괄호 설명만 좁은 책상에서 CSS로 숨김 — 수당 값·스탯 유지, 820px 이하에서는 다시 표시); 중도 퇴근 버튼 라벨을 '중도 퇴근'으로 줄이고 전체 문구는 title 속성으로 유지; 호출줄 번호판 이미지를 block으로(인라인 기준선 여백 10px 제거); 승강장 카드 여백·ETA 17px·점·버튼 28px 축소 + 지옥행 '악령 유출' 줄을 대기 줄로 합침(유출 막대 유지); 유리 28→20px; 책상 틀 aside 300→340px·간격 6px; 벽 안내문은 2×2 카드 그리드 → 제목+푸터 한 줄(`.wall-head`) + 4개 공지를 제목·본문이 이어지는 쪽지 줄로(줄높이를 11px 본문에 맞춤 — 상속된 15px 스트럿이 줄마다 22.5px를 만들던 원인); 수칙서는 가로 줄무늬(바인더 38×48 + 설명 한 줄 + 번호표 기계 한 줄, 바인더 아트·페이지 넘김 유지); 장부는 최근 4행(로직 캡 그대로) + 집계를 '누적 천국 000 · 환생 000 · 지옥 000 · 반려 000' 한 줄 요약으로; 관객은 긴 안내 문구를 헤더('관객 투표 — 채팅 다수결 참고용', 원문은 title 속성)로 접고 투표 버튼 3개를 한 줄(26px)로, 행선지별 막대를 라벨·막대·수치 한 행으로, 일치율 한 줄로; 스탬프 버튼 여백·아이콘 축소(레일 95→67px). 서류(dossier, 402px)는 손대지 않음.
- **B1 DEST 맵에 반려 없음:** `DEST`에 `return:"반려"` 한 줄 추가(표시 전용). `computeDest`·판정·점수·게이팅 불변 — WRONG_DOCS 승객의 장부/복기 문구가 'undefined' 대신 '반려'로 뜸.
- **T1 타이틀에 낡은 '캠페인 클리어!':** `updateTitle()`에서 진행 중 캠페인(`day 1..14`·`daysCleared<14`)이면 클리어 배지 대신 현재 진행('7일차 / 14일 … · 엔드리스 야근 해금됨' 포함) 표시. 캠페인 상태·`updateBestLine`·엔딩 기록 불변 — 클리어 배지는 14일 전부 클리어했을 때만 뜸.
- **P1 빈 승강장 ETA 00:00 정체:** `renderPlatforms()`에서 승객 0명·ETA 만료(`eta<=0`)면 '대기 중' 표시(표시 전용). 출발 타이밍·자동 출발·정시 출발 점수 불변.
- **의도적으로 남겨둔 것:** 반려 스탬프는 8일차부터 표시(기존 게이팅 유지, 엔드리스 제외). 벽 안내문 함정 문구 그대로. 장부 최근 4행·관객 투표 버튼 3개·막대 3개·일치율·집계 4개 행선지 전부 유지.

## Frame-fix5 — mockup parity (2026-12-12, branch afterlife-transit-art-b-frame-fix5, audit ~/workspace/at-frame-fix5-audit.json)
5 gaps, all applied to index.html (CSS/HTML/표시만 — 로직·점수·경제·날짜 게이팅(반려 8일차부터, 엔드리스 제외)·플랫폼 사이클/출발 타이밍·정산 설계 불변; H1만 표시 구조용 innerHTML 한 줄). 추출 인라인 스크립트 `node --check` 통과, 모든 기존 id·버튼 핸들러 유지, v2 기능(상점·수칙·비밀·기록·엔드리스·도전과제·관객·벽 안내문) 삭제 없이 재표현. 실측 게이트 통과: `node ~/workspace/at-measure.mjs index.html 1920 959` → scrollHeight 894 → **872 (헤드리스 뷰포트 바닥값 — 실제 문서 높이 794, 스탬프 레일 하단 782 + 패딩 12)** (passengerRendered true). 구간 실측(최종): 상단바 36·호출줄 46·승강장 126·유리 18·책상 틀 481(서류 349·우측 열 481)·도장 레일 65. 최악 상태도 직접 실측(프로브 스크립트는 워크플로우 작업 디렉토리): 튜토리얼 힌트 표시 시 문서 높이 **838**, 러시아워 배너 + 단서 1개 펼침(힌트까지 겹친 상태) **869** — 둘 다 959 안에 들어감. 힌트·배너를 숨겨서 맞춘 게 아니라 둘 다 그대로 둔 채 책상을 줄임.
- **D1 책상 여유 확보 + 보이는 스크롤바:** 서류 단서 카드 패딩 10→6px·min-height 해제, 초상 120→110px, 수칙 대조 축소, aside 4종(벽 안내문 139→116·수칙서 85→64·장부 192→172·관객 127→117) 슬림화, 전역 간격·호출줄·승강장·레일 압축 — 책상 틀 560→481. `html{scrollbar-width:auto;scrollbar-color:#F5EBD7 #6B4E35}` + `::-webkit-scrollbar` 12px 나무 트랙/크림 썸(잉크 테두리) 추가 — 넘침을 강제했을 때 스크롤바 폭 15px로 실측 확인됨. 기존 파일에 `overflow:hidden`·`scrollbar-width:none` 규칙은 없었음(보이지 않던 원인은 브라우저 기본 오버레이 동작 쪽 — 이제 명시적 B 팔레트 스크롤바로 고정).
- **W1 벽 안내문 라벨·본문 분리:** 4개 공지 전부 `<div class="cname">…</div> · <div class="cdesc">…</div>` 로 구분자 ' · '를 HTML 텍스트로 삽입 + `.cname{margin-right:2px}` — 렌더링 텍스트 "번호표 · 번호표를 뽑고…" 실측 확인. 4개 공지 + '벽 안내문 · 테이프 자국' 푸터 유지.
- **H1 승강장 헤더 아이콘 자리 + 대비:** `renderPlatforms()`의 h3를 `<img class="faction-ic"><span class="plat-name">이름</span>` 구조로 바꾸고 h3를 flex 행(gap 6px, 아이콘 flex:none 18px)으로 — 아이콘 우단(예: 564)과 이름 좌단(570) 사이 6px 간격 실측, 겹침 없음. 이름은 크림 종이 쪽지(`#F5EBD7` 배경 + 잉크 테두리) 위에 올려 어두운 티켓 보드에서도 대비 확보. 라벨·ETA·전조등·출발 버튼 유지.
- **S1 집중 모드 배지 한 줄화:** 라벨을 "집중 모드 0.3배속"으로 줄이고 전체 문구는 title 툴팁으로 이동, `flex:none;white-space:nowrap;font-size:10.5px` + topbar 간격·스탯 패딩 축소 — 배지 20px 높이가 상단바 36px 안에 상하 8px 여유로 들어가고, 배지 표시 시에도 상단바 폭이 책상 폭(1076px)과 정확히 일치(라운드 3까지는 6px 넘침). 배지 표시·집중 모드 기능 유지.
- **M1 정산 다음 날 버튼 라벨 겹침:** `#screen-result #btn-next-day{white-space:nowrap;line-height:1.35;padding:12px 20px;min-height:56px;background-size:100% 100%}` — "다음 날 출근하기 (11일차 · 목요일)" 라벨이 한 줄(텍스트 박스 220–239, 버튼 202–258)로 프레임 안에 들어감 실측, scrollW=clientW·scrollH=clientH.
- **의도적으로 남겨둔 것:** 반려 스탬프는 8일차부터 표시(기존 게이팅 유지, 엔드리스 제외). 벽 안내문 함정 문구 그대로. 장부 최근 4행·관객 투표 버튼 3개·막대 3개·일치율·집계 4개 행선지 전부 유지. 튜토리얼 힌트와 러시아워 배너는 숨기지 않고 그대로 두고 책상을 줄여 여유를 확보함.

## Frame-fix6 — mockup parity (2026-12-12, branch afterlife-transit-art-b-frame-fix6, audit ~/workspace/at-frame-fix6-audit.json)
6 gaps, all applied to index.html (CSS/HTML/표시만 — 로직·점수·경제·날짜 게이팅(반려 8일차부터, 엔드리스 제외)·플랫폼 사이클/출발 타이밍·정산 설계·클릭 로직 불변; N5만 재현된 원인의 표시 쪽 수정). 추출 인라인 스크립트 `node --check` 통과, 모든 기존 id·버튼 핸들러 유지, v2 기능(상점·수칙·비밀·기록·엔드리스·도전과제·관객·벽 안내문) 삭제 없이 재표현. 실측 게이트 통과: `node ~/workspace/at-measure.mjs index.html 1920 959` → scrollHeight 872(헤드리스 뷰포트 바닥값, fix5와 동일) · passengerRendered true · **실제 문서 높이 826(스탬프 레일 하단 814 + 패딩 12) ≤ 850**. D1/W1/H1/S1 회귀 없음.
- **M1 정산 '다음 날 출근하기' 라벨이 안쪽 프레임 선에 걸림 (fix5 잔존):** 원인이 flex 분배였음 — `.actions button{flex:1 1 auto}`라 버튼 폭이 행 분배로 정해져 패딩만 늘리면 라벨이 프레임에 닿을 수 있는 구조. 수정: `#screen-result #btn-next-day{padding:12px 32px;flex:none;width:max-content;max-width:100%;font-size:13px}` — 버튼을 내용 크기대로 고정해 라벨이 폭에 따라 같이 커지는 구조를 끊음. 최장 라벨 '다음 날 출근하기 (14일차 · 수요일)' 실측: 버튼 267px·라벨 199px·안쪽 선 10/260 지점 → **양쪽 여유 24px/24px (게이트 ≥4px)**. 이웃 버튼(상점 가기·같은 날 다시 근무·처음으로)도 라벨 여유 38px로 유지. 일차·요일 정보 유지, 플라크 아트 축소 없음. 참고: 헤드리스 기준선에서도 여유가 30px로 나왔으나(폰트 렌더링 차이), 내용-너비 고정으로 더 넓은 폰트에서도 여유가 유지되게 함.
- **N1 비활성화 버튼 흐릿 + 가운데 그래픽 겹침:** `.plat button:disabled,.stamps button:disabled,#fortune-box button:disabled{opacity:.85;background-image:none;background-color:#E3D7BC;color:#5A4A3A}` — 배경 모티프(티켓·도장·종이쪽지)를 걷어내고 무채색 종이 채움 + 옅은 잉크로. 전역 `button:disabled{opacity:.45}`는 그대로 두고 해당 버튼만 오버라이드. 실측: 비활성 승강장 '지금 출발' 3개 전부 opacity .85·bgImage none; 도장 4종 강제 비활성 시 동일; 정산 금전운 비활성 '30 쓰기 (+10)'·'60 쓰기 (+20)' 동일. 활성화 버튼(종이쪽지·목재 플라크 배경 유지) 불변. 비활성 표시는 채움·잉크·커서로 유지.
- **N2 정산 검토문 '정답은천국행' 띄어쓰기:** 라이브 정산 DOM 전수 확인 결과 **붙은 렌더링은 재현되지 않음** — 소스(2503행)는 U+0020 공백을 갖고 있고, 렌더링된 textContent/innerText 모두 '정답은 천국행'·'정답은 환생행'을 포함하고 '정답은천국행'·'정답은환생행'은 포함하지 않음(스크린샷 확대 확인도 동일). 정산 화면의 '정답은' 렌더링은 오배정 복기 2건이 전부(장부 로그·단서 hidden 문구도 소스에 공백 있음). 그래서 템플릿 공백은 그대로 두고, 공백이 줄바꿈에 꺾여 사라지지 않도록 `정답은 <b>…</b>` 구절을 `<span style='white-space:nowrap'>`으로 감싸는 표시 hardening만 적용 — 텍스트는 바이트 단위로 동일하게 유지(`&nbsp;`/공백 추가는 단일-공백 게이트를 깨뜨리므로 쓰지 않음).
- **N3 정산 위기 경고 문장 중간 '수호신 파견' 버튼:** 문장을 `<p>[주의] <b>위기 — 아이가 아프다!</b> 역에서 수호신을 보내 지켜줄 수 있다.</p>`로 닫고 버튼+주석을 `<div class='guardian-row'>` 별도 줄로 이동(`#fortune-box .guardian-row{margin:8px 0 2px}`). 버튼 id·class·라벨·핸들러(`renderFortuneBox`의 `btn-guardian` onclick → `applyGuardian`) 불변. 클릭 실증: 수당 190 상태에서 클릭 → guardianPaid true·금전운 20→40. (수당 0 상태 클릭은 `applyGuardian`의 지불 능력 가드(`allowance<cost` 시 반환)대로 미적용 — 기존 로직, 변경 없음.)
- **N4 정산 손글씨 메모 상단 붙음:** `.hand-review{padding:16px 12px 10px;line-height:1.55}` — 윗 패딩 10→16px. 첫 줄 상단 간격 실측 16px → **23px**. 메모 문구·폰트·박스 폭 불변.
- **N5 러시아워 전환 중 도장 클릭 1회 미등록 — 재현됨, 원인 수정:** 재현 5/5 — 배너가 나타나는 순간(`display:none`→`block`) 책상 전체가 32px 밀려, mousedown 때 도장 버튼 중심에 있던 지점이 mouseup 때는 `div.stamp-rail`이 됨. 브라우저 클릭 규칙(press/release 타겟의 최근접 공통 조상)에 따라 클릭이 레일로 가서 `assign()`이 실행되지 않음. 배너 없이 누른 대조군은 버튼에 정상 전달. 도장 버튼은 정적 노드(onclick 1회 배선)라 노드 교체·오버레이·pointer-events 문제는 아님. 수정: `#rush-banner{display:block;visibility:hidden}` + `#rush-banner.on{visibility:visible}` — 배너 자리를 항상 예약해 표시/숨김이 레이아웃을 밀지 않음. 클릭 로직은 손대지 않음. 수정 후 재현 시도 5/5 전부 도장 버튼에 전달(이동 0px). D1 비용: 기본 실제 높이 794→826(≤850, 24px 여유) — 최악 상태(배너 표시 상태)는 기존과 동일.
- **의도적으로 남겨둔 것:** 반려 스탬프는 8일차부터 표시(기존 게이팅 유지, 엔드리스 제외). 벽 안내문 함정 문구 그대로. D1/W1/H1/S1은 손대지 않고 게이트만 재확인. N2는 붙은 렌더링이 없어 템플릿 공백을 바꾸지 않고 nowrap hardening만 적용.

## Frame-fix7 — mockup parity (2026-12-12, branch afterlife-transit-art-b-frame-fix7, audit ~/workspace/at-frame-fix7-audit.json)
3 gaps, all applied (CSS/표시 문구/SVG 속성 1개만 — 로직·점수·경제·날짜 게이팅(반려 8일차부터, 엔드리스 제외)·플랫폼 사이클/출발 타이밍·정산 설계 불변). 추출 인라인 스크립트 `node --check` 통과, 모든 기존 id·버튼 핸들러 유지, v2 기능 삭제 없음. 실측 게이트 통과: `node ~/workspace/at-measure.mjs index.html 1920 959` → scrollHeight 872(헤드리스 뷰포트 바닥값, fix6와 동일) · passengerRendered true · **실제 문서 높이 826(스탬프 레일 하단 814 + 패딩 12) ≤ 850**. D1/N1/N3/N5/W1/H1/S1 회귀 없음(구간 높이 fix6와 동일).
- **M1 정산 '다음 날 출근하기' 라벨이 플라크 안쪽 프레임 선에 닿음 (fix6 잔존, 근본 원인 확정):** `assets/btn-wood-plaque-primary.svg`에 `preserveAspectRatio` 속성이 없어 기본값 `xMidYMid meet`로 동작 — `background-size:100% 100%`를 줘도 viewBox를 균일 스케일해 contain처럼 렌더링되던 것이 원인(fix5의 스트레치 가정과 fix6의 24px 공식 측정이 둘 다 이 때문에 틀림). 수정: 루트 `<svg>`에 `preserveAspectRatio="none"` 속성 1개만 추가, 나머지 SVG 바이트 동일. **렌더링 픽셀 게이트 실측**(1920×959 헤드리스, 최장 라벨 '다음 날 출근하기 (14일차 · 수요일)', 버튼 267×56): 안쪽 프레임 선 열 x607–608 / x850–851, 라벨 잉크 열 x631–827 → **양쪽 여유 23px/23px (게이트 ≥8px)**. contain 사용처는 변화 없음 실측: 타이틀 포스터 출근하기(260×64, background-size contain, 플라크 원형 못 그대로)와 수칙 화면 돌아가기(.primary, contain, 플라크 중앙 균일 스케일 그대로) 스크린샷 확인. 황동 못은 #btn-next-day에서만 가벼운 타원(황동 코어 5×4px)이 되나 깨져 읽히지 않아 폴백(정산 버튼 높이 64px)은 쓰지 않음. 일차·요일 정보 유지.
- **N4b 손글씨 메모 괘선이 글자 가운데를 가로지름:** 타일 `tex-ruled-paper.svg`는 서류·장부와 공유라 수정하지 않고 `.hand-review`만 조정 — `line-height:28px`(괘선 간격과 정확히 동일, 기존 1.55×19=29.45px의 줄당 1.45px 드리프트 제거) + `background-position:0 11px`로 첫 베이스라인을 괘선에 정렬. 3배 확대 스크린샷 픽셀 실측(2줄 메모): 괘선 중심 y350.5/378.5, 글자 하단 y351/379 — **두 줄 모두 괘선이 글자 아래 베이스라인에 앉음**, 글자 가운데를 가로지르지 않음. N4 윗 여백(padding-top 16px) 유지, 메모 문구·폰트·박스 폭 불변.
- **G1 오배정 복기 조사 오류 '지옥행로 보냈으나':** 표시 문구만 수정 — 행선지 마지막 음절의 받침 유무로 으로/로 선택(천국행으로/환생행으로/지옥행으로/반려로, 4종 전부 렌더링 확인, '행로 보냈으나' 잔존 0건). fix6의 nowrap span과 '정답은 ' 단일 공백은 바이트 동일하게 유지. 판정·점수·경제 불변.
- **의도적으로 남겨둔 것:** 반려 스탬프는 8일차부터 표시(기존 게이팅 유지, 엔드리스 제외). 벽 안내문 함정 문구 그대로. 소리 토글·랭킹 잘림 보고는 픽셀 실측으로 오보 정정돼 손대지 않음.

## Frame-fix8 — mockup parity (2026-12-12, branch afterlife-transit-art-b-frame-fix8, audit ~/workspace/at-frame-fix8-audit.json)
7 gaps, all applied (CSS/표시 문구/SVG 속성 2개만 — 로직·점수·경제·날짜 게이팅(반려 8일차부터, 엔드리스 제외)·플랫폼 사이클/출발 타이밍·정산 설계 불변; P5만 감사서가 지정한 사유 문구 생성 예외). 모든 기존 id·버튼 핸들러 유지, v2 기능 삭제 없음. 실측 게이트 통과: `node ~/workspace/at-measure.mjs index.html 1920 959` → scrollHeight 872(헤드리스 뷰포트 바닥값) · passengerRendered true · **실제 문서 높이 821(스탬프 레일 하단 809 + 패딩 12) ≤ 850**. 전 사용처 스크린샷을 직접 읽고 픽셀 스캔으로 검증(1920×959).
- **P1 승객 성명 불가시 (근본 원인: 크림-온-크림):** body 크림색 + `#desk` 크림색(ID 규칙이 `.card` 잉크 규칙을 이김)이 크림 종이 카드 `.passenger`까지 상속되고 `.pname`에 색 규칙이 없어 성명이 처음부터 크림색 글자(rgb 245,235,215)로 렌더링됨 — DOM 텍스트 존재를 가시성으로 착각해 여러 라운드를 통과. 수정: `.passenger{color:#3A3340}` + `.passenger .pname{color:#3A3340}`로 서식 안에서 상속을 끊고, 어두운 나무 책상 위 인용구는 `#desk #p-quote{color:#F5EBD7}`(특이도: `#desk .small`을 이겨야 함). 표식 칩은 flex+gap으로 겹침 제거, 칩 배경을 찢긴 쪽지 SVG(가운데 가로선이 글자를 가로지름)에서 종이 섬유로 교체. 픽셀 실측: 성명 사각형 잉크 어두운 픽셀 438개(기준선은 정적 크롬뿐), 인용구 크림 픽셀 242개, 크롭 직접 확인 — 성명·표식·덕행·인용구 전부 렌더링.
- **P2 보조 버튼 태그 그래픽이 라벨을 가로지름 (M1과 같은 근본 원인):** `btn-paper-tag.svg`·`btn-paper-tag-small.svg` 루트에 `preserveAspectRatio="none"` 속성 1개씩 추가, 나머지 바이트 동일 — `background-size:100% 100%`가 실제로 태그를 버튼 크기로 늘림. 넓은 보조 버튼은 내용 너비로 캡(`.actions .ghost/.danger` max-content, 밀수/뇌물은 max-content + 왼쪽 패딩 80px로 태그 구멍이 첫 글자를 비켜감), 작은 태그 사용처(음소거·타이틀 보조·힌트 닫기·관객 투표)는 왼쪽 패딩을 넓혀 구멍이 라벨 아래로 들어가지 않게 함. 전 사용처(타이틀 보조 행·상점·브리핑·정산 보조·관객 투표·음소거·첫 힌트·밀수/뇌물) 스크린샷 확인 — 태그가 버튼을 채우고 라벨이 안에 들어감. `#btn-mute`는 뷰포트 안(left 10, top 8, 81×40)으로 잘림 없음 실측.
- **P3 `.primary` 플라크가 넓은 바에서 작게 뜸 / 수호신 라벨이 프레임 밖으로:** `#btn-next-day` 패턴을 `.actions .primary`에 적용 — 내용 너비(min 240px) + 좌우 패딩 40px + `background-size:100% 100%`, 가운데 정렬. 수호신 파견·금전운 버튼도 같은 패턴(min 248px). 픽셀 실측 라벨 잉크-안쪽 프레임 여유: 돌아가기 85/13px, 근무 시작 83/13px, 수호신 파견 50/13px, 정산 다음 날(M1 회귀) 23/13px — 전부 ≥8px. 타이틀 포스터 출근하기(contain)는 불변.
- **P4 도장 서브라벨이 윤곽 하단에 걸림:** CSS만 — 도장 아이콘 24→19px, 버튼 line-height 1.12, 서브라벨 inline-block + margin-top 2px. 레일 높이 불변(48px 버튼). 실측 서브라벨 하단 여백 버튼 기준 7px, 도장 윤곽 하단(~849)보다 위(845)에서 끝남, 스크린샷 확인.
- **P5 오배정 복기 사유가 정답과 모순 (표시 문구만):** `explainDest` 사유 생성만 수정 — 전생 대공덕 감형이 행선지를 정하면 중죄 라인이 "원칙은 지옥행이나 전생 대공덕(업 +N)으로 환생행으로 감형"이라 말하고, 서류계/단속령/전생 업 강등·타인 서류 반려 우선·중죄 우선도 "최종 판정: …" 한 줄로 명시. 전체를 아는 호출(복기 `opts.all`, karmaOpts 없는 호출)에서만 붙여 수칙 대조에 숨은 전생·정답을 흘리지 않음(미확인 전생에서는 감형 문구 없음 실측). `computeDest` 판정·점수·경제·G1 조사 템플릿 불변. 감형/서류 강등/업 강등/단속 강등/반려 우선/중죄 우선 6케이스 사유-정답 일치 확인.
- **P6 진영 바가 깨진 진행바로 읽힘:** 표시만 — 트랙 max-width 420px 캡, 양끝 `-100`/`+100` 라벨, 중앙 눈금 2px, 값 위치 마커(3px) 추가. 채움 left/width 계산과 값·색 불변(+6 → left 50% width 3%, -42 → left 29% width 21% 실측). 타이틀(사진 위)에서도 라벨이 읽히게 색은 inherit.
- **P7 메모 붉은 여백선이 손글씨를 가로지름 + 물결 테두리:** 공유 타일 `tex-ruled-paper.svg`는 수정하지 않고 `.hand-review`만 — 첫 붉은선(x=28)은 글자 열 왼쪽 여백에 남기고 반복 붉은선 열(x=308/588)만 8px 크림 스트립 레이어로 덮음(타일을 가로로 늘리는 방식은 SVG meet 가운데 정렬 때문에 실패함을 실측으로 확인). `background-clip:padding-box` + 회전 제거로 테두리 정리. N4b 유지 실측: 괘선 행 y304-305/332-333이 두 줄 모두 글자 하단(306/334) 아래 베이스라인에 앉고 글자 가운데를 가로지르지 않음, 붉은 열은 x618-619(글자 시작 639의 왼쪽 여백)만 남음.
- **의도적으로 남겨둔 것:** 반려 스탬프는 8일차부터 표시(기존 게이팅 유지, 엔드리스 제외). 도장 그래픽은 넓은 버튼 가운데 contain 그대로(P4는 서브라벨만). 벽 안내문 함정 문구 그대로.

## Frame-fix9 — mockup parity (2026-12-12, branch afterlife-transit-art-b-frame-fix9, audit ~/workspace/at-frame-fix9-audit.json)
6 gaps Q1-Q6, CSS + plaque SVG seam only — no JS logic, verdict, score, economy, gating, or timing changes; all ids/handlers and v2 features kept. Verified from 1920x959 screenshots read directly (title day-14 seeded, briefing, desk hint/offer states, settlement, ending promotion, how). `node ~/workspace/at-measure.mjs index.html 1920 959` → passengerRendered true, base true height 843 (stamp-rail bottom 831 + 12) ≤ 850.
- **Q1 근무 시작 wide bar:** removed fix8 `.actions .primary` min-width 240px (and guardian 248px) — plaques size to label + padding. 근무 시작 240→128px (ink 52, gate ≤ ink+110), 돌아가기 125px, 엔딩 보기 128px, 수호신 파견 248→205px; long 다음 날 출근하기 (14일차 · 일요일) unchanged 254px with frame clearance. Poster 출근하기 untouched.
- **Q2 노자돈 받기 clipped:** smuggle/bribe now sit side by side in one row under the stamp rail (float left/right; single offer centered via `:has([hidden])`), and the offer state compresses desk chrome (call-strip, platforms, aside cards, stamp buttons 66→54px; offer+hint worst state compresses one step more). Measured day-14: bribe only bottom 924, both offers 924, both+hint 945, scrollHeight 959 in all — buttons fully visible/clickable; hidden state unchanged (no desk shift, N5).
- **Q3 hint bar over 유리 칸막이 label + 001 plate:** glass partition 18→22px to fit the label slip (line-height 1.25), hint bar margin-top 6px — label fully clear of the hint. Call-strip board number 18→14px at left 72.5% so 001 sits inside the right paper slip instead of straddling the wood.
- **Q4 title 소리 켬 over top line + lower-left overlap:** poster kicker indented 92px clear of the fixed mute button (kicker left 164 vs mute right 91, top line fully visible); poster secondary row left-aligned with the rest of the poster; campaign line line-height 1.55 + faction-bars margin so 14일차/보유 수당 text and bars do not overlap. P2 tag fill unchanged.
- **Q5 ending panel right-shoved + blank receipt:** ending flex centered both axes, receipt width min(92vw,460px) content height (was full-height stretch) — measured left/right margins 730/730, receipt 460x834; receipt-edge zigzag capped to a 22px strip (object-fit cover, bottom) instead of an 88px blank box. No text/stat changes; faction bars unchanged.
- **Q6 wood seam through plaque glyphs:** `btn-wood-plaque-primary.svg` seam elements only — horizontal grain lines moved from y22/32/42 to y16/48 (above/below the label line) and the vertical plank seams removed; rest of the SVG byte-identical. Settlement (수호신 파견/엔딩 보기/다음 날), briefing 근무 시작, rules 돌아가기, and title poster plaques screenshot-verified seam-free through glyphs.
