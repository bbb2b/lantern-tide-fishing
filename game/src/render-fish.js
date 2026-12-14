// Fish are hand-painted sprites (see assets.js), bent slice by slice so the
// tail swims instead of the whole picture sliding. The code-drawn fish at
// the bottom of this file is only a loading fallback.

import { painted } from './assets.js';

function drawPaintedFish(ctx, fish, time, options) {
  const image = painted.fish[fish.speciesId];
  if (!image) return false;
  const length = (fish.species.length || 110) * (fish.scale || 1) * (options.big || 1);
  const height = length * image.height / image.width;
  const wagSpeed = options.struggle ? 11 : 6.5;
  const amp = options.struggle ? 8 : 4;
  ctx.save();
  ctx.translate(fish.x, fish.y);
  ctx.rotate(options.angle || Math.sin(time * 1.4 + (fish.phase || 0)) * 0.045);
  // Sprites face left; flip when swimming right.
  ctx.scale(fish.dir > 0 ? -1 : 1, 1);
  if (fish.speciesId === 'eel' || fish.species.rarity === 'rare') {
    ctx.shadowColor = fish.speciesId === 'eel' ? 'rgba(255,190,90,0.85)' : 'rgba(255,215,150,0.55)';
    ctx.shadowBlur = 18;
  }
  const slices = 9;
  const sliceW = image.width / slices;
  const drawW = length / slices;
  for (let i = 0; i < slices; i += 1) {
    const tailward = i / (slices - 1); // 0 at the head, 1 at the tail
    const bend = Math.sin(time * wagSpeed + (fish.phase || 0) - tailward * 2.4)
      * amp * tailward * tailward;
    ctx.drawImage(
      image,
      i * sliceW, 0, sliceW + 1, image.height,
      -length / 2 + i * drawW, -height / 2 + bend, drawW + 1, height,
    );
  }
  ctx.restore();
  return true;
}

export function fishLength(species, scale = 1) {
  const base = { minnow: 78, perch: 108, carp: 132, trout: 122, koi: 138, catfish: 148, eel: 156, pike: 164 };
  return (base[speciesKey(species)] || 70) * scale;
}

function speciesKey(species) {
  return species.name.toLowerCase().split(' ')[1] || '';
}

export function drawFish(ctx, fish, time, options = {}) {
  if (drawPaintedFish(ctx, fish, time, options)) return;
  const { species } = fish;
  const key = fish.speciesId || speciesKey(species);
  const length = fishLength(species, fish.scale || 1) * (options.big || 1);
  const wag = Math.sin(time * 6 + (fish.phase || 0)) * (options.struggle ? 0.5 : 0.22);
  ctx.save();
  ctx.translate(fish.x, fish.y);
  ctx.rotate(options.angle || Math.sin(time * 1.4 + (fish.phase || 0)) * 0.05);
  ctx.scale((fish.dir || 1), 1);
  if (key === 'eel') drawEel(ctx, species, length, wag, time);
  else drawBodyFish(ctx, species, key, length, wag);
  ctx.restore();
}

function drawBodyFish(ctx, species, key, length, wag) {
  const height = length * (key === 'pike' ? 0.3 : key === 'catfish' ? 0.4 : 0.42);
  const [back, belly, fin] = species.body;

  // Tail fin, wagging behind the body.
  ctx.save();
  ctx.translate(-length * 0.46, 0);
  ctx.rotate(wag);
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-length * 0.3, -height * 0.62);
  ctx.quadraticCurveTo(-length * 0.2, 0, -length * 0.3, height * 0.62);
  ctx.closePath();
  ctx.globalAlpha = 0.9;
  ctx.fill();
  ctx.restore();

  // Dorsal fin.
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-length * 0.18, -height * 0.42);
  ctx.quadraticCurveTo(length * 0.02, -height * 0.95, length * 0.24, -height * 0.4);
  ctx.quadraticCurveTo(0, -height * 0.28, -length * 0.18, -height * 0.42);
  ctx.fill();

  // Body with a back-to-belly gradient.
  const gradient = ctx.createLinearGradient(0, -height / 2, 0, height / 2);
  gradient.addColorStop(0, back);
  gradient.addColorStop(0.55, back);
  gradient.addColorStop(1, belly);
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.moveTo(-length * 0.5, 0);
  ctx.quadraticCurveTo(-length * 0.1, -height * 0.62, length * 0.3, -height * 0.34);
  ctx.quadraticCurveTo(length * 0.52, -height * 0.1, length * 0.52, 0);
  ctx.quadraticCurveTo(length * 0.52, height * 0.16, length * 0.3, height * 0.36);
  ctx.quadraticCurveTo(-length * 0.12, height * 0.6, -length * 0.5, 0);
  ctx.fill();

  ctx.save();
  ctx.clip();
  if (species.pattern === 'stripes') {
    ctx.fillStyle = 'rgba(40,30,20,0.35)';
    for (let i = 0; i < 4; i += 1) {
      const x = -length * 0.3 + i * length * 0.17;
      ctx.beginPath();
      ctx.ellipse(x, 0, length * 0.045, height * 0.55, 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'spots') {
    ctx.fillStyle = key === 'koi' ? 'rgba(226,85,63,0.85)' : 'rgba(30,40,30,0.4)';
    const spots = [[-0.28, -0.1, 0.09], [-0.05, 0.12, 0.11], [0.16, -0.16, 0.08], [0.3, 0.08, 0.06], [-0.16, 0.22, 0.06]];
    for (const [sx, sy, sr] of spots) {
      ctx.beginPath();
      ctx.ellipse(sx * length, sy * height, sr * length, sr * length * 0.8, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Scale sheen along the flank.
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.arc(-length * 0.18 + i * length * 0.16, height * 0.05, height * 0.3, -0.9, 0.9);
    ctx.stroke();
  }
  ctx.restore();

  // Pectoral fin.
  ctx.save();
  ctx.translate(length * 0.16, height * 0.22);
  ctx.rotate(0.7 + wag * 0.6);
  ctx.fillStyle = fin;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.ellipse(0, length * 0.09, length * 0.05, length * 0.13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Gill curve, eye, mouth.
  ctx.strokeStyle = 'rgba(20,30,40,0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(length * 0.3, 0, height * 0.34, -1.1, 1.1);
  ctx.stroke();
  ctx.fillStyle = '#101820';
  ctx.beginPath();
  ctx.arc(length * 0.38, -height * 0.12, Math.max(2.4, length * 0.035), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(length * 0.39, -height * 0.15, Math.max(1, length * 0.013), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,30,40,0.6)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  if (key === 'pike') {
    ctx.moveTo(length * 0.52, height * 0.05);
    ctx.lineTo(length * 0.3, height * 0.1);
    ctx.moveTo(length * 0.5, height * 0.05);
    ctx.lineTo(length * 0.47, height * 0.14);
    ctx.moveTo(length * 0.44, height * 0.07);
    ctx.lineTo(length * 0.42, height * 0.15);
  } else {
    ctx.arc(length * 0.5, height * 0.06, length * 0.045, 0.4, 2.2);
  }
  ctx.stroke();

  if (key === 'catfish') {
    ctx.strokeStyle = 'rgba(230,238,250,0.85)';
    ctx.lineWidth = 1.8;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(length * 0.5, height * 0.08 * side);
      ctx.quadraticCurveTo(length * 0.66, height * 0.26 * side, length * 0.76, height * 0.14 * side);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(length * 0.48, height * 0.16 * side);
      ctx.quadraticCurveTo(length * 0.62, height * 0.42 * side, length * 0.7, height * 0.38 * side);
      ctx.stroke();
    }
  }
}

function drawEel(ctx, species, length, wag, time) {
  const [back, belly, fin] = species.body;
  const segments = 16;
  ctx.lineCap = 'round';
  for (let i = segments; i >= 0; i -= 1) {
    const t = i / segments;
    const x = length * 0.5 - t * length;
    const y = Math.sin(time * 5 - t * 5.2) * length * 0.09 * t + wag * 8 * t;
    const radius = length * 0.085 * (1 - t * 0.72) + 1.5;
    const gradient = ctx.createLinearGradient(0, y - radius, 0, y + radius);
    gradient.addColorStop(0, back);
    gradient.addColorStop(1, belly);
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  // Glowing lantern spots along the flank.
  ctx.save();
  ctx.shadowColor = '#7dffd4';
  ctx.shadowBlur = 12;
  ctx.fillStyle = '#c8ffe9';
  for (let i = 1; i < 7; i += 1) {
    const t = i / 7;
    const x = length * 0.5 - t * length;
    const y = Math.sin(time * 5 - t * 5.2) * length * 0.09 * t;
    ctx.beginPath();
    ctx.arc(x, y, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.arc(length * 0.42, -length * 0.035, 3, 0, Math.PI * 2);
  ctx.fillStyle = '#0c1a18';
  ctx.fill();
}
