// Canvas painting for Lullock: the night sky, the moon, the tiled rings with
// their star markers, and the closing breathing circle. The renderer only
// draws what the session state says — dimming arrives as one number, so the
// whole scene darkens together with no sudden jump.

import {
  BREATH_HALF_SECONDS, CENTRE_X, CENTRE_Y, COLOURS, MOON_RADIUS,
  VIEW_HEIGHT, VIEW_WIDTH, mixColour, paint,
} from './dial-config.js';
import { ringIsSettled } from './ring-puzzle.js';

const TOP = -Math.PI / 2;

export function createMoonRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = VIEW_WIDTH;
  canvas.height = VIEW_HEIGHT;

  function drawSky(dim, stars, timeSeconds) {
    const top = mixColour(COLOURS.skyTop, [5, 6, 14], dim * 0.7);
    const bottom = mixColour(COLOURS.skyBottom, [3, 4, 10], dim * 0.7);
    const grad = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
    grad.addColorStop(0, `rgb(${top[0]}, ${top[1]}, ${top[2]})`);
    grad.addColorStop(1, `rgb(${bottom[0]}, ${bottom[1]}, ${bottom[2]})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    for (const star of stars) {
      const twinkle = 0.55 + 0.45 * Math.sin(timeSeconds * 0.35 + star.phase);
      ctx.beginPath();
      ctx.arc(star.x * VIEW_WIDTH, star.y * VIEW_HEIGHT, star.r, 0, Math.PI * 2);
      ctx.fillStyle = paint(COLOURS.ink, dim, 0.34 * twinkle * (1 - dim * 0.35));
      ctx.fill();
    }
  }

  function drawMoon(dim) {
    const glow = ctx.createRadialGradient(CENTRE_X, CENTRE_Y, MOON_RADIUS * 0.4, CENTRE_X, CENTRE_Y, MOON_RADIUS * 3.1);
    glow.addColorStop(0, paint(COLOURS.settledGlow, dim, 0.16 * (1 - dim * 0.4)));
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(CENTRE_X - 220, CENTRE_Y - 220, 440, 440);
    ctx.beginPath();
    ctx.arc(CENTRE_X, CENTRE_Y, MOON_RADIUS, 0, Math.PI * 2);
    ctx.fillStyle = paint(COLOURS.moonFace, dim);
    ctx.fill();
    ctx.fillStyle = paint(COLOURS.moonShade, dim, 0.5);
    for (const crater of [{ dx: -17, dy: -10, r: 9 }, { dx: 13, dy: 16, r: 6.5 }, { dx: 20, dy: -20, r: 5 }]) {
      ctx.beginPath();
      ctx.arc(CENTRE_X + crater.dx, CENTRE_Y + crater.dy, crater.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawTopMarker(dim) {
    ctx.beginPath();
    ctx.moveTo(CENTRE_X, CENTRE_Y - 268);
    ctx.lineTo(CENTRE_X - 8, CENTRE_Y - 284);
    ctx.lineTo(CENTRE_X + 8, CENTRE_Y - 284);
    ctx.closePath();
    ctx.fillStyle = paint(COLOURS.tileStar, dim, 0.9);
    ctx.fill();
  }

  function drawRing(ring, isSelected, dim) {
    const stepAngle = (Math.PI * 2) / ring.tiles;
    const gap = 0.045;
    if (isSelected) {
      ctx.beginPath();
      ctx.arc(CENTRE_X, CENTRE_Y, ring.radius + ring.width / 2 + 7, 0, Math.PI * 2);
      ctx.strokeStyle = paint(COLOURS.inkSoft, dim, 0.5);
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    const settled = ringIsSettled(ring);
    for (let tile = 0; tile < ring.tiles; tile += 1) {
      const start = TOP + ring.displayAngle + tile * stepAngle + gap;
      const end = TOP + ring.displayAngle + (tile + 1) * stepAngle - gap;
      ctx.beginPath();
      ctx.arc(CENTRE_X, CENTRE_Y, ring.radius, start, end);
      ctx.strokeStyle = paint(settled ? COLOURS.settledFace : COLOURS.tileFace, dim);
      ctx.lineWidth = ring.width;
      ctx.stroke();
      if (tile === ring.starTile) {
        const mid = (start + end) / 2;
        const sx = CENTRE_X + Math.cos(mid) * ring.radius;
        const sy = CENTRE_Y + Math.sin(mid) * ring.radius;
        ctx.beginPath();
        ctx.arc(sx, sy, settled ? 6 : 4.6, 0, Math.PI * 2);
        ctx.fillStyle = paint(COLOURS.tileStar, dim, settled ? 1 : 0.82);
        ctx.fill();
        if (settled) {
          ctx.beginPath();
          ctx.arc(sx, sy, 11, 0, Math.PI * 2);
          ctx.strokeStyle = paint(COLOURS.settledGlow, dim, 0.5);
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }
      }
    }
  }

  function centredText(text, y, size, colour, dim, alpha = 1, weight = 400) {
    ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = paint(colour, dim, alpha);
    ctx.fillText(text, CENTRE_X, y);
  }

  /** The puzzle scene: title, dial, and a quiet line about what rests. */
  function drawPuzzle(dial, dim, stars, timeSeconds) {
    drawSky(dim, stars, timeSeconds);
    centredText('Lullock', 74, 40, COLOURS.ink, dim, 0.95, 600);
    centredText('turn each ring until its star comes home to the top', 108, 17, COLOURS.inkSoft, dim, 0.9);
    drawTopMarker(dim);
    for (let i = dial.rings.length - 1; i >= 0; i -= 1) {
      drawRing(dial.rings[i], i === dial.selected, dim);
    }
    drawMoon(dim);
    const resting = dial.settledCount === 0
      ? 'nothing rests yet — there is no hurry'
      : dial.allSettled
        ? 'the whole dial rests'
        : `${dial.settledCount} of ${dial.rings.length} rings rest`;
    centredText(resting, 736, 18, COLOURS.inkSoft, dim, 0.92);
    centredText('drag a ring, or use the arrow keys', 764, 14, COLOURS.inkSoft, dim, 0.66);
  }

  /** The breathing cue: one slow circle, in for four counts, out for four. */
  function drawBreathing(dim, breathSeconds, stars) {
    drawSky(Math.max(dim, 0.72), stars, breathSeconds);
    const phase = (breathSeconds % (BREATH_HALF_SECONDS * 2)) / BREATH_HALF_SECONDS;
    const inhaling = phase < 1;
    const local = inhaling ? phase : phase - 1;
    const eased = 0.5 - 0.5 * Math.cos(local * Math.PI);
    const radius = inhaling ? 62 + eased * 74 : 136 - eased * 74;
    ctx.beginPath();
    ctx.arc(CENTRE_X, CENTRE_Y - 26, radius + 26, 0, Math.PI * 2);
    ctx.strokeStyle = paint(COLOURS.breathRing, 0.55, 0.22);
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(CENTRE_X, CENTRE_Y - 26, radius, 0, Math.PI * 2);
    ctx.fillStyle = paint(COLOURS.moonFace, 0.28, 0.26 + 0.12 * eased);
    ctx.fill();
    ctx.strokeStyle = paint(COLOURS.breathRing, 0.5, 0.75);
    ctx.lineWidth = 2;
    ctx.stroke();
    centredText(inhaling ? 'breathe in …' : 'breathe out …', CENTRE_Y - 18, 30, COLOURS.ink, 0.45, 0.96, 600);
    centredText('let the day go, one breath at a time', CENTRE_Y + 196, 17, COLOURS.inkSoft, 0.45, 0.85);
  }

  /** The last screen: a small moon and two quiet words. */
  function drawGoodNight(dim, stars) {
    drawSky(Math.max(dim, 0.8), stars, 0);
    ctx.beginPath();
    ctx.arc(CENTRE_X, CENTRE_Y - 60, 34, 0, Math.PI * 2);
    ctx.fillStyle = paint(COLOURS.moonFace, 0.55, 0.9);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(CENTRE_X + 14, CENTRE_Y - 70, 28, 0, Math.PI * 2);
    ctx.fillStyle = paint(COLOURS.skyBottom, 0.35, 1);
    ctx.fill();
    centredText('good night', CENTRE_Y + 62, 42, COLOURS.ink, 0.4, 0.95, 600);
    centredText('the dial will keep until morning', CENTRE_Y + 98, 16, COLOURS.inkSoft, 0.4, 0.8);
  }

  return { drawPuzzle, drawBreathing, drawGoodNight };
}
