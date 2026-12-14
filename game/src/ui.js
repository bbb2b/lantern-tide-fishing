// The dockside panel: HUD, spot and bait pickers, the catch log and the shop.
// Buttons are rebuilt only when their facts change, so clicks never fight
// a re-render, and the log always shows what the day was worth.

import { ACHIEVEMENTS, BAITS, GEAR, SPECIES, SPOTS, gearPrice } from './config.js';
import { currentBait, currentDepth, currentHour, questProgress, todaysCatch, unsoldValue } from './state.js';

export function createUi(state, actions) {
  const el = (id) => document.getElementById(id);
  const spotRow = el('spot-row');
  const baitRow = el('bait-row');
  const shopGrid = el('shop-grid');
  let signature = '';

  el('sell-button').addEventListener('click', () => actions.sell());
  el('end-day-button').addEventListener('click', () => actions.endDay());
  el('help-close').addEventListener('click', () => actions.toggleHelp(false));

  function buildButtons() {
    spotRow.innerHTML = '';
    for (const spot of SPOTS) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = `${spot.key} · ${spot.name.split(' ')[0]}`;
      button.title = spot.name;
      button.className = spot.id === state.spot.id ? 'selected' : '';
      button.addEventListener('click', () => actions.chooseSpot(spot));
      spotRow.appendChild(button);
    }
    baitRow.innerHTML = '';
    for (const bait of BAITS) {
      const stock = state.baitStock[bait.id];
      const button = document.createElement('button');
      button.type = 'button';
      button.innerHTML = `<img class="btn-icon" src="assets/icon-${bait.id}.webp" alt="">`
        + `<span>${bait.id === 'lure' ? `${bait.name} ∞` : `${bait.name} ×${stock}`}</span>`;
      button.className = bait.id === state.baitId ? 'selected' : '';
      button.disabled = stock <= 0;
      button.title = bait.note;
      button.addEventListener('click', () => actions.chooseBait(bait));
      baitRow.appendChild(button);
    }
    shopGrid.innerHTML = '';
    for (const bait of BAITS) {
      if (bait.id === 'lure' && state.baitStock.lure > 0) continue;
      const button = document.createElement('button');
      button.type = 'button';
      button.innerHTML = `<img class="shop-icon" src="assets/icon-${bait.id}.webp" alt="">`
        + `<span class="shop-text">Buy ${bait.name.toLowerCase()} <span class="price">${bait.price}c</span>`
        + `<span class="level">${bait.note}</span></span>`;
      button.disabled = state.coins < bait.price;
      button.addEventListener('click', () => actions.buyBait(bait));
      shopGrid.appendChild(button);
    }
    for (const gear of GEAR) {
      const level = state.gear[gear.id];
      const button = document.createElement('button');
      button.type = 'button';
      if (level >= gear.max) {
        button.innerHTML = `<img class="shop-icon" src="assets/icon-${gear.id}.webp" alt="">`
          + `<span class="shop-text">${gear.name} <span class="level">masterwork — fully upgraded</span></span>`;
        button.disabled = true;
      } else {
        const price = gearPrice(gear, level);
        button.innerHTML = `<img class="shop-icon" src="assets/icon-${gear.id}.webp" alt="">`
          + `<span class="shop-text">Upgrade ${gear.name.toLowerCase()} <span class="price">${price}c</span>`
          + `<span class="level">${'●'.repeat(level)}${'○'.repeat(gear.max - level)} ${gear.note}</span></span>`;
        button.disabled = state.coins < price;
        button.addEventListener('click', () => actions.buyGear(gear));
      }
      shopGrid.appendChild(button);
    }
  }

  function renderAlbum() {
    const album = el('album');
    album.innerHTML = '';
    for (const [id, species] of Object.entries(SPECIES)) {
      const img = document.createElement('img');
      img.src = `assets/fish-${id}.webp`;
      img.alt = species.name;
      const found = state.collection.has(id);
      img.className = found ? 'found' : 'missing';
      img.title = found
        ? `${species.name} — ${species.blurb}${state.records[id] ? ` · record ${state.records[id].toFixed(2)} kg` : ''}`
        : 'Not caught yet';
      album.appendChild(img);
    }
    const label = document.createElement('span');
    label.id = 'album-count';
    label.textContent = `${state.collection.size}/9`;
    album.appendChild(label);
  }

  function renderStamps() {
    const market = el('market-note');
    if (state.market) {
      const species = SPECIES[state.market.speciesId];
      market.innerHTML = `<img class="btn-icon" src="assets/icon-coins.webp" alt="">`
        + `<span>Market today: <b>${species.name}</b> pays +${Math.round((state.market.mult - 1) * 100)}%</span>`;
    }
    const stamps = el('stamps');
    stamps.innerHTML = '';
    for (const stamp of ACHIEVEMENTS) {
      const chip = document.createElement('span');
      const earned = state.achievements.has(stamp.id);
      chip.className = earned ? 'stamp earned' : 'stamp';
      chip.textContent = earned ? `✦ ${stamp.label}` : stamp.label;
      chip.title = stamp.note;
      stamps.appendChild(chip);
    }
  }

  function renderLog() {
    renderAlbum();
    renderStamps();
    const log = el('catch-log');
    const today = todaysCatch(state);
    const totalValue = today.reduce((sum, entry) => sum + entry.value, 0);
    el('log-total').textContent = today.length
      ? `— ${today.length} fish, ${totalValue} coins`
      : '';
    log.innerHTML = '';
    if (!state.log.length) {
      const li = document.createElement('li');
      li.className = 'empty';
      li.textContent = 'No fish yet. The lake is patient.';
      log.appendChild(li);
      return;
    }
    for (const entry of [...state.log].slice(-4).reverse()) {
      const species = SPECIES[entry.speciesId];
      const li = document.createElement('li');
      const swatch = document.createElement('img');
      swatch.className = 'swatch';
      swatch.src = `assets/fish-${entry.speciesId}.webp`;
      swatch.alt = '';
      const name = document.createElement('span');
      name.className = `fish-name${entry.rarity === 'rare' || entry.rarity === 'legendary' ? ' rare' : ''}`;
      name.textContent = entry.rarity === 'rare' || entry.rarity === 'legendary' ? `★ ${entry.name}` : entry.name;
      const meta = document.createElement('span');
      meta.className = 'fish-meta';
      meta.textContent = `${entry.weight.toFixed(2)} kg · ${entry.value}c${entry.sold ? ' · sold' : ''}`;
      li.append(swatch, name, meta);
      log.appendChild(li);
    }
  }

  function refresh(force = false) {
    const today = todaysCatch(state);
    const todayValue = today.reduce((sum, entry) => sum + entry.value, 0);
    el('hud-day').textContent = String(state.day);
    el('hud-hour').textContent = currentHour(state).label;
    el('hud-weather').textContent = state.weather.label;
    el('hud-coins').textContent = `${state.coins}c`;
    el('hud-caught').textContent = `${today.length} fish · ${todayValue} coins of fish`;
    const progress = Math.min(questProgress(state), state.quest.target);
    el('hud-quest').textContent = state.questDone
      ? `${state.quest.label} ✓`
      : `${state.quest.label} (${progress}/${state.quest.target})`;
    el('spot-note').textContent = `${state.spot.note} ${state.weather.note}.`;
    el('gear-note').textContent = `Rod ${'●'.repeat(state.gear.rod)}${'○'.repeat(4 - state.gear.rod)}`
      + ` · Reel ${'●'.repeat(state.gear.reel)}${'○'.repeat(4 - state.gear.reel)}`
      + ` · Line ${'●'.repeat(state.gear.line)}${'○'.repeat(4 - state.gear.line)}`
      + ` · ${currentBait(state).name.toLowerCase()} · ${currentDepth(state).label.toLowerCase()}`
      + (state.combo > 1 ? ` · combo ×${state.combo}` : '');
    const sell = el('sell-button');
    const value = unsoldValue(state);
    sell.textContent = value > 0 ? `Sell today's catch (+${value}c)` : "Sell today's catch";
    sell.disabled = value <= 0;
    el('help').classList.toggle('hidden', !state.helpOpen);

    const nextSignature = [
      state.spot.id, state.baitId, state.coins,
      JSON.stringify(state.baitStock), JSON.stringify(state.gear),
      state.log.length, state.log.filter((entry) => entry.sold).length,
      state.collection.size, state.combo, state.depthIndex,
      state.achievements.size, state.market ? state.market.speciesId : '',
    ].join('|');
    if (force || nextSignature !== signature) {
      signature = nextSignature;
      buildButtons();
      renderLog();
    }
  }

  function showBanner(text, seconds = 1.6) {
    const banner = el('banner');
    banner.textContent = text;
    banner.classList.remove('hidden');
    state.banner = text;
    state.bannerUntil = state.time + seconds;
  }

  function showCatchCard(entry, isNewSpecies) {
    const card = el('catch-card');
    card.innerHTML = '';
    if (isNewSpecies) {
      const tag = document.createElement('div');
      tag.className = 'card-new';
      tag.textContent = 'New species for the log';
      card.appendChild(tag);
    }
    const portrait = document.createElement('img');
    portrait.className = 'card-fish';
    portrait.src = `assets/fish-${entry.speciesId}.webp`;
    portrait.alt = entry.name;
    card.appendChild(portrait);
    const name = document.createElement('div');
    name.className = 'card-name';
    name.textContent = entry.rarity === 'rare' || entry.rarity === 'legendary' ? `★ ${entry.name}` : entry.name;
    const meta = document.createElement('div');
    meta.className = 'card-meta';
    meta.textContent = `${entry.sizeClass || 'Fair'} · ${entry.weight.toFixed(2)} kg${entry.lengthCm ? ` · ${entry.lengthCm} cm` : ''} · ${entry.value} coins${entry.record ? ' · ★ record' : ''}${entry.perfect ? ' · perfect hook' : ''}`;
    card.append(name, meta);
    card.classList.remove('hidden');
    state.catchCardUntil = state.time + 3.4;
  }

  function tickOverlays() {
    if (state.banner && state.time > state.bannerUntil) {
      el('banner').classList.add('hidden');
      state.banner = '';
    }
    if (state.time > state.catchCardUntil) el('catch-card').classList.add('hidden');
  }

  return { refresh, showBanner, showCatchCard, tickOverlays };
}
