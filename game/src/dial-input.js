// Hands on the dial: pointer dragging turns the ring under the hand, and the
// arrow keys do the same work for keyboard players. Input only reports
// intent — rotate this ring by a step, choose that ring — and the session
// decides what it means. Nothing here is fast: a drag turns a ring one tile
// step at a time, exactly as the keys do.

import { CENTRE_X, CENTRE_Y } from './dial-config.js';

export const INTENT_ROTATE = 'rotate';
export const INTENT_SELECT = 'select';

/**
 * Wire pointer and keyboard input on the canvas.
 * getRings() supplies the current rings so a press can find the ring it
 * lands on; onIntent receives { type, steps | delta | index, ringIndex? };
 * onGesture fires on any first touch, which is when the audio pad may start.
 */
export function createDialInput(canvas, getRings, onIntent, onGesture) {
  let drag = null;

  function pointAt(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * canvas.width;
    const y = ((clientY - rect.top) / rect.height) * canvas.height;
    return {
      distance: Math.hypot(x - CENTRE_X, y - CENTRE_Y),
      angle: Math.atan2(y - CENTRE_Y, x - CENTRE_X),
    };
  }

  function nearestRingIndex(distance) {
    let best = -1;
    let bestGap = Infinity;
    getRings().forEach((ring, index) => {
      const gap = Math.abs(distance - ring.radius);
      if (gap < bestGap && gap <= ring.width / 2 + 16) {
        bestGap = gap;
        best = index;
      }
    });
    return best;
  }

  canvas.addEventListener('pointerdown', (event) => {
    onGesture();
    const hit = pointAt(event.clientX, event.clientY);
    const ringIndex = nearestRingIndex(hit.distance);
    drag = { ringIndex, lastAngle: hit.angle, turned: 0 };
    if (ringIndex >= 0) onIntent({ type: INTENT_SELECT, index: ringIndex });
    canvas.setPointerCapture(event.pointerId);
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!drag || drag.ringIndex < 0) return;
    const hit = pointAt(event.clientX, event.clientY);
    let delta = hit.angle - drag.lastAngle;
    while (delta > Math.PI) delta -= Math.PI * 2;
    while (delta < -Math.PI) delta += Math.PI * 2;
    drag.turned += delta;
    drag.lastAngle = hit.angle;
    const ring = getRings()[drag.ringIndex];
    if (!ring) return;
    const stepAngle = (Math.PI * 2) / ring.tiles;
    while (drag.turned >= stepAngle) {
      drag.turned -= stepAngle;
      onIntent({ type: INTENT_ROTATE, ringIndex: drag.ringIndex, steps: 1 });
    }
    while (drag.turned <= -stepAngle) {
      drag.turned += stepAngle;
      onIntent({ type: INTENT_ROTATE, ringIndex: drag.ringIndex, steps: -1 });
    }
  });

  canvas.addEventListener('pointerup', () => { drag = null; });
  canvas.addEventListener('pointercancel', () => { drag = null; });

  window.addEventListener('keydown', (event) => {
    const keys = {
      ArrowLeft: { type: INTENT_ROTATE, steps: -1 },
      ArrowRight: { type: INTENT_ROTATE, steps: 1 },
      ArrowUp: { type: INTENT_SELECT, delta: -1 },
      ArrowDown: { type: INTENT_SELECT, delta: 1 },
      Tab: { type: INTENT_SELECT, delta: 1 },
    };
    const intent = keys[event.key];
    if (!intent) return;
    onGesture();
    onIntent(intent);
    event.preventDefault();
  });
}
