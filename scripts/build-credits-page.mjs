// Publishes CREDITS.md as a page of the site. CC BY / BY-SA assets require the
// attribution to be reachable from the page that uses them, not just in the repo.
import { readFile, readdir, writeFile } from 'node:fs/promises';

const MAP = JSON.parse(await readFile('scripts/asset-map.json', 'utf8'));
const used = new Set(Object.keys(MAP.stills));

const TITLES = {
  heritage: ['Di sản', 'Heritage'],
  food: ['Ẩm thực', 'Food'],
  craft: ['Làng nghề', 'Craft villages'],
  journey: ['Hành trình', 'Journey'],
};

const groups = [];
for (const name of (await readdir('research')).filter((n) => n.endsWith('.json')).sort()) {
  const topic = name.replace('.json', '');
  const raw = JSON.parse(await readFile(`research/${name}`, 'utf8'));
  const items = (Array.isArray(raw) ? raw : raw.stills || []).filter((i) => used.has(i.slug) && i.license);
  if (items.length) groups.push({ topic, items });
}

const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const rows = groups
  .map(({ topic, items }) => {
    const [vi, en] = TITLES[topic] || [topic, topic];
    const list = items
      .map((i) => {
        const files = (MAP.stills[i.slug] || []).map((o) => o.file).join(', ');
        const lic = i.license_url
          ? `<a href="${esc(i.license_url)}" rel="noopener">${esc(i.license)}</a>`
          : esc(i.license);
        const src = i.source_page ? ` · <a href="${esc(i.source_page)}" rel="noopener">nguồn / source</a>` : '';
        return `<li><span class="subj">${esc(i.subject)}</span><span class="meta">${esc(i.author || 'unknown')} · ${lic}${src} <code>${esc(files)}</code></span></li>`;
      })
      .join('\n');
    return `<section><h2>${esc(vi)} <em>/ ${esc(en)}</em></h2><ul>${list}</ul></section>`;
  })
  .join('\n');

const hero = MAP.videos?.[0];
const heroCredit = hero
  ? `<section><h2>Phim / Motion</h2><ul><li><span class="subj">Hanoi Train Street, hero clip</span><span class="meta">Pexels License · <a href="https://www.pexels.com/license/" rel="noopener">pexels.com/license</a></span></li></ul></section>`
  : '';

const html = `<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Ghi công ảnh — Hà Nội</title>
<meta name="robots" content="noindex" />
<link rel="icon" href="favicon.svg" type="image/svg+xml" />
<style>
  :root { --paper:#ede5d5; --ink:#26241f; --soft:#5b564a; --brass:#b49559; }
  * { box-sizing: border-box; }
  body { margin:0; background:var(--paper); color:var(--ink);
    font-family:'Be Vietnam Pro',system-ui,sans-serif; line-height:1.7; }
  main { max-width: 62rem; margin: 0 auto; padding: clamp(2.5rem,8vh,6rem) clamp(1.25rem,4vw,3rem); }
  h1 { font-family:'Playfair Display',Georgia,serif; font-weight:400; font-size: clamp(2rem,5vw,3.2rem);
    line-height:1.02; letter-spacing:-0.02em; margin:0 0 0.5rem; }
  h2 { font-family:'Playfair Display',Georgia,serif; font-weight:400; font-size:1.35rem; margin:2.5rem 0 1rem;
    padding-top:1rem; border-top:1px solid rgba(38,36,31,.18); }
  h2 em { font-style:normal; color:var(--soft); font-size:.8em; letter-spacing:.02em; }
  p.lede { color:var(--soft); max-width:52ch; margin-bottom:2rem; }
  ul { list-style:none; margin:0; padding:0; display:grid; gap:1.1rem; }
  li { display:grid; gap:.15rem; }
  .subj { font-size:.98rem; }
  .meta { font-size:.78rem; color:var(--soft); letter-spacing:.01em; }
  code { font-size:.72rem; color:var(--brass); background:rgba(180,149,89,.12); padding:.05rem .3rem; }
  a { color:var(--ink); text-underline-offset:2px; text-decoration-color: rgba(157,41,40,.5); }
  a:hover { color:#9d2928; }
  .back { display:inline-block; margin-bottom:2.5rem; font-size:.72rem; letter-spacing:.14em;
    text-transform:uppercase; text-decoration:none; border-bottom:1px solid currentColor; padding-bottom:.25rem; }
</style>
</head>
<body>
<main>
  <a class="back" href="./">← Hà Nội</a>
  <h1>Ghi công ảnh</h1>
  <p class="lede">Mọi hình ảnh và phim trên trang thuộc về các tác giả dưới đây. Tệp đã được cắt và chỉnh màu cho bố cục; không có nội dung nào bị sửa.<br />
  Every photograph and clip belongs to the authors credited below. Files were cropped and graded for layout only.</p>
  ${rows}
  ${heroCredit}
</main>
</body>
</html>
`;

await writeFile('public/credits.html', html);
console.log(`credits.html: ${groups.reduce((a, g) => a + g.items.length, 0)} credited assets`);
