// PBR surface maps, generated in code: a height field becomes a normal map and a roughness map.
export function createPBR(THREE) {
  // Deterministic value noise that tiles over the unit square.
  const hash = (x, y) => {
    const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };
  const noise = (u, v, fx, fy = fx) => {
    const x = u * fx, y = v * fy, i = Math.floor(x), j = Math.floor(y);
    const a = x - i, b = y - j, sx = a * a * (3 - 2 * a), sy = b * b * (3 - 2 * b);
    const h = (p, q) => hash(p % fx, q % fy);
    const top = h(i, j) + (h(i + 1, j) - h(i, j)) * sx;
    const bottom = h(i, j + 1) + (h(i + 1, j + 1) - h(i, j + 1)) * sx;
    return top + (bottom - top) * sy;
  };

  const texture = (size, pixel, repeat) => {
    const c = document.createElement('canvas'); c.width = c.height = size;
    const g = c.getContext('2d'), img = g.createImageData(size, size);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const [r, gr, b] = pixel(x, y), i = (y * size + x) * 4;
      img.data[i] = r; img.data[i + 1] = gr; img.data[i + 2] = b; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat);
    return t;
  };

  // height(u, v) and rough(u, v) both return 0..1.
  const surface = (height, rough, { repeat = [1, 1], bump = 2, size = 256 } = {}) => {
    const h = new Float32Array(size * size);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) h[y * size + x] = height(x / size, y / size);
    const at = (x, y) => h[((y + size) % size) * size + ((x + size) % size)];
    const normalMap = texture(size, (x, y) => {
      const dx = (at(x - 1, y) - at(x + 1, y)) * bump, dy = (at(x, y + 1) - at(x, y - 1)) * bump;
      const len = Math.hypot(dx, dy, 1);
      return [(dx / len + 1) * 127.5, (dy / len + 1) * 127.5, (1 / len + 1) * 127.5];
    }, repeat);
    const roughnessMap = texture(size, (x, y) => {
      const r = Math.round(rough(x / size, y / size) * 255);
      return [r, r, r];
    }, repeat);
    return { normalMap, roughnessMap };
  };

  const hammered = surface(
    (u, v) => noise(u, v, 8) * 0.8 + noise(u, v, 64) * 0.08,
    (u, v) => 0.2 + noise(u, v, 6) * 0.18 + (noise(u, v, 4, 128) > 0.78 ? 0.2 : 0),
    { repeat: [2, 2], bump: 2.5 });
  const brushed = surface(
    (u, v) => noise(u, v, 128, 4) * 0.25,
    (u, v) => 0.14 + noise(u, v, 96, 3) * 0.2,
    { bump: 1.2 });
  const weave = surface(
    (u, v) => Math.abs(Math.sin(u * Math.PI * 32)) * 0.5 + Math.abs(Math.sin(v * Math.PI * 32)) * 0.5,
    (u, v) => 0.82 + noise(u, v, 32) * 0.18,
    { repeat: [6, 6], bump: 2 });
  const grain = surface(
    (u, v) => noise(u, v, 32) * 0.7 + noise(u, v, 96) * 0.3,
    (u, v) => 0.48 + noise(u, v, 16) * 0.3,
    { repeat: [3, 3], bump: 3 });
  const pores = surface(
    (u, v) => noise(u, v, 96) * 0.25,
    (u, v) => 0.48 + noise(u, v, 24) * 0.16,
    { repeat: [2, 2], bump: 1.2 });
  const rings = surface(
    (u, v) => {
      let top = 0;
      const row = Math.floor(v * 16);
      for (let r = row - 1; r <= row + 1; r++) {
        const shift = ((r % 2) + 2) % 2 * 0.5;
        const dx = u * 16 - shift - Math.round(u * 16 - shift), dy = v * 16 - r - 0.5;
        top = Math.max(top, 1 - Math.abs(Math.hypot(dx, dy) - 0.45) / 0.18);
      }
      return top;
    },
    (u, v) => 0.3 + noise(u, v, 32) * 0.25,
    { repeat: [6, 3], bump: 4 });
  const planks = surface(
    (u, v) => noise(u, v, 48, 3) * 0.8 + noise(u, v, 128, 8) * 0.2,
    (u, v) => 0.7 + noise(u, v, 24, 2) * 0.25,
    { bump: 3 });
  const blocks = surface(
    (u, v) => {
      const row = Math.floor(v * 8), x = u * 4 + (row % 2) * 0.5, y = v * 8;
      const joint = x - Math.floor(x) < 0.03 || y - Math.floor(y) < 0.09;
      return joint ? 0 : 0.7 + noise(u, v, 96) * 0.3;
    },
    (u, v) => 0.85 + noise(u, v, 32) * 0.15,
    { bump: 4, size: 512 });
  const soil = surface(
    (u, v) => noise(u, v, 24) * 0.6 + noise(u, v, 96) * 0.4,
    () => 0.95,
    { repeat: [40, 40], bump: 3 });

  return { hammered, brushed, weave, grain, pores, rings, planks, blocks, soil };
}
