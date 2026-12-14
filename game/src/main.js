// Lantern Tide — mechanics and the frame loop.
// Cast with a charged throw, read the nibbles, hook on the plunge, then
// play the fish: reel against its runs, keep tension in the green, lean
// against the arrow. Sell the day, upgrade the tackle, chase the rare ones
// that only rise at certain hours in certain spots.

import { ACHIEVEMENTS, BAITS, DEPTHS, SPECIES, SPOTS, VIEW, WEATHERS, gearPrice, speciesValue } from './config.js';
import { clamp, lerp, makeRandom, seedFromLocation } from './random.js';
import {
  advanceHour, createState, currentBait, currentDepth, currentHour, questProgress,
  rollMarket, rollQuest, todaysCatch, unsoldValue,
} from './state.js';
import { assetsReady } from './assets.js';
import { nearestCuriousFish, pickSpecies, rollCatch, spawnFish, spawnSchool, updateSchool } from './fish.js';
import { drawBobber, drawReeds, drawRodAndLine, drawScene, rodTip } from './render-scene.js';
import { drawFish } from './render-fish.js';
import { createEffects } from './effects.js';
import { createInput } from './input.js';
import { createUi } from './ui.js';
import { sounds } from './audio.js';

const { seed, shot } = seedFromLocation();
const state = createState(makeRandom(seed));
let school = spawnSchool(state);
const effects = createEffects();
const canvas = document.getElementById('pond');
const ctx = canvas.getContext('2d');

const ui = createUi(state, {
  sell: sellCatch,
  endDay: endDay,
  chooseSpot,
  chooseBait,
  buyBait,
  buyGear,
  toggleHelp,
});

const held = createInput(canvas, state, {
  press,
  release,
  spotKey: (key) => chooseSpot(SPOTS.find((spot) => spot.key === key)),
  cycleBait,
  changeDepth,
  toggleHelp,
  toggleMute: () => { state.muted = !state.muted; say(state.muted ? 'Sound off.' : 'Sound on.'); },
});

function say(message) {
  state.message = message;
}

function press() {
  sounds.unlock(state);
  if (state.helpOpen) return;
  if (state.phase === 'aim') startCharge();
  else if (state.phase === 'bite') hookFish();
  else if (state.phase === 'waiting' || state.phase === 'nibble') reelInEmpty();
  else if (state.phase === 'caught') backToAim();
  else if (state.phase === 'summary') startNextDay();
}

function release() {
  if (state.phase === 'charging') castLine();
}

function startCharge() {
  const bait = currentBait(state);
  if (bait.id !== 'lure' && state.baitStock[bait.id] <= 0) {
    sounds.denied(state);
    const fallback = BAITS.find((item) => state.baitStock[item.id] > 0);
    if (fallback) {
      state.baitId = fallback.id;
      say(`Out of ${bait.name.toLowerCase()} — switched to ${fallback.name.toLowerCase()}. Hold to cast.`);
    } else {
      say('No bait left. Buy some at the dock shop.');
    }
    ui.refresh(true);
    return;
  }
  state.phase = 'charging';
  state.charge = 0;
  state.chargeDir = 1;
  say('Release to throw — further casts reach deeper water.');
}

function castReach() {
  return state.spot.castRange[1] + state.gear.rod * 26;
}

function landingX() {
  return 452 + state.charge * (castReach() - 452);
}

function castLine() {
  const bait = currentBait(state);
  if (bait.id !== 'lure') state.baitStock[bait.id] -= 1;
  const { tip } = rodTip(state);
  state.bobber = {
    x: tip.x, y: tip.y, fromX: tip.x, fromY: tip.y,
    toX: landingX(), toY: VIEW.waterline + 2, t: 0,
  };
  state.phase = 'flying';
  state.castsThisHour += 1;
  sounds.cast(state);
  say('The bobber settles… watch for nibble rings.');
  ui.refresh(true);
}

function scheduleBite() {
  const bait = currentBait(state);
  const speed = state.spot.biteSpeed * state.weather.bite * bait.bite;
  state.biteTimer = state.rng.range(2.6, 6.8) / speed;
  state.nibbleTimer = state.rng.range(0.9, 1.8);
  const curious = nearestCuriousFish(state, school);
  if (curious) {
    curious.mood = 'curious';
    curious.targetX = state.bobber.x + state.rng.range(-46, 46);
    curious.targetY = currentDepth(state).y + state.rng.range(-24, 24);
  }
}

function startBite() {
  state.phase = 'bite';
  state.biteWindow = 0.95;
  const speciesId = pickSpecies(state);
  state.pendingCatch = rollCatch(state, speciesId);
  const curious = nearestCuriousFish(state, school);
  if (curious) {
    curious.speciesId = speciesId;
    curious.species = SPECIES[speciesId];
    curious.scale = 0.85 + state.pendingCatch.weight / SPECIES[speciesId].size[1] * 0.55;
    curious.mood = 'curious';
    curious.targetX = state.bobber.x;
    curious.targetY = currentDepth(state).y;
    state.pendingFish = curious;
  }
  effects.splash(state.bobber.x, VIEW.waterline + 2, 0.8);
  sounds.bite(state);
  say('It plunges — click or press Space to hook!');
}

function hookFish() {
  const perfect = state.biteWindow > 0.66; // hooked in the first heartbeat
  const fish = state.pendingFish || spawnFish(state);
  school = school.filter((item) => item !== fish);
  fish.mood = 'drift';
  fish.x = state.bobber.x;
  fish.y = clamp(
    lerp(state.spot.depth[0], state.spot.depth[1], fish.species.depthPref),
    VIEW.waterline + 70, VIEW.floor - 40,
  );
  fish.dir = -1;
  const caught = state.pendingCatch;
  state.hooked = {
    fish,
    catch: caught,
    tension: 0.46,
    distance: Math.max(120, state.bobber.x - 300),
    perfect,
    leapTimer: state.rng.range(1.6, 2.8),
    leaping: 0,
    stamina: 0.55 + caught.species.fight * 0.75 + caught.weight * 0.35,
    maxStamina: 0.55 + caught.species.fight * 0.75 + caught.weight * 0.35,
    runDir: 1,
    runTimer: 1.1,
    runStrength: 0,
    danger: 0,
    slack: 0,
    reelClickTimer: 0,
  };
  if (perfect) {
    state.perfectHooks += 1;
    state.hooked.stamina *= 0.72;
    caught.value = Math.round(caught.value * 1.15);
    effects.sparkle(fish.x, VIEW.waterline - 30, 'rgba(255,215,130,');
    effects.floater(fish.x, VIEW.waterline - 64, 'PERFECT HOOK +15%', '#ffcf6b', 22);
    sounds.perfect(state);
  }
  state.phase = 'fighting';
  state.shake = 5;
  effects.splash(fish.x, VIEW.waterline + 2, 1.2);
  sounds.hook(state);
  ui.showBanner(`${perfect ? 'Perfect hook! ' : ''}${caught.rarity === 'rare' || caught.rarity === 'legendary' ? '★ ' : ''}${caught.name} on the line!`, 1.5);
  say('Hold to reel. Keep tension in the green; lean against the run. Ease off when it leaps.');
}

function reelInEmpty() {
  state.phase = 'aim';
  for (const fish of school) fish.mood = 'drift';
  say('Reeled in empty. Patience is also tackle.');
}

function loseFish(reason) {
  const name = state.hooked ? state.hooked.catch.name : 'The fish';
  if (state.hooked) effects.splash(state.hooked.fish.x, VIEW.waterline + 2, 1.3);
  state.hooked = null;
  state.combo = 0;
  state.phase = 'aim';
  if (reason === 'snap') {
    sounds.snap(state);
    ui.showBanner('The line snapped!', 1.6);
    say(`Too much red tension — the ${name.toLowerCase()} took your bait and the story.`);
  } else {
    sounds.escape(state);
    ui.showBanner('It shook free…', 1.6);
    say(`Slack line let the ${name.toLowerCase()} shake the hook. Keep gentle pressure.`);
  }
  school.push(spawnFish(state));
  maybeAdvanceHour();
  ui.refresh(true);
}

function landFish() {
  const { fish, catch: caught } = state.hooked;
  const entry = {
    ...caught,
    day: state.day,
    hour: currentHour(state).label,
    sold: false,
  };
  state.combo += 1;
  state.bestCombo = Math.max(state.bestCombo, state.combo);
  if (state.combo > 1) entry.value = Math.round(entry.value * (1 + Math.min(state.combo - 1, 5) * 0.06));
  entry.combo = state.combo;
  entry.perfect = Boolean(state.hooked.perfect);
  if (state.market && entry.speciesId === state.market.speciesId) {
    entry.value = Math.round(entry.value * state.market.mult);
    entry.market = true;
  }
  const previousRecord = state.records[entry.speciesId] || 0;
  entry.record = entry.weight > previousRecord;
  if (entry.record) state.records[entry.speciesId] = entry.weight;
  const isNew = !state.collection.has(entry.speciesId);
  state.collection.add(entry.speciesId);
  state.log.push(entry);
  state.lastCatch = entry;
  state.phase = 'caught';
  state.caughtTimer = 0;
  fish.dir = 1;
  effects.splash(392, VIEW.waterline + 2, 1.5);
  effects.sparkle(372, VIEW.waterline - 120, entry.rarity === 'rare' || entry.rarity === 'legendary' ? 'rgba(255,215,130,' : 'rgba(160,240,220,');
  if (entry.rarity === 'legendary') effects.sparkle(372, VIEW.waterline - 170, 'rgba(255,190,90,');
  effects.floater(378, VIEW.waterline - 186, `+${entry.value}c${state.combo > 1 ? ` · combo ×${state.combo}` : ''}`, '#ffcf6b', 25);
  sounds.catchJingle(state, entry.rarity === 'rare' || entry.rarity === 'legendary');
  ui.showBanner(entry.rarity === 'legendary' ? `★ LEGENDARY — ${entry.name}!` : entry.rarity === 'rare' ? `★ ${entry.name}!` : `${entry.name}!`, 1.8);
  ui.showCatchCard(entry, isNew);
  say(`${entry.sizeClass || 'Fair'} ${entry.name}, ${entry.weight.toFixed(2)} kg${entry.record ? ' — a new personal record!' : ''} Sell it, or cast again.`);
  if (!state.questDone && questProgress(state) >= state.quest.target) {
    state.questDone = true;
    state.coins += 30;
    effects.floater(460, 150, 'Quest complete +30c', '#57d9c5', 26);
    sounds.coin(state);
  }
  awardAchievements(entry);
  maybeAdvanceHour();
  ui.refresh(true);
}

// Journal stamps: checked on every landed fish, inked once, floated big.
function awardAchievements(entry) {
  const earned = [];
  const grant = (id, ok) => { if (ok && !state.achievements.has(id)) { state.achievements.add(id); earned.push(id); } };
  grant('first-trophy', entry.trophy);
  grant('combo-5', state.combo >= 5);
  grant('album-5', state.collection.size >= 5);
  grant('album-9', state.collection.size >= 9);
  grant('perfect-3', state.perfectHooks >= 3);
  grant('leviathan', entry.speciesId === 'leviathan');
  earned.forEach((id, index) => {
    const stamp = ACHIEVEMENTS.find((item) => item.id === id);
    effects.floater(460, 196 + index * 34, `✦ stamp earned — ${stamp.label}`, '#57d9c5', 24);
  });
  if (earned.length) sounds.coin(state);
}

function backToAim() {
  state.hooked = null;
  state.phase = 'aim';
  say('Hold to charge a cast, release to throw.');
}

function maybeAdvanceHour() {
  if (state.castsThisHour >= 4) {
    advanceHour(state);
    say(`The light changes — ${currentHour(state).label.toLowerCase()} over ${state.spot.name}.`);
  }
}

function updateFighting(dt) {
  const hooked = state.hooked;
  const { fish, catch: caught } = hooked;
  hooked.runTimer -= dt;
  if (hooked.runTimer <= 0) {
    hooked.runTimer = state.rng.range(0.9, 1.9);
    const roll = state.rng.next();
    hooked.runDir = roll < 0.52 ? 1 : roll < 0.8 ? -1 : 0;
    hooked.runStrength = caught.species.fight * state.rng.range(0.5, 1.15)
      * clamp(hooked.stamina / hooked.maxStamina, 0.25, 1);
    if (hooked.runDir !== 0) effects.ripple(fish.x, VIEW.waterline + 3, 0.8);
  }
  const leaningRight = (hooked.runDir > 0 && held.left) || (hooked.runDir < 0 && held.right);
  const leanFactor = leaningRight ? 0.45 : 1;
  const tired = hooked.stamina <= 0;

  if (held.press) {
    const reelSpeed = (122 + state.gear.reel * 20) * (tired ? 1.7 : 1) * (1.12 - hooked.tension * 0.45);
    hooked.distance -= reelSpeed * dt;
    hooked.tension += dt * (0.5 + caught.species.fight * 0.34 - state.gear.rod * 0.055) * leanFactor;
    hooked.reelClickTimer -= dt;
    if (hooked.reelClickTimer <= 0) {
      hooked.reelClickTimer = 0.14;
      sounds.reelClick(state);
    }
  } else {
    hooked.tension -= dt * 0.72;
    hooked.distance += dt * 16 * caught.species.fight;
  }
  if (hooked.runDir > 0) {
    hooked.distance += dt * 46 * hooked.runStrength;
    hooked.tension += dt * 0.34 * hooked.runStrength * leanFactor;
  } else if (hooked.runDir < 0) {
    hooked.distance -= dt * 44 * hooked.runStrength;
    hooked.tension -= dt * 0.3 * hooked.runStrength * (leaningRight ? 0.4 : 1);
  }
  hooked.tension = clamp(hooked.tension, 0, 1.05);
  hooked.distance = clamp(hooked.distance, 0, 640);

  const inGreen = hooked.tension >= 0.34 && hooked.tension <= 0.82;
  if (inGreen && held.press) hooked.stamina -= dt * (0.32 + state.gear.reel * 0.04);
  else if (inGreen) hooked.stamina -= dt * 0.045;
  hooked.stamina = Math.max(0, hooked.stamina);

  if (hooked.tension > 0.92) {
    hooked.danger += dt;
    state.shake = Math.max(state.shake, 3);
    if (hooked.danger > 0.55 + state.gear.line * 0.38) return loseFish('snap');
  } else hooked.danger = Math.max(0, hooked.danger - dt * 1.6);
  if (hooked.tension < 0.12) {
    hooked.slack += dt;
    if (hooked.slack > 1.7) return loseFish('escape');
  } else hooked.slack = Math.max(0, hooked.slack - dt * 2);

  fish.x = 300 + hooked.distance;
  const depth = lerp(state.spot.depth[0], state.spot.depth[1], fish.species.depthPref);
  const nearSurface = clamp(1 - hooked.distance / 420, 0, 1);
  fish.y = lerp(depth, VIEW.waterline + 58, nearSurface * 0.72)
    + Math.sin(state.time * 7) * (4 + hooked.tension * 7);
  // The leap: a fighting fish throws itself clear of the water. Reeling
  // through it spikes tension — ease off until it lands.
  hooked.leapTimer -= dt;
  if (hooked.leapTimer <= 0 && hooked.stamina > 0.08) {
    hooked.leapTimer = state.rng.range(2.2, 3.6);
    hooked.leaping = 0.72;
    effects.splash(fish.x, VIEW.waterline + 2, 1.35);
    sounds.leap(state);
    say('It leaps! Ease off the reel until it lands.');
  }
  if (hooked.leaping > 0) {
    hooked.leaping -= dt;
    const leapT = clamp(1 - hooked.leaping / 0.72, 0, 1);
    fish.y = lerp(fish.y, VIEW.waterline - 74, Math.sin(leapT * Math.PI));
    if (held.press) hooked.tension = clamp(hooked.tension + dt * 0.55, 0, 1.05);
    if (hooked.leaping <= 0) effects.splash(fish.x, VIEW.waterline + 2, 1.2);
  }
  fish.dir = hooked.runDir > 0 ? 1 : -1;
  if (nearSurface > 0.55 && state.rng.chance(dt * 3)) {
    effects.splash(fish.x, VIEW.waterline + 2, 0.55);
  }
  if (hooked.distance <= 24) landFish();
  return undefined;
}

function update(dt) {
  state.time += dt;
  state.ambientTimer -= dt;
  if (state.ambientTimer <= 0) { state.ambientTimer = 3.4; sounds.ambient(state); }
  state.shake = Math.max(0, state.shake - dt * 14);
  effects.update(dt);
  ui.tickOverlays();
  if (state.helpOpen || state.phase === 'summary' || state.staged) return;
  updateSchool(state, school, dt);

  if (state.phase === 'charging') {
    state.charge += state.chargeDir * dt * 0.85;
    if (state.charge >= 1) { state.charge = 1; state.chargeDir = -1; }
    if (state.charge <= 0) { state.charge = 0; state.chargeDir = 1; }
  } else if (state.phase === 'flying') {
    const bobber = state.bobber;
    bobber.t += dt / 0.72;
    const t = clamp(bobber.t, 0, 1);
    bobber.x = lerp(bobber.fromX, bobber.toX, t);
    bobber.y = lerp(bobber.fromY, bobber.toY, t) - Math.sin(t * Math.PI) * 118;
    if (bobber.t >= 1) {
      bobber.y = VIEW.waterline + 2;
      state.phase = 'waiting';
      effects.splash(bobber.x, VIEW.waterline + 2, 0.9);
      sounds.splash(state);
      scheduleBite();
    }
  } else if (state.phase === 'waiting' || state.phase === 'nibble') {
    state.biteTimer -= dt;
    state.nibbleTimer -= dt;
    if (state.nibbleTimer <= 0 && state.biteTimer > 0.7) {
      state.nibbleTimer = state.rng.range(0.8, 1.7);
      state.phase = 'nibble';
      effects.ripple(state.bobber.x, VIEW.waterline + 3, 0.55);
      sounds.nibble(state);
      say('Nibble rings… not yet. Wait for the plunge.');
      setTimeout(() => { if (state.phase === 'nibble') state.phase = 'waiting'; }, 420);
    }
    if (state.biteTimer <= 0) startBite();
  } else if (state.phase === 'bite') {
    state.biteWindow -= dt;
    if (state.biteWindow <= 0) {
      state.combo = 0;
      state.phase = 'aim';
      for (const fish of school) fish.mood = 'drift';
      ui.showBanner('Too slow…', 1.2);
      say('The bobber pops back up, bait gone. Cast again.');
      maybeAdvanceHour();
      ui.refresh(true);
    }
  } else if (state.phase === 'fighting') {
    updateFighting(dt);
  } else if (state.phase === 'caught') {
    state.caughtTimer += dt;
    const fish = state.hooked.fish;
    const t = clamp(state.caughtTimer / 0.85, 0, 1);
    fish.x = lerp(392, 382, t);
    fish.y = lerp(VIEW.waterline + 40, VIEW.waterline - 128, t) - Math.sin(t * Math.PI) * 52;
    if (state.caughtTimer > 3.6) backToAim();
  }
}

// ---- shop, spots and the day ----

function chooseSpot(spot) {
  if (!spot || state.phase === 'fighting') return;
  state.spot = spot;
  school = spawnSchool(state);
  say(`${spot.name}. ${spot.note}`);
  ui.refresh(true);
}

function chooseBait(bait) {
  if (state.baitStock[bait.id] <= 0) return;
  state.baitId = bait.id;
  say(`${bait.name} on the hook — ${bait.note}.`);
  ui.refresh(true);
}

function cycleBait() {
  const usable = BAITS.filter((bait) => state.baitStock[bait.id] > 0);
  if (!usable.length) return;
  const index = usable.findIndex((bait) => bait.id === state.baitId);
  chooseBait(usable[(index + 1) % usable.length]);
}

function changeDepth(step) {
  const next = clamp(state.depthIndex + step, 0, DEPTHS.length - 1);
  if (next === state.depthIndex) return;
  state.depthIndex = next;
  sounds.depth(state);
  const depth = currentDepth(state);
  say(`Bait depth: ${depth.label.toLowerCase()} — ${depth.id === 'deep'
    ? 'catfish and carp country' : depth.id === 'shallows'
      ? 'minnows and perch feed here' : 'trout and koi cruise here'}. Q/E or wheel to change.`);
  ui.refresh(true);
}

function buyBait(bait) {
  if (state.coins < bait.price) return;
  state.coins -= bait.price;
  state.baitStock[bait.id] += bait.id === 'lure' ? 1 : 5;
  state.baitId = bait.id;
  sounds.buy(state);
  say(`Bought ${bait.name.toLowerCase()}${bait.id === 'lure' ? '' : ' ×5'}.`);
  ui.refresh(true);
  return undefined;
}

function buyGear(gear) {
  const level = state.gear[gear.id];
  const price = gearPrice(gear, level);
  if (level >= gear.max || state.coins < price) return;
  state.coins -= price;
  state.gear[gear.id] += 1;
  sounds.buy(state);
  effects.sparkle(150, VIEW.waterline - 110);
  say(`${gear.name} upgraded — ${gear.note}.`);
  ui.refresh(true);
}

function sellCatch() {
  const value = unsoldValue(state);
  if (value <= 0) return;
  for (const entry of state.log) entry.sold = true;
  state.coins += value;
  sounds.coin(state);
  effects.floater(460, 132, `Sold for ${value} coins`, '#ffcf6b', 28);
  say(`The dock buyer pays ${value} coins and asks about the big one.`);
  ui.refresh(true);
}

function endDay() {
  if (state.phase === 'fighting') return;
  const today = todaysCatch(state);
  state.summary = {
    day: state.day,
    count: today.length,
    value: today.reduce((sum, entry) => sum + entry.value, 0),
    best: today.reduce((best, entry) => (!best || entry.value > best.value ? entry : best), null),
    questDone: state.questDone,
    species: state.collection.size,
    bestCombo: state.bestCombo,
    perfectHooks: state.perfectHooks,
  };
  state.phase = 'summary';
}

function startNextDay() {
  state.day += 1;
  state.hourIndex = 0;
  state.castsThisHour = 0;
  state.weather = WEATHERS[state.rng.int(0, WEATHERS.length - 1)];
  state.baitStock.worm += 3;
  rollQuest(state);
  state.market = rollMarket(state.rng);
  school = spawnSchool(state);
  state.phase = 'aim';
  ui.showBanner(`Day ${state.day} — ${state.weather.label.toLowerCase()} dawn`, 2);
  say(`A new day. ${state.quest.label} for a 30-coin bonus.`);
  ui.refresh(true);
}

function toggleHelp(force) {
  state.helpOpen = typeof force === 'boolean' ? force : !state.helpOpen;
  ui.refresh(true);
}

// ---- drawing the play layer over the scene ----

function drawAimGuide() {
  if (state.phase !== 'aim' && state.phase !== 'charging') return;
  const { tip } = rodTip(state);
  const targetX = state.phase === 'charging' ? landingX() : clamp(state.aimX, 452, castReach());
  ctx.save();
  ctx.strokeStyle = 'rgba(255,240,205,0.5)';
  ctx.setLineDash([3, 9]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i <= 24; i += 1) {
    const t = i / 24;
    const x = lerp(tip.x, targetX, t);
    const y = lerp(tip.y, VIEW.waterline + 2, t) - Math.sin(t * Math.PI) * 118;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(255,207,107,0.9)';
  ctx.beginPath();
  ctx.ellipse(targetX, VIEW.waterline + 3, 17 + Math.sin(state.time * 4) * 3, 6, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function meter(x, y, width, label, value, zones) {
  ctx.save();
  ctx.fillStyle = 'rgba(43,28,16,0.84)';
  ctx.beginPath();
  ctx.roundRect(x - 14, y - 30, width + 28, 58, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,207,107,0.5)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#fff7e8';
  ctx.font = '700 14px "Avenir Next", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y - 10);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.roundRect(x, y, width, 15, 8);
  ctx.fill();
  for (const zone of zones) {
    ctx.fillStyle = zone.color;
    ctx.fillRect(x + zone.from * width, y, (zone.to - zone.from) * width, 15);
  }
  const markerX = x + clamp(value, 0, 1) * width;
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = 'rgba(10,20,40,0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(markerX, y - 5);
  ctx.lineTo(markerX + 8, y + 7.5);
  ctx.lineTo(markerX, y + 20);
  ctx.lineTo(markerX - 8, y + 7.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawPlayHud() {
  // Message pill along the bottom of the pond.
  ctx.save();
  ctx.font = '600 16.5px "Avenir Next", system-ui, sans-serif';
  const width = Math.min(840, ctx.measureText(state.message).width + 44);
  ctx.fillStyle = 'rgba(43,28,16,0.82)';
  ctx.beginPath();
  ctx.roundRect((VIEW.width - width) / 2, VIEW.height - 46, width, 34, 17);
  ctx.fill();
  ctx.fillStyle = '#fff7e8';
  ctx.textAlign = 'center';
  ctx.fillText(state.message, VIEW.width / 2, VIEW.height - 24);
  ctx.restore();

  if (state.phase === 'charging') {
    meter(250, VIEW.height - 112, 420, `Cast power — lands at ${Math.round(landingX())} px`, state.charge, [
      { from: 0, to: 0.45, color: 'rgba(87,217,197,0.55)' },
      { from: 0.45, to: 0.8, color: 'rgba(255,207,107,0.65)' },
      { from: 0.8, to: 1, color: 'rgba(255,122,107,0.7)' },
    ]);
  }
  if (state.phase === 'fighting' && state.hooked) {
    const hooked = state.hooked;
    const runText = hooked.runDir > 0 ? 'fish runs → lean ← (A)'
      : hooked.runDir < 0 ? 'fish dives in ← lean → (D)' : 'fish holds — reel gently';
    meter(250, VIEW.height - 112, 420,
      `Line tension · ${runText} · stamina ${Math.round(clamp(hooked.stamina / hooked.maxStamina, 0, 1) * 100)}%`,
      hooked.tension, [
        { from: 0, to: 0.12, color: 'rgba(120,170,255,0.65)' },
        { from: 0.34, to: 0.82, color: 'rgba(87,217,150,0.6)' },
        { from: 0.92, to: 1, color: 'rgba(255,90,80,0.85)' },
      ]);
    if (hooked.runDir !== 0) {
      ctx.save();
      ctx.font = '900 34px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffcf6b';
      ctx.strokeStyle = 'rgba(10,20,40,0.8)';
      ctx.lineWidth = 6;
      const arrow = hooked.runDir > 0 ? '→' : '←';
      const arrowX = hooked.fish.x + hooked.runDir * 74;
      ctx.strokeText(arrow, arrowX, hooked.fish.y - 44);
      ctx.fillText(arrow, arrowX, hooked.fish.y - 44);
      ctx.restore();
    }
  }
  if (state.phase === 'summary' && state.summary) {
    const s = state.summary;
    ctx.save();
    ctx.fillStyle = 'rgba(8,16,34,0.78)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffcf6b';
    ctx.font = '700 46px Georgia, serif';
    ctx.fillText(`Day ${s.day} on Lantern Tide`, VIEW.width / 2, 226);
    ctx.fillStyle = '#fff7e8';
    ctx.font = '24px "Avenir Next", system-ui, sans-serif';
    ctx.fillText(`${s.count} fish caught · ${s.value} coins of fish`, VIEW.width / 2, 286);
    ctx.fillText(s.best ? `Best: ${s.best.name}, ${s.best.weight.toFixed(2)} kg (${s.best.value}c)` : 'Best: the one that got away', VIEW.width / 2, 330);
    ctx.fillText(`Quest ${s.questDone ? 'complete ✓' : 'unfinished'} · ${s.species}/9 species · best combo ×${s.bestCombo || 0} · ${s.perfectHooks || 0} perfect hooks`, VIEW.width / 2, 374);
    ctx.fillStyle = '#57d9c5';
    ctx.font = '700 21px "Avenir Next", system-ui, sans-serif';
    ctx.fillText('Click or press Space for the next dawn', VIEW.width / 2, 446);
    ctx.restore();
  }
}

function draw() {
  ctx.save();
  if (state.shake > 0.2) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  drawScene(ctx, state, effects);
  for (const fish of school) drawFish(ctx, fish, state.time);
  if (state.hooked && (state.phase === 'fighting' || state.phase === 'caught')) {
    drawFish(ctx, state.hooked.fish, state.time, {
      struggle: state.phase === 'fighting',
      angle: state.phase === 'caught' ? -0.5 : Math.sin(state.time * 5) * 0.14,
    });
  }
  drawReeds(ctx, state, true);
  drawAimGuide();
  drawRodAndLine(ctx, state);
  drawBobber(ctx, state);
  ctx.restore();
  drawPlayHud();
}

// ---- screenshot staging: real game states, arranged deterministically ----

function stageLog(entries) {
  state.log = entries.map(([speciesId, weight]) => {
    const species = SPECIES[speciesId];
    const caught = { speciesId, species, name: species.name, rarity: species.rarity, weight, sizeClass: weight > species.size[1] * 0.8 ? 'Large' : 'Fair', lengthCm: 34 };
    caught.value = speciesValue(species, weight);
    return { ...caught, day: state.day, hour: 'Dusk', sold: false };
  });
  for (const entry of state.log) state.collection.add(entry.speciesId);
}

function placeSchool(layout) {
  school = layout.map(([speciesId, x, y, dir, scale]) => ({
    id: x, speciesId, species: SPECIES[speciesId], x, y, dir, scale,
    speed: 18, phase: x * 0.01, mood: 'drift', targetX: x, targetY: y,
  }));
}

function applyShotScenario(name) {
  state.staged = true;
  state.day = 2;
  state.coins = 86;
  state.gear = { rod: 1, reel: 1, line: 0 };
  state.baitId = 'grub';
  state.baitStock = { worm: 6, corn: 3, grub: 4, lure: 1 };
  state.quest = { kind: 'count', target: 5, label: 'Catch 5 fish' };
  state.combo = 3;
  state.bestCombo = 3;
  state.depthIndex = 2;
  stageLog([['perch', 0.48], ['carp', 0.94], ['trout', 0.71], ['minnow', 0.26]]);
  state.collection.add('eel');
  state.collection.add('catfish');
  state.collection.add('pike');
  state.market = { speciesId: 'koi', mult: 1.5 };
  state.achievements.add('album-5');
  state.achievements.add('perfect-3');
  placeSchool([
    ['minnow', 500, 424, 1, 0.95], ['perch', 742, 462, -1, 0.95], ['carp', 648, 602, 1, 1],
    ['eel', 768, 552, -1, 0.95], ['minnow', 548, 396, -1, 0.85], ['catfish', 500, 640, 1, 0.95],
  ]);

  if (name === 'cover' || name === 'fight') {
    const fish = {
      id: 99, speciesId: 'koi', species: SPECIES.koi, x: 626, y: 512, dir: -1,
      scale: 1.28, speed: 20, phase: 1.2, mood: 'drift', targetX: 604, targetY: 486,
    };
    const caught = {
      speciesId: 'koi', species: SPECIES.koi, name: 'Pearl Koi', rarity: 'rare', weight: 1.12, value: 47, sizeClass: 'Large', lengthCm: 52,
    };
    state.phase = 'fighting';
    state.hooked = {
      fish, catch: caught, tension: 0.68, distance: 326, stamina: 0.62, maxStamina: 1.45,
      runDir: 1, runTimer: 9, runStrength: 0.8, danger: 0, slack: 0, reelClickTimer: 0, perfect: true, leapTimer: 9, leaping: 0,
    };
    effects.splash(626, VIEW.waterline + 2, 1.25);
    effects.ripple(626, VIEW.waterline + 3, 1.4);
    effects.floater(478, 452, '★ rare · combo ×3', '#ffcf6b', 24);
    ui.showBanner('Perfect hook! ★ Pearl Koi!', 30);
    say('Hold to reel — tension in the green, lean ← against the run.');
  } else if (name === 'cast') {
    state.phase = 'waiting';
    state.bobber = { x: 676, y: VIEW.waterline + 2 };
    state.depthIndex = 1;
    placeSchool([
      ['koi', 596, 486, 1, 1.2], ['minnow', 500, 420, 1, 0.95], ['perch', 756, 472, -1, 0.95],
      ['carp', 676, 602, 1, 1], ['eel', 782, 554, -1, 0.95], ['catfish', 512, 640, 1, 0.95],
    ]);
    school[0].mood = 'curious';
    school[0].targetX = 676;
    school[0].targetY = 512;
    state.biteTimer = 99;
    state.nibbleTimer = 99;
    effects.ripple(676, VIEW.waterline + 3, 1.1);
    effects.ripple(676, VIEW.waterline + 3, 0.7);
    ui.showBanner('Something circles the bobber…', 30);
    say('Midwater bait, glow grub on. Nibble rings… wait for the plunge.');
  } else if (name === 'catch') {
    stageLog([['perch', 0.48], ['carp', 0.94], ['trout', 0.71], ['minnow', 0.26], ['koi', 1.12]]);
    const fish = {
      id: 98, speciesId: 'koi', species: SPECIES.koi, x: 398, y: VIEW.waterline - 126, dir: -1,
      scale: 1.4, speed: 0, phase: 2, mood: 'drift', targetX: 196, targetY: 214,
    };
    state.phase = 'caught';
    state.caughtTimer = 0.82;
    state.log[4].sizeClass = 'Large'; state.log[4].lengthCm = 52; state.log[4].record = true; state.log[4].combo = 3;
    state.hooked = { fish, catch: state.log[4], tension: 0.3, distance: 0, stamina: 0, maxStamina: 1, perfect: true };
    state.lastCatch = state.log[4];
    effects.splash(404, VIEW.waterline + 2, 1.5);
    effects.sparkle(398, VIEW.waterline - 132);
    effects.floater(586, VIEW.waterline - 164, `+${state.log[4].value}c · combo ×3`, '#ffcf6b', 25);
    ui.showBanner('★ Pearl Koi!', 30);
    ui.showCatchCard(state.log[4], true);
    state.catchCardUntil = state.time + 30;
    say('Large Pearl Koi, 1.12 kg — a new record, 5 fish today.');
  } else if (name === 'night') {
    state.hourIndex = 3;
    state.weather = WEATHERS[0];
    state.phase = 'aim';
    state.aimX = 716;
    state.depthIndex = 2;
    placeSchool([
      ['leviathan', 648, 600, -1, 1.35], ['eel', 560, 500, 1, 1.2], ['koi', 800, 448, -1, 1.1],
      ['catfish', 500, 640, 1, 1.0], ['pike', 830, 540, -1, 1.0],
    ]);
    ui.showBanner('Night at Lantern Cove', 30);
    say('Deep and dark: something old carries its own lantern. Glow grub, deep bait.');
  }
  ui.refresh(true);
}

if (shot) applyShotScenario(shot);
else {
  say('Dusk at Lantern Cove. Hold to charge a cast, release to throw. Press H for help.');
  ui.refresh(true);
}

let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  update(dt);
  draw();
  ui.refresh();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A small handle for automated play-testing in a real browser.
window.__lanternTide = { state, press, release, getSchool: () => school, assetsReady };
