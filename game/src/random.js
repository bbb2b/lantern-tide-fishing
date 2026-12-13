// Small seeded random source so a ?seed= link replays the same lake,
// and screenshot scenarios can stage an identical scene every time.

export function makeRandom(seed) {
  let state = (seed >>> 0) || 1;
  function next() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 4294967296;
  }
  return {
    next,
    range(min, max) { return min + next() * (max - min); },
    int(min, max) { return Math.floor(min + next() * (max - min + 1)); },
    pick(list) { return list[Math.floor(next() * list.length)]; },
    chance(p) { return next() < p; },
    weighted(weights) {
      let total = 0;
      for (const key of Object.keys(weights)) total += weights[key];
      let roll = next() * total;
      for (const key of Object.keys(weights)) {
        roll -= weights[key];
        if (roll <= 0) return key;
      }
      return Object.keys(weights)[0];
    },
  };
}

export function seedFromLocation() {
  const params = new URLSearchParams(location.search);
  const raw = params.get('seed');
  const seed = raw === null ? Math.floor(Math.random() * 1e9) : Number(raw);
  return { seed: Number.isFinite(seed) ? seed : 1, shot: params.get('shot') };
}

export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
export const lerp = (a, b, t) => a + (b - a) * t;
