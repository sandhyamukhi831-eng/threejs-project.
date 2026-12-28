// Synthesizes original quiet music and sound effects into a WAV file.
import { writeFileSync } from 'node:fs';
import { DURATION, HITS, WHOOSHES } from '../src/sword/timeline.js';

const out = process.argv[2] ?? 'renders/bed.wav';
const RATE = 44100, N = Math.round(RATE * DURATION);
const mix = new Float32Array(N);
const add = (start, len, fn) => {
  const s = Math.round(start * RATE);
  for (let i = 0; i < len * RATE && s + i < N; i++) mix[s + i] += fn(i / RATE);
};
let seed = 1;
const noise = () => ((seed = (seed * 16807) % 2147483647) / 1073741823.5) - 1;
const sine = (f, t) => Math.sin(2 * Math.PI * f * t);

const chords = [[146.8, 220, 293.7], [130.8, 196, 261.6], [116.5, 174.6, 233.1], [110, 164.8, 220]];
for (let i = 0; i * 4 < DURATION; i++) {
  add(i * 4, 4, (t) => chords[i % 4].reduce((s, f) => s + sine(f, t), 0) * 0.018 * Math.min(1, t, 4 - t));
}
for (let t0 = 0; t0 < DURATION; t0 += 1) add(t0, 0.3, (t) => sine(70 - 60 * t, t) * Math.exp(-t * 14) * 0.12);
for (const h of HITS) {
  add(h, 1.4, (t) => [520, 1370, 2210, 3480].reduce((s, f) => s + sine(f, t), 0) * Math.exp(-t * 5) * 0.11 + noise() * Math.exp(-t * 60) * 0.35);
  add(h, 0.5, (t) => sine(90, t) * Math.exp(-t * 9) * 0.4);
}
let low = 0;
for (const w of WHOOSHES) add(w, 0.4, (t) => (low += 0.12 * (noise() - low)) * Math.sin(Math.PI * t / 0.4) * 0.5);

const buf = Buffer.alloc(44 + N * 2);
buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 2, 4); buf.write('WAVEfmt ', 8);
buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
buf.writeUInt32LE(RATE, 24); buf.writeUInt32LE(RATE * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
buf.write('data', 36); buf.writeUInt32LE(N * 2, 40);
for (let i = 0; i < N; i++) buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, mix[i])) * 32767), 44 + i * 2);
writeFileSync(out, buf);
