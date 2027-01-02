"""Rule-based models: branching trees, picket fences, an arched stone bridge and a well."""
import numpy as np
from geometry import blob, PI


def branching_tree(kit, world, x, z, seed, blossom=False, scale=1.0):
    """Each branch splits into thinner children; leaf clumps grow on the last level."""
    rng = np.random.default_rng(seed)
    root = kit.g.node(world, name="ProcTree", pos=(x, 0, z), scale=scale)
    leaf = [0xf29bbd, 0xf7b7cf] if blossom else [0x4f9e3c, 0x63b34a]

    def grow(start, direction, length, radius, level):
        direction = direction / np.linalg.norm(direction)
        mid = start + direction * length * .5 + rng.normal(0, .08, 3)
        end = start + direction * length + rng.normal(0, .1, 3)
        kit.tube(root, 0x7a4f2e, [start.tolist(), mid.tolist(), end.tolist()], (radius, radius * .6), seg=10, name="pom:plank", rough=.9)
        if level == 0:
            for i in range(3):
                kit.put(root, ("proc-leaf", i), lambda i=i: blob(1, .3, 3.6, 60 + i, 36, 26), leaf[i % 2],
                        tuple(end + rng.normal(0, .28, 3)), (0, rng.uniform(0, 6), 0), rng.uniform(.38, .6), rough=.9)
            return
        turn = rng.uniform(0, 2 * PI)
        for i in range(3):
            a = turn + i * 2 * PI / 3 + rng.uniform(-.3, .3)
            side = np.array([np.cos(a), 0, np.sin(a)])
            grow(end, direction * .65 + side * .8 + [0, .25, 0], length * .74, radius * .6, level - 1)

    grow(np.zeros(3), np.array([0, 1.0, 0]), 1.55, .24, 2)


def fence(kit, world, start, end, color=0xf2ead8):
    a, b = np.array(start, float), np.array(end, float)
    length = np.linalg.norm(b - a)
    yaw = -np.arctan2(b[2] - a[2], b[0] - a[0])
    root = kit.g.node(world, name="Fence", pos=tuple((a + b) / 2), rot=(0, yaw, 0))
    n = int(length / .32)
    for i in range(n + 1):
        x = -length / 2 + i * length / n
        h = .78 + .04 * np.sin(i * 1.7)
        kit.box(root, color, (x, h / 2, 0), (.14, h, .05), .02, k=3)
        kit.box(root, color, (x, h, 0), (.1, .1, .045), .018, rot=(0, 0, PI / 4), k=3)
    for y in (.24, .56):
        kit.box(root, color, (0, y, -.04), (length, .08, .05), .02, k=3)


def bridge(kit, world, x, z, span=17.0, width=3.4, rise=2.3):
    root = kit.g.node(world, name="Bridge", pos=(x, 0, z))
    n = 34
    t = np.linspace(-1, 1, n + 1)
    zs, ys = t * span / 2, rise * (1 - t * t) + .05
    for i in range(n):
        cz, cy = (zs[i] + zs[i + 1]) / 2, (ys[i] + ys[i + 1]) / 2
        length = np.hypot(zs[i + 1] - zs[i], ys[i + 1] - ys[i])
        tilt = -np.arctan2(ys[i + 1] - ys[i], zs[i + 1] - zs[i])
        kit.box(root, 0xb4a891, (0, cy - .17, cz), (width, .34, length + .07), .05, rot=(tilt, 0, 0), name="pom:cobble")
        for s in (-1, 1):
            kit.box(root, 0xa59b8b, (s * width / 2, cy + .28, cz), (.36, .62, length + .06), .08, rot=(tilt, 0, 0), name="pom:stone")
    for cz in (-5.2, 5.2):
        top = rise * (1 - (cz / (span / 2)) ** 2)
        kit.box(root, 0x968c7c, (0, (top - 2.6) / 2, cz), (width - .2, top + 2.3, 1.2), .15, name="pom:stone")
    ring = [(0, -1.4 + 3.0 * (1 - (q / 4.6) ** 2), q) for q in np.linspace(-4.6, 4.6, 11)]
    for s in (-1, 1):
        kit.tube(root, 0x8d8375, [(s * (width / 2 - .15), y, zz) for _, y, zz in ring], .24, seg=14, name="pom:stone")


def well(kit, world, x, z):
    root = kit.g.node(world, name="Well", pos=(x, 0, z))
    for row in range(4):
        for i in range(14):
            a = (i + row * .5) / 14 * 2 * PI
            kit.box(root, [0xa89f90, 0x968d80, 0xb5ac9c][(i + row) % 3], (np.cos(a) * .85, .14 + row * .24, np.sin(a) * .85),
                    (.38, .23, .3), .07, rot=(0, PI / 2 - a, 0), name="pom:stone")
    kit.cyl(root, 0x1f6f9e, (0, .6, 0), .74, .1, rough=.1)
    for s in (-1, 1):
        kit.box(root, 0x8a5a2e, (s * .92, 1.45, 0), (.14, 2.0, .14), .03, name="pom:plank")
        kit.box(root, 0xb8503c, (0, 2.62, s * .42), (2.3, .1, 1.0), .03, rot=(s * .62, 0, 0), name="pom:shingle")
    kit.cyl(root, 0x8a5a2e, (0, 2.15, 0), .09, 1.9, rot=(0, 0, PI / 2), name="pom:plank")
    kit.tube(root, 0xc9a36b, [(0, 2.1, 0), (.02, 1.6, .02), (0, 1.15, 0)], .02, seg=8)
    kit.cyl(root, 0x7f8c9b, (0, 1.0, 0), .19, .3, top=.23, metal=.8, rough=.35)
