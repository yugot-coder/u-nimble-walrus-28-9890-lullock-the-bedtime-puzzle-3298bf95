// Deterministic scenes for screenshots: ?shot=start|play|end with &seed=N.
// Each scene builds the same dial a player would get from that seed, then
// places it by hand — nothing settled at the start, half the rings resting
// midway, and the breathing cue at the end — so a capture needs no input and
// the same seed always renders the same frame.

import { createDial, placeRing, settleRing } from './ring-puzzle.js';

export const SCENE_PUZZLE = 'puzzle';
export const SCENE_BREATHE = 'breathe';

export function stageShotScene(name, seed) {
  const dial = createDial(seed);
  if (name === 'play') {
    settleRing(dial, 0);
    settleRing(dial, 2);
    placeRing(dial, 1, 3);
    placeRing(dial, 3, 5);
    dial.selected = 1;
    return { dial, scene: SCENE_PUZZLE, dim: 0.42, breathSeconds: 0 };
  }
  if (name === 'end') {
    for (let i = 0; i < dial.rings.length; i += 1) settleRing(dial, i);
    // A held moment partway through an in-breath: the circle near its widest.
    return { dial, scene: SCENE_BREATHE, dim: 0.85, breathSeconds: 2.6 };
  }
  dial.selected = 1;
  return { dial, scene: SCENE_PUZZLE, dim: 0, breathSeconds: 0 };
}
