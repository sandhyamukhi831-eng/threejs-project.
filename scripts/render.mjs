// Renders the short to renders/diving-short.mp4.
// Needs: `npm run dev` running, ffmpeg, python3 + numpy, and Playwright's Chromium.
import { chromium } from 'playwright';
import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdirSync } from 'node:fs';

const url = process.argv[2] ?? 'http://localhost:5173/video.html';
const FPS = 30, DURATION = 30;

mkdirSync('renders', { recursive: true });
execFileSync('python3', ['scripts/audio.py', 'renders/audio.wav']);

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
page.on('pageerror', (e) => console.error(e.message));
await page.goto(url);
await page.waitForFunction(() => window.renderFrame);

const ffmpeg = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
  '-i', 'renders/audio.wav', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-c:a', 'aac', '-shortest',
  'renders/diving-short.mp4'], { stdio: ['pipe', 'inherit', 'inherit'] });

for (let f = 0; f < FPS * DURATION; f++) {
  const data = await page.evaluate((t) => window.renderFrame(t), f / FPS);
  if (!ffmpeg.stdin.write(Buffer.from(data.split(',')[1], 'base64'))) await once(ffmpeg.stdin, 'drain');
}
ffmpeg.stdin.end();
const [code] = await once(ffmpeg, 'close');
await browser.close();
if (code !== 0) process.exit(code);
console.log('Wrote renders/diving-short.mp4');
