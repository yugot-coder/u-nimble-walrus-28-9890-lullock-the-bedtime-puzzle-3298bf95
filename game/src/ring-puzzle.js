// The puzzle itself: concentric rings of tiles around the moon. Each ring is
// turned by whole tile steps; a ring is settled when its marked star tile
// reaches the top marker. There is no score, no clock and no way to fail —
// the only progress that matters is how much of the dial has come to rest,
// because that is what dims the room and quiets the pad.

import { RING_LAYOUT } from './dial-config.js';
import { createSeededRandom } from './seeded-random.js';

function wrapSteps(offset, tiles) {
  return ((offset % tiles) + tiles) % tiles;
}

/**
 * Build a fresh dial from a seed. Every ring starts turned away from rest by
 * at least two steps, so an opening scene never begins already finished.
 */
export function createDial(seed) {
  const random = createSeededRandom(seed);
  const rings = RING_LAYOUT.map((layout, ringIndex) => {
    const span = layout.tiles - 3;
    const offset = 2 + random.nextInt(Math.max(1, span));
    return {
      tiles: layout.tiles,
      radius: layout.radius,
      width: layout.width,
      offset: wrapSteps(offset, layout.tiles),
      starTile: random.nextInt(layout.tiles),
      displayAngle: 0,
      ringIndex,
    };
  });
  for (const ring of rings) ring.displayAngle = restingAngle(ring);
  return { rings, selected: 1, settledCount: 0, allSettled: false };
}

/** The angle (radians) a ring rests at for its current step offset. */
export function restingAngle(ring) {
  return (ring.offset / ring.tiles) * Math.PI * 2;
}

export function ringIsSettled(ring) {
  return ring.offset === 0;
}

function recount(dial) {
  dial.settledCount = dial.rings.filter(ringIsSettled).length;
  dial.allSettled = dial.settledCount === dial.rings.length;
  return dial.allSettled;
}

/** Turn one ring by whole steps (positive turns clockwise). Returns settled state. */
export function rotateRing(dial, ringIndex, steps) {
  const ring = dial.rings[ringIndex];
  if (!ring || steps === 0) return dial.allSettled;
  ring.offset = wrapSteps(ring.offset + steps, ring.tiles);
  return recount(dial);
}

/** Move the selection to a neighbouring ring, wrapping gently around. */
export function selectRing(dial, delta) {
  const count = dial.rings.length;
  dial.selected = ((dial.selected + delta) % count + count) % count;
  return dial.selected;
}

/** Force a ring to rest (used by the deterministic screenshot scenes). */
export function settleRing(dial, ringIndex) {
  const ring = dial.rings[ringIndex];
  if (!ring) return;
  ring.offset = 0;
  ring.displayAngle = 0;
  recount(dial);
}

/** Turn a ring to an exact offset (used by the deterministic screenshot scenes). */
export function placeRing(dial, ringIndex, offset) {
  const ring = dial.rings[ringIndex];
  if (!ring) return;
  ring.offset = wrapSteps(offset, ring.tiles);
  ring.displayAngle = restingAngle(ring);
  recount(dial);
}

/** Fraction of the dial at rest, 0 at the start and 1 when every ring settled. */
export function settledFraction(dial) {
  return dial.rings.length === 0 ? 0 : dial.settledCount / dial.rings.length;
}

/**
 * Ease every ring's drawn angle toward its resting angle along the shortest
 * arc, so a turn glides and settles instead of snapping.
 */
export function easeDial(dial, dtSeconds, easeRate) {
  const step = Math.min(1, dtSeconds * easeRate);
  for (const ring of dial.rings) {
    const target = restingAngle(ring);
    let delta = target - ring.displayAngle;
    while (delta > Math.PI) delta -= Math.PI * 2;
    while (delta < -Math.PI) delta += Math.PI * 2;
    ring.displayAngle += delta * step;
    if (Math.abs(delta) < 0.0005) ring.displayAngle = target;
  }
}
