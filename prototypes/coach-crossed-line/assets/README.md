# coach-crossed-line art assets (2026-12-12)

Generated with built-in image generation (Nano Banana quota 0% until 2026-12-13 10:07 KST),
using spec images i.0/i.5/i.6 as style reference. 4 sheets sliced/post-processed with PIL:
cream-background removal (transparent WebP) for portraits/props, gutter crop for backgrounds,
resize + WebP compression. Total 30 files, ~912KB. Wired into index.html 2026-12-12 (art layer CSS + portrait/token/prop imgs);
tex-corkboard-frame.webp is the only unused asset (frame distorts when stretched; .board uses tex-cork.webp).

## Portraits (transparent, ~384px, single smiling expression each)
- portrait-coach.webp — bucket hat, teal tracksuit 3 stripes, whistle
- portrait-p1.webp — GK, yellow jersey, gloves
- portrait-p2.webp — orange headband, thumbs up
- portrait-p3.webp — round glasses, curly hair
- portrait-p4.webp — bald
- portrait-p5.webp — beard
- portrait-p6.webp — red cap backwards, wink
- portrait-p7.webp — dongsik, towel around neck, waving
- portrait-rival-coach.webp — gray hair, yellow headband, orange vest
- portrait-rival-captain.webp — orange vest, C armband
Note: no wow/angry expression variants; keep expression handling in code (overlay/shake) or reuse.

## Backgrounds (1088x532, ~2.04:1 — use background-size:cover in 1280x720 frame)
- bg-main.webp — pitch, apartments, hill + tower, fence, bench, goal
- bg-office.webp — coach office, empty corkboard, trophy/ball shelf, window to pitch
- bg-gukbap.webp — soup restaurant interior, steaming bowls, blank green banner
- bg-sideline.webp — sideline benches + fence + pitch (negotiation backdrop)

## Textures
- tex-corkboard-frame.webp (768x512) — cork board with wood frame + pins (stretch distorts frame)
- tex-cork.webp (640x400) — plain cork, safe to stretch/tile
- tex-paper.webp (640x427) — cream paper card
- tex-grass.webp (768x512) — striped pitch grass, top-down
- tex-wood.webp (768x512) — wood planks

## Props (transparent, ~320px)
prop-ball, prop-whistle, prop-trophy, prop-gukbap (soup bowl), prop-clipboard (tactic board),
prop-vest (orange bib), prop-cards (yellow+red), prop-bench (low table + bottle/towel),
prop-hand-scissors, prop-hand-paper, prop-goal.
MISSING: prop-hand-rock — generated hand was a pinky-up gesture, not a fist; excluded on purpose.
Regenerate or keep the SVG rock hand until replaced.

## Added 2026-12-12 (repair round)
- portrait-rival-player.webp — rival field player, orange vest (match tokens)
- portrait-rival-gk.webp — rival GK, purple jersey + gloves (match token)
- portrait-referee.webp — referee, black shirt, whistle + yellow card (match token)
- prop-hand-rock.webp — rock fist (replaces SVG placeholder in handSvg)
Generated as one 2x2 sheet with built-in image generation using portrait-rival-captain /
prop-hand-paper as style reference; cream background removed (border flood-fill), 384px WebP.

Delivery note (2026-12-12): push-files is UTF-8 only, so the WebP files are embedded
into index.html as data URIs (CSS vars for backgrounds/textures, inline for portraits/props).
This README is the asset inventory; regenerate/re-embed from the source sheets if art changes.

## Fix 2026-12-12 (vertical pitch + menu icons)
- Office menu icons (prop-clipboard/trophy/vest/goal/whistle/cards) were referenced as
  relative `assets/*.webp` paths and rendered broken; all six are now embedded via
  `PROP_SRC` data URIs in index.html (clipboard/goal newly embedded, the other four
  deduped from inline copies). No `src="assets/..."` references remain.
