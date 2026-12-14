// Hero film: one grade, one crop, encoded for looping playback (not scrubbing).
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const run = promisify(execFile);
const SRC = 'source/raw/hanoi-train-street-railway.mp4';
const GRADE = "eq=contrast=1.08:saturation=0.82:gamma=0.97,colorbalance=rs=-0.02:bs=0.03,curves=all='0/0.03 0.5/0.5 1/0.985'";

const jobs = [
  { out: 'public/assets/hero.mp4', codec: ['-c:v', 'libx264', '-crf', '25', '-preset', 'slow', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-movflags', '+faststart'] },
  { out: 'public/assets/hero.webm', codec: ['-c:v', 'libvpx-vp9', '-crf', '36', '-b:v', '0', '-row-mt', '1', '-pix_fmt', 'yuv420p'] },
];

for (const job of jobs) {
  await run('ffmpeg', ['-v', 'error', '-y', '-i', SRC, '-an', '-vf', `scale=1600:900:force_original_aspect_ratio=increase:flags=lanczos,crop=1600:900,${GRADE}`, ...job.codec, job.out], { maxBuffer: 1 << 26 });
  console.log('wrote', job.out);
}

// The poster must be a frame of the film, so the first paint matches the first second.
const still = `scale=1920:1080:force_original_aspect_ratio=increase:flags=lanczos,crop=1920:1080,${GRADE}`;
await run('ffmpeg', ['-v', 'error', '-y', '-ss', '1.5', '-i', SRC, '-frames:v', '1', '-vf', still, '-q:v', '4', 'public/assets/hero-poster.jpg']);
console.log('wrote public/assets/hero-poster.jpg');
for (const w of [900, 1600]) {
  const h = Math.round((w * 9) / 16);
  const vf = `scale=${w}:${h}:force_original_aspect_ratio=increase:flags=lanczos,crop=${w}:${h},${GRADE}`;
  await run('ffmpeg', ['-v', 'error', '-y', '-ss', '1.5', '-i', SRC, '-frames:v', '1', '-vf', vf, '-c:v', 'libwebp', '-quality', '74', '-compression_level', '6', `public/assets/hero-poster-${w}.webp`]);
  console.log(`wrote public/assets/hero-poster-${w}.webp`);
}

