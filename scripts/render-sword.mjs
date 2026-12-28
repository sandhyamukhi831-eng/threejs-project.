// Renders renders/sword-short.mp4 (1080x1920, 30 fps). Needs ffmpeg and Playwright's Chromium.
// An optional narration at assets/sword-voice.mp3 is mixed in.
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, mkdirSync } from 'node:fs';

const FPS = 30, VOICE = 'assets/sword-voice.mp3';
mkdirSync('renders', { recursive: true });
execFileSync('node', ['scripts/audio-sword.mjs', 'renders/bed.wav']);

const server = await createServer({ server: { port: 5199 } });
await server.listen();
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
page.on('pageerror', (e) => { console.error(e.message); process.exit(1); });
await page.goto(`${server.resolvedUrls.local[0]}sword.html?render`);
await page.waitForFunction(() => window.renderFrame, null, { timeout: 120000 });
const duration = await page.evaluate(() => window.DURATION);

const audio = existsSync(VOICE)
  ? ['-i', VOICE, '-i', 'renders/bed.wav', '-filter_complex', '[1:a]apad[v];[v][2:a]amix=inputs=2:normalize=0:duration=shortest,loudnorm=I=-14:TP=-1.5[a]', '-map', '0:v', '-map', '[a]']
  : ['-i', 'renders/bed.wav'];
const ffmpeg = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-', ...audio,
  '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '19', '-c:a', 'aac', '-ar', '44100', '-t', String(duration),
  'renders/sword-short.mp4'], { stdio: ['pipe', 'inherit', 'inherit'] });
for (let f = 0; f < Math.round(FPS * duration); f++) {
  const url = await page.evaluate((t) => window.renderFrame(t), f / FPS);
  if (!ffmpeg.stdin.write(Buffer.from(url.split(',')[1], 'base64'))) await once(ffmpeg.stdin, 'drain');
  if (f % 150 === 0) console.log('frame', f);
}
ffmpeg.stdin.end();
const [code] = await once(ffmpeg, 'close');
await browser.close();
await server.close();
if (code !== 0) process.exit(code);
console.log('Wrote renders/sword-short.mp4');
