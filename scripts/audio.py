"""Writes the sound bed (drone, bubbles, transition hits) to a WAV. Needs numpy."""
import sys, wave
import numpy as np

R, D = 44100, 30
rng = np.random.default_rng(7)
t = np.arange(R * D) / R
out = 0.05 * (np.sin(2*np.pi*110*t) + 0.6*np.sin(2*np.pi*164.8*t)) * (0.7 + 0.3*np.sin(2*np.pi*0.2*t))

def add(at, sig):
    i = int(at * R); n = min(len(sig), len(out) - i)
    out[i:i+n] += sig[:n]

def blip(f0, f1, dur, amp):
    x = np.arange(int(dur*R)) / R
    return amp * np.sin(2*np.pi*(f0*x + (f1-f0)*x*x/(2*dur))) * np.exp(-4*x/dur)

for c in (7, 14.8, 21.2):
    add(c - 0.1, blip(140, 40, 0.6, 0.5))
for a, b, n in ((7, 14.6, 20), (15, 21, 45)):
    for at in rng.uniform(a, b, n):
        add(at, blip(rng.uniform(300, 700), rng.uniform(900, 1500), 0.09, 0.12))
for at in np.arange(21.5, 27.5, 0.5):
    add(at, blip(1800, 1600, 0.04, 0.12))
for i, f in enumerate((523, 659, 784)):
    add(27.8 + i*0.18, blip(f, f, 0.9, 0.16))

fade = np.minimum(1, np.minimum(t/0.3, (D-t)/0.8))
with wave.open(sys.argv[1], 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(R)
    w.writeframes((np.clip(out*fade, -1, 1) * 32767).astype('<i2').tobytes())
