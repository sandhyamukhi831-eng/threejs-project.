// Parallax occlusion mapping with self shadowing, projected in object space so no UVs are needed.
import * as THREE from 'three';

// tile = metres per texture repeat, depth = metres, joint = colour between blocks
const KINDS = {
  brick: { tex: 'brick', tile: 2.0, depth: 0.06, joint: 0xd8cdbb },
  shingle: { tex: 'shingle', tile: 2.2, depth: 0.11, turn: 1 },
  shingleR: { tex: 'shingle', tile: 2.2, depth: 0.11, turn: -1 },
  cobble: { tex: 'cobble', tile: 2.4, depth: 0.12, joint: 0x5d5448 },
  paver: { tex: 'paver', tile: 2.9, depth: 0.05, joint: 0x77716a },
  asphalt: { tex: 'asphalt', tile: 2.5, depth: 0.018 },
  plank: { tex: 'plank', tile: 1.5, depth: 0.03 },
  stone: { tex: 'stone', tile: 3.0, depth: 0.2, joint: 0x5f574d },
  plaster: { tex: 'plaster', tile: 1.8, depth: 0.012 },
};

const textures = {};
export const sunDirection = { value: new THREE.Vector3(18, 34, 26).normalize() };
export const pomStrength = { value: 1 };

function texture(name, base) {
  if (!textures[name]) {
    const t = new THREE.TextureLoader().loadAsync(`${base}tex/${name}.png`).then((tex) => {
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.anisotropy = 8;
      return tex;
    });
    textures[name] = t;
  }
  return textures[name];
}

export async function applyPOM(material, kind, base) {
  const k = KINDS[kind];
  if (!k) return;
  const map = await texture(k.tex, base);
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      pomMap: { value: map }, pomTile: { value: k.tile }, pomDepth: { value: k.depth }, pomTurn: { value: k.turn || 0 },
      pomJoint: { value: new THREE.Color(k.joint ?? 0x000000) }, pomHasJoint: { value: k.joint ? 1 : 0 },
      pomSun: sunDirection, pomStrength,
    });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        uniform vec3 pomSun; varying vec3 vPomP, vPomN, vPomEye, vPomSun; varying mat3 vPomNM;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        mat4 pomModel = modelMatrix;
        #ifdef USE_INSTANCING
          pomModel = modelMatrix * instanceMatrix;
        #endif
        mat4 pomInv = inverse(pomModel);
        vPomP = position; vPomN = normal; vPomNM = normalMatrix;
        vPomEye = (pomInv * vec4(cameraPosition, 1.0)).xyz;
        vPomSun = mat3(pomInv) * pomSun;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D pomMap; uniform float pomTile, pomDepth, pomTurn, pomHasJoint, pomStrength; uniform vec3 pomJoint;
        varying vec3 vPomP, vPomN, vPomEye, vPomSun; varying mat3 vPomNM;
        vec3 pomT, pomB, pomN; vec2 pomUv, pomDx, pomDy; float pomShadow;
        float pomH(vec2 p) { return textureGrad(pomMap, p, pomDx, pomDy).r; }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        {
          vec3 n = normalize(vPomN), a = abs(n);
          if (a.x > a.y && a.x > a.z) { pomN = vec3(sign(n.x), 0, 0); pomT = vec3(0, 0, -sign(n.x)); pomB = vec3(0, 1, 0); }
          else if (a.y > a.z) { pomN = vec3(0, sign(n.y), 0); pomT = vec3(1, 0, 0); pomB = vec3(0, 0, -sign(n.y)); }
          else { pomN = vec3(0, 0, sign(n.z)); pomT = vec3(sign(n.z), 0, 0); pomB = vec3(0, 1, 0); }
          if (pomTurn != 0.0 && abs(pomN.y) > 0.5) { pomB = vec3(pomTurn, 0, 0); pomT = cross(pomB, pomN); }
          vec2 uv0 = vec2(dot(vPomP, pomT), dot(vPomP, pomB)) / pomTile;
          pomDx = dFdx(uv0); pomDy = dFdy(uv0);
          vec3 V = normalize(vPomEye - vPomP);
          vec3 v = vec3(dot(V, pomT), dot(V, pomB), dot(V, pomN));
          float depth = pomDepth * pomStrength / pomTile;
          // march the view ray into the height field
          float layers = mix(40.0, 12.0, clamp(v.z, 0.0, 1.0)), dz = 1.0 / layers;
          vec2 duv = -v.xy / max(v.z, 0.18) * depth * dz;
          vec2 p = uv0; float z = 0.0, d = 1.0 - pomH(p), prev = d;
          for (int i = 0; i < 40; i++) {
            if (z >= d) break;
            prev = d; p += duv; z += dz; d = 1.0 - pomH(p);
          }
          float after = d - z, before = prev - (z - dz);
          pomUv = p - duv * clamp(after / (after - before - 1e-5), 0.0, 1.0);
          // march toward the sun for self shadowing
          vec3 L = normalize(vPomSun);
          vec3 l = vec3(dot(L, pomT), dot(L, pomB), dot(L, pomN));
          float h0 = pomH(pomUv), occ = 0.0;
          if (l.z > 0.0) {
            vec2 step_ = l.xy / max(l.z, 0.25) * depth * (1.0 - h0) / 12.0;
            for (int i = 1; i <= 12; i++) {
              float ray = h0 + (1.0 - h0) * float(i) / 12.0;
              occ = max(occ, (pomH(pomUv + step_ * float(i)) - ray) * (1.0 - float(i) / 14.0));
            }
          }
          pomShadow = 1.0 - clamp(occ * 4.0, 0.0, 0.65) * pomStrength;
          vec3 s = textureGrad(pomMap, pomUv, pomDx, pomDy).rgb;
          diffuseColor.rgb = mix(diffuseColor.rgb * s.g * 1.4, pomJoint * (0.75 + 0.35 * s.g), s.b * pomHasJoint);
          diffuseColor.rgb *= mix(1.0, 0.65 + 0.35 * s.r, pomStrength);
        }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {
          float e = 1.5 / 512.0, k = pomDepth * pomStrength / pomTile / (2.0 * e);
          vec3 ts = normalize(vec3((pomH(pomUv - vec2(e, 0)) - pomH(pomUv + vec2(e, 0))) * k,
                                   (pomH(pomUv - vec2(0, e)) - pomH(pomUv + vec2(0, e))) * k, 1.0));
          normal = normalize(vPomNM * (pomT * ts.x + pomB * ts.y + pomN * ts.z));
        }`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        reflectedLight.directDiffuse *= pomShadow; reflectedLight.directSpecular *= pomShadow;`);
  };
  material.customProgramCacheKey = () => 'pom';
  material.needsUpdate = true;
}
