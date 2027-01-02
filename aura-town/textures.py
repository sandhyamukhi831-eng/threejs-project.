"""Seamlessly tiling height maps for parallax occlusion mapping.

Channels: R = height (255 = surface), G = shade multiplier, B = joint/mortar mask.
"""
import os
import numpy as np
from PIL import Image

S = 512


def value_noise(cells, seed):
    g = np.random.default_rng(seed).random((cells, cells))
    t = np.arange(S) / S * cells
    i = t.astype(int)
    f = t - i
    f = f * f * (3 - 2 * f)
    a, b = i % cells, (i + 1) % cells
    top = g[a][:, a] * (1 - f) + g[a][:, b] * f
    bot = g[b][:, a] * (1 - f) + g[b][:, b] * f
    return top * (1 - f[:, None]) + bot * f[:, None]


def grain(seed):
    return value_noise(16, seed) * .5 + value_noise(64, seed + 1) * .3 + value_noise(256, seed + 2) * .2


def uv():
    v, u = np.mgrid[0:S, 0:S] / S
    return u, 1 - v  # v points up, as in the shader


def step(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def blocks(cols, rows, joint, bevel, seed, offset=.5):
    u, v = uv()
    row = np.floor(v * rows).astype(int)
    x = u * cols + (row % 2) * offset
    col = np.floor(x).astype(int) % cols
    fx, fy = x % 1, (v * rows) % 1
    d = np.minimum(np.minimum(fx, 1 - fx) / cols, np.minimum(fy, 1 - fy) / rows)
    face = step(joint, joint + bevel, d + (grain(seed) - .5) * bevel * .8)
    tone = np.random.default_rng(seed).random((rows, cols))[row % rows, col]
    return face, tone


def voronoi(cells, seed):
    u, v = uv()
    rng = np.random.default_rng(seed)
    pts = (np.stack(np.mgrid[0:cells, 0:cells], -1) + .15 + .7 * rng.random((cells, cells, 2))) / cells
    tone = rng.random(cells * cells)
    u = u + (value_noise(24, seed) - .5) * .025
    v = v + (value_noise(24, seed + 9) - .5) * .025
    d1, d2, idx = np.full((S, S), 9.0), np.full((S, S), 9.0), np.zeros((S, S), int)
    for k, (py, px) in enumerate(pts.reshape(-1, 2)):
        dx, dy = (u - px + .5) % 1 - .5, (v - py + .5) % 1 - .5
        d = np.hypot(dx, dy)
        near = d < d1
        d2 = np.where(near, d1, np.minimum(d2, d))
        idx = np.where(near, k, idx)
        d1 = np.where(near, d, d1)
    return (d2 - d1) * cells, tone[idx]


def brick():
    face, tone = blocks(4, 10, .006, .008, 1)
    return face * (.86 + .14 * grain(3)), .78 + .34 * tone + .2 * (grain(5) - .5), 1 - face


def shingle():
    face, tone = blocks(6, 6, .004, .006, 2)
    u, v = uv()
    ramp = 1 - (v * 6) % 1  # each row sticks out at its lower edge
    return (.25 + .75 * ramp) * (.35 + .65 * face), .8 + .3 * tone + .15 * (grain(7) - .5), np.zeros((S, S))


def cobble():
    edge, tone = voronoi(8, 5)
    h = step(.02, .35, edge)
    return h * (.8 + .2 * grain(9)), .7 + .5 * tone + .2 * (grain(11) - .5), 1 - step(.02, .12, edge)


def paver():
    face, tone = blocks(3, 3, .007, .012, 4, 0)
    return face * (.9 + .1 * grain(13)), .88 + .2 * tone + .16 * (grain(15) - .5), 1 - face


def asphalt():
    g = value_noise(128, 21) * .5 + value_noise(256, 22) * .5
    return .55 + .45 * g, .75 + .5 * g, np.zeros((S, S))


def plank():
    face, tone = blocks(1, 6, .004, .008, 6, .5)
    u, v = uv()
    rings = .5 + .5 * np.sin((v * 90 + value_noise(8, 31) * 14) + tone * 6)
    return face * (.9 + .1 * rings), .72 + .28 * tone + .22 * rings, np.zeros((S, S))


def stone():
    edge, tone = voronoi(5, 41)
    h = step(.01, .22, edge)
    return h * (.65 + .35 * grain(43)), .72 + .42 * tone + .3 * (grain(45) - .5), 1 - step(.01, .08, edge)


def plaster():
    g = grain(51)
    return .45 + .55 * g, .9 + .2 * g, np.zeros((S, S))


ALL = dict(brick=brick, shingle=shingle, cobble=cobble, paver=paver, asphalt=asphalt, plank=plank, stone=stone, plaster=plaster)


def save_all(folder="public/tex"):
    os.makedirs(folder, exist_ok=True)
    for name, make in ALL.items():
        h, shade, joint = make()
        rgb = np.stack([h, shade / 1.4, joint], -1)
        Image.fromarray((np.clip(rgb, 0, 1) * 255).astype(np.uint8)).save(f"{folder}/{name}.png")
