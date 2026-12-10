// Seeded random numbers, written from scratch: mulberry32 plus small helpers.
// The same seed always builds the same pass, the same quest and the same rolls,
// so a screenshot staged from a seed is a real game, not a mock-up.

/** A mulberry32 generator: fast, tiny, and deterministic for a 32-bit seed. */
export function createRng(seed) {
  let a = seed >>> 0;
  function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    next,
    /** Integer in [0, n). */
    int(n) {
      return Math.floor(next() * n);
    },
    /** Integer in [min, max] inclusive. */
    range(min, max) {
      return min + Math.floor(next() * (max - min + 1));
    },
    /** True with probability p (0..1). */
    chance(p) {
      return next() < p;
    },
    /** One element of an array, uniformly. */
    pick(list) {
      return list[Math.floor(next() * list.length)];
    },
  };
}

/** Read the seed from the page URL (?seed=N); fall back to a random one. */
export function seedFromUrl(search) {
  const params = new URLSearchParams(search);
  const raw = Number.parseInt(params.get('seed') ?? '', 10);
  if (Number.isInteger(raw) && raw >= 0 && raw < 4294967296) return raw;
  return Math.floor(Math.random() * 4294967296);
}
