# Afterlife Transit — Direction B art resources (apply-agent notes)

Branch: `afterlife-transit-art-b`, worktree `~/workspace/neoburi-factory-at-art-b`.
Base: main `3266666`. index.html NOT edited in this step.

## Backgrounds (from approved mockup artifact `jeoseungyi-yagan-minweonsil-ateu-sian`, exported and extracted)
- `title-office.webp` / `ending-office.webp` — originals 2048×1152 WebP (565,500 / 500,880 bytes, manifest match). Note: manifest §07 said PNG 1920×1080; the real files are WebP 2048×1152.
- **Shipping form (user-approved 2026-12-11): embedded, not separate files.** The GitHub connector's push-files accepts UTF-8 text only and cannot push binaries, so the two backgrounds are embedded in index.html as 1280×720 JPEG q80 data URIs (title 181,361 B, ending 174,234 B; base64 241,816 + 232,312 chars). Same approach as the v2 backgrounds. Originals are backed up at `~/workspace/at-b-bg-originals/` (both WebPs + both 1280 JPEGs). If a file-form upload route is found later, the backgrounds can go back to `url(./assets/*.webp)` references. index.html is 649,283 bytes with the embeds (the old defective JPEG embeds were removed by the apply step, so the file barely grew vs the old 642,996).
- Desk and settlement screens have NO background image files — do not invent any.
  Desk = CSS gradient desk + paper panels; settlement = one paper settlement form.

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
