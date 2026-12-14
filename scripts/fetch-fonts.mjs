// Downloads the Google Fonts woff2 subsets we need and rewrites them to local paths.
// Vietnamese glyph coverage depends on these files, so they are self-hosted rather than CDN-loaded.
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const OUT = 'public/fonts';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36';

const FAMILIES = [
  { css: 'Playfair+Display:ital,wght@0,400;0,500;0,600;1,400;1,500', slug: 'playfair' },
  { css: 'Be+Vietnam+Pro:wght@300;400;500;600;700', slug: 'bevietnam' },
];

const wanted = new Set(['vietnamese', 'latin']);

await mkdir(OUT, { recursive: true });
const blocks = [];

for (const fam of FAMILIES) {
  const url = `https://fonts.googleapis.com/css2?family=${fam.css}&display=swap`;
  const css = await (await fetch(url, { headers: { 'User-Agent': UA } })).text();

  // Split on @font-face, keep the comment that names the subset that precedes each one.
  const parts = css.split('/*').slice(1);
  for (const part of parts) {
    const subset = part.slice(0, part.indexOf('*/')).trim();
    if (!wanted.has(subset)) continue;
    const face = part.slice(part.indexOf('@font-face'));
    if (!face) continue;
    const style = /font-style:\s*(\w+)/.exec(face)?.[1] ?? 'normal';
    const weight = /font-weight:\s*(\d+)/.exec(face)?.[1] ?? '400';
    const src = /url\((https:[^)]+\.woff2)\)/.exec(face)?.[1];
    const range = /unicode-range:\s*([^;]+);/.exec(face)?.[1];
    if (!src) continue;

    const name = `${fam.slug}-${weight}${style === 'italic' ? 'i' : ''}-${subset}.woff2`;
    const buf = Buffer.from(await (await fetch(src, { headers: { 'User-Agent': UA } })).arrayBuffer());
    await writeFile(join(OUT, name), buf);
    blocks.push({ family: fam.slug, style, weight, name, range, bytes: buf.length });
  }
}

const familyName = { playfair: 'Playfair Display', bevietnam: 'Be Vietnam Pro' };
const css = blocks
  .map(
    (b) => `@font-face {
  font-family: '${familyName[b.family]}';
  font-style: ${b.style};
  font-weight: ${b.weight};
  font-display: swap;
  src: url('/fonts/${b.name}') format('woff2');
  unicode-range: ${b.range};
}`
  )
  .join('\n\n');

await writeFile(join('src', 'styles', 'fonts.css'), css + '\n');
console.log(`wrote ${blocks.length} faces, ${(blocks.reduce((a, b) => a + b.bytes, 0) / 1024).toFixed(0)} KB`);
console.log(blocks.map((b) => `${b.name} ${(b.bytes / 1024).toFixed(0)}KB`).join('\n'));
