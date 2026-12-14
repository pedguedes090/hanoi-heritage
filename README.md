# Hà Nội — Ngàn năm, một hành trình

**Live:** https://pedguedes090.github.io/hanoi-heritage/

A cinematic Vietnamese heritage landing page for Hanoi: paper, ink and film, in seven scroll chapters. Vietnamese first, English one click away.

## Run

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # -> dist/
npm run preview    # serve the build on :4173
```

## What is here

```
index.html                 all seven chapters, both languages inline (data-vi / data-en)
src/styles/main.css        design tokens + every scene
src/styles/fonts.css       generated, self-hosted woff2 with the vietnamese subset
src/motion.js              GSAP + ScrollTrigger + Lenis, one device per chapter
src/i18n.js                VI/EN switch, persisted, sets <html lang>
public/assets/             23 crops + hero.mp4/webm (built, not hand-saved)
public/assets/raw/         the original downloads, kept as source
public/fonts/              Playfair Display + Be Vietnam Pro, latin + vietnamese
research/*.json            verified asset manifests: author, licence, source page, why
CREDITS.md                 generated from those manifests
docs/DESIGN.md             the art direction the build follows
scripts/                   font fetch, asset pipeline, hero encode, QA harnesses
lab/                       the screenshots each QA run produced
```

## Asset pipeline

Nothing in `public/assets` is hand-edited. `scripts/asset-map.json` maps a researched slug to
the exact crops the page consumes; `scripts/build-assets.mjs` cuts them with ffmpeg and applies
**one shared film grade** so photographs from four different authors read as one shoot. It also
regenerates `CREDITS.md`, so attribution cannot drift from what is on the page.

```bash
node scripts/fetch-fonts.mjs     # re-download the font subsets
node scripts/build-assets.mjs    # crops + grade + CREDITS.md
node scripts/encode-hero.mjs     # hero.mp4 / hero.webm / poster frame
```

## Verifying it

```bash
node scripts/shoot.mjs http://localhost:5173/ lab/shots 1440 900
node scripts/shoot.mjs http://localhost:5173/ lab/mobile 390 844
node scripts/qa-i18n.mjs         # language switch, persistence, reduced motion
node scripts/check-video.mjs     # proves the hero film actually plays
```

The harness walks every chapter at several scroll positions, and reports dead scroll, images that
never painted, console errors and failed requests. Read the PNGs: a green run proves a clip
advances, not that the composition is good.

## Known limits

- Headless Chrome is not a phone: iOS Low Power Mode can refuse the muted autoplay, which is why the
  hero falls back to a poster still under `prefers-reduced-motion` and on narrow viewports.
- Tour prices and the booking form are illustrative. The form validates and answers honestly in the
  page, but there is no server behind it.
- Scene 03 stays a pinned horizontal pan on desktop and becomes a native swipe rail under 900px,
  because pinning fights touch scrolling.
