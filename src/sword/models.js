// Procedural modelling: every shape and texture is generated in code.
import { createPBR } from './pbr.js';

export function createModels(THREE) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const std = (color, roughness = 0.75, metalness = 0, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...more });
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  const paint = (size, draw, rx = 1, ry = 1) => {
    const c = document.createElement('canvas'); c.width = c.height = size;
    draw(c.getContext('2d'), size);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const speckle = (base, tones, n, w, h, rx, ry) => paint(512, (g, s) => {
    g.fillStyle = base; g.fillRect(0, 0, s, s);
    for (let i = 0; i < n; i++) { g.fillStyle = tones[i % tones.length]; g.fillRect(rnd() * s, rnd() * s, w, h * (0.5 + rnd())); }
  }, rx, ry);
  const mailTex = paint(256, (g, s) => {
    g.fillStyle = '#4a4f57'; g.fillRect(0, 0, s, s); g.lineWidth = 4;
    for (let r = 0; r <= 16; r++) for (let c = 0; c <= 16; c++) {
      g.strokeStyle = r % 2 ? '#cfd5dc' : '#aab1ba';
      g.beginPath(); g.arc(c * 16 + (r % 2) * 8, r * 16, 8, 0, Math.PI * 2); g.stroke();
    }
  }, 6, 3);

  const pbr = createPBR(THREE);
  // Physical material using one set of maps; the roughness map holds the real values.
  const phys = (color, metalness, maps, more = {}) =>
    new THREE.MeshPhysicalMaterial({ color, metalness, roughness: 1, ...maps, ...more });
  const both = { side: THREE.DoubleSide };
  const M = {
    plate: phys(0x737d8a, 1, pbr.hammered, { clearcoat: 0.5, clearcoatRoughness: 0.15, ...both }),
    steel: phys(0xdfe4ea, 1, pbr.brushed, both),
    blued: phys(0x8d949c, 0.95, pbr.brushed),
    mail: phys(0xffffff, 0.9, pbr.rings, { map: mailTex, ...both }),
    brass: phys(0xd4a84b, 1, pbr.hammered),
    skin: phys(0xd9a37c, 0, pbr.pores, { sheen: 0.4, sheenColor: new THREE.Color(0xff9c80), sheenRoughness: 0.6 }),
    leather: phys(0x5a3720, 0, pbr.grain, { clearcoat: 0.15, clearcoatRoughness: 0.6 }),
    cloth: phys(0x1f6f6b, 0, pbr.weave, { sheen: 1, sheenColor: new THREE.Color(0x7fd6cf), sheenRoughness: 0.5, ...both }),
    dark: phys(0x2b2f36, 0, pbr.weave),
    red: phys(0xb3261e, 0, pbr.weave, { sheen: 1, sheenColor: new THREE.Color(0xff7a6b) }),
    white: phys(0xffffff, 0, {}, { roughness: 0.2, clearcoat: 1 }),
    iris: phys(0x1b2430, 0, {}, { roughness: 0.1, clearcoat: 1 }),
    lip: phys(0x8a4b3c, 0, pbr.pores),
  };

  const add = (p, geo, mat, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
    p.add(m); return m;
  };
  const ball = (p, r, mat, x, y, z) => add(p, new THREE.SphereGeometry(r, 24, 18), mat, x, y, z);
  const box = (p, w, h, d, mat, x, y, z) => add(p, new THREE.BoxGeometry(w, h, d), mat, x, y, z);
  const cyl = (p, rt, rb, h, mat, x, y, z, n = 24) => add(p, new THREE.CylinderGeometry(rt, rb, h, n), mat, x, y, z);
  // Surface of revolution from [radius, height] pairs, listed bottom to top.
  const lathe = (pts, n = 48, from = 0, len = Math.PI * 2) =>
    new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n, from, len);
  // Pushes vertices in and out around the axis, for quilting, pleats and flutes.
  const fold = (geo, count, depth) => {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      const k = 1 + depth * (Math.abs(Math.sin(Math.atan2(z, x) * count / 2)) - 0.6);
      p.setX(i, x * k); p.setZ(i, z * k);
    }
    geo.computeVertexNormals(); return geo;
  };
  const tube = (p, points, r, mat) =>
    add(p, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 20, r, 10), mat);

  // Blade: a diamond cross-section lofted along its length.
  function blade(stations) {
    const ring = ([y, w, t]) => [V(w, y, 0), V(0, y, t), V(-w, y, 0), V(0, y, -t)];
    const pos = [], uv = [];
    for (let i = 0; i < stations.length - 1; i++) {
      const a = ring(stations[i]), b = ring(stations[i + 1]);
      for (let j = 0; j < 4; j++) {
        const k = (j + 1) % 4;
        for (const v of [a[j], b[k], a[k], a[j], b[j], b[k]]) {
          pos.push(v.x, v.y, v.z); uv.push((v.x + v.z) * 8, v.y);
        }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.computeVertexNormals(); return geo;
  }

  // Sword: origin at the pommel, tip along +y.
  function sword() {
    const g = new THREE.Group();
    const pommel = cyl(g, 0.05, 0.05, 0.03, M.brass, 0, 0, 0); pommel.rotation.x = Math.PI / 2;
    ball(g, 0.022, M.brass, 0, 0, 0).scale.z = 1.2;
    add(g, lathe([[0.022, 0.04], [0.027, 0.17], [0.02, 0.29]], 20), M.leather);
    for (let y = 0.06; y < 0.29; y += 0.028) add(g, new THREE.TorusGeometry(0.0245, 0.004, 6, 20), M.dark, 0, y, 0).rotation.x = Math.PI / 2;
    tube(g, [V(-0.18, 0.34), V(-0.09, 0.305), V(0, 0.3), V(0.09, 0.305), V(0.18, 0.34)], 0.022, M.brass);
    for (const s of [-1, 1]) ball(g, 0.032, M.brass, s * 0.18, 0.34, 0);
    box(g, 0.085, 0.05, 0.045, M.brass, 0, 0.305, 0);
    add(g, blade([[0.32, 0.034, 0.008], [1.0, 0.029, 0.007], [1.28, 0.021, 0.005], [1.43, 0, 0]]), M.steel);
    box(g, 0.01, 0.68, 0.017, M.blued, 0, 0.68, 0);
    return g;
  }

  // A hand closed round the y axis: palm behind, curled fingers in front.
  function hand(mat) {
    const g = new THREE.Group();
    ball(g, 0.042, mat, 0, 0, -0.05).scale.set(1.1, 1.45, 0.7);
    for (let j = 0; j < 4; j++) {
      const y = 0.042 - j * 0.028;
      const pts = [0, 1, 2, 3, 4, 5].map((i) => {
        const a = -Math.PI / 2 + i * 0.86;
        return V(Math.cos(a) * 0.043, y, Math.sin(a) * 0.043);
      });
      tube(g, pts, 0.0125, mat);
      ball(g, 0.0125, mat, pts[5].x, y, pts[5].z);
    }
    tube(g, [V(-0.02, 0.02, -0.05), V(-0.05, 0.045, 0), V(-0.025, 0.062, 0.035)], 0.015, mat);
    return g;
  }

  // A muscle- or plate-shaped limb stretched between two points.
  function limb(p, r1, r2, mat, quilted) {
    const geo = lathe([[r1 * 0.9, -0.5], [r1 * 1.12, -0.25], [r1, 0], [r2 * 1.05, 0.3], [r2, 0.5]], 32);
    const m = add(p, quilted ? fold(geo, 10, 0.1) : geo, mat);
    m.userData.set = (a, b) => {
      const d = b.clone().sub(a);
      m.position.copy(a).addScaledVector(d, 0.5);
      m.scale.set(1, d.length(), 1);
      m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
    };
    return m;
  }

  return { V, std, rnd, paint, speckle, pbr, M, add, ball, box, cyl, lathe, fold, tube, limb, sword, hand };
}
