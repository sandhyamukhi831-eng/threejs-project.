// Flat "paper card" character art, drawn on canvas so there are no image files to load.
const INK = '#24161f';

export function cardTexture(THREE, w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// Mira: round white head, black top-knot, green work jacket, stick limbs.
export function drawDiver(g, mood) {
  g.lineCap = g.lineJoin = 'round';
  const stroke = (pts, width, color) => {
    g.lineWidth = width; g.strokeStyle = color; g.beginPath();
    g.moveTo(...pts[0]); g.quadraticCurveTo(...pts[1], ...pts[2]); g.stroke();
  };
  const limb = (pts) => { stroke(pts, 34, '#fff'); stroke(pts, 20, INK); };
  const blob = (path, fill, shade) => {
    g.beginPath(); path(); g.lineWidth = 24; g.strokeStyle = '#fff'; g.stroke();
    g.fillStyle = fill; g.fill();
    if (shade) { g.save(); g.clip(); g.fillStyle = shade; g.fillRect(300, 0, 212, 768); g.restore(); }
    g.beginPath(); path(); g.lineWidth = 10; g.strokeStyle = INK; g.stroke();
  };
  const hand = (x, y) => blob(() => g.arc(x, y, 19, 0, 7), INK);
  const up = mood === 'happy', hold = mood === 'shock' || mood === 'worry';

  limb([[225, 560], [200, 640], [208, 735]]);
  limb([[290, 560], [318, 640], [306, 735]]);
  for (const x of [196, 318]) blob(() => g.ellipse(x, 740, 34, 15, 0, 0, 7), INK);

  const armL = up ? [[195, 420], [90, 400], [70, 270]] : hold ? [[195, 420], [90, 500], [200, 470]] : [[195, 420], [120, 480], [125, 570]];
  const armR = up ? [[318, 420], [425, 400], [442, 270]] : hold ? [[318, 420], [425, 500], [312, 470]] : [[318, 420], [395, 480], [388, 570]];
  limb(armL); limb(armR);

  // Jacket
  const jacket = () => {
    g.moveTo(215, 375); g.quadraticCurveTo(256, 360, 298, 375);
    g.quadraticCurveTo(345, 400, 342, 570); g.quadraticCurveTo(256, 600, 170, 570);
    g.quadraticCurveTo(167, 400, 215, 375); g.closePath();
  };
  blob(jacket, '#2e9e6b', 'rgba(0,40,30,.28)');
  stroke([[256, 385], [258, 470], [256, 578]], 8, '#e8f6ee');
  for (const x of [190, 276]) blob(() => g.roundRect(x, 485, 46, 40, 8), '#24805a');
  blob(() => g.roundRect(276, 420, 40, 26, 5), '#f4c542');
  stroke([[210, 380], [256, 420], [302, 380]], 18, '#f2efe6');
  hand(...armL[2]); hand(...armR[2]);

  // Head
  blob(() => g.ellipse(256, 235, 150, 145, 0, 0, 7), '#fffdf8', 'rgba(150,140,190,.2)');
  // Hair: top-knot plus a swept fringe made of overlapping curls
  blob(() => g.arc(300, 62, 48, 0, 7), '#2b2230');
  blob(() => {
    g.moveTo(106, 240); g.bezierCurveTo(80, 90, 190, 50, 270, 80);
    g.bezierCurveTo(390, 62, 442, 150, 408, 250);
    g.quadraticCurveTo(384, 190, 352, 168); g.quadraticCurveTo(300, 205, 246, 160);
    g.quadraticCurveTo(208, 195, 158, 178); g.quadraticCurveTo(126, 200, 106, 240);
  }, '#2b2230');
  for (const [a, b, c] of [[[140, 150], [180, 92], [240, 100]], [[260, 102], [330, 95], [378, 160]], [[168, 165], [205, 130], [250, 132]], [[283, 40], [312, 30], [332, 62]]]) stroke([a, b, c], 9, '#6a5670');
  blob(() => g.ellipse(292, 98, 34, 11, -0.2, 0, 7), '#e4603f');

  // Face
  const closed = mood === 'calm' || mood === 'happy' || mood === 'blink';
  for (const x of [200, 312]) {
    const s = x < 256 ? 1 : -1;
    g.fillStyle = INK;
    if (closed) stroke([[x - 24, 254], [x, mood === 'blink' ? 262 : 226], [x + 24, 254]], 12, INK);
    else if (mood === 'shock') {
      blob(() => g.ellipse(x, 246, 30, 36, 0, 0, 7), '#fff');
      g.beginPath(); g.arc(x, 250, 11, 0, 7); g.fillStyle = INK; g.fill();
    } else {
      g.beginPath(); g.ellipse(x, 248, 17, 23, 0, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(x - 5, 239, 6, 0, 7); g.fill();
    }
    const brow = mood === 'worry' ? 15 * s : mood === 'focus' ? -13 * s : 0;
    const by = mood === 'shock' ? 190 : 208;
    stroke([[x - 28, by + brow], [x, by - 8], [x + 28, by - brow]], 11, INK);
  }
  g.fillStyle = 'rgba(240,120,110,.5)';
  for (const x of [156, 356]) { g.beginPath(); g.ellipse(x, 296, 25, 14, 0, 0, 7); g.fill(); }
  if (mood === 'shock') blob(() => g.ellipse(256, 330, 23, 30, 0, 0, 7), '#5a2030');
  else if (up) blob(() => { g.moveTo(212, 305); g.quadraticCurveTo(256, 385, 300, 305); g.closePath(); }, '#5a2030');
  else if (mood === 'worry') stroke([[228, 336], [256, 308], [284, 336]], 11, INK);
  else if (mood === 'focus') stroke([[228, 322], [256, 318], [284, 322]], 11, INK);
  else stroke([[222, 312], [256, 352], [290, 312]], 11, INK);
}
