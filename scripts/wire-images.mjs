// Wraps every page image in <picture> with a WebP srcset sized to how it is laid out,
// so a phone stops downloading desktop crops. Re-runnable: it only touches plain <img>.
import { readFile, writeFile, readdir } from 'node:fs/promises';

const SIZES = [
  [/^heritage-/, '(min-width: 1100px) 46vw, 100vw'],
  [/^dish-/, '(min-width: 760px) 22vw, 80vw'],
  [/^craft-/, '(min-width: 1100px) 55vw, 100vw'],
  [/^journey-/, '(min-width: 1100px) 48vw, 100vw'],
  [/^tour-/, '(min-width: 760px) 25vw, 100vw'],
  [/^sunset$/, '100vw'],
  [/^hero-poster$/, '100vw'],
];

const files = await readdir('public/assets');
const variants = new Map(); // base -> [{ w, file }]
for (const f of files) {
  const m = /^(.+)-(\d+)\.webp$/.exec(f);
  if (!m) continue;
  const list = variants.get(m[1]) || [];
  list.push({ w: Number(m[2]), file: f });
  variants.set(m[1], list);
}
for (const list of variants.values()) list.sort((a, b) => a.w - b.w);

const sizesFor = (base) => SIZES.find(([re]) => re.test(base))?.[1] || '100vw';

let html = await readFile('index.html', 'utf8');
const IMG = /<img\b[^>]*\bsrc="\/assets\/([A-Za-z0-9._-]+)\.jpg"[^>]*\/?>/g;

let changed = 0;
html = html.replace(IMG, (tag, base) => {
  if (/\bsrcset=/.test(tag)) return tag;
  const list = variants.get(base);
  if (!list || list.length < 2) return tag;
  const srcset = list.map((v) => `/assets/${v.file} ${v.w}w`).join(', ');
  changed += 1;
  return `<picture>\n            <source type="image/webp" srcset="${srcset}" sizes="${sizesFor(base)}" />\n            ${tag}\n          </picture>`;
});

// the hero picture was written by hand: give it the same treatment
const heroOld = /<source type="image\/webp" srcset="\/assets\/hero-poster\.webp" \/>/;
const heroList = variants.get('hero-poster');
if (heroList?.length && heroOld.test(html)) {
  html = html.replace(
    heroOld,
    `<source type="image/webp" srcset="${heroList.map((v) => `/assets/${v.file} ${v.w}w`).join(', ')}" sizes="100vw" />`
  );
  changed += 1;
}

await writeFile('index.html', html);
console.log(`wired ${changed} images to ${[...new Set([...variants.values()].flat().map((v) => v.w))].sort().join('/')}px WebP`);
