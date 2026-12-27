"""Quiet sound effects under the voiceover. Needs numpy."""
import sys, wave
import numpy as np

R, D = 44100, 50.6
rng = np.random.default_rng(5)
out = np.zeros(int(R * D))

def add(at, sig):
    i = int(at * R); n = min(len(sig), len(out) - i)
    out[i:i+n] += sig[:n]

def t_(d): return np.arange(int(d * R)) / R

def rustle(a, b, rate, amp):
    for at in rng.uniform(a, b, int((b - a) * rate)):
        x = t_(0.025); add(at, amp * rng.uniform(.3, 1) * np.diff(rng.standard_normal(len(x) + 1)) * np.exp(-x * 180))

def tone(at, f, d, amp, decay=6):
    x = t_(d); add(at, amp * np.sin(2*np.pi*f*x) * np.exp(-x * decay))

rustle(1.55, 2.5, 500, .09); tone(1.55, 75, .35, .28, 10)
rustle(12, 14.3, 120, .05); rustle(16.3, 36, 160, .035); rustle(40, 42, 300, .06); rustle(46.8, 50.4, 90, .035)
# machine motor from the moment it is switched on until it is switched off
x = t_(19.0)
motor = .035 * (np.sign(np.sin(2*np.pi*48*x)) * .4 + np.sin(2*np.pi*96*x)) * (1 + .3*np.sin(2*np.pi*11*x))
motor *= np.minimum(1, np.minimum(x / .4, (19.0 - x) / .7))
add(18.1, motor)
tone(18.1, 900, .12, .1, 20); tone(36.95, 600, .15, .14, 20)
for at in (39.2, 39.5, 39.85, 40.15):
    for f in (523, 1247, 2093): tone(at, f, .5, .045, 9)
tone(7.3, 500, .2, .06, 15)

with wave.open(sys.argv[1], 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(R)
    w.writeframes((np.clip(out, -1, 1) * 32767).astype('<i2').tobytes())
