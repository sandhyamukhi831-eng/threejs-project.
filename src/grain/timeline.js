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

// The camera never hard-cuts. Inside one place it travels through these keys [time, position, look-at];
// moving to another place is a short push-through dissolve.
export const SEGMENTS = [
  { from: 0, keys: [ // bin: hook, walkway, the step inside
    [0, [0.8, 4.6, 9.6], [1.7, 1.5, -0.4]], [1.6, [0.3, 2.6, 6.8], [0.1, 1.5, 0]], [3.3, [-0.3, 2.3, 5], [0, 1.9, 0]],
    [4.2, [4.9, 3.3, 6.4], [5.1, 2.75, -1.2]], [5.7, [5.2, 3.2, 5.8], [5.3, 2.75, -1.2]], [6.6, [6, 3.4, 3.4], [6.3, 3.3, -1.6]],
    [7.5, [3.8, 3.8, 7], [2.8, 2, 0]], [8.8, [1.8, 3.6, 6.6], [1.2, 0.8, 0.4]], [10, [4.6, 3.3, 6.6], [5, 2.7, -1]],
    [11.5, [3.2, 3, 5.6], [4.2, 2.6, -0.9]], [13, [2, 2.7, 6.2], [2.2, 1.9, -0.3]], [14.3, [0.1, 2.5, 6.2], [0, 1.5, 0]],
    [15.8, [-0.5, 2.6, 4.9], [0, 2.2, 0]], [17, [0.3, 4.6, 6], [0, 0.6, 0]], [18.2, [0, 3.4, 4.4], [0, 0.2, 0]]] },
  { from: 18.2, keys: [ // yard: someone throws the lever
    [18.2, [-199.7, 3.5, 9.6], [-200.5, 2.6, 0]], [19.75, [-200.7, 3.1, 7], [-201.1, 2.8, 0]]] },
  { from: 19.75, keys: [ // bin: orbit round her as she sinks
    [19.75, [0.4, 3.6, 6.6], [0, 0.9, 0]], [20.9, [0, 1.7, 5], [0, 0.7, 0]], [22.4, [-3.4, 2.3, 4.6], [0, 0.6, 0]],
    [24.2, [-0.6, 2.8, 5.8], [0, 0.4, 0]], [25.8, [3, 2.2, 4.4], [0, 0, 0]], [27.2, [0.5, 2.6, 3], [0, -1, 0]]] },
  { from: 27.2, keys: [ // cutaway: from the hourglass down to the hole
    [27.2, [200, 4.4, 19], [200, 2.8, 0]], [28.9, [199, 3.6, 16], [200, 2, 0]], [30.5, [200.8, 0.6, 11], [200, -0.6, 0]],
    [32.1, [200, -0.9, 8], [200, -1.5, 0]]] },
  { from: 32.1, keys: [ // bin: the pull
    [32.1, [2.8, 3, 7.6], [0.9, 0.5, 0]], [33.9, [0.3, 2.6, 6.4], [0.8, 0.3, 0]], [35.9, [-1.8, 2.2, 5], [0.6, 0, 0]]] },
  { from: 35.9, keys: [ // yard: shut off and call
    [35.9, [-197.8, 3.6, 10], [-199, 2.4, 0]], [36.9, [-200.4, 3.1, 8], [-200.8, 2.5, 0]], [38.5, [-199.9, 2.9, 5.8], [-200.1, 2.4, 0.5]]] },
  { from: 38.5, keys: [ // bin: rescue, crawl out, the cap again
    [38.5, [-3.4, 9.4, 10.6], [0, 0, 0]], [40.1, [0, 8, 9.6], [0, -0.2, 0]], [41.8, [3, 5.6, 7], [0.2, -0.7, 0]],
    [42.8, [2.4, 2.8, 7.2], [2.4, 0.9, 0.4]], [44.2, [3.2, 2.7, 6], [3.3, 1.7, 0.4]], [45.2, [3.7, 3.5, 9.6], [4.8, 2.5, -0.8]],
    [46.3, [3.9, 3.4, 9], [4.8, 2.5, -0.8]], [47.1, [-1.2, 2.4, 5], [-1.9, -0.1, 1.2]], [48.1, [-0.9, 2.9, 6], [-1.4, 0.3, 1.1]],
    [49.1, [-0.2, 3.2, 8], [-0.8, 0.9, 0.8]], [50.6, [0.5, 6.8, 10.5], [0, 0.6, 0]]] },
];
export const TRANSITION = 0.45;
