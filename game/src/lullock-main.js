// Lullock's session: one slow puzzle from the first turn to good night.
// The scene dims and the pad quiets in step with how much of the dial rests;
// when the last ring settles, a short pause gives way to a few slow breaths
// and then the good-night screen. No score, no timer, no way to lose.
//
// ?seed=N fixes the starting dial. ?shot=start|play|end (with &seed=N)
// stages a fixed scene instead of running the session, paints it twice and
// sets window.__shotReady for a screenshot.

import { BREATH_COUNT, BREATH_HALF_SECONDS, EASE_RATE, SETTLE_PAUSE_SECONDS } from './dial-config.js';
import { starField } from './seeded-random.js';
import { createDial, easeDial, rotateRing, selectRing, settledFraction } from './ring-puzzle.js';
import { createNightAudio } from './night-audio.js';
import { createMoonRenderer } from './moon-renderer.js';
import { createDialInput, INTENT_ROTATE, INTENT_SELECT } from './dial-input.js';
import { SCENE_BREATHE, stageShotScene } from './shot-scenes.js';

const MODE_PUZZLE = 'puzzle';
const MODE_BREATHE = 'breathe';
const MODE_NIGHT = 'night';

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('dial');
const status = document.getElementById('status');
const renderer = createMoonRenderer(canvas);
const stars = starField(seed, 130);

function announce(message) {
  if (status) status.textContent = message;
}

function runShot(name) {
  const staged = stageShotScene(name, seed);
  let painted = 0;
  function paint() {
    if (staged.scene === SCENE_BREATHE) renderer.drawBreathing(staged.dim, staged.breathSeconds, stars);
    else renderer.drawPuzzle(staged.dial, staged.dim, stars, 1.25);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runSession() {
  const dial = createDial(seed);
  const audio = createNightAudio();
  let mode = MODE_PUZZLE;
  let dim = 0;
  let settlePause = 0;
  let breathElapsed = 0;
  let last = performance.now();
  const startedAt = performance.now();

  function applyDimAndQuiet() {
    const target = settledFraction(dial) * 0.85;
    dim += (target - dim) * 0.02;
    audio.setQuiet(settledFraction(dial));
  }

  function handleIntent(intent) {
    if (mode !== MODE_PUZZLE) return;
    if (intent.type === INTENT_SELECT) {
      if (typeof intent.index === 'number') dial.selected = intent.index;
      else selectRing(dial, intent.delta ?? 1);
      announce(`Ring ${dial.selected + 1} of ${dial.rings.length} held.`);
    } else if (intent.type === INTENT_ROTATE) {
      const ringIndex = typeof intent.ringIndex === 'number' ? intent.ringIndex : dial.selected;
      const wasSettled = dial.allSettled;
      rotateRing(dial, ringIndex, intent.steps);
      if (dial.allSettled && !wasSettled) announce('The whole dial rests. Breathe with the circle.');
      else if (dial.settledCount > 0) announce(`${dial.settledCount} of ${dial.rings.length} rings rest.`);
    }
  }

  createDialInput(canvas, () => dial.rings, handleIntent, () => audio.begin());

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.25);
    last = now;
    const timeSeconds = (now - startedAt) / 1000;

    if (mode === MODE_PUZZLE) {
      easeDial(dial, dt, EASE_RATE);
      applyDimAndQuiet();
      if (dial.allSettled) {
        settlePause += dt;
        if (settlePause >= SETTLE_PAUSE_SECONDS) {
          mode = MODE_BREATHE;
          breathElapsed = 0;
        }
      } else {
        settlePause = 0;
      }
      renderer.drawPuzzle(dial, dim, stars, timeSeconds);
    } else if (mode === MODE_BREATHE) {
      breathElapsed += dt;
      dim = Math.min(0.9, dim + dt * 0.03);
      audio.setQuiet(1);
      if (breathElapsed >= BREATH_COUNT * BREATH_HALF_SECONDS * 2) {
        mode = MODE_NIGHT;
        announce('Good night.');
      }
      renderer.drawBreathing(dim, breathElapsed, stars);
    } else {
      renderer.drawGoodNight(dim, stars);
    }
  }

  announce('Lullock. Turn each ring until its star comes home to the top.');
  requestAnimationFrame(frame);
}

if (shotName) runShot(shotName);
else runSession();
