// Captions are drawn inside the WebGL canvas so that video recordings include them.
import * as THREE from 'three';
import { CAPTIONS } from './story.js';

export function createCaptions() {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 200;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(2, (200 / 1080) * (9 / 16) * 2),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthTest: false, toneMapped: false })
  );
  plane.position.y = -0.36;
  scene.add(plane);

  let shown = -2;
  function draw(line) {
    ctx.clearRect(0, 0, 1080, 200);
    if (line) {
      const [, , text, strong, color = '#ffe23d'] = line;
      let size = 82;
      const font = () => `900 ${size}px "Arial Black", Arial, sans-serif`;
      ctx.font = font();
      while (ctx.measureText(text).width > 1000) {
        size -= 2;
        ctx.font = font();
      }
      let x = (1080 - ctx.measureText(text).width) / 2;
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 16;
      ctx.strokeStyle = '#000';
      for (const word of text.split(' ')) {
        ctx.fillStyle = word === strong ? color : '#fff';
        ctx.strokeText(word, x, 100);
        ctx.fillText(word, x, 100);
        x += ctx.measureText(`${word} `).width;
      }
    }
    texture.needsUpdate = true;
  }

  return {
    render(renderer, t) {
      const index = CAPTIONS.findIndex(([from, to]) => t >= from && t < to);
      if (index !== shown) {
        shown = index;
        draw(CAPTIONS[index]);
      }
      // A quick pop as each line appears.
      const age = index < 0 ? 1 : Math.min(1, (t - CAPTIONS[index][0]) / 0.14);
      plane.scale.setScalar(0.85 + 0.15 * age);
      renderer.autoClear = false;
      renderer.render(scene, camera);
      renderer.autoClear = true;
    },
  };
}
