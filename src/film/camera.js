// One unbroken camera move: smooth (Catmull-Rom) path through timed keyframes.
// [time, camera x, y, z, target x, y, z]
const KEYS = [
  [0, 34, 26, 62, 0, 11, 3],
  [4, 15, 4.5, 33, 2, 6, 6],
  [8, 9, 11, 34, 0, 8, 17],
  [12, -14, 13, 31, 0, 9, 16],
  [16, -19, 21, 14, 0, 13, 2],
  [20, -4, 17, 22, 0, 13, 5],
  [24, 3, 16.5, 17, 0, 13, 6],
  [28, 26, 28, -24, 0, 12, 0],
  [33, 62, 34, -6, 0, 10, 4],
  [38, 17, 24, -20, 0, 14, -5],
  [43, 4, 30, -34, 0, 10, 22],
  [47, -30, 16, 42, 0, 5, 28],
  [51, -14, 7, 50, 0, 6, 24],
  [56, 18, 16, 52, 0, 8, 18],
  [62, 42, 40, 78, 0, 8, 10],
];

function spline(i, k, column) {
  const at = (n) => KEYS[Math.min(KEYS.length - 1, Math.max(0, n))];
  const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
  const span = c[0] - b[0];
  const m1 = ((c[column] - a[column]) / (c[0] - a[0])) * span;
  const m2 = ((d[column] - b[column]) / (d[0] - b[0])) * span;
  const k2 = k * k;
  const k3 = k2 * k;
  return (2 * k3 - 3 * k2 + 1) * b[column] + (k3 - 2 * k2 + k) * m1 + (-2 * k3 + 3 * k2) * c[column] + (k3 - k2) * m2;
}

export function moveCamera(camera, t) {
  let i = 0;
  while (i < KEYS.length - 2 && t > KEYS[i + 1][0]) i++;
  const k = Math.min(1, Math.max(0, (t - KEYS[i][0]) / (KEYS[i + 1][0] - KEYS[i][0])));
  camera.position.set(spline(i, k, 1), spline(i, k, 2), spline(i, k, 3));
  camera.lookAt(spline(i, k, 4), spline(i, k, 5), spline(i, k, 6));
}
