// Renders renders/golden-floor.mp4. Needs ffmpeg, python3 + numpy, Playwright's Chromium and assets/voiceover.m4a.
// Options: `--stills 1,5,9` writes single frames to renders/stills instead of the video.
import { chromium } from 'playwright';
import { build } from 'esbuild';
import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';

const FPS = 30, DURATION = 50.6, VOICE = 'assets/voiceover.m4a';
const stills = process.argv.includes('--stills') ? process.argv[process.argv.indexOf('--stills') + 1].split(',').map(Number) : null;

const bundle = await build({ entryPoints: ['src/grain/main.js'], bundle: true, write: false, format: 'iife', logLevel: 'error' });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
page.on('pageerror', (e) => { console.error(e.message); process.exit(1); });
await page.setContent('<canvas id="video"></canvas>');
await page.addScriptTag({ content: bundle.outputFiles[0].text });
const frame = async (t) => Buffer.from((await page.evaluate((x) => window.renderFrame(x), t)).split(',')[1], 'base64');

mkdirSync('renders/stills', { recursive: true });
if (stills) {
  for (const [i, t] of stills.entries()) writeFileSync(`renders/stills/${String(i).padStart(2, '0')}.jpg`, await frame(t));
  await browser.close();
  process.exit(0);
}
if (!existsSync(VOICE)) throw new Error(`Put your voiceover at ${VOICE}`);
execFileSync('python3', ['scripts/audio-grain.py', 'renders/bed.wav', VOICE]);
const ffmpeg = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-', '-i', VOICE, '-i', 'renders/bed.wav',
  '-filter_complex', '[1:a]aresample=44100,aformat=channel_layouts=stereo,apad[v];[v][2:a]amix=inputs=2:normalize=0:duration=shortest,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=44100[a]',
  '-map', '0:v', '-map', '[a]', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '19', '-c:a', 'aac', '-b:a', '192k',
  '-t', String(DURATION), 'renders/golden-floor.mp4'], { stdio: ['pipe', 'inherit', 'inherit'] });
for (let f = 0; f < Math.round(FPS * DURATION); f++) {
  if (!ffmpeg.stdin.write(await frame(f / FPS))) await once(ffmpeg.stdin, 'drain');
  if (f % 150 === 0) console.log('frame', f);
}
ffmpeg.stdin.end();
const [code] = await once(ffmpeg, 'close');
await browser.close();
if (code !== 0) process.exit(code);
console.log('Wrote renders/golden-floor.mp4');
