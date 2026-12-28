// Line timings were read from the pauses in the voiceover (seconds).
export const LINES = [
  [0.0, 3.41, 'If you jump onto this golden floor, you have three seconds to get off.'],
  [3.87, 5.4, '"Never go in while the machine\'s running,"'],
  [5.83, 6.65, 'your boss warns.'],
  [7.17, 9.0, 'But your lucky cap just fell inside.'],
  [9.54, 11.38, 'So you wait until he turns around.'],
  [12.03, 13.72, 'The first step feels like a beach.'],
  [14.27, 15.75, 'You grab the cap and grin.'],
  [16.37, 17.84, 'Then the floor starts to move.'],
  [18.24, 19.71, 'Someone has switched the machine on.'],
  [20.07, 21.24, 'Your ankles disappear.'],
  [21.62, 23.92, 'You pull one leg up, and the other sinks deeper.'],
  [24.29, 27.01, 'Now the corn is at your waist. Then your chest.'],
  [27.36, 30.16, 'You see, it drains like sand in an hourglass,'],
  [30.49, 31.78, "and you're standing over the hole."],
  [32.21, 35.6, "It squeezes you so hard that one man can't pull you out."],
  [35.99, 38.24, 'So your boss shuts off the machine and calls for help.'],
  [38.64, 41.85, 'Rescuers slide metal walls around you and scoop out the corn.'],
  [42.36, 44.12, 'Hours later, you crawl free.'],
  [44.65, 46.07, 'Your boss just points behind you.'],
  [46.62, 48.15, 'Your lucky cap is sinking again...'],
  [48.64, 50.34, "and you're already reaching for it."],
];
export const DURATION = 50.6;

// [time, camera position, look-at, cut]. Between cuts the camera travels.
export const SHOTS = [
  [0, [0.6, 9, 13], [0.8, 1.8, 0], true], [3.4, [0, 4.6, 8.5], [0, 1.2, 0]],
  [3.75, [4.2, 3.9, 9.5], [4.2, 2.6, -1.5], true], [6.8, [4.8, 3.6, 8], [4.8, 2.7, -1.5]],
  [7.6, [2.5, 4.5, 11.5], [2, 1.5, -0.5]], [9.3, [1.5, 4.5, 11], [1.5, 1.2, 0]],
  [11.4, [3.2, 4.2, 11], [3.6, 2.2, -1]], [12.2, [2.5, 3.6, 9], [2.8, 1.2, 0]],
  [14.2, [0, 3.4, 8], [0, 1.4, 0]], [16.2, [0, 2.9, 6.2], [0, 1.9, 0]],
  [18.0, [0, 6.5, 9], [0, 0.2, 0]],
  [18.2, [-199.6, 3.6, 10], [-200.4, 2.6, 0], true], [19.7, [-200.2, 3.4, 8.5], [-200.9, 2.7, 0]],
  [19.75, [0, 5.5, 8.4], [0, 0.3, 0], true], [20.0, [0, 4.5, 7.5], [0, 0.3, 0]],
  [21.6, [-1.5, 3.4, 7.5], [0, 0.6, 0]], [24.2, [1.5, 3.4, 7.5], [0, 0.4, 0]], [27.0, [0, 2.4, 5.6], [0, 0.2, 0]],
  [27.2, [200, 4, 20], [200, 2.2, 0], true], [30.3, [200, 2.8, 15], [200, 0.8, 0]], [31.95, [200, 1.5, 10], [200, -0.4, 0]],
  [32.1, [2.4, 3.8, 11], [1.1, 1, 0], true], [35.8, [1.4, 3.2, 9], [1, 0.9, 0]],
  [35.9, [-198, 4.2, 13], [-200, 2.4, 0], true], [38.4, [-199.8, 3.6, 11], [-200.4, 2.4, 0]],
  [38.5, [0, 12, 15], [0, 0, 0], true], [41.9, [2, 9, 12], [0, 0, 0]],
  [42.5, [1, 4, 10], [2.6, 1.6, -0.5]], [44.6, [2.2, 3.8, 10.5], [3.2, 2.2, -1]], [45.5, [3.6, 4, 13], [4.5, 2.2, -1]], [46.3, [3.6, 4, 13], [4.5, 2.2, -1]],
  [47.2, [-2, 3.6, 7], [-1.6, 0, 1.2]], [48.5, [-0.4, 4.2, 10], [-0.5, 1, 0.8]], [50.6, [0.2, 8, 13], [0.2, 1.2, 0]],
];
