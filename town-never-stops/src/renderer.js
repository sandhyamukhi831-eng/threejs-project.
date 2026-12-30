// Three.js renderer: a shadow pass, a 4x MSAA colour pass, then bloom and grading.
import * as THREE from 'three';
import { M } from './geometry.js';
import { VERT, FRAG, QUAD, BLUR, COMP } from './shaders.js';

export class Renderer {
  constructor(canvas) {
    const W = (this.W = canvas.width), H = (this.H = canvas.height);
    this.gl = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
    this.gl.setSize(W, H, false);
    this.gl.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.shadowRT = new THREE.WebGLRenderTarget(2048, 2048, { depthTexture: new THREE.DepthTexture(2048, 2048) });
    this.sceneRT = new THREE.WebGLRenderTarget(W, H, { samples: 4 });
    const small = () => new THREE.WebGLRenderTarget(W >> 2, H >> 2, { depthBuffer: false });
    this.b1 = small(); this.b2 = small();
    const v3 = () => ({ value: new THREE.Vector3() }), f = () => ({ value: 0 });
    this.shared = {
      uVP: { value: new THREE.Matrix4() }, uL: { value: new THREE.Matrix4() }, uSun: v3(), uSunC: v3(), uSky: v3(), uGnd: v3(),
      uFog: v3(), uEye: v3(), uPower: f(), uFogD: f(), uNL: f(), uSh: { value: this.shadowRT.depthTexture },
      uLP: { value: Array.from({ length: 8 }, () => new THREE.Vector3()) },
    };
    this.depthMat = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, side: THREE.DoubleSide, uniforms: { uL: this.shared.uL },
      vertexShader: 'uniform mat4 uL; void main(){gl_Position=uL*modelMatrix*vec4(position,1);}',
      fragmentShader: 'out vec4 o; void main(){o=vec4(1);}',
    });
    this.scene = new THREE.Scene();
    this.scene.matrixWorldAutoUpdate = true;
    this.camera = new THREE.Camera();
    this.pool = []; this.count = 0;
    const post = (frag, uniforms) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: QUAD, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false });
    this.blur = post(BLUR, { t: { value: null }, d: { value: new THREE.Vector2() }, th: f() });
    this.comp = post(COMP, { t: { value: this.sceneRT.texture }, b: { value: this.b2.texture }, uSepia: f(), uFade: f(), uFlash: f() });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    this.quad.frustumCulled = false;
    this.quadScene = new THREE.Scene().add(this.quad);
  }

  mesh(tris, color, glow = 0) {
    const pos = [], nrm = [], uv = [], col = [];
    for (const v of tris) {
      pos.push(v[0], v[1], v[2]); nrm.push(v[3], v[4], v[5]); uv.push(v[6], v[7]);
      col.push(...(v.length > 8 ? v.slice(8) : [...color, glow]));
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('aCol', new THREE.Float32BufferAttribute(col, 4));
    return g;
  }

  texture(canvas) { return new THREE.CanvasTexture(canvas); }

  // one pooled mesh (with its own material) per draw
  add(geometry, matrix, o = {}) {
    let mesh = this.pool[this.count];
    if (!mesh) {
      const material = new THREE.ShaderMaterial({
        glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: FRAG.replace('uniform int uNL;', 'uniform float uNL;').replace('i>=uNL', 'i>=int(uNL)'),
        side: THREE.DoubleSide,
        uniforms: { ...this.shared, uTint: { value: new THREE.Vector3() }, uEmit: { value: 0 }, uAlpha: { value: 1 }, uUseTex: { value: 0 }, uTex: { value: null } },
      });
      mesh = this.pool[this.count] = new THREE.Mesh(geometry, material);
      mesh.frustumCulled = false; mesh.matrixAutoUpdate = false;
      this.scene.add(mesh);
    }
    this.count++;
    const m = mesh.material, u = m.uniforms, alpha = o.alpha ?? 1;
    mesh.geometry = geometry; mesh.visible = true;
    mesh.matrix.fromArray(matrix); mesh.matrixWorldNeedsUpdate = true;
    u.uTint.value.fromArray(o.tint || [1, 1, 1]); u.uEmit.value = o.emit || 0; u.uAlpha.value = alpha;
    u.uUseTex.value = o.tex ? 1 : 0; u.uTex.value = o.tex || null;
    m.transparent = !!o.tex || alpha < 1; m.depthWrite = !m.transparent;
    mesh.renderOrder = m.transparent ? this.count : 0;
    mesh.userData.casts = !(o.noShadow || m.transparent);
  }

  render(env) {
    const { gl, shared: s } = this;
    for (let i = this.count; i < this.pool.length; i++) this.pool[i].visible = false;
    const [sx, sy, sz] = env.sun, F = env.focus;
    s.uL.value.fromArray(M.mul(M.ortho(env.shadowSize, 1, 230), M.look([F[0] + sx * 100, F[1] + sy * 100, F[2] + sz * 100], F)));
    s.uVP.value.fromArray(M.mul(M.persp(env.fov, this.W / this.H, 0.3, 700), M.look(env.eye, env.target)));
    for (const [k, v] of [['uSun', env.sun], ['uSunC', env.sunColor], ['uSky', env.sky], ['uGnd', env.ground], ['uFog', env.fog], ['uEye', env.eye]]) s[k].value.fromArray(v);
    s.uPower.value = env.power; s.uFogD.value = env.fogDensity; s.uNL.value = env.lamps.length;
    env.lamps.forEach((l, i) => s.uLP.value[i].fromArray(l));

    const used = this.pool.slice(0, this.count), mats = used.map((m) => m.material);
    used.forEach((m) => { m.visible = m.userData.casts; });
    this.scene.overrideMaterial = this.depthMat;
    gl.setRenderTarget(this.shadowRT); gl.setClearColor(0xffffff, 1); gl.clear(); gl.render(this.scene, this.camera);
    this.scene.overrideMaterial = null;
    used.forEach((m, i) => { m.visible = true; m.material = mats[i]; });
    gl.setRenderTarget(this.sceneRT); gl.setClearColor(new THREE.Color().fromArray(env.fog), 1); gl.clear(); gl.render(this.scene, this.camera);

    const pass = (material, target) => { this.quad.material = material; gl.setRenderTarget(target); gl.render(this.quadScene, this.camera); };
    const blur = (src, dst, dx, dy, th) => {
      const u = this.blur.uniforms;
      u.t.value = src.texture; u.d.value.set(dx, dy); u.th.value = th; pass(this.blur, dst);
    };
    const bw = this.W >> 2, bh = this.H >> 2;
    blur(this.sceneRT, this.b1, 1.5 / bw, 0, 0.84); blur(this.b1, this.b2, 0, 1.5 / bh, 0);
    blur(this.b2, this.b1, 3 / bw, 0, 0); blur(this.b1, this.b2, 0, 3 / bh, 0);
    const c = this.comp.uniforms;
    c.uSepia.value = env.sepia; c.uFade.value = env.fade; c.uFlash.value = env.flash;
    pass(this.comp, null);
    this.count = 0;
  }
}
