# Hà Nội — Ngàn năm, một hành trình

Design system for a cinematic Vietnamese heritage landing page. Vietnamese first, English secondary.

## Thesis

A travel-magazine photo essay about Hanoi that happens to scroll. Paper and printed ink, not screens and glass. The page should read as something a heritage publisher art-directed, not as something a generator assembled.

## Colour

| Token | Hex | Role |
|---|---|---|
| `--paper` | `#EDE5D5` | Giấy dó. Page ground, most surfaces. |
| `--vermilion` | `#9D2928` | Đỏ son. Accent only: active state, rules under headings, one seal per scene. Never a large fill. |
| `--pine` | `#203D32` | Xanh cổ. Dark scenes: culture, invitation. Depth, not decoration. |
| `--ink` | `#26241F` | Mực đen. Body and heading text on paper. |
| `--brass` | `#B49559` | Vàng đồng. Hairlines, numerals, captions on dark. |

Derived: `--ink-soft` `#5B564A`, `--paper-warm` `#E4DAC6` (paper in shadow), `--pine-deep` `#16291F`.

## Type

- Display: **Playfair Display** — 400/500, tight leading (0.92–1.0), negative tracking on large sizes. Vietnamese diacritics must be verified: `Hà Nội`, `phố cổ`, `Văn Miếu`, `Hương vị`, `Bún chả`, `Nơi thời gian ở lại`.
- Text: **Be Vietnam Pro** — 400/500/600. Built for Vietnamese, so tone marks sit correctly.
- Scale (desktop): display 1 `clamp(4rem, 11vw, 11rem)`, display 2 `clamp(2.6rem, 6vw, 5.4rem)`, h3 `clamp(1.5rem, 2.4vw, 2rem)`, body `1.0625rem/1.7`, label `0.6875rem/1` uppercase +0.18em.

## Layout

- Asymmetric editorial grid: 12 columns, content anchored left or right per scene, never centred by default.
- Squared corners everywhere. No rounded cards, no glass, no drop shadows, no gradient text.
- 1px brass or ink hairlines as the only ornament. Occasional hairline rule that spans the viewport.
- Paper grain: an SVG/CSS fibre noise layer at 3–5% over flat areas, and a subtle vignette on photographic scenes.
- Vietnamese chapter numerals (`Một`, `Hai`, `Ba`…) as margin index, not decorative `01 / 07` counters.

## Motion

- Lenis smooth scroll; GSAP + ScrollTrigger for everything else.
- One device family per scene, never repeated back to back: masked reveal, sticky parallax, horizontal pan, layered clip-path stack, SVG path draw, hover-expand gallery, cinematic crossfade.
- Only `transform`, `opacity`, `clip-path`. No `transition: all`.
- Full `prefers-reduced-motion` path: all scenes resolve to their finished state.

## Scenes

1. Hero — full-bleed video, masked typographic reveal, scroll zoom-in handoff.
2. Heritage — sticky image + parallax + editorial text columns.
3. Taste — horizontal scroll gallery (phở, bún chả, cà phê trứng).
4. Culture — layered photography, sticky stack with clip-path (làng hương, gốm, lụa).
5. Journey — interactive map, SVG path drawn by scroll progress, timeline of stops.
6. Experiences — large gallery with hover-expand tour details.
7. Invitation — sunset crossfade, booking CTA.

## Bilingual

VI is the default and the authored voice. EN is a true translation of the same content, toggled in the header, persisted in `localStorage`, reflected in `<html lang>`.
