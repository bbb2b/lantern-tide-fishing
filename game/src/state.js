// The whole game state in one object: day, purse, tackle, the line's phase
// and the catch log. Mechanics mutate it; rendering only reads it.

import { BAITS, DEPTHS, HOURS, SPECIES, SPOTS, WEATHERS } from './config.js';

export function createState(rng) {
  return {
    rng,
    time: 0,
    day: 1,
    hourIndex: 2, // start at dusk, the game's namesake light
    castsThisHour: 0,
    weather: WEATHERS[0],
    spot: SPOTS[2],
    coins: 40,
    baitId: 'worm',
    baitStock: { worm: 8, corn: 3, grub: 1, lure: 1 },
    gear: { rod: 0, reel: 0, line: 0 },
    phase: 'aim', // aim | charging | flying | waiting | nibble | bite | fighting | caught | summary
    aimX: 680,
    aimY: 300,
    depthIndex: 1, // bait depth: 0 shallows, 1 midwater, 2 deep
    combo: 0, // consecutive landed fish; each adds value
    bestCombo: 0,
    perfectHooks: 0,
    records: {}, // speciesId -> heaviest kg landed
    achievements: new Set(), // journal stamps earned
    market: rollMarket(rng), // today's buyer craving: one species pays extra
    ambientTimer: 2,
    charge: 0,
    chargeDir: 1,
    bobber: { x: 0, y: 0, vx: 0, vy: 0, sunk: 0 },
    hooked: null, // { fish, tension, distance, stamina, runDir, runTimer, danger, slack }
    biteTimer: 0,
    nibbleTimer: 0,
    biteWindow: 0,
    banner: '',
    bannerUntil: 0,
    lastCatch: null,
    catchCardUntil: 0,
    log: [], // { speciesId, name, weight, value, hour, sold }
    collection: new Set(),
    quest: { kind: 'count', target: 5, label: 'Catch 5 fish' },
    questDone: false,
    muted: false,
    helpOpen: false,
    shake: 0,
    message: 'Hold to charge a cast, release to throw.',
  };
}

export function currentHour(state) {
  return HOURS[state.hourIndex % HOURS.length];
}

export function currentDepth(state) {
  return DEPTHS[state.depthIndex];
}

export function currentBait(state) {
  return BAITS.find((bait) => bait.id === state.baitId) || BAITS[0];
}

export function todaysCatch(state) {
  return state.log.filter((entry) => entry.day === state.day);
}

export function unsoldValue(state) {
  return state.log.filter((entry) => !entry.sold).reduce((sum, entry) => sum + entry.value, 0);
}

export function questProgress(state) {
  const today = todaysCatch(state);
  if (state.quest.kind === 'count') return today.length;
  if (state.quest.kind === 'value') return today.reduce((sum, entry) => sum + entry.value, 0);
  return today.filter((entry) => entry.rarity === 'rare' || entry.rarity === 'uncommon').length;
}

export function rollQuest(state) {
  const roll = state.rng.next();
  if (roll < 0.4) state.quest = { kind: 'count', target: 5, label: 'Catch 5 fish' };
  else if (roll < 0.75) state.quest = { kind: 'value', target: 90, label: 'Catch 90 coins of fish' };
  else state.quest = { kind: 'rare', target: 2, label: 'Catch 2 uncommon or rare fish' };
  state.questDone = false;
}

export function advanceHour(state) {
  state.castsThisHour = 0;
  state.hourIndex = (state.hourIndex + 1) % HOURS.length;
}

// The dock buyer craves one species a day and pays well over the odds for
// it, so the market board quietly steers where and how deep you fish.
export function rollMarket(rng) {
  const ids = Object.keys(SPECIES).filter((id) => id !== 'leviathan');
  const speciesId = ids[Math.floor(rng.next() * ids.length)];
  return { speciesId, mult: Math.round((1.35 + rng.next() * 0.35) * 100) / 100 };
}
