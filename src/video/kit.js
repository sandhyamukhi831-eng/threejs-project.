// Shared building blocks: seeded random, materials, painted textures, mesh helpers.
import { cardTexture } from './cards.js';

export const smooth = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
export const rand = (i) => { const s = Math.sin(i * 91.7) * 43758.5; return s - Math.floor(s); };

export function createKit(THREE) {
  const canvasTex = (w, h, draw, repeat) => {
    const t = cardTexture(THREE, w, h, draw);
    if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
    return t;
  };
  // Speckles and streaks so painted surfaces do not look like flat plastic
  const grime = (base, seed, repeat = [2, 2]) => canvasTex(512, 512, (g) => {
    g.fillStyle = base; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = i % 3 ? 'rgba(60,35,20,.09)' : 'rgba(255,255,255,.12)';
      g.fillRect(rand(i + seed) * 512, rand(i + seed + 1) * 512, 1 + rand(i + 2) * 4, 1 + rand(i + 3) * (i % 40 ? 4 : 34));
    }
  }, repeat);
  const mat = (color, extra) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, envMapIntensity: 0.6, ...extra });
  const painted = (color, seed, extra) => mat('#ffffff', { map: grime(color, seed), roughness: 0.5, ...extra });
  const add = (parent, geo, m, x = 0, y = 0, z = 0) => {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const box = (p, w, h, d, m, x, y, z) => add(p, new THREE.BoxGeometry(w, h, d), m, x, y, z);
  const cyl = (p, r, h, m, x, y, z, seg = 24) => add(p, new THREE.CylinderGeometry(r, r, h, seg), m, x, y, z);
  const ball = (p, r, m, x, y, z) => add(p, new THREE.SphereGeometry(r, 24, 16), m, x, y, z);
  const ring = (p, r, tube, m, x, y, z) => add(p, new THREE.TorusGeometry(r, tube, 14, 56), m, x, y, z);
  const pipe = (p, points, r, m) => add(p, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((v) => new THREE.Vector3(...v))), 60, r, 12), m);
  const label = (p, w, h, text, bg, fg, x, y, z) => add(p, new THREE.PlaneGeometry(w, h), mat('#ffffff', {
    map: canvasTex(512, Math.round((512 * h) / w), (g, cw, ch) => {
      g.fillStyle = bg; g.fillRect(0, 0, cw, ch);
      g.strokeStyle = fg; g.lineWidth = 12; g.strokeRect(14, 14, cw - 28, ch - 28);
      g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `900 ${Math.min(ch * 0.5, 120)}px Arial`; g.fillText(text, cw / 2, ch / 2, cw - 60);
    }),
  }), x, y, z);
  return { canvasTex, grime, mat, painted, add, box, cyl, ball, ring, pipe, label };
}
