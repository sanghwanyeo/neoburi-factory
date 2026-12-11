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
