"""High-poly procedural meshes and a minimal binary glTF (.glb) writer. Needs numpy and Pillow."""
import io, json, struct
import numpy as np

PI = np.pi


def _norm(v):
    l = np.linalg.norm(v, axis=-1, keepdims=True)
    return v / np.where(l < 1e-9, 1, l)


class Mesh:
    def __init__(self, pos, nrm, idx, uv=None):
        self.pos = np.asarray(pos, np.float32).reshape(-1, 3)
        self.nrm = np.asarray(nrm, np.float32).reshape(-1, 3)
        self.idx = np.asarray(idx, np.uint32).reshape(-1)
        self.uv = None if uv is None else np.asarray(uv, np.float32).reshape(-1, 2)


def grid_indices(rows, cols, flip=False):
    a = (np.arange(rows - 1)[:, None] * cols + np.arange(cols - 1)[None, :]).ravel()
    b = a + cols
    t = np.stack([a, b, a + 1, b, b + 1, a + 1], 1)
    if flip:
        t = t[:, [0, 2, 1, 3, 5, 4]]
    return t.ravel()


def merge(meshes):
    off, idx = 0, []
    for m in meshes:
        idx.append(m.idx + off)
        off += len(m.pos)
    return Mesh(np.concatenate([m.pos for m in meshes]), np.concatenate([m.nrm for m in meshes]), np.concatenate(idx))


def rounded_box(sx, sy, sz, r=None, k=7):
    """Box with smooth rounded edges. k = segments per corner arc."""
    half = np.array([sx, sy, sz]) / 2
    r = min(half) * 0.35 if r is None else min(r, min(half) * 0.999)
    parts = []
    for a in range(3):
        u, v = (a + 1) % 3, (a + 2) % 3
        axis = []
        for t in (u, v):
            lo = -half[t] + r * (1 - np.tan((1 - np.arange(k + 1) / k) * PI / 4))
            axis.append(np.concatenate([lo, -lo[::-1]]))
        gu, gv = np.meshgrid(axis[0], axis[1], indexing="ij")
        for s in (-1, 1):
            q = np.zeros(gu.shape + (3,))
            q[..., a], q[..., u], q[..., v] = s * half[a], gu, gv
            c = np.clip(q, -(half - r), half - r)
            d = _norm(q - c)
            parts.append(Mesh(c + d * r, d, grid_indices(*gu.shape, flip=s < 0)))
    return merge(parts)


def sphere(r=1.0, seg=48, rings=32, t0=0.0, t1=PI):
    t = np.linspace(t0, t1, rings + 1)[:, None]
    f = np.linspace(0, 2 * PI, seg + 1)[None, :]
    n = np.stack([np.sin(t) * np.cos(f), np.cos(t) * np.ones_like(f), np.sin(t) * np.sin(f)], -1)
    return Mesh(n * r, n, grid_indices(rings + 1, seg + 1))


def lathe(profile, seg=64, smooth=6):
    """Revolve a (radius, y) profile, smoothed with Catmull-Rom, around the Y axis."""
    p = np.asarray(profile, float)
    pts = []
    for i in range(len(p) - 1):
        p0, p1, p2, p3 = p[max(i - 1, 0)], p[i], p[i + 1], p[min(i + 2, len(p) - 1)]
        for u in np.arange(smooth) / smooth:
            pts.append(.5 * (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (3 * p1 - p0 - 3 * p2 + p3) * u ** 3))
    pts = np.array(pts + [p[-1]])
    tan = np.gradient(pts, axis=0)
    n2 = _norm(np.stack([tan[:, 1], -tan[:, 0]], 1))
    f = np.linspace(0, 2 * PI, seg + 1)
    c, s = np.cos(f), np.sin(f)
    pos = np.stack([pts[:, :1] * c, pts[:, 1:] * np.ones_like(f), pts[:, :1] * s], -1)
    nrm = np.stack([n2[:, :1] * c, n2[:, 1:] * np.ones_like(f), n2[:, :1] * s], -1)
    return Mesh(pos, nrm, grid_indices(len(pts), seg + 1, flip=True))


def cylinder(r=1.0, h=1.0, top=None, bevel=None, seg=48):
    top = r if top is None else top
    b = min(r, h) * 0.12 if bevel is None else bevel
    b = max(1e-3, min(b, h / 3, r / 2))
    y0, y1 = -h / 2, h / 2
    prof = [(0, y0), (r - b, y0), (r - b * .3, y0 + b * .15), (r, y0 + b)]
    if top > b:
        prof += [(top, y1 - b), (top - b * .3, y1 - b * .15), (top - b, y1), (0, y1)]
    else:
        prof += [(max(top, .01), y1 - b), (0, y1)]
    return lathe(prof, seg, smooth=3)


def tube(points, radius, seg=20, smooth=12):
    """Tube along a smooth path. radius is a number or a (start, end) pair."""
    p = np.asarray(points, float)
    path = []
    for i in range(len(p) - 1):
        p0, p1, p2, p3 = p[max(i - 1, 0)], p[i], p[i + 1], p[min(i + 2, len(p) - 1)]
        for u in np.arange(smooth) / smooth:
            path.append(.5 * (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (3 * p1 - p0 - 3 * p2 + p3) * u ** 3))
    path = np.array(path + [p[-1]])
    tan = _norm(np.gradient(path, axis=0))
    ref = np.array([0, 1, 0.0]) if abs(tan[0][1]) < .9 else np.array([1, 0, 0.0])
    side = _norm(np.cross(tan[0], ref))
    rad = np.linspace(*((radius, radius) if np.isscalar(radius) else radius), len(path))
    f = np.linspace(0, 2 * PI, seg + 1)[:, None]
    pos, nrm = [], []
    for q, t, rr in zip(path, tan, rad):
        side = _norm(side - t * np.dot(side, t))
        other = np.cross(t, side)
        n = np.cos(f) * side + np.sin(f) * other
        pos.append(q + n * rr)
        nrm.append(n)
    parts = [Mesh(np.array(pos), np.array(nrm), grid_indices(len(path), seg + 1, flip=True))]
    for q, t, rr in ((path[0], -tan[0], rad[0]), (path[-1], tan[-1], rad[-1])):
        cap = sphere(rr, seg, 8)
        parts.append(Mesh(cap.pos + q, cap.nrm, cap.idx))
    return merge(parts)


def torus(R=1.0, r=0.1, arc=2 * PI, seg=72, sides=20):
    a = np.linspace(0, arc, seg + 1)[:, None]
    b = np.linspace(0, 2 * PI, sides + 1)[None, :]
    n = np.stack([np.cos(b) * np.cos(a), np.cos(b) * np.sin(a), np.sin(b) * np.ones_like(a)], -1)
    c = np.stack([np.cos(a) * R * np.ones_like(b), np.sin(a) * R * np.ones_like(b), np.zeros_like(a * b)], -1)
    return Mesh(c + n * r, n, grid_indices(seg + 1, sides + 1))


def _hash(x, y, z):
    v = np.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453
    return v - np.floor(v)


def noise(p):
    i = np.floor(p)
    f = p - i
    f = f * f * (3 - 2 * f)
    out = 0
    for k in range(8):
        o = np.array([k & 1, k >> 1 & 1, k >> 2 & 1])
        w = np.prod(np.where(o, f, 1 - f), axis=-1)
        c = i + o
        out = out + _hash(c[..., 0], c[..., 1], c[..., 2]) * w
    return out


def fbm(p, octaves=4):
    return sum(noise(p * 2 ** i + i * 17.3) * .5 ** i for i in range(octaves)) / (2 - .5 ** (octaves - 1))


def surface_normals(pos, idx):
    t = idx.reshape(-1, 3)
    fn = np.cross(pos[t[:, 1]] - pos[t[:, 0]], pos[t[:, 2]] - pos[t[:, 0]])
    n = np.zeros_like(pos)
    for k in range(3):
        np.add.at(n, t[:, k], fn)
    return _norm(n)


def blob(r=1.0, rough=.25, freq=2.0, seed=0, seg=64, rings=48, squash=1.0):
    """Lumpy sphere for rocks, leaf clumps and clouds."""
    s = sphere(1, seg, rings)
    d = s.pos.astype(float)
    k = 1 + (fbm(d * freq + seed) - .5) * 2 * rough
    pos = d * (r * k)[:, None]
    pos[:, 1] *= squash
    n = surface_normals(pos, s.idx)
    # weld the seam and poles so shading stays smooth
    _, inv = np.unique(np.round(pos, 4), axis=0, return_inverse=True)
    acc = np.zeros((inv.max() + 1, 3))
    np.add.at(acc, inv, n)
    n = _norm(acc)[inv]
    if np.mean(np.sum(n * d, 1)) < 0:
        n = -n
    return Mesh(pos, n, s.idx)


def quad_to_outward(mesh):
    """Make triangle winding agree with vertex normals (glTF culls back faces)."""
    t = mesh.idx.reshape(-1, 3).copy()
    fn = np.cross(mesh.pos[t[:, 1]] - mesh.pos[t[:, 0]], mesh.pos[t[:, 2]] - mesh.pos[t[:, 0]])
    bad = np.sum(fn * mesh.nrm[t].sum(1), 1) < 0
    t[bad] = t[bad][:, [0, 2, 1]]
    mesh.idx = t.ravel()
    return mesh


def quat(rx=0, ry=0, rz=0):
    """Quaternion (x, y, z, w) for intrinsic XYZ rotation."""
    def q(axis, a):
        v = [0, 0, 0, np.cos(a / 2)]
        v[axis] = np.sin(a / 2)
        return v

    def mul(a, b):
        ax, ay, az, aw = a
        bx, by, bz, bw = b
        return [aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx,
                aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz]

    return [float(v) for v in mul(mul(q(0, rx), q(1, ry)), q(2, rz))]


class GLB:
    def __init__(self):
        self.bin = bytearray()
        self.views, self.accessors, self.meshes, self.nodes = [], [], [], []
        self.materials, self.textures, self.images = [], [], []
        self._geo, self._mesh, self._mat = {}, {}, {}
        self.roots = []
        self.tris_unique = self.tris_total = 0
        self._tri = []

    def _view(self, data, target=None):
        while len(self.bin) % 4:
            self.bin.append(0)
        v = {"buffer": 0, "byteOffset": len(self.bin), "byteLength": len(data)}
        if target:
            v["target"] = target
        self.bin += data
        self.views.append(v)
        return len(self.views) - 1

    def _acc(self, arr, ctype, typ, target, bounds=False):
        a = {"bufferView": self._view(arr.tobytes(), target), "componentType": ctype, "count": len(arr), "type": typ}
        if bounds:
            a["min"], a["max"] = arr.min(0).tolist(), arr.max(0).tolist()
        self.accessors.append(a)
        return len(self.accessors) - 1

    def material(self, color, rough=.65, metal=0.0, emit=0.0, image=None, alpha=False, name=None):
        key = (color, rough, metal, emit, id(image), alpha, name)
        if key in self._mat:
            return self._mat[key]
        lin = [((color >> s & 255) / 255) ** 2.2 for s in (16, 8, 0)]
        m = {"pbrMetallicRoughness": {"baseColorFactor": lin + [1], "metallicFactor": metal, "roughnessFactor": rough}}
        if emit:
            m["emissiveFactor"] = [min(1, c * emit) for c in lin]
        if image is not None:
            buf = io.BytesIO()
            image.save(buf, "PNG")
            self.images.append({"bufferView": self._view(buf.getvalue()), "mimeType": "image/png"})
            self.textures.append({"source": len(self.images) - 1})
            m["pbrMetallicRoughness"]["baseColorTexture"] = {"index": len(self.textures) - 1}
        if alpha:
            m["alphaMode"], m["alphaCutoff"] = "MASK", .5
        if name:
            m["name"] = name
        self.materials.append(m)
        self._mat[key] = len(self.materials) - 1
        return self._mat[key]

    def mesh(self, key, build, mat):
        """Geometry is built once per key and shared; one glTF mesh per (geometry, material)."""
        if key not in self._geo:
            m = quad_to_outward(build())
            attrs = {"POSITION": self._acc(m.pos, 5126, "VEC3", 34962, True),
                     "NORMAL": self._acc(m.nrm, 5126, "VEC3", 34962)}
            if m.uv is not None:
                attrs["TEXCOORD_0"] = self._acc(m.uv, 5126, "VEC2", 34962)
            small = len(m.pos) < 65535
            ind = self._acc(m.idx.astype(np.uint16 if small else np.uint32), 5123 if small else 5125, "SCALAR", 34963)
            self._geo[key] = (attrs, ind, len(m.idx) // 3)
            self.tris_unique += len(m.idx) // 3
        if (key, mat) not in self._mesh:
            attrs, ind, tris = self._geo[key]
            self.meshes.append({"primitives": [{"attributes": attrs, "indices": ind, "material": mat}]})
            self._tri.append(tris)
            self._mesh[(key, mat)] = len(self.meshes) - 1
        return self._mesh[(key, mat)]

    def node(self, parent=None, name=None, pos=(0, 0, 0), rot=(0, 0, 0), scale=None, mesh=None):
        n = {"translation": [float(v) for v in pos], "rotation": quat(*rot)}
        if scale is not None:
            n["scale"] = [float(v) for v in ((scale,) * 3 if np.isscalar(scale) else scale)]
        if name:
            n["name"] = name
        if mesh is not None:
            n["mesh"] = mesh
            self.tris_total += self._tri[mesh]
        self.nodes.append(n)
        i = len(self.nodes) - 1
        if parent is None:
            self.roots.append(i)
        else:
            self.nodes[parent].setdefault("children", []).append(i)
        return i

    def save(self, path):
        doc = {"asset": {"version": "2.0", "generator": "aura-town/build_world.py"}, "scene": 0,
               "scenes": [{"nodes": self.roots}], "nodes": self.nodes, "meshes": self.meshes,
               "materials": self.materials, "accessors": self.accessors, "bufferViews": self.views,
               "buffers": [{"byteLength": len(self.bin)}]}
        if self.images:
            doc["images"], doc["textures"] = self.images, self.textures
        js = json.dumps(doc, separators=(",", ":")).encode()
        js += b" " * (-len(js) % 4)
        data = bytes(self.bin) + b"\0" * (-len(self.bin) % 4)
        with open(path, "wb") as f:
            f.write(struct.pack("<III", 0x46546C67, 2, 28 + len(js) + len(data)))
            f.write(struct.pack("<II", len(js), 0x4E4F534A) + js)
            f.write(struct.pack("<II", len(data), 0x004E4942) + data)


class Kit:
    """Short helpers that place shared high-poly parts under a parent node."""

    def __init__(self, glb):
        self.g = glb

    def put(self, parent, key, build, color, pos=(0, 0, 0), rot=(0, 0, 0), scale=None, **mat):
        mi = self.g.material(color, **mat)
        return self.g.node(parent, pos=pos, rot=rot, scale=scale, mesh=self.g.mesh(key, build, mi))

    def box(self, p, color, pos, size, r=None, rot=(0, 0, 0), k=6, **mat):
        s = tuple(round(float(v), 3) for v in size)
        return self.put(p, ("box", s, r, k), lambda: rounded_box(*s, r, k), color, pos, rot, **mat)

    def ball(self, p, color, pos, size, rot=(0, 0, 0), seg=40, **mat):
        s = (size,) * 3 if np.isscalar(size) else size
        return self.put(p, ("ball", seg), lambda: sphere(1, seg, seg * 2 // 3), color, pos, rot, s, **mat)

    def cyl(self, p, color, pos, r, h, top=None, rot=(0, 0, 0), seg=40, **mat):
        key = ("cyl", round(r, 3), round(h, 3), None if top is None else round(top, 3), seg)
        return self.put(p, key, lambda: cylinder(r, h, top, seg=seg), color, pos, rot, **mat)

    def torus(self, p, color, pos, R, r, arc=2 * PI, rot=(0, 0, 0), **mat):
        key = ("torus", round(R, 3), round(r, 3), round(arc, 3))
        return self.put(p, key, lambda: torus(R, r, arc), color, pos, rot, **mat)

    def tube(self, p, color, points, radius, seg=20, **mat):
        key = ("tube", str(np.round(np.array(points, float), 3).tolist()), str(radius), seg)
        return self.put(p, key, lambda: tube(points, radius, seg), color, **mat)
