// Shared measurements for the moon dial: ring sizes, calm colours and pacing.
// Everything visual in Lullock reads its numbers from here so the scene stays
// in one low-contrast indigo family from the bright opening to the dim close.

export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 800;
export const CENTRE_X = 640;
export const CENTRE_Y = 392;
export const MOON_RADIUS = 54;

/** One entry per ring, innermost first: tile count, band radius and band width. */
export const RING_LAYOUT = [
  { tiles: 8, radius: 96, width: 34 },
  { tiles: 12, radius: 142, width: 32 },
  { tiles: 10, radius: 186, width: 30 },
  { tiles: 8, radius: 228, width: 28 },
];

/** How far a ring's drawn angle eases toward its resting angle each second. */
export const EASE_RATE = 5.5;
/** Seconds of stillness after the last ring settles before breathing begins. */
export const SETTLE_PAUSE_SECONDS = 1.6;
/** One full breath: four slow seconds in, four slow seconds out. */
export const BREATH_HALF_SECONDS = 4;
export const BREATH_COUNT = 4;

export const COLOURS = {
  skyTop: [38, 42, 78],
  skyBottom: [16, 18, 36],
  tileFace: [86, 94, 138],
  tileEdge: [52, 58, 96],
  tileStar: [214, 196, 148],
  settledFace: [122, 128, 168],
  settledGlow: [232, 208, 156],
  moonFace: [226, 214, 182],
  moonShade: [188, 176, 148],
  ink: [216, 219, 235],
  inkSoft: [158, 164, 192],
  breathRing: [196, 200, 224],
};

/** Blend two [r, g, b] triples; t = 0 keeps the first, t = 1 the second. */
export function mixColour(a, b, t) {
  const k = Math.min(1, Math.max(0, t));
  return [
    Math.round(a[0] + (b[0] - a[0]) * k),
    Math.round(a[1] + (b[1] - a[1]) * k),
    Math.round(a[2] + (b[2] - a[2]) * k),
  ];
}

/** An [r, g, b] triple as a canvas colour, darkened by the session dim factor. */
export function paint(rgb, dim, alpha = 1) {
  const darkened = mixColour(rgb, [6, 7, 16], dim * 0.72);
  return `rgba(${darkened[0]}, ${darkened[1]}, ${darkened[2]}, ${alpha})`;
}
