// Original cast. Shapes, skeleton and faces come from the cartoon-shorts-kit (see vendor/cartoon-kit).
const base = { stripeA: '#2f62c9', stripeB: '#f7f0e8', bandana: '#000000', dots: '#000000', skin: '#fff6ea', skinShade: [0.84, 0.8, 0.93], hat: null };

export const WORKER = { ...base, width: 1.05,
  clothes: [{ t: 'plain', color: '#2d6fb0' }, { t: 'open', s0: 0.62, s1: 1.28, a0: 0.12, a1: 0.55, inner: '#e8503a' },
    { t: 'panel', s0: 0.05, s1: 0.7, a: 0.62, color: '#24578c' }, { t: 'buttons', ang: 0.45, s0: 0.66, s1: 0.66, n: 1, r: 0.055, color: '#f2b92e' },
    { t: 'buttons', ang: -0.45, s0: 0.66, s1: 0.66, n: 1, r: 0.055, color: '#f2b92e' }],
  hair: { color: '#5a3222', theta: 0.9, tufts: 7 } };

export const BOSS = { ...base, width: 1.22,
  clothes: [{ t: 'plain', color: '#a63d2a' }, { t: 'open', s0: 0.3, s1: 1.28, a0: 0.1, a1: 0.45, inner: '#f1e6cf' }, { t: 'band', s0: 0.2, s1: 0.38, color: '#3b2a26' }],
  hair: { color: '#6b6260', theta: 0.7 }, mark: { t: 'mustache' } };

export const RESCUER = { ...base,
  clothes: [{ t: 'plain', color: '#f2b92e' }, { t: 'band', s0: 0.55, s1: 0.72, color: '#d8dde2' }, { t: 'band', s0: 0.2, s1: 0.3, color: '#e8503a' }],
  hair: { color: '#2b2230', theta: 0.7 } };

export const FACES = {
  calm: { eyes: 'O', mouth: 'smile' },
  stern: { eyes: 'moon', lid: 0.45, mouth: 'teeth', brows: { ang: -0.22, height: 0 } },
  sly: { eyes: 'moon', lid: 0.5, mouth: 'smirk', brows: { ang: -0.08, height: 0.03 } },
  grin: { eyes: 'arc', mouth: 'laugh', mouthOpen: 0.9 },
  shock: { eyes: 'ring', mouth: 'o', mouthOpen: 1, brows: { ang: 0.22, height: 0.09 } },
  scared: { eyes: 'O', mouth: 'wavy', brows: { ang: 0.28, height: 0.05 } },
  strain: { eyes: 'chevron', mouth: 'teeth', brows: { ang: -0.2, height: 0 } },
  tired: { eyes: 'line', mouth: 'wavy' },
  flat: { eyes: 'line', mouth: 'line' },
};
