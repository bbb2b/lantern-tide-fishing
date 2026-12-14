// Lantern Tide content tables: spots, species, bait and shop gear.
// Everything the balance depends on lives here so the mechanics stay readable.

export const VIEW = { width: 920, height: 720, waterline: 330, floor: 684 };

// Where the bait hangs. Q/E (or the wheel) moves it; each species has a
// favourite depth, so the choice changes what can bite — the cross-section
// depth game Cat Goes Fishing and Dave the Diver are built on.
export const DEPTHS = [
  { id: 'shallows', label: 'Shallows', pref: 0.22, y: 408 },
  { id: 'midwater', label: 'Midwater', pref: 0.55, y: 512 },
  { id: 'deep', label: 'Deep', pref: 0.88, y: 618 },
];

export const HOURS = [
  { id: 'dawn', label: 'Dawn', skyTop: '#3d4f86', skyLow: '#f2a56b', sun: 0.16 },
  { id: 'day', label: 'Midday', skyTop: '#4d8fd1', skyLow: '#bfe3ef', sun: 0.62 },
  { id: 'dusk', label: 'Dusk', skyTop: '#2c3568', skyLow: '#ff9d5c', sun: 0.05 },
  { id: 'night', label: 'Night', skyTop: '#0d1734', skyLow: '#27406e', sun: -0.4 },
];

export const WEATHERS = [
  { id: 'clear', label: 'Clear', bite: 1.0, note: 'calm water, honest bites' },
  { id: 'breeze', label: 'Breeze', bite: 1.12, note: 'a ripple on the surface wakes them up' },
  { id: 'rain', label: 'Rain', bite: 1.28, note: 'rain rings hide your line — bites come fast' },
  { id: 'fog', label: 'Fog', bite: 0.92, note: 'slow, shy fish, but the rare ones stir' },
];

export const SPOTS = [
  {
    id: 'reeds', name: 'Reed Shallows', key: '1',
    note: 'Warm shallows among the reeds. Small fish, quick bites, kind to a first rod.',
    depth: [386, 540], castRange: [452, 700], biteSpeed: 1.25,
    weights: { minnow: 34, perch: 30, carp: 18, trout: 8, koi: 4, catfish: 3, eel: 2, pike: 1, leviathan: 0 },
  },
  {
    id: 'pine', name: 'Pine Deep', key: '2',
    note: 'Cold deep water under the pines. Bigger fish, longer waits, harder runs.',
    depth: [492, 656], castRange: [520, 866], biteSpeed: 0.9,
    weights: { minnow: 10, perch: 18, carp: 16, trout: 24, koi: 6, catfish: 12, eel: 5, pike: 9, leviathan: 0.4 },
  },
  {
    id: 'lantern', name: 'Lantern Cove', key: '3',
    note: 'The cove the dock lanterns reach. After dark the strange ones come to the light.',
    depth: [420, 626], castRange: [470, 826], biteSpeed: 1.0,
    weights: { minnow: 16, perch: 16, carp: 14, trout: 12, koi: 14, catfish: 8, eel: 14, pike: 6, leviathan: 1.2 },
  },
];

// body: [back, belly, fin] colours; pattern: 'plain' | 'stripes' | 'spots' | 'glow'
export const SPECIES = {
  minnow: {
    name: 'Moon Minnow', rarity: 'common', size: [0.16, 0.34], value: 4, fight: 0.35, length: 78,
    body: ['#9fd8e8', '#eaf7ff', '#6fb6d9'], pattern: 'plain', depthPref: 0.25,
    blurb: 'a silver flicker, barely a handful',
  },
  perch: {
    name: 'Ember Perch', rarity: 'common', size: [0.3, 0.62], value: 9, fight: 0.55, length: 108,
    body: ['#e07b39', '#ffd9a0', '#b34a24'], pattern: 'stripes', depthPref: 0.4,
    blurb: 'orange as a coal, brave as a dog',
  },
  carp: {
    name: 'Jade Carp', rarity: 'common', size: [0.55, 1.25], value: 13, fight: 0.7, length: 132,
    body: ['#3f9e6e', '#cfe8b8', '#2a6e4c'], pattern: 'spots', depthPref: 0.75,
    blurb: 'slow, heavy, and worth the wait',
  },
  trout: {
    name: 'Copper Trout', rarity: 'uncommon', size: [0.45, 0.95], value: 18, fight: 0.95, length: 122,
    body: ['#b5651d', '#f4d7ae', '#7d4210'], pattern: 'spots', depthPref: 0.55,
    blurb: 'runs like it owes the river money',
  },
  koi: {
    name: 'Pearl Koi', rarity: 'rare', size: [0.6, 1.35], value: 34, fight: 0.8, length: 138,
    body: ['#f3ead8', '#ffffff', '#e2553f'], pattern: 'spots', depthPref: 0.45,
    blurb: 'white and vermilion, a drifting lantern',
  },
  catfish: {
    name: 'Mist Catfish', rarity: 'uncommon', size: [0.8, 1.9], value: 26, fight: 1.1, length: 148,
    body: ['#5a6b8a', '#aebdd4', '#3c4a63'], pattern: 'plain', depthPref: 0.92,
    blurb: 'whiskers first, opinions later',
  },
  eel: {
    name: 'Lantern Eel', rarity: 'rare', size: [0.7, 1.6], value: 40, fight: 1.0, length: 156,
    body: ['#2e8f86', '#b8f2d9', '#17635c'], pattern: 'glow', depthPref: 0.7,
    blurb: 'it carries its own small green light',
  },
  pike: {
    name: 'Storm Pike', rarity: 'rare', size: [0.9, 2.3], value: 46, fight: 1.35, length: 164,
    body: ['#41618f', '#c3d6ee', '#243a59'], pattern: 'stripes', depthPref: 0.6,
    blurb: 'all teeth and weather',
  },
  leviathan: {
    name: 'Lantern Leviathan', rarity: 'legendary', size: [2.2, 4.8], value: 170, fight: 1.7, length: 215,
    body: ['#14505a', '#b8f2d9', '#c9a227'], pattern: 'glow', depthPref: 0.9,
    blurb: 'the old light under the lake, older than the dock',
  },
};

// Journal stamps: small honours inked into the log as they are earned.
export const ACHIEVEMENTS = [
  { id: 'first-trophy', label: 'First trophy', note: 'land a trophy-class fish' },
  { id: 'combo-5', label: 'Combo ×5', note: 'five fish without a break' },
  { id: 'album-5', label: 'Album 5/9', note: 'meet five species' },
  { id: 'album-9', label: 'Full album', note: 'meet every species' },
  { id: 'perfect-3', label: 'Sure hands', note: 'three perfect hooks' },
  { id: 'leviathan', label: 'Old light', note: 'land the Lantern Leviathan' },
];

export const BAITS = [
  { id: 'worm', name: 'Worm', price: 2, bite: 1.0, rare: 1.0, note: 'the honest classic' },
  { id: 'corn', name: 'Sweet corn', price: 3, bite: 1.15, rare: 0.9, note: 'carp cannot resist it' },
  { id: 'grub', name: 'Glow grub', price: 6, bite: 1.05, rare: 1.7, note: 'shines for the strange ones' },
  { id: 'lure', name: 'Silver lure', price: 9, bite: 0.9, rare: 1.35, note: 'never used up; pike and trout chase it' },
];

export const GEAR = [
  { id: 'rod', name: 'Rod', max: 4, basePrice: 45, note: 'longer casts, gentler tension' },
  { id: 'reel', name: 'Reel', max: 4, basePrice: 40, note: 'reels faster, tires fish sooner' },
  { id: 'line', name: 'Line', max: 4, basePrice: 35, note: 'holds longer in the red' },
];

export function gearPrice(gear, level) {
  return Math.round(gear.basePrice * Math.pow(1.75, level));
}

export function speciesValue(species, weightKg) {
  const span = species.size[1] - species.size[0];
  const t = span > 0 ? (weightKg - species.size[0]) / span : 0.5;
  return Math.max(1, Math.round(species.value * (0.55 + t * 1.15)));
}
