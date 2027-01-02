import { load, render } from './viewer.js';

const hint = document.querySelector('p');
load(`${import.meta.env.BASE_URL}aura_town.glb`)
  .then(() => {
    hint.textContent = 'Drag to orbit · Scroll to zoom · 1 Cast · 2 Milo · 3 Street · 4 River · 5 Town · P parallax on/off';
    const tick = () => { render(); requestAnimationFrame(tick); };
    tick();
  })
  .catch((err) => { hint.textContent = `Could not load the scene: ${err.message}`; });
