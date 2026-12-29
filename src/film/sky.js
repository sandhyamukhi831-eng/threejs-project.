import * as THREE from 'three';
import { geo, mat, mesh, random } from './kit.js';
import { MOODS } from './story.js';

export function createSky(scene) {
  const uniforms = { top: { value: new THREE.Color() }, low: { value: new THREE.Color() } };
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(900, 32, 16),
    new THREE.ShaderMaterial({
      uniforms,
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `uniform vec3 top; uniform vec3 low; varying vec3 p;
        void main(){ float h = clamp(normalize(p).y * 1.8, 0.0, 1.0);
        gl_FragColor = vec4(mix(low, top, h), 1.0);
        #include <colorspace_fragment>
        }`,
    })
  );
  scene.add(dome);
  scene.fog = new THREE.Fog(0xbfe6ff, 130, 520);

  const sun = new THREE.DirectionalLight();
  sun.position.set(45, 70, 35);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -55, right: 55, top: 55, bottom: -55, far: 220 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.04;
  const fill = new THREE.HemisphereLight(0xcfe4ff, 0x6b5a48, 1);
  scene.add(sun, fill);

  const rnd = random(7);
  const clouds = [];
  const white = mat(0xffffff, { emissive: 0x333344, fog: false });
  for (let i = 0; i < 22; i++) {
    const cloud = new THREE.Group();
    for (let j = 0; j < 6; j++) {
      const s = 7 + rnd() * 10;
      mesh(geo.rock, white, [s * 1.3, s * 0.7, s], [(j - 2.5) * 9, rnd() * 5, rnd() * 8], cloud).castShadow = false;
    }
    const angle = (i / 22) * Math.PI * 2;
    const r = 260 + rnd() * 200;
    cloud.position.set(Math.cos(angle) * r, 75 + rnd() * 110, Math.sin(angle) * r);
    scene.add(cloud);
    clouds.push(cloud);
  }

  const starPositions = [];
  for (let i = 0; i < 700; i++) {
    const a = rnd() * Math.PI * 2;
    const y = 0.12 + rnd() * 0.85;
    const r = Math.sqrt(1 - y * y);
    starPositions.push(Math.cos(a) * r * 800, y * 800, Math.sin(a) * r * 800);
  }
  const starGeometry = new THREE.BufferGeometry();
  starGeometry.setAttribute('position', new THREE.Float32BufferAttribute(starPositions, 3));
  const stars = new THREE.Points(starGeometry, new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, transparent: true, fog: false }));
  scene.add(stars);

  const a = new THREE.Color();
  return {
    update(t) {
      let i = 0;
      while (i < MOODS.length - 2 && t > MOODS[i + 1].t) i++;
      const from = MOODS[i];
      const to = MOODS[i + 1];
      const k = Math.min(1, Math.max(0, (t - from.t) / (to.t - from.t)));
      uniforms.top.value.set(from.top).lerp(a.set(to.top), k);
      uniforms.low.value.set(from.low).lerp(a.set(to.low), k);
      scene.fog.color.copy(uniforms.low.value);
      sun.color.set(from.sun).lerp(a.set(to.sun), k);
      sun.intensity = from.sunPower + (to.sunPower - from.sunPower) * k;
      fill.intensity = from.fill + (to.fill - from.fill) * k;
      const glow = from.glow + (to.glow - from.glow) * k;
      stars.material.opacity = Math.max(0, glow - 0.6);
      clouds.forEach((c, n) => (c.rotation.y = Math.sin(t * 0.05 + n) * 0.1));
      return glow;
    },
  };
}
