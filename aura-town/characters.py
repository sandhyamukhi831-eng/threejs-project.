"""Roblox-style characters. Every limb is its own named node so it can be animated."""
import numpy as np
from PIL import Image, ImageDraw
from geometry import Mesh, grid_indices, PI

SKIN = [0xffd0a6, 0xe8ac7c, 0xbd7f52, 0x8a5a3a]
INK = (22, 16, 14, 255)
_faces = {}


def face_image(kind):
    if kind in _faces:
        return _faces[kind]
    im = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    s = lambda *v: [x * 4 for x in v]

    def eye(x, w=13, h=22):
        d.ellipse(s(x - w, 98 - h, x + w, 98 + h), fill=INK)
        d.ellipse(s(x - 1, 98 - h * .7, x + w * .6, 98 - h * .15), fill=(255, 255, 255, 255))

    def arc(x0, y0, x1, y1, a, b, w=9):
        d.arc(s(x0, y0, x1, y1), a, b, fill=INK, width=w * 4)

    if kind in ("smile", "smirk", "worried", "flat", "open"):
        big = kind == "open"
        eye(88, 17 if big else 13, 27 if big else 22)
        eye(168, 17 if big else 13, 27 if big else 22)
    else:
        arc(68, 88, 108, 122, 200, 340)
        arc(148, 88, 188, 122, 200, 340)
    if kind == "smile":
        arc(74, 118, 182, 192, 25, 155)
    elif kind == "smirk":
        d.line(s(90, 176, 130, 180, 176, 156), fill=INK, width=36, joint="curve")
        d.line(s(64, 62, 110, 66), fill=INK, width=32)
        d.line(s(146, 56, 194, 44), fill=INK, width=32)
    elif kind == "worried":
        arc(96, 164, 160, 206, 200, 340)
        d.line(s(68, 66, 108, 50), fill=INK, width=32)
        d.line(s(148, 50, 188, 66), fill=INK, width=32)
    elif kind == "flat":
        d.line(s(96, 172, 160, 172), fill=INK, width=36)
    elif kind == "open":
        d.ellipse(s(108, 150, 148, 202), fill=INK)
    else:  # grin
        d.chord(s(72, 112, 184, 204), 0, 180, fill=INK)
        d.rectangle(s(90, 158, 166, 168), fill=(255, 255, 255, 255))
        d.chord(s(104, 180, 152, 204), 0, 360, fill=(224, 96, 106, 255))
    _faces[kind] = im.resize((256, 256), Image.LANCZOS)
    return _faces[kind]


def face_strip(r=.318, h=.56, arc=1.15):
    a = np.linspace(-arc, arc, 49)
    n = np.stack([np.sin(a), np.zeros_like(a), np.cos(a)], 1)
    rows = [n * r + [0, y, 0] for y in (h / 2, -h / 2)]
    uv = [np.stack([(a / arc + 1) / 2, np.full_like(a, v)], 1) for v in (0, 1)]
    return Mesh(np.concatenate(rows), np.concatenate([n, n]), grid_indices(2, 49), np.concatenate(uv))


def character(kit, parent, name, pos=(0, 0, 0), yaw=0.0, scale=1.0, skin=SKIN[0], shirt=0x2f7de0, pants=0x33405c,
              shoes=0xf4f4f4, hair=("short", 0x3a2415), face="smile", arms=(0, 0), legs=(0, 0), extras=()):
    g = kit.g
    root = g.node(parent, name=name, pos=pos, rot=(0, yaw, 0), scale=scale)
    sit = "sit" in extras
    body = g.node(root, name=name + ".body", pos=(0, -.45 if sit else 0, 0))
    for i, s in enumerate((-1, 1)):
        leg = g.node(body, name=f"{name}.leg.{'L' if s < 0 else 'R'}", pos=(s * .18, .78, 0), rot=(-1.5 if sit else legs[i], 0, 0))
        kit.box(leg, pants, (0, -.32, 0), (.33, .66, .37), .08)
        kit.box(leg, shoes, (0, -.68, .06), (.36, .2, .5), .09, rough=.4)
        kit.box(leg, 0x2b2f38, (0, -.76, .06), (.38, .06, .52), .02)
        for j in range(3):
            kit.box(leg, 0x6b7280, (0, -.578, .12 + j * .065), (.17, .018, .025), .006)
    kit.box(body, shirt, (0, 1.13, 0), (.74, .76, .44), .11)
    kit.box(body, pants, (0, .77, 0), (.72, .14, .43), .05)
    kit.torus(body, shirt, (0, 1.5, .01), .17, .035, rot=(PI / 2, 0, 0))
    for i, s in enumerate((-1, 1)):
        arm = g.node(body, name=f"{name}.arm.{'L' if s < 0 else 'R'}", pos=(s * .5, 1.4, 0), rot=(arms[i], 0, s * .09))
        bare = "tee" in extras
        kit.box(arm, shirt, (0, -.15, 0), (.29, .36 if bare else .6, .32), .1)
        kit.box(arm, skin if bare else shirt, (0, -.44, 0), (.25, .3, .28), .09)
        kit.ball(arm, skin, (0, -.65, 0), (.13, .12, .14))
        for f in range(4):
            kit.tube(arm, skin, [(-.075 + f * .05, -.71, .03), (-.075 + f * .05, -.8, .05), (-.075 + f * .05, -.82, .09)], .023, seg=10)
        kit.tube(arm, skin, [(-s * .1, -.63, .05), (-s * .15, -.69, .11), (-s * .14, -.74, .13)], .028, seg=10)
        if "tattoo" in extras:
            ink = np.random.default_rng(7 + i)
            for _ in range(14):
                u, y = ink.uniform(-.08, .08), ink.uniform(-.56, -.34)
                for z, turn in ((.143, 0), (-.143, 0)):
                    kit.box(arm, 0x36505c, (u, y, z), (ink.uniform(.02, .065), ink.uniform(.012, .045), .006), .002, rot=(0, turn, ink.uniform(-1, 1)))
                for x in (-.128, .128):
                    kit.box(arm, 0x36505c, (x, y, u), (.006, ink.uniform(.012, .045), ink.uniform(.02, .065)), .002)
    head = g.node(body, name=name + ".head", pos=(0, 1.83, 0))
    kit.cyl(head, skin, (0, 0, 0), .31, .6, seg=56)
    kit.cyl(head, skin, (0, -.33, 0), .15, .1)
    fm = g.material(0xffffff, rough=.8, image=face_image(face), alpha=True, name="face-" + face)
    g.node(head, name=name + ".face", mesh=g.mesh("facestrip", face_strip, fm))
    style, hc = hair
    rng = np.random.default_rng(sum(map(ord, name)))
    if style != "bald":
        kit.put(head, "haircap", lambda: __import__("geometry").sphere(1, 48, 24, 0, PI * .42), hc, (0, .175, -.015), (-.14, 0, 0), (.375, .3, .375))
        kit.box(head, hc, (0, .02, -.24), (.52, .4, .2), .09)
    if style in ("messy", "short"):
        count, lift = (46, .13) if style == "messy" else (22, .07)
        for _ in range(count):
            a, q = rng.uniform(0, 2 * PI), np.sqrt(rng.uniform(0, 1))
            x, z = np.cos(a) * q * .29, np.sin(a) * q * .29 - .02
            y = .31 + (1 - q * q) * .08
            end = (x * 1.25 + rng.uniform(-.06, .06), y + lift * rng.uniform(.2, 1), z * 1.2 + .06)
            kit.tube(head, hc, [(x, y - .05, z), ((x + end[0]) / 2, y + lift * .8, (z + end[2]) / 2), end], (.055, .006), seg=8)
    elif style == "swoop":
        for k in range(9):
            x = -.24 + k * .06
            kit.tube(head, hc, [(x - .05, .28, -.18), (x, .46, .06), (x + .1, .42, .3), (x + .17, .27, .34)], (.065, .012), seg=10)
    elif style == "bun":
        kit.ball(head, hc, (0, .42, -.16), .17)
        kit.torus(head, 0xd9486e, (0, .36, -.14), .11, .022, rot=(PI / 2 + .4, 0, 0))
        for s in (-1, 1):
            kit.tube(head, hc, [(s * .18, .31, .2), (s * .33, .14, .1), (s * .32, -.1, -.02)], (.06, .03), seg=10)
    elif style == "long":
        for s in np.linspace(-1.2, 1.2, 13):
            x, z = np.sin(s) * .31, -np.cos(s) * .31
            kit.tube(head, hc, [(x * .7, .32, z * .7), (x * 1.12, .05, z * 1.12), (x * 1.18, -.38, z * 1.05)], (.07, .02), seg=10)
    elif style == "afro":
        for _ in range(60):
            v = rng.normal(size=3)
            v /= np.linalg.norm(v)
            v[1] = abs(v[1])
            if v[2] > .55 and v[1] < .6:
                continue
            kit.ball(head, hc, (v[0] * .34, .18 + v[1] * .3, v[2] * .32 - .03), .12, seg=20)
    if "shades" in extras:
        for s in (-1, 1):
            kit.box(head, 0x101018, (s * .13, .035, .335), (.2, .12, .035), .015, rough=.12, metal=.6)
            kit.box(head, 0x101018, (s * .27, .06, .2), (.025, .025, .28), .01)
        kit.box(head, 0x101018, (0, .065, .345), (.07, .025, .025), .01)
    if "glasses" in extras:
        for s in (-1, 1):
            kit.torus(head, 0x8a6a2a, (s * .125, .035, .345), .085, .012, metal=.9, rough=.3)
        kit.box(head, 0x8a6a2a, (0, .05, .35), (.08, .016, .016), .006, metal=.9, rough=.3)
    if "mustache" in extras:
        for s in (-1, 1):
            kit.tube(head, hair[1], [(0, -.085, .335), (s * .08, -.1, .335), (s * .17, -.085, .29)], (.035, .008), seg=10)
    if "chain" in extras:
        kit.tube(body, 0xd9dde6, [(-.18, 1.49, .19), (-.12, 1.33, .235), (0, 1.22, .245), (.12, 1.33, .235), (.18, 1.49, .19)], .012, seg=8, metal=1.0, rough=.25)
        kit.box(body, 0xd9dde6, (0, 1.14, .255), (.032, .14, .025), .008, metal=1.0, rough=.25)
        kit.box(body, 0xd9dde6, (0, 1.16, .255), (.09, .03, .025), .008, metal=1.0, rough=.25)
    if "print" in extras:
        for s in (-1, 1):
            leg = g.nodes[body]["children"][0 if s < 0 else 1]
            for _ in range(16):
                x, y = rng.uniform(-.11, .11), rng.uniform(-.56, -.08)
                kit.box(leg, 0x3c3f46, (x, y, .187), (rng.uniform(.02, .07), rng.uniform(.01, .035), .008), .003, rot=(0, 0, rng.uniform(-1, 1)))
    if "apron" in extras:
        kit.box(body, 0xf6f0e2, (0, .98, .232), (.56, .66, .035), .015)
        kit.box(body, 0xe2d6bc, (0, .88, .258), (.28, .16, .02), .008)
    if "chefhat" in extras:
        kit.cyl(head, 0xfafafa, (0, .42, 0), .27, .2, seg=48)
        for i in range(7):
            a = i / 7 * 2 * PI
            kit.ball(head, 0xfafafa, (np.cos(a) * .17, .57, np.sin(a) * .17), .17)
        kit.ball(head, 0xfafafa, (0, .62, 0), .19)
    if "buttons" in extras:
        for i in range(4):
            kit.ball(body, 0xf2e8c8, (0, 1.38 - i * .15, .228), (.026, .026, .012), seg=16)
    return root


def baby(kit, parent, name, pos, yaw=0.0, onesie=0x8fd3ff):
    g = kit.g
    root = g.node(parent, name=name, pos=pos, rot=(0, yaw, 0))
    kit.ball(root, onesie, (0, .27, 0), (.24, .28, .21))
    for s in (-1, 1):
        kit.tube(root, onesie, [(s * .12, .13, .08), (s * .2, .1, .3)], (.095, .075))
        kit.ball(root, SKIN[0], (s * .2, .1, .36), .07)
        kit.tube(root, onesie, [(s * .18, .38, 0), (s * .33, .28, .12)], (.075, .055))
        kit.ball(root, SKIN[0], (s * .35, .26, .14), .06)
        kit.box(root, 0x0c0c12, (s * .105, .72, .245), (.17, .1, .035), .015, rough=.12, metal=.6)
    kit.box(root, 0x0c0c12, (0, .745, .255), (.06, .022, .022), .008)
    kit.ball(root, SKIN[0], (0, .68, 0), .26, seg=56)
    kit.tube(root, 0x6b4526, [(0, .92, .02), (.04, 1.03, .06), (-.02, 1.05, .11)], (.03, .005), seg=10)
    kit.ball(root, 0xff7a9a, (0, .57, .25), (.06, .06, .035))
    kit.torus(root, 0xffd23f, (0, .57, .29), .045, .012)
    return root


def cast(kit, parent):
    """The named characters from the script, each with a different look."""
    P = lambda name, pos, **kw: character(kit, parent, name, pos, **kw)
    P("Milo", (0, 0, 1.6), yaw=.15, hair=("messy", 0x15120f), shirt=0x17171c, pants=0xcfd3da, face="worried",
      arms=(0, -2.5), extras=("tee", "chain", "tattoo", "print"))
    P("Jax", (3.2, 0, .8), yaw=-.35, skin=SKIN[1], hair=("swoop", 0xf2c14e), shirt=0x7b3ff2, pants=0x1d1d27,
      shoes=0xff4d6d, face="smirk", arms=(-.35, -2.9), legs=(0, -.25), extras=("shades",))
    P("Dad", (-3.2, 0, 1.0), yaw=.4, scale=1.14, skin=SKIN[0], hair=("short", 0x4a3424), shirt=0x3f7a4a,
      pants=0x6b5137, shoes=0x4a3020, face="flat", arms=(.12, .12), extras=("mustache", "buttons"))
    P("Baker", (-9, 0, -3.6), yaw=.25, skin=SKIN[2], hair=("short", 0x1c120c), shirt=0xe8e4dc, pants=0x3a3f4f,
      face="grin", arms=(-1.2, -1.55), extras=("apron", "chefhat", "mustache"))
    P("Grandma.Rose", (7.4, 0, .4), yaw=-PI / 2, scale=.9, hair=("bun", 0xd8d8de), shirt=0xc9588a, pants=0x6d5a86,
      face="smile", legs=(-.35, .35), arms=(.35, -.35), extras=("glasses", "buttons"))
    P("Grandma.Bea", (9.2, 0, -.7), yaw=-PI / 2, scale=.88, skin=SKIN[3], hair=("bun", 0xeeeeee), shirt=0x2f9a92,
      pants=0x4d4660, face="grin", legs=(.3, -.3), arms=(-.3, .3), extras=("glasses",))
    baby(kit, parent, "Baby.Sunny", (4.9, .02, 2.9), yaw=-.25)
    baby(kit, parent, "Baby.Pip", (5.8, .02, 2.5), yaw=-.5, onesie=0xffd45e)
    looks = [(SKIN[1], ("long", 0x5a2d18), 0xff8a3d, 0x2d4a7c, "grin"), (SKIN[3], ("afro", 0x17110d), 0xf4d03f, 0x2b2b33, "smile"),
             (SKIN[0], ("swoop", 0xb23a2a), 0x35b6d6, 0x505868, "flat"), (SKIN[2], ("long", 0x101014), 0xe4453a, 0xd8d2c4, "smirk"),
             (SKIN[0], ("bald", 0), 0x8a96a8, 0x3c4458, "open"), (SKIN[1], ("messy", 0x7a4a22), 0x5cc46a, 0x27324a, "smile")]
    spots = [(-13, .6, .9, (-2.9, 0)), (-7, 2.8, 2.7, (0, -.6)), (12.5, 1.8, -.8, (-.4, -.4)), (15, -3.4, -.4, (0, -2.8)),
             (-16, -3.2, .5, (.2, -.2)), (-1.8, -4.2, -.1, (-2.7, -2.7))]
    for i, ((sk, hr, sh, pa, fc), (x, z, yaw, arms)) in enumerate(zip(looks, spots)):
        P(f"Townsperson.{i + 1}", (x, 0, z), yaw=yaw, scale=.92 + (i % 3) * .06, skin=sk, hair=hr, shirt=sh, pants=pa, face=fc, arms=arms)
