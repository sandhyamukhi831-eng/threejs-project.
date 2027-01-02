"""The town: terrain, river and waterfall, boat, street, buildings, nature, mountains and clouds."""
import numpy as np
from geometry import Mesh, grid_indices, blob, sphere, lathe, fbm, surface_normals, PI
import procedural

RIVER_Z, RIVER_W, FALL_X = -30.0, 7.0, 34.0


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def ground_height(x, z):
    p = np.stack([x * .045, np.zeros_like(x), z * .045], -1)
    hills = (fbm(p) - .42) * 14 * smooth(38, 75, np.maximum(np.abs(x) * .85, np.abs(z + 5)))
    river = smooth(RIVER_W + 2.5, RIVER_W - 1.5, np.abs(z - RIVER_Z))
    y = np.maximum(hills, -.2) * (1 - river) - 2.4 * river
    gorge = smooth(FALL_X - .6, FALL_X + .6, x) * smooth(RIVER_W + 9, RIVER_W + 1, np.abs(z - RIVER_Z))
    return y * (1 - gorge) - 15 * gorge


def terrain(kit, world, n=430, half=130):
    x = np.linspace(-half, half, n)
    gx, gz = np.meshgrid(x, x)
    gy = ground_height(gx, gz) - .06
    pos = np.stack([gx, gy, gz], -1).reshape(-1, 3)
    tri = grid_indices(n, n).reshape(-1, 3)
    c = pos[tri].mean(1)
    nrm = surface_normals(pos, tri.ravel())
    steep = nrm[tri].mean(1)[:, 1] < .62
    patch = fbm(np.stack([c[:, 0] * .09, c[:, 1], c[:, 2] * .09], -1))
    groups = {0x5fae45: ~steep & (c[:, 1] > -.7) & (patch < .55), 0x74bd4c: ~steep & (c[:, 1] > -.7) & (patch >= .55),
              0xd9bd84: ~steep & (c[:, 1] <= -.7), 0x8b8378: steep}
    for color, mask in groups.items():
        used, inv = np.unique(tri[mask], return_inverse=True)
        m = Mesh(pos[used], nrm[used], inv.reshape(-1))
        kit.put(world, ("terrain", color), lambda m=m: m, color, rough=.95, name="pom:stone" if color == 0x8b8378 else None)


def water(kit, world):
    def sheet():
        x = np.linspace(-130, FALL_X, 420)
        z = np.linspace(RIVER_Z - RIVER_W, RIVER_Z + RIVER_W, 60)
        gx, gz = np.meshgrid(x, z)
        gy = -.75 + .05 * np.sin(gx * 1.7 + gz) + .035 * np.sin(gz * 3.1 - gx * .8)
        pos = np.stack([gx, gy, gz], -1).reshape(-1, 3)
        idx = grid_indices(len(z), len(x))
        n = surface_normals(pos, idx)
        return Mesh(pos, n if n[:, 1].mean() > 0 else -n, idx)

    def fall():
        t = np.linspace(0, 1, 80)
        z = np.linspace(RIVER_Z - RIVER_W + 1, RIVER_Z + RIVER_W - 1, 90)
        tt, zz = np.meshgrid(t, z, indexing="ij")
        x = FALL_X + np.sqrt(tt) * 3.2 + .14 * np.sin(zz * 5 + tt * 9)
        y = -.75 - 13.4 * tt ** 1.3
        pos = np.stack([x, y, zz], -1).reshape(-1, 3)
        idx = grid_indices(80, 90)
        n = surface_normals(pos, idx)
        return Mesh(pos, n if n[:, 0].mean() > 0 else -n, idx)

    kit.put(world, "river", sheet, 0x2f9fd8, rough=.12, metal=.1)
    kit.put(world, "fall", fall, 0x9fdcf5, rough=.3)
    rng = np.random.default_rng(4)
    for i in range(90):
        kit.put(world, "foam", lambda: blob(1, .35, 2.4, 3, 28, 20), 0xeafaff,
                (FALL_X + 3.4 + rng.uniform(-1.5, 2.5), -14 + rng.uniform(0, 1.8), RIVER_Z + rng.uniform(-6, 6)), scale=rng.uniform(.3, 1.3), rough=.9)


def boat(kit, world):
    g = kit.g
    root = g.node(world, name="Boat", pos=(2, -.55, RIVER_Z))

    def hull():
        u = np.linspace(0, 1, 90)
        v = np.linspace(0, PI, 48)
        uu, vv = np.meshgrid(u, v, indexing="ij")
        w = 1.9 * np.sin(PI * np.clip(uu * .93 + .035, 0, 1)) ** .6
        x = (uu - .5) * 9.6
        y = .75 + .55 * (2 * uu - 1) ** 4 - np.sin(vv) ** .8 * 1.15
        pos = np.stack([x, y, np.cos(vv) * w], -1).reshape(-1, 3)
        idx = grid_indices(90, 48)
        return Mesh(pos, surface_normals(pos, idx), idx)

    # hull is open on top, so add an inner skin facing the other way
    def skin(flip, shrink):
        m = hull()
        out = np.mean(np.sum(m.nrm * (m.pos - [0, .6, 0]), 1)) > 0
        n = m.nrm if out else -m.nrm
        return Mesh(m.pos * shrink + [0, (1 - shrink) * .8, 0], -n if flip else n, m.idx)

    kit.put(root, "hull.out", lambda: skin(False, 1.0), 0xc0392b, rough=.4)
    kit.put(root, "hull.in", lambda: skin(True, .95), 0x9a6a3c, rough=.7, name="pom:plank")
    for s in (-1, 1):
        pts = [((u - .5) * 9.6, .75 + .55 * (2 * u - 1) ** 4, s * 1.9 * np.sin(PI * np.clip(u * .93 + .035, 0, 1)) ** .6) for u in np.linspace(0, 1, 13)]
        kit.tube(root, 0xf2d06b, pts, .11)
        kit.tube(root, 0xa9713f, [(-1.5 * s, .95, s * 1.6), (-.4 * s, .2, s * 3.6)], .07)
        kit.box(root, 0xa9713f, (-.25 * s, .02, s * 3.9), (.35, .07, .95), .03, rot=(s * .55, 0, 0))
    for x in (-2.6, 0, 2.6):
        kit.box(root, 0x8a5a2e, (x, .55, 0), (.55, .1, 3.2), .03, name="pom:plank")
    kit.cyl(root, 0x8a5a2e, (4.5, 1.9, 0), .07, 1.8)
    kit.box(root, 0xffd23f, (4.05, 2.5, 0), (.85, .55, .04), .015)
    kit.cyl(root, 0x7f8c9b, (-3.6, .8, .7), .3, .5, top=.38, metal=.8, rough=.35)
    kit.torus(root, 0x555e6b, (-3.6, 1.05, .7), .36, .022, arc=PI, metal=.9)
    kit.tube(root, 0xc9a36b, [(-4.7, 1.25, 0), (-9, .15, 1.2), (-14, -.15, 4.5)], .055)


def house(kit, world, x, z, yaw, w, h, d, wall, roof, name, shop=None):
    g = kit.g
    r = g.node(world, name=name, pos=(x, 0, z), rot=(0, yaw, 0))
    kit.box(r, 0x9a9188, (0, .2, 0), (w + .3, .4, d + .3), .1, name="pom:stone")
    finish = "pom:brick" if name in ("Bakery", "House.1", "House.3", "House.6", "House.9", "House.12") else "pom:plaster"
    kit.box(r, wall, (0, h / 2 + .3, 0), (w, h, d), .14, rough=.85, name=finish)
    rise, over = w * .34, .45
    slope = np.hypot(w / 2 + over, rise)
    ang = np.arctan2(rise, w / 2 + over)

    def gable():
        pos, nrm, idx = [], [], []
        for s in (-1, 1):
            base = len(pos)
            pos += [(-w / 2, h + .3, s * d / 2), (w / 2, h + .3, s * d / 2), (0, h + .3 + rise * .92, s * d / 2)]
            nrm += [(0, 0, s)] * 3
            idx += [base, base + 1, base + 2]
        return Mesh(pos, nrm, idx)

    kit.put(r, ("gable", w, h, d), gable, wall, rough=.85, name=finish)
    for s in (-1, 1):
        kit.box(r, roof, (s * (w / 2 + over) / 2, h + .38 + rise / 2, 0), (slope + .1, .18, d + .7), .04,
                rot=(0, 0, -s * ang), rough=.75, name="pom:shingle" if s > 0 else "pom:shingleR")
    kit.cyl(r, roof, (0, h + .3 + rise + .1, 0), .13, d + .8, rot=(PI / 2, 0, 0))
    kit.box(r, 0xa65343, (w * .25, h + rise * .75 + .3, -d * .2), (.5, 1.3, .5), .05, name="pom:brick")
    kit.box(r, 0x70422a, (w * .25, h + rise * .75 + 1.02, -d * .2), (.66, .18, .66), .04)
    front = d / 2
    kit.box(r, 0xf4ead4, (0, 1.38, front + .02), (1.22, 2.2, .14), .05)
    kit.box(r, 0x7b4a2c, (0, 1.33, front + .08), (.98, 2.05, .12), .05)
    kit.ball(r, 0xe9b949, (.3, 1.3, front + .17), .065, metal=1.0, rough=.25)
    wins = [(-w * .31, 1.75), (w * .31, 1.75)] + ([(-w * .31, h - .55), (0, h - .55), (w * .31, h - .55)] if h > 3.9 else [])
    for wx, wy in wins:
        kit.box(r, 0xfff6e2, (wx, wy, front + .03), (1.14, 1.14, .14), .05)
        kit.box(r, 0x6fc3e8, (wx, wy, front + .09), (.94, .94, .07), .03, rough=.08, metal=.4)
        kit.box(r, 0xfff6e2, (wx, wy, front + .135), (.07, .94, .045), .015)
        kit.box(r, 0xfff6e2, (wx, wy, front + .135), (.94, .07, .045), .015)
        kit.box(r, 0x8a5a3a, (wx, wy - .68, front + .2), (1.16, .2, .34), .06)
        for k in range(7):
            kit.ball(r, 0x3f8f3a, (wx - .45 + k * .15, wy - .54, front + .22), .11, seg=16)
            kit.ball(r, [0xff5e7a, 0xffd23f, 0xb377ff][k % 3], (wx - .45 + k * .15, wy - .46, front + .28), .055, seg=14)
    if shop:
        for k in range(10):
            sx = -w / 2 + (k + .5) * w / 10
            col = shop if k % 2 else 0xfff4e4
            kit.box(r, col, (sx, 2.78, front + .55), (w / 10 + .005, .1, 1.15), .04, rot=(.38, 0, 0))
            kit.ball(r, col, (sx, 2.52, front + 1.07), (w / 20, .14, .05), seg=24)
    return r


def bread(kit, parent, pos, rot=(0, 0, 0)):
    n = kit.g.node(parent, pos=pos, rot=rot)
    kit.ball(n, 0xd89a4a, (0, 0, 0), (.3, .14, .17), rough=.75)
    for k in (-.12, 0, .12):
        kit.box(n, 0xf1c987, (k, .12, 0), (.04, .035, .22), .012, rot=(0, .5, 0))


def tree(kit, world, x, z, s, kind, seed):
    rng = np.random.default_rng(seed)
    y = float(ground_height(np.array(x), np.array(z)))
    r = kit.g.node(world, name="Tree", pos=(x, y, z), scale=s, rot=(0, rng.uniform(0, 6), 0))
    kit.tube(r, 0x7a4f2e, [(0, 0, 0), (.08, 1.1, 0), (-.05, 2.2, .05)], (.28, .13))
    far = abs(x) > 40 or z < -40 or z > 30
    ls, lr = (24, 16) if far else (48, 32)
    if kind == 2:
        for i in range(4):
            kit.cyl(r, 0x2f7d46, (0, 1.7 + i * .75, 0), 1.35 - i * .27, 1.25, top=.04, seg=ls)
        return
    col = [0x4f9e3c, 0xf29bbd][kind]
    for bx, by, bz in ((.5, 1.6, .2), (-.55, 1.8, -.15)):
        kit.tube(r, 0x7a4f2e, [(0, 1.1, 0), (bx * .6, by, bz * .6), (bx, by + .55, bz)], (.11, .045))
    for i, (bx, by, bz, br) in enumerate(((0, 3, 0, 1.15), (.85, 2.45, .25, .8), (-.85, 2.6, -.2, .85), (.15, 2.5, -.8, .75), (-.1, 2.55, .8, .75))):
        kit.put(r, ("leaf", i % 3, ls), lambda i=i: blob(1, .2, 3.2, i * 9, ls, lr), col, (bx, by, bz), scale=br, rough=.9)


def street(kit, world):
    kit.box(world, 0x585c66, (-8, -.06, 0), (90, .1, 5.2), .03, rough=.92, name="pom:asphalt")
    kit.box(world, 0xb7a58a, (-5, -.06, -4.9), (17, .1, 1.7), .03, rough=.9, name="pom:cobble")
    for i in range(-26, 19):
        kit.box(world, 0xf4f1e4, (i * 2, 0, 0), (1.0, .03, .14), .012)
    for s in (-1, 1):
        kit.box(world, 0xc6c0b3, (-8.25, 0, s * 3.35), (87, .16, 1.45), .05, rough=.85, name="pom:paver")
    for i in range(7):
        kit.box(world, 0xf7f7f2, (7.6, .005, -2.1 + i * .7), (3.4, .025, .38), .01)
    for x in (-20, -12, -4, 11, 19):
        n = kit.g.node(world, name="StreetLamp", pos=(x, 0, -3.8))
        kit.cyl(n, 0x2f3542, (0, .15, 0), .24, .3, metal=.7, rough=.4)
        kit.cyl(n, 0x2f3542, (0, 1.9, 0), .075, 3.5, metal=.7, rough=.4)
        kit.tube(n, 0x2f3542, [(0, 3.6, 0), (0, 3.95, .25), (0, 3.8, .65)], .055, metal=.7, rough=.4)
        kit.cyl(n, 0x2f3542, (0, 3.72, .65), .26, .18, top=.08, metal=.7, rough=.4)
        kit.ball(n, 0xffe2a0, (0, 3.57, .65), .15, emit=1.0)
    for x, z in ((-6, 4.4), (13, 4.4), (-17, -4.3)):
        n = kit.g.node(world, name="Bench", pos=(x, 0, z), rot=(0, PI if z > 0 else 0, 0))
        for i in range(3):
            kit.box(n, 0xb9783f, (0, .55, -.22 + i * .22), (2.0, .08, .18), .03)
            kit.box(n, 0xb9783f, (0, .82 + i * .2, -.36 - i * .02), (2.0, .16, .06), .025)
        for s in (-.85, .85):
            kit.tube(n, 0x2f3542, [(s, 0, .25), (s, .5, .22), (s, .5, -.25), (s, 1.3, -.42)], .045, metal=.7)
    # the automatic doors that ignore Milo
    n = kit.g.node(world, name="AutoDoor", pos=(0, 0, -7.1))
    for s in (-1, 1):
        kit.box(n, 0x9fd8ef, (s * .62, 1.5, .18), (1.18, 2.5, .08), .025, rough=.05, metal=.5)
        kit.box(n, 0x9aa3b2, (s * 1.28, 1.52, .18), (.14, 2.75, .2), .04, metal=.8, rough=.3)
    kit.box(n, 0x9aa3b2, (0, 2.95, .18), (2.75, .22, .26), .05, metal=.8, rough=.3)
    kit.box(n, 0x1d2230, (0, 2.96, .34), (.3, .1, .06), .02)
    kit.ball(n, 0xff4040, (.08, 2.96, .38), .025, emit=1.0)


def buildings(kit, world):
    walls = [0xf2d59b, 0xe8876b, 0x86c5c9, 0xf0b44c, 0xc7a3d6, 0x9fca8a, 0xeee6da, 0xe79ab0]
    roofs = [0xc0503a, 0x3e6f9e, 0x8c3f62, 0xd0752f, 0x52607a]
    bakery = house(kit, world, -10, -8.4, 0, 6.2, 3.8, 5, 0xf6dfae, 0xc0503a, "Bakery", shop=0xe4573d)
    house(kit, world, 0, -9.9, 0, 6.6, 4.4, 5.4, 0xe9eef2, 0x3e6f9e, "Supermarket")
    n = 0
    for i, x in enumerate((-31, -23, 9, 17, 25)):
        house(kit, world, x, -9, 0, 5.4 + (i % 3) * .5, 3.4 + (i % 2) * 1.2, 5, walls[i], roofs[i], f"House.{n}", shop=0x2f8f8a if i == 2 else None)
        n += 1
    for i, x in enumerate((-27, -17, 22, 30)):
        house(kit, world, x, 11.5, PI, 5 + (i % 2), 3.2 + (i % 3) * .5, 4.6, walls[(i + 5) % 8], roofs[(i + 2) % 5], f"House.{n}")
        n += 1
    for i, x in enumerate((-36, -26, -15, 6, 18)):
        house(kit, world, x, -17.5, 0, 4.8, 3.6 + (i % 3) * .7, 4.2, walls[(i + 3) % 8], roofs[(i + 1) % 5], f"House.{n}")
        n += 1
    # bakery counter with bread
    stall = kit.g.node(world, name="BreadStall", pos=(-9, 0, -2.85))
    kit.box(stall, 0x9a6336, (.2, .95, .1), (2.6, .14, .85), .05, name="pom:plank")
    for x in (-.9, 1.3):
        kit.box(stall, 0x7a4a28, (x, .45, .1), (.14, .9, .7), .04)
    for i in range(7):
        bread(kit, stall, (-.75 + i * .33, 1.14, .1 + (i % 2) * .16), (0, 1.3 + i * .2, 0))
    bread(kit, stall, (.1, 2.35, .15), (.4, .7, .9))


def nature(kit, world):
    rng = np.random.default_rng(11)
    for i, (x, z, pink) in enumerate(((-16.2, 5.6, False), (1.8, 6.4, True), (10.5, 8.6, False), (-7.5, 8.8, True), (13.2, -4.9, False))):
        procedural.branching_tree(kit, world, x, z, 300 + i, pink)
    procedural.well(kit, world, -3.2, 6.6)
    procedural.bridge(kit, world, -19, RIVER_Z)
    for a, b in ((-23.5, -18.8), (-14.5, -5.5), (-1, 5.5), (8, 19.5)):
        procedural.fence(kit, world, (a, 0, 4.5), (b, 0, 4.5))
    for x, z in ((-13.6, -5.4), (4.8, -6), (21, -5.6), (-19, -5.6), (-34, 5), (36, 4), (-4.5, -15)):
        tree(kit, world, x, z, rng.uniform(.9, 1.2), int(rng.integers(0, 2)), int(abs(x * 13 + z * 7)))
    count = 0
    while count < 170:
        x, z = rng.uniform(-85, 85), rng.uniform(-85, 75)
        if (abs(z - RIVER_Z) < 11) or (-23 < z < 17 and -40 < x < 40):
            continue
        tree(kit, world, x, z, rng.uniform(.9, 1.9), int(rng.choice([0, 2, 2, 1], p=[.4, .3, .2, .1])), count + 100)
        count += 1
    for i in range(1400):
        x, z = rng.uniform(-38, 38), rng.uniform(4.6, 24) if i % 3 else rng.uniform(-22, -13)
        if -32 < x < 35 and 8.5 < z < 14.8:
            continue
        kit.put(world, "tuft", lambda: blob(1, .4, 3.5, 5, 14, 10, .8), 0x67b84a, (x, .02, z), scale=rng.uniform(.07, .19), rough=.95)
        if i % 4 == 0:
            kit.ball(world, [0xffffff, 0xffd23f, 0xff7aa2][i % 3], (x, .19, z), .055, seg=12)
    for i in range(130):
        side = rng.choice([-1, 1])
        x = rng.uniform(-70, FALL_X)
        z = RIVER_Z + side * rng.uniform(RIVER_W - .8, RIVER_W + 1)
        kit.put(world, ("rock", i % 4), lambda i=i: blob(1, .3, 1.8, i % 4 * 7, 44, 32, .7), [0x948d84, 0xa8a096][i % 2],
                (x, -.6, z), (0, rng.uniform(0, 6), 0), rng.uniform(.25, 1.0), rough=.95)


def skyline(kit, world):
    def mountain(seed):
        n, rings = 160, 90
        t = np.linspace(0, 1, rings)[:, None]
        a = np.linspace(0, 2 * PI, n)[None, :]
        d = np.stack([np.cos(a) * np.ones_like(t), t * np.ones_like(a), np.sin(a) * np.ones_like(t)], -1)
        ridge = 1 + (fbm(d * [2.6, 2.2, 2.6] + seed, 5) - .5) * 1.1 * np.sin(PI * np.clip(t * .9 + .05, 0, 1))
        r = (1 - t) ** 1.15 * ridge
        pos = np.stack([r * np.cos(a), t + (ridge - 1) * .12, r * np.sin(a)], -1).reshape(-1, 3)
        idx = grid_indices(rings, n)
        return pos, surface_normals(pos, idx), idx.reshape(-1, 3)

    parts = []
    for seed in (1, 2, 3):
        pos, nrm, tri = mountain(seed * 11.0)
        if np.mean(np.sum(nrm[:, [0, 2]] * pos[:, [0, 2]], 1)) < 0:
            nrm = -nrm
        h = pos[tri].mean(1)[:, 1]
        bands = []
        for color, mask in ((0x5d8f5a, h < .24), (0x7d7f93, (h >= .24) & (h < .66)), (0xf2f5fb, h >= .66)):
            used, inv = np.unique(tri[mask], return_inverse=True)
            bands.append((color, Mesh(pos[used], nrm[used], inv.reshape(-1))))
        parts.append(bands)
    rng = np.random.default_rng(8)
    for i in range(20):
        a = i / 20 * 2 * PI
        k = i % 3
        n = kit.g.node(world, name="Mountain", pos=(np.cos(a) * 150, -8, np.sin(a) * 150), rot=(0, rng.uniform(0, 6), 0),
                       scale=(rng.uniform(30, 44), rng.uniform(30, 58), rng.uniform(30, 44)))
        for color, m in parts[k]:
            kit.put(n, ("mountain", k, color), lambda m=m: m, color, rough=.95)
    for i in range(16):
        n = kit.g.node(world, name="Cloud", pos=(rng.uniform(-110, 110), rng.uniform(34, 55), rng.uniform(-120, 40)), scale=rng.uniform(1.6, 3.4))
        for j in range(9):
            kit.put(n, ("cloud", j % 3), lambda j=j: blob(1, .16, 2.6, j % 3 * 5, 48, 32), 0xffffff,
                    (j * 1.1 - 4.4 + rng.uniform(-.3, .3), rng.uniform(-.2, .5) + 1.1 * np.sin(j / 8 * PI), rng.uniform(-1, 1)),
                    scale=1 + 1.3 * np.sin(j / 8 * PI) + rng.uniform(-.2, .3), rough=1.0, emit=.28)


def build(kit):
    world = kit.g.node(None, name="World")
    terrain(kit, world)
    water(kit, world)
    boat(kit, world)
    street(kit, world)
    buildings(kit, world)
    nature(kit, world)
    skyline(kit, world)
    return world
