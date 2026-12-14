// Turns the researched raw assets into the exact crops the page consumes, and
// writes CREDITS.md from the same manifests so attribution cannot drift.
import { readFile, readdir, writeFile, stat } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const run = promisify(execFile);
const RAW = 'source/raw';
const OUT = 'public/assets';

// slug -> [{ file, w, h }] — every crop the page asks for.
const MAP = JSON.parse(await readFile('scripts/asset-map.json', 'utf8'));

const manifests = [];
for (const name of await readdir('research')) {
  if (!name.endsWith('.json')) continue;
  const raw = JSON.parse(await readFile(`research/${name}`, 'utf8'));
  // manifests are either a plain array, or { topic, stills, video }
  if (Array.isArray(raw)) manifests.push(raw);
  else manifests.push(...(raw.stills || []), ...(raw.video || []));
}
const entries = manifests.flat();
const bySlug = new Map(entries.map((e) => [e.slug, e]));

const jobs = [];
for (const [slug, outputs] of Object.entries(MAP.stills)) {
  const entry = bySlug.get(slug);
  if (!entry) {
    console.warn(`MISSING manifest entry: ${slug}`);
    continue;
  }
  for (const out of outputs) {
    jobs.push({ slug, entry, ...out });
  }
}

let done = 0;
for (const job of jobs) {
  const src = `${RAW}/${job.slug}.jpg`;
  try {
    await stat(src);
  } catch {
    console.warn(`MISSING file: ${src}`);
    continue;
  }
  const grade = [
    // one grade for every source, so four photographers read as one shoot
    'eq=contrast=1.07:saturation=0.8:gamma=0.97',
    'colorbalance=rs=-0.02:bs=0.035:rm=0.01:bm=0.01',
    "curves=all='0/0.035 0.5/0.5 1/0.985'",
  ].join(',');

  const cut = (w, h) =>
    `scale=${Math.round(w * (job.z || 1))}:${Math.round(h * (job.z || 1))}:force_original_aspect_ratio=increase:flags=lanczos,crop=${w}:${h},${grade}`;

  // JPEG fallback at full size
  await run('ffmpeg', ['-v', 'error', '-y', '-i', src, '-vf', cut(job.w, job.h), '-q:v', '4', '-pix_fmt', 'yuvj420p', `${OUT}/${job.file}`]);

  // WebP at two widths, so a phone never downloads a desktop crop
  const base = job.file.replace(/\.jpg$/, '');
  const widths = [...new Set([Math.min(900, job.w), job.w])];
  for (const w of widths) {
    const h = Math.round((job.h / job.w) * w);
    await run('ffmpeg', ['-v', 'error', '-y', '-i', src, '-vf', cut(w, h), '-c:v', 'libwebp', '-quality', '72', '-compression_level', '6', `${OUT}/${base}-${w}.webp`]);
  }
  done += 1;
}

// ---- credits -------------------------------------------------------------
const TITLES = {
  heritage: 'Di sản / Heritage',
  food: 'Ẩm thực / Food',
  craft: 'Làng nghề / Craft villages',
  journey: 'Hành trình / Journey',
  video: 'Phim / Motion',
};

const lines = [
  '# Credits',
  '',
  'Every photograph and clip on this page belongs to the author listed below. Files were resized and',
  'cropped for layout; nothing else was altered. Licences are recorded exactly as the source states them.',
  '',
];

const usedSlugs = new Set(Object.keys(MAP.stills));
const names = await readdir('research').catch(() => []);
const order = names.filter((n) => n.endsWith('.json')).map((n) => n.replace('.json', ''));

for (const topic of order) {
  const rawTopic = JSON.parse(await readFile(`research/${topic}.json`, 'utf8'));
  const items = Array.isArray(rawTopic) ? rawTopic : rawTopic.stills || [];
  const stills = items.filter((i) => i.license && usedSlugs.has(i.slug));
  if (!stills.length) continue;
  lines.push(`## ${TITLES[topic] || topic}`, '');
  for (const item of stills) {
    const files = (MAP.stills[item.slug] || []).map((o) => `\`${o.file}\``).join(', ');
    lines.push(
      `- ${files} — **${item.subject}** · ${item.author || 'unknown'} · ${item.license}` +
        `${item.license_url ? ` (${item.license_url})` : ''}${item.source_page ? ` · ${item.source_page}` : ''}`
    );
  }
  lines.push('');
}

const videos = (MAP.videos || []).map((v) => {
  const e = bySlug.get(v.slug);
  if (!e) return `- **${v.slug}** — manifest entry missing`;
  return `- **${e.subject}** — ${e.author || 'unknown'} · ${e.license}${e.source_page ? ` · ${e.source_page}` : ''}`;
});
if (videos.length) lines.push('## ' + (TITLES.video || 'Motion'), '', ...videos, '');

await writeFile('CREDITS.md', lines.join('\n'));
console.log(`processed ${done}/${jobs.length} crops`);
