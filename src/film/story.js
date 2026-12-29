// Timeline: captions, sky moods and how far the tortoise has walked.
export const DURATION = 62;

// [start, end, text, highlighted word, highlight colour]
export const CAPTIONS = [
  [0.3, 3.5, 'OUR VILLAGE HAS LEGS.', 'LEGS.'],
  [4, 7.5, 'FOUR OF THEM.', 'FOUR'],
  [8, 12, 'GRANDPA CALLS HER MOSS.', 'MOSS.'],
  [13, 17, 'SHE WALKS. WE FARM.', 'WALKS.'],
  [18, 22, 'WE DANCE WHEN SHE HUMS.', 'HUMS.'],
  [23, 27, 'SAME ROAD, EVERY DAY.', 'EVERY'],
  [28.5, 32.5, 'UNTIL TONIGHT.', 'TONIGHT.', '#ff4d55'],
  [33, 37, 'SHE WALKED PAST SUPPER.', 'PAST'],
  [38, 42, 'WE RANG EVERY BELL.', 'BELL.'],
  [43, 46.5, 'THEN I SAW THE SEA.', 'SEA.'],
  [47.5, 51.5, 'AND SMALL SHELLS.', 'SHELLS.'],
  [52, 56, 'SHE WAS NEVER LOST.', 'NEVER', '#ff4d55'],
  [57, 61.6, 'SHE WAS COMING HOME.', 'HOME.'],
];

// Sky moods, blended between the times listed.
export const MOODS = [
  { t: 0, top: 0x1d6fd6, low: 0xbfe6ff, sun: 0xfff1d6, sunPower: 2.6, fill: 1.1, glow: 0 },
  { t: 24, top: 0x1d6fd6, low: 0xbfe6ff, sun: 0xfff1d6, sunPower: 2.6, fill: 1.1, glow: 0 },
  { t: 33, top: 0x6a4bb4, low: 0xff9a6a, sun: 0xff9a52, sunPower: 2.4, fill: 0.8, glow: 0.5 },
  { t: 42, top: 0x4a3696, low: 0xff7a8a, sun: 0xff7a60, sunPower: 1.8, fill: 0.7, glow: 0.8 },
  { t: 49, top: 0x081242, low: 0x34488c, sun: 0x9fb8ff, sunPower: 1.3, fill: 0.7, glow: 1.6 },
  { t: DURATION, top: 0x081242, low: 0x34488c, sun: 0x9fb8ff, sunPower: 1.3, fill: 0.7, glow: 1.6 },
];

export const SPEED = 5;
const BRAKE_AT = 42;
const BRAKE_FOR = 8;

export function distance(t) {
  if (t <= BRAKE_AT) return SPEED * t;
  const u = Math.min(t - BRAKE_AT, BRAKE_FOR);
  return SPEED * (BRAKE_AT + u - (u * u) / (2 * BRAKE_FOR));
}
export const TOTAL = distance(DURATION);
