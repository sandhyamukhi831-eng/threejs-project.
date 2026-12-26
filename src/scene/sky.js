import * as THREE from 'three';

export function createSky(uniforms) {
  const group = new THREE.Group();

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(180, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms,
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `
        uniform vec3 uHorizon, uZenith, uGlow;
        uniform float uTime;
        varying vec3 vDir;
        void main() {
          float h = clamp(vDir.y, 0.0, 1.0);
          vec3 col = mix(uHorizon, uZenith, pow(h, 0.45));
          float a = atan(vDir.z, vDir.x);
          float band = sin(a * 3.0 + uTime * 0.15) * 0.07 + sin(a * 7.0 - uTime * 0.1) * 0.03;
          col += uGlow * 0.12 * exp(-pow((vDir.y - 0.28 - band) * 11.0, 2.0));
          gl_FragColor = vec4(col, 1.0);
        }`,
    })
  );

  const positions = new Float32Array(1500 * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < 1500; i++) {
    v.randomDirection();
    v.y = Math.abs(v.y) * 0.95 + 0.05;
    v.normalize().multiplyScalar(160);
    v.toArray(positions, i * 3);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const stars = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({ color: 0xffffff, size: 1.4, sizeAttenuation: false })
  );

  group.add(dome, stars);
  return group;
}
