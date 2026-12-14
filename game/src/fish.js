// Fish population: who lives at a spot, how they drift, and which one
// decides the bait is worth the risk. Weight and value are rolled at the bite.

import { DEPTHS, SPECIES, VIEW, speciesValue } from './config.js';
import { clamp, lerp } from './random.js';

let nextFishId = 1;

export function spawnSchool(state, count = 9) {
  const school = [];
  for (let i = 0; i < count; i += 1) school.push(spawnFish(state, true));
  return school;
}

export function spawnFish(state, anywhere = false) {
  const speciesId = pickSpecies(state);
  const species = SPECIES[speciesId];
  const depth = lerp(state.spot.depth[0], state.spot.depth[1], species.depthPref);
  const fromLeft = state.rng.chance(0.5);
  return {
    id: nextFishId++,
    speciesId,
    species,
    x: anywhere ? state.rng.range(300, VIEW.width - 40) : (fromLeft ? 280 : VIEW.width + 30),
    y: clamp(depth + state.rng.range(-34, 34), VIEW.waterline + 46, VIEW.floor - 26),
    dir: fromLeft ? 1 : -1,
    speed: state.rng.range(14, 34) * (1.25 - species.fight * 0.35),
    scale: state.rng.range(0.75, 1.25),
    phase: state.rng.range(0, Math.PI * 2),
    mood: 'drift', // drift | curious | fleeing
    targetX: 0,
    targetY: 0,
  };
}

export function pickSpecies(state) {
  const weights = { ...state.spot.weights };
  const hour = state.hourIndex % 4;
  const bait = state.baitId;
  // The hour matters: eels and koi rise at night, trout feed at dawn.
  if (hour === 3) { weights.eel *= 2.6; weights.koi *= 1.8; weights.catfish *= 1.6; weights.minnow *= 0.4; weights.leviathan *= 6; }
  if (hour === 0) { weights.trout *= 1.9; weights.perch *= 1.4; }
  if (hour === 1) { weights.minnow *= 1.5; weights.carp *= 1.3; weights.eel *= 0.3; }
  if (state.weather.id === 'fog') { weights.koi *= 1.7; weights.eel *= 1.5; }
  if (bait === 'corn') { weights.carp *= 2.2; weights.koi *= 1.4; }
  if (bait === 'grub') { weights.eel *= 2.4; weights.koi *= 1.6; weights.pike *= 1.3; weights.leviathan *= 3; }
  if (bait === 'lure') { weights.pike *= 2.3; weights.trout *= 1.8; weights.minnow *= 0.25; }
  // The bait's depth is a real choice: species bite near their favourite
  // depth and mostly ignore bait hung far from it.
  const baitPref = DEPTHS[state.depthIndex].pref;
  for (const [id, species] of Object.entries(SPECIES)) {
    const gap = species.depthPref - baitPref;
    weights[id] *= Math.exp(-(gap * gap) / 0.055) + 0.04;
  }
  return state.rng.weighted(weights);
}

export function rollCatch(state, speciesId) {
  const species = SPECIES[speciesId];
  // Weight skews small; a trophy is a story, not the average.
  const t = Math.pow(state.rng.next(), 1.6);
  const weight = species.size[0] + t * (species.size[1] - species.size[0]);
  const sizeClass = t > 0.86 ? 'Trophy' : t > 0.62 ? 'Large' : t > 0.32 ? 'Fair' : 'Small';
  return {
    speciesId,
    species,
    name: species.name,
    rarity: species.rarity,
    weight: Math.round(weight * 100) / 100,
    lengthCm: Math.round(18 + t * 46 + species.fight * 6),
    sizeClass,
    trophy: sizeClass === 'Trophy',
    value: speciesValue(species, weight),
  };
}

export function updateSchool(state, school, dt) {
  const bobberIn = state.phase === 'waiting' || state.phase === 'nibble' || state.phase === 'bite';
  for (const fish of school) {
    fish.phase += dt * (2.2 + fish.speed * 0.05);
    if (fish.mood === 'curious' && bobberIn) {
      const dx = fish.targetX - fish.x;
      const dy = fish.targetY - fish.y;
      const dist = Math.hypot(dx, dy) || 1;
      const approach = Math.min(dist, dt * (46 + fish.species.fight * 22));
      fish.x += (dx / dist) * approach;
      fish.y += (dy / dist) * approach;
      fish.dir = dx >= 0 ? 1 : -1;
    } else {
      fish.x += fish.dir * fish.speed * dt;
      fish.y += Math.sin(fish.phase * 0.7) * 7 * dt;
      if (fish.x < 270 && fish.dir < 0) fish.dir = 1;
      if (fish.x > VIEW.width - 26 && fish.dir > 0) fish.dir = -1;
      fish.y = clamp(fish.y, VIEW.waterline + 40, VIEW.floor - 22);
    }
  }
  // Keep the school topped up as fish wander off or get caught.
  while (school.length < 9) school.push(spawnFish(state));
}

export function nearestCuriousFish(state, school) {
  let best = null;
  let bestDist = Infinity;
  for (const fish of school) {
    const dist = Math.hypot(fish.x - state.bobber.x, fish.y - (VIEW.waterline + 90));
    if (dist < bestDist) { bestDist = dist; best = fish; }
  }
  return best;
}
