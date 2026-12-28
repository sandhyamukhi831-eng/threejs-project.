"""Original background music and sound effects for "The Golden Floor", ducked under the voiceover.
Everything is synthesized here (no samples). Usage: audio-grain.py out.wav [voiceover]. Needs numpy and ffmpeg."""
import subprocess, sys, wave
import numpy as np

R, D = 44100, 50.6
N = int(R * D)
rng = np.random.default_rng(5)
music, sfx = np.zeros((N, 2)), np.zeros((N, 2))

def t_(d): return np.arange(int(d * R)) / R

def add(bus, at, sig, pan=0.0, amp=1.0):
    i = int(at * R); n = min(len(sig), N - i)
    if n <= 0: return
    bus[i:i+n, 0] += sig[:n] * amp * min(1, 1 - pan)
    bus[i:i+n, 1] += sig[:n] * amp * min(1, 1 + pan)

def env(x, a, r):  # linear attack and release
    return np.minimum(1, x / a) * np.clip((x[-1] - x) / r, 0, 1)

def band(n, lo, hi):  # band-limited noise, peak 1
    f = np.fft.rfft(rng.standard_normal(n)); hz = np.fft.rfftfreq(n, 1 / R)
    f[(hz < lo) | (hz > hi)] = 0
    s = np.fft.irfft(f, n)
    return s / (np.abs(s).max() + 1e-9)

def note(m): return 440 * 2 ** ((m - 69) / 12)

# ---------- instruments ----------
def pluck(m, d=0.45):  # marimba-like
    x = t_(d); f = note(m)
    return (np.sin(2*np.pi*f*x) * np.exp(-x*8) + .35*np.sin(2*np.pi*f*4*x) * np.exp(-x*22)) * env(x, .003, .05)

def bass(m, d):
    x = t_(d); f = note(m)
    return (np.sin(2*np.pi*f*x) + .3*np.sin(4*np.pi*f*x) + .1*np.sin(6*np.pi*f*x)) * env(x, .01, .08) * np.exp(-x*1.8)

def pad(notes, d):
    x = t_(d); s = 0
    for m in notes:
        for det in (-.12, .12):
            f = note(m + det)
            s = s + np.sin(2*np.pi*f*x) + .25*np.sin(4*np.pi*f*x) + .1*np.sin(6*np.pi*f*x)
    return s / (2 * len(notes)) * env(x, .6, .8)

def kick():
    x = t_(0.28)
    return np.sin(2*np.pi*np.cumsum(45 + 90*np.exp(-x*30)) / R) * np.exp(-x*12) * env(x, .002, .03)

def hat(d=0.05):
    x = t_(d); return band(len(x), 6000, 14000) * np.exp(-x*90)

# ---------- music: three moods that follow the story ----------
def section(a, b, bpm, chords, bass_every, pattern, drums, gain):
    beat = 60 / bpm; bar = beat * 4; i = 0; at = a
    while at < b - 0.05:
        root, triad = chords[i % len(chords)]
        d = min(bar, b - at)
        add(music, at, pad(triad, d + 0.5), 0, .10 * gain)
        for k in range(int(round(d / beat / bass_every))):
            add(music, at + k*bass_every*beat, bass(root, bass_every*beat*.95), 0, .20 * gain)
        for k, step in enumerate(pattern):
            if step is not None and k*beat/2 < d:
                add(music, at + k*beat/2, pluck(triad[step % 3] + 12 * (step // 3 + 1)), .35 if k % 2 else -.35, .11 * gain)
        if drums:
            for k in range(int(d / beat * 2)):
                if k % 2 == 0 and (drums > 1 or k % 4 == 0): add(music, at + k*beat/2, kick(), 0, .22 * gain)
                if k % 2 == 1 or drums > 1: add(music, at + k*beat/2, hat(), .25, .05 * gain)
        at += bar; i += 1

# playful: D major
section(0.0, 16.3, 104, [(38, [62, 66, 69]), (43, [62, 67, 71]), (35, [62, 66, 71]), (45, [61, 64, 69])], 2,
        [0, None, 2, 1, 3, None, 2, None], 1, 1.0)
# danger: D minor, driving, grows louder
for a, b, g, dr in ((16.3, 24.0, .9, 1), (24.0, 32.1, 1.0, 2), (32.1, 38.6, 1.1, 2)):
    section(a, b, 112, [(38, [62, 65, 69]), (34, [62, 65, 70]), (31, [62, 67, 70]), (33, [61, 64, 69])], 0.5,
            [0, 2, 1, 2, 0, 2, 1, 3], dr, g)
# rescue: warm and hopeful
section(38.6, 46.6, 96, [(43, [62, 67, 71]), (38, [62, 66, 69]), (45, [61, 64, 69]), (38, [62, 66, 69])], 2,
        [0, 1, 2, 3, None, 2, 1, None], 1, .95)
# sneaky: it is about to happen again
for k, m in enumerate([50, 53, 56, 57, 56, 53, 50, 49]):
    add(music, 46.65 + k*0.42, pluck(m + 12, .4), (-1)**k * .3, .2)
    add(music, 46.65 + k*0.42, bass(m - 12, .3), 0, .14)
add(music, 50.0, pad([50, 56, 62], 0.6), 0, .25)

# ---------- sound effects ----------
def whoosh(d, lo=300, hi=3500):
    x = t_(d); k = x / d
    low, high = band(len(x), lo, lo * 3), band(len(x), hi / 2, hi)
    return (low * (1 - k) + high * k) * np.sin(np.pi * k) ** 2

def thud(f=70, d=0.4):
    x = t_(d); return (np.sin(2*np.pi*np.cumsum(f*(1 + 1.5*np.exp(-x*25))) / R) + .25*band(len(x), 80, 500)) * np.exp(-x*11)

def grains(a, b, rate, amp):  # corn: many tiny clicks over a soft hiss
    for at in rng.uniform(a, b, int((b - a) * rate)):
        x = t_(0.018); add(sfx, at, band(len(x), 1500, 7000) * np.exp(-x*260), rng.uniform(-.7, .7), amp * rng.uniform(.3, 1))
    x = t_(b - a); add(sfx, a, band(len(x), 900, 4000) * env(x, .2, .3), 0, amp * .22)

def clang(at, f=520, amp=.16, pan=0.0):
    x = t_(0.7); s = sum(np.sin(2*np.pi*f*r*x) * np.exp(-x*(7 + 3*i)) / (i + 1) for i, r in enumerate((1, 2.32, 3.86, 5.4)))
    add(sfx, at, s * env(x, .002, .05), pan, amp)

def chirp(at, f0, f1, d, amp, pan=0.0):
    x = t_(d); add(sfx, at, np.sin(2*np.pi*np.cumsum(np.linspace(f0, f1, len(x))) / R) * env(x, .01, d * .5), pan, amp)

add(sfx, 0.5, whoosh(1.1), 0, .28)                                    # the jump
add(sfx, 1.6, thud(65, .5), 0, .5); grains(1.6, 2.6, 260, .22)
chirp(3.95, 380, 300, .14, .14, .5); chirp(5.85, 420, 320, .16, .14, .5)  # boss warns
add(sfx, 7.2, whoosh(1.1, 500, 2500), -.2, .22); add(sfx, 8.3, thud(140, .18), .1, .22); grains(8.3, 8.7, 150, .16)
add(sfx, 9.8, whoosh(.6), .5, .12)                                    # boss turns away
for k in range(4): add(sfx, 12.05 + k*.2, thud(190, .12), 0, .2); add(sfx, 12.05 + k*.2, hat(.04), 0, .08)
for k in range(4): grains(12.9 + k*.36, 13.08 + k*.36, 170, .17)       # steps on the corn
chirp(14.9, 500, 1100, .2, .18)                                        # grab
grains(16.3, 36, 70, .09); grains(46.8, 50.4, 80, .1)
x = t_(20.5); add(sfx, 16.35, band(len(x), 25, 120) * env(x, 1.0, 1.0) * (1 + .3*np.sin(2*np.pi*7*x)), 0, .13)  # floor rumbles
# machine motor, on at 18.5 and off at 37.0
x = t_(19.2)
motor = (np.sin(2*np.pi*48*x) + .6*np.sin(2*np.pi*96*x) + .25*np.sin(2*np.pi*192*x)) * (1 + .3*np.sin(2*np.pi*11*x))
add(sfx, 18.45, motor * np.minimum(1, x / .5) * np.clip((19.2 - x) / .8, 0, 1), 0, .055)
for at in (18.45, 36.95): clang(at, 300, .25); add(sfx, at, thud(110, .2), 0, .3)  # lever
for at in (20.1, 21.7, 24.3, 25.7): chirp(at, 420, 110, .55, .15); grains(at, at + .5, 160, .13)  # sinking
at, gap = 24.4, .78                                                    # heartbeat, faster
while at < 36:
    add(sfx, at, thud(52, .22), 0, .34); add(sfx, at + .17, thud(46, .2), 0, .24); at += gap; gap = max(.5, gap * .97)
x = t_(4.6); add(sfx, 27.4, band(len(x), 3000, 9000) * env(x, .5, .6), 0, .045)  # sand pouring
for at in (32.6, 34.35): chirp(at, 160, 260, .5, .12, .3); grains(at, at + .4, 90, .1)  # heave
for k in range(3):                                                     # call for help
    for d in (0, .09): chirp(37.45 + k*.22 + d, 1300, 1300, .07, .07, .3)
for k, at in enumerate((39.2, 39.52, 39.84, 40.16)):                   # walls slide in
    add(sfx, at - .25, whoosh(.28, 800, 4000), (-1)**k * .5, .16); clang(at + .03, 430 + 40*k, .2, (-1)**k * .4)
for k in range(3): add(sfx, 40.2 + k*.66, whoosh(.4, 600, 2500), .4, .18); grains(40.25 + k*.66, 40.6 + k*.66, 220, .17)  # scoops
grains(42.0, 43.8, 120, .12); add(sfx, 43.7, thud(100, .25), 0, .2)    # crawls out
for m, at in ((81, 44.7), (88, 44.82)): add(sfx, at, pluck(m, .9), .3, .22)  # points
chirp(46.9, 300, 90, .9, .14, -.3)                                     # cap sinks
add(sfx, 48.9, whoosh(1.5, 300, 5000), 0, .2); add(sfx, 50.3, thud(55, .3), 0, .4)
for at in (18.2, 19.75, 27.2, 32.1, 35.9, 38.5): add(sfx, at - .25, whoosh(.5, 250, 4500), 0, .2)  # place changes

# ---------- duck under the voice ----------
if len(sys.argv) > 2:
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', sys.argv[2], '-ac', '1', '-ar', str(R), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    voice = np.zeros(N); v = np.frombuffer(raw, np.float32)[:N]; voice[:len(v)] = v
    win = int(R * .18)
    level = np.sqrt(np.maximum(0, np.convolve(voice ** 2, np.ones(win) / win, 'same')))
    talking = np.clip(level / .04, 0, 1)[:, None]
    music *= 1 - .5 * talking
    sfx *= 1 - .25 * talking

fade = np.minimum(1, np.minimum(np.arange(N) / (R * .4), (N - np.arange(N)) / (R * .15)))[:, None]
out = music * fade * .3 + sfx * .65
with wave.open(sys.argv[1], 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(R)
    w.writeframes((np.clip(out, -1, 1) * 32767).astype('<i2').tobytes())
