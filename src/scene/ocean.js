import * as THREE from 'three';

export function createOcean(uniforms) {
  const ocean = new THREE.Mesh(
    new THREE.PlaneGeometry(400, 400),
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader: `
        varying vec3 vPos;
        void main() {
          vPos = (modelMatrix * vec4(position, 1.0)).xyz;
          gl_Position = projectionMatrix * viewMatrix * vec4(vPos, 1.0);
        }`,
      fragmentShader: `
        uniform vec3 uHorizon, uZenith, uGlow;
        uniform float uTime, uPulse;
        varying vec3 vPos;
        void main() {
          float d = length(vPos.xz);
          float w = sin(vPos.x * 1.3 + uTime) * sin(vPos.z * 1.7 - uTime * 0.8)
                  + sin(d * 3.0 - uTime * 2.0) * 0.6;
          vec3 col = uZenith * 0.35 + uGlow * max(w, 0.0) * 0.22 * exp(-d * 0.16);
          // shimmering reflection stretched toward the camera
          vec2 toCam = normalize(cameraPosition.xz);
          float side = abs(vPos.x * toCam.y - vPos.z * toCam.x);
          col += uGlow * exp(-side * 1.6) * exp(-d * 0.11) * (0.25 + 0.2 * w);
          // shockwave from a click
          col += uGlow * exp(-pow((d - uPulse * 9.0) * 2.2, 2.0)) * exp(-uPulse * 0.9);
          col = mix(col, uHorizon, smoothstep(25.0, 150.0, d));
          gl_FragColor = vec4(col, 1.0);
        }`,
    })
  );
  ocean.rotation.x = -Math.PI / 2;
  return ocean;
}
