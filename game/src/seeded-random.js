// A tiny deterministic random source (mulberry style) so a given seed always
// deals the same starting dial and the same star field. Screenshot scenes and
// ordinary sessions share it, which is what makes ?seed= reproducible.

export function createSeededRandom(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;
  function nextFloat() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    nextFloat,
    /** Whole number in [0, bound). */
    nextInt(bound) {
      return Math.floor(nextFloat() * bound);
    },
    /** A shuffled copy of the given array. */
    shuffled(items) {
      const copy = items.slice();
      for (let i = copy.length - 1; i > 0; i -= 1) {
        const j = Math.floor(nextFloat() * (i + 1));
        const held = copy[i];
        copy[i] = copy[j];
        copy[j] = held;
      }
      return copy;
    },
  };
}

/** Fixed background stars for a seed: position, radius and a slow twinkle phase. */
export function starField(seed, count) {
  const random = createSeededRandom(seed ^ 0x51ab);
  const stars = [];
  for (let i = 0; i < count; i += 1) {
    stars.push({
      x: random.nextFloat(),
      y: random.nextFloat() * 0.92,
      r: 0.7 + random.nextFloat() * 1.5,
      phase: random.nextFloat() * Math.PI * 2,
    });
  }
  return stars;
}
