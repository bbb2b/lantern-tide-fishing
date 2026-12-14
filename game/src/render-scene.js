// The lake itself: sky by the hour, layered hills and pines, a wooden dock
// with lanterns, the angler, and the cutaway water below the surface where
// the fish live. Pure drawing — it reads state, never changes it.

import { DEPTHS, VIEW } from './config.js';
import { currentDepth, currentHour } from './state.js';
import { clamp, lerp } from './random.js';
import { painted } from './assets.js';

const W = VIEW.width;
const H = VIEW.height;
const SURFACE = VIEW.waterline;

export function drawScene(ctx, state, effects) {
  const hour = currentHour(state);
  if (painted.background) {
    drawPaintedLake(ctx, state, hour);
    if (state.weather.id === 'rain') drawRain(ctx, state);
    if (state.weather.id === 'fog') drawFog(ctx, state);
    effects.draw(ctx, state);
    return;
  }
  drawSky(ctx, state, hour);
  drawHills(ctx, state, hour);
  drawWater(ctx, state, hour);
  drawLakeFloor(ctx, state);
  drawReeds(ctx, state, false);
  drawDock(ctx, state);
  drawAngler(ctx, state);
  drawLanterns(ctx, state, hour);
  if (state.weather.id === 'rain') drawRain(ctx, state);
  if (state.weather.id === 'fog') drawFog(ctx, state);
  effects.draw(ctx, state);
}

// ---- the painted lake: one gouache background, tinted by the hour ----

const LANTERN_SPOTS = [[176, 216], [272, 214], [400, 216]];
const ANGLER_FEET = { x: 294, y: 281 };

function drawPaintedLake(ctx, state, hour) {
  ctx.drawImage(painted.background, 0, 0, W, H);
  // Hour tint over the painting: dawn rose, midday lift, night deep blue.
  const tints = {
    dawn: 'rgba(255,150,105,0.13)',
    day: 'rgba(150,205,255,0.14)',
    dusk: 'rgba(255,140,70,0.05)',
    night: 'rgba(7,16,46,0.52)',
  };
  ctx.fillStyle = tints[hour.id] || tints.dusk;
  ctx.fillRect(0, 0, W, H);
  if (hour.id === 'night') drawNightSky(ctx, state);
  drawSurfaceSparkle(ctx, state, hour);
  drawBubbles(ctx, state);
  drawLanternGlow(ctx, state, hour);
  drawDepthRail(ctx, state);
  drawPaintedAngler(ctx, state);
}

function drawNightSky(ctx, state) {
  ctx.fillStyle = 'rgba(255,250,230,0.9)';
  for (let i = 0; i < 80; i += 1) {
    const x = (i * 137.5) % W;
    const y = (i * 71.3) % 200;
    ctx.globalAlpha = 0.45 + 0.4 * Math.sin(state.time * 2 + i);
    ctx.fillRect(x, y, i % 5 === 0 ? 2.4 : 1.4, i % 5 === 0 ? 2.4 : 1.4);
  }
  ctx.globalAlpha = 1;
  ctx.save();
  ctx.shadowColor = 'rgba(220,232,255,0.95)';
  ctx.shadowBlur = 36;
  ctx.fillStyle = '#eef3ff';
  ctx.beginPath();
  ctx.arc(742, 82, 27, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSurfaceSparkle(ctx, state, hour) {
  const colour = hour.id === 'night' ? 'rgba(205,225,255,' : 'rgba(255,214,150,';
  for (let i = 0; i < 42; i += 1) {
    const y = SURFACE + 4 + (i % 8) * 6;
    const spread = 30 + (i % 8) * 22;
    const x = 560 + Math.sin(i * 47.3 + state.time * 1.7) * spread + (i % 5) * 36;
    ctx.fillStyle = `${colour}${0.42 - (i % 8) * 0.04})`;
    ctx.fillRect(x, y, 12 + (i % 4) * 8, 2);
  }
  // The living surface line over the painting.
  ctx.strokeStyle = 'rgba(255,244,214,0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 420; x <= W; x += 8) {
    const y = SURFACE + Math.sin(x * 0.045 + state.time * 2.4) * 2;
    if (x === 420) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

function drawBubbles(ctx, state) {
  ctx.strokeStyle = 'rgba(225,246,255,0.45)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 24; i += 1) {
    const x = 330 + ((i * 173) % 540) + Math.sin(state.time * 1.8 + i * 3) * 5;
    const rise = (state.time * (13 + (i % 5) * 6) + i * 97) % 320;
    const y = VIEW.floor - 16 - rise;
    if (y < SURFACE + 20) continue;
    ctx.beginPath();
    ctx.arc(x, y, 2 + (i % 3), 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawLanternGlow(ctx, state, hour) {
  const strength = hour.id === 'day' ? 0.25 : hour.id === 'night' ? 1.25 : 0.85;
  for (const [lx, ly] of LANTERN_SPOTS) {
    const flicker = 0.9 + Math.sin(state.time * 7 + lx) * 0.08;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 74);
    glow.addColorStop(0, `rgba(255,196,105,${0.5 * strength * flicker})`);
    glow.addColorStop(1, 'rgba(255,196,105,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lx, ly, 74, 0, Math.PI * 2);
    ctx.fill();
    // Light pooling on the water below each lantern.
    const pool = ctx.createRadialGradient(lx + 26, SURFACE + 30, 4, lx + 26, SURFACE + 30, 120);
    pool.addColorStop(0, `rgba(255,190,100,${0.2 * strength})`);
    pool.addColorStop(1, 'rgba(255,190,100,0)');
    ctx.fillStyle = pool;
    ctx.beginPath();
    ctx.ellipse(lx + 26, SURFACE + 30, 120, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

// The depth rail: where the bait hangs, and what lives there. Q/E moves it.
function drawDepthRail(ctx, state) {
  const x = W - 58;
  const top = SURFACE + 26;
  const bottom = VIEW.floor - 14;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,240,210,0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, top);
  ctx.lineTo(x, bottom);
  ctx.stroke();
  ctx.font = '700 11px "Avenir Next", system-ui, sans-serif';
  ctx.textAlign = 'right';
  DEPTHS.forEach((depth, index) => {
    const selected = index === state.depthIndex;
    ctx.fillStyle = selected ? '#ffcf6b' : 'rgba(255,247,232,0.72)';
    ctx.beginPath();
    ctx.arc(x, depth.y, selected ? 6 : 4, 0, Math.PI * 2);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = 'rgba(255,207,107,0.55)';
      ctx.setLineDash([4, 7]);
      ctx.beginPath();
      ctx.moveTo(452, depth.y);
      ctx.lineTo(x - 10, depth.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.fillText(depth.label.toUpperCase(), x - 12, depth.y + 4);
  });
  ctx.restore();
}

function drawPaintedAngler(ctx, state) {
  if (!painted.angler) { drawAngler(ctx, state); return; }
  const height = 172;
  const width = height * painted.angler.width / painted.angler.height;
  const lean = state.phase === 'fighting' ? -0.045
    : state.phase === 'charging' ? 0.03 : Math.sin(state.time * 1.4) * 0.008;
  ctx.save();
  ctx.fillStyle = 'rgba(30,18,8,0.35)';
  ctx.beginPath();
  ctx.ellipse(ANGLER_FEET.x, ANGLER_FEET.y + 3, 34, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.translate(ANGLER_FEET.x, ANGLER_FEET.y);
  ctx.rotate(lean);
  ctx.drawImage(painted.angler, -width / 2, -height, width, height);
  ctx.restore();
}


function drawSky(ctx, state, hour) {
  const gradient = ctx.createLinearGradient(0, 0, 0, SURFACE);
  gradient.addColorStop(0, hour.skyTop);
  gradient.addColorStop(1, hour.skyLow);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, W, SURFACE + 2);

  // Stars fade in as the sun leaves.
  const starAlpha = clamp(0.25 - hour.sun, 0, 0.9);
  if (starAlpha > 0.03) {
    ctx.fillStyle = `rgba(255,250,230,${starAlpha})`;
    for (let i = 0; i < 70; i += 1) {
      const x = (i * 137.5) % W;
      const y = (i * 71.3) % 210;
      const twinkle = 0.6 + 0.4 * Math.sin(state.time * 2 + i);
      ctx.globalAlpha = twinkle;
      ctx.fillRect(x, y, i % 5 === 0 ? 2.4 : 1.4, i % 5 === 0 ? 2.4 : 1.4);
    }
    ctx.globalAlpha = 1;
  }

  // Sun or moon riding its arc.
  const sunX = W * 0.74;
  const sunY = SURFACE - 104 - hour.sun * 140;
  if (hour.id === 'night') {
    ctx.save();
    ctx.shadowColor = 'rgba(220,232,255,0.9)';
    ctx.shadowBlur = 34;
    ctx.fillStyle = '#eef3ff';
    ctx.beginPath();
    ctx.arc(sunX, 84, 27, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(180,196,226,0.55)';
    ctx.beginPath();
    ctx.arc(sunX - 9, 76, 6, 0, Math.PI * 2);
    ctx.arc(sunX + 11, 94, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else {
    ctx.save();
    ctx.shadowColor = 'rgba(255,190,100,0.95)';
    ctx.shadowBlur = 52;
    const sunGradient = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 40);
    sunGradient.addColorStop(0, '#fff3cf');
    sunGradient.addColorStop(1, '#ffb35c');
    ctx.fillStyle = sunGradient;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Drifting clouds, lit from below at dusk.
  ctx.fillStyle = hour.id === 'night' ? 'rgba(30,44,80,0.75)' : 'rgba(255,214,190,0.38)';
  for (let i = 0; i < 5; i += 1) {
    const speed = state.weather.id === 'breeze' ? 14 : 5;
    const x = ((i * 260 + state.time * speed) % (W + 260)) - 130;
    const y = 42 + i * 34;
    cloud(ctx, x, y, 34 + (i % 3) * 13);
  }
}

function cloud(ctx, x, y, r) {
  ctx.beginPath();
  ctx.ellipse(x, y, r * 1.5, r * 0.42, 0, 0, Math.PI * 2);
  ctx.ellipse(x - r * 0.7, y + r * 0.14, r * 0.9, r * 0.34, 0, 0, Math.PI * 2);
  ctx.ellipse(x + r * 0.75, y + r * 0.12, r, r * 0.36, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawHills(ctx, state, hour) {
  const layers = [
    { base: SURFACE - 92, amp: 64, color: hour.id === 'day' ? '#6d9db8' : '#46598c', seed: 3 },
    { base: SURFACE - 46, amp: 48, color: hour.id === 'day' ? '#4c7d74' : '#2e4468', seed: 7 },
    { base: SURFACE - 8, amp: 30, color: hour.id === 'day' ? '#35604f' : '#1d2f4c', seed: 11 },
  ];
  for (const layer of layers) {
    ctx.fillStyle = layer.color;
    ctx.beginPath();
    ctx.moveTo(0, SURFACE + 2);
    for (let x = 0; x <= W; x += 16) {
      const y = layer.base
        - Math.abs(Math.sin(x * 0.004 + layer.seed)) * layer.amp
        - Math.sin(x * 0.013 + layer.seed * 2) * layer.amp * 0.22;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, SURFACE + 2);
    ctx.closePath();
    ctx.fill();
  }
  // Pine silhouettes along the far shore.
  ctx.fillStyle = hour.id === 'day' ? '#274d3d' : '#16263f';
  for (let i = 0; i < 26; i += 1) {
    const x = 250 + i * 27 + Math.sin(i * 12.9) * 8;
    const h = 34 + ((i * 37) % 30);
    pine(ctx, x, SURFACE - 4, h);
  }
  pine(ctx, 872, SURFACE - 2, 92);
  pine(ctx, 908, SURFACE - 2, 70);
}

function pine(ctx, x, baseY, h) {
  ctx.fillRect(x - 2, baseY - h * 0.22, 4, h * 0.22);
  for (let tier = 0; tier < 3; tier += 1) {
    const w = h * (0.42 - tier * 0.1);
    const y = baseY - h * 0.16 - tier * h * 0.26;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y);
    ctx.lineTo(x, y - h * 0.34);
    ctx.lineTo(x + w / 2, y);
    ctx.closePath();
    ctx.fill();
  }
}

function drawWater(ctx, state, hour) {
  const gradient = ctx.createLinearGradient(0, SURFACE, 0, H);
  if (hour.id === 'day') {
    gradient.addColorStop(0, '#3d93b8');
    gradient.addColorStop(0.45, '#276b93');
    gradient.addColorStop(1, '#173d5e');
  } else if (hour.id === 'night') {
    gradient.addColorStop(0, '#1d3a63');
    gradient.addColorStop(0.5, '#142c4e');
    gradient.addColorStop(1, '#0a1a33');
  } else {
    gradient.addColorStop(0, '#4a7fa5');
    gradient.addColorStop(0.35, '#2c5d84');
    gradient.addColorStop(1, '#16324f');
  }
  ctx.fillStyle = gradient;
  ctx.fillRect(0, SURFACE, W, H - SURFACE);

  // Sun glitter path on the surface.
  const glitter = hour.id === 'night' ? 'rgba(210,226,255,' : 'rgba(255,205,130,';
  for (let i = 0; i < 46; i += 1) {
    const y = SURFACE + 5 + (i % 9) * 7;
    const spread = 26 + (i % 9) * 16;
    const x = W * 0.74 + Math.sin(i * 47.3 + state.time * 1.7) * spread;
    ctx.fillStyle = `${glitter}${0.5 - (i % 9) * 0.045})`;
    ctx.fillRect(x, y, 12 + (i % 4) * 7, 2);
  }

  // Light rays slanting into the depths.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 5; i += 1) {
    const x = 360 + i * 128 + Math.sin(state.time * 0.3 + i) * 14;
    const ray = ctx.createLinearGradient(x, SURFACE, x + 90, H);
    ray.addColorStop(0, hour.id === 'night' ? 'rgba(140,180,255,0.10)' : 'rgba(255,220,160,0.13)');
    ray.addColorStop(1, 'rgba(255,220,160,0)');
    ctx.fillStyle = ray;
    ctx.beginPath();
    ctx.moveTo(x, SURFACE);
    ctx.lineTo(x + 44, SURFACE);
    ctx.lineTo(x + 150, H);
    ctx.lineTo(x + 70, H);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Surface wave line.
  ctx.strokeStyle = 'rgba(255,240,210,0.75)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 8) {
    const y = SURFACE + Math.sin(x * 0.045 + state.time * 2.4) * 2.2;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  // Soft wavelets below.
  ctx.strokeStyle = 'rgba(255,255,255,0.13)';
  ctx.lineWidth = 1.6;
  for (let row = 0; row < 4; row += 1) {
    ctx.beginPath();
    for (let x = 210; x <= W; x += 14) {
      const y = SURFACE + 26 + row * 30 + Math.sin(x * 0.03 + state.time * 1.6 + row * 2) * 2.4;
      if (x === 210) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

function drawLakeFloor(ctx, state) {
  ctx.fillStyle = '#12283f';
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(0, VIEW.floor + 6);
  for (let x = 0; x <= W; x += 32) {
    ctx.lineTo(x, VIEW.floor + Math.sin(x * 0.012 + 2) * 9);
  }
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();
  // Rocks and a sunken log.
  ctx.fillStyle = '#1d3a55';
  for (const [x, r] of [[330, 30], [520, 20], [700, 38], [845, 24], [440, 15]]) {
    ctx.beginPath();
    ctx.ellipse(x, VIEW.floor + 8, r, r * 0.55, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }
  ctx.save();
  ctx.translate(612, VIEW.floor - 2);
  ctx.rotate(-0.06);
  ctx.fillStyle = '#2b2118';
  ctx.fillRect(-86, -9, 172, 18);
  ctx.fillStyle = '#4a3826';
  ctx.beginPath();
  ctx.ellipse(86, 0, 9, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(86, 0, 5, 5, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  // Rising bubbles.
  ctx.strokeStyle = 'rgba(220,245,255,0.5)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 22; i += 1) {
    const x = 260 + ((i * 173) % 620) + Math.sin(state.time * 1.8 + i * 3) * 5;
    const rise = (state.time * (14 + (i % 5) * 6) + i * 97) % 330;
    const y = VIEW.floor - 12 - rise;
    if (y < SURFACE + 18) continue;
    ctx.beginPath();
    ctx.arc(x, y, 2 + (i % 3), 0, Math.PI * 2);
    ctx.stroke();
  }
}

export function drawReeds(ctx, state, foreground) {
  if (painted.background) return; // the painting already has its reeds
  const clusters = foreground ? [904] : [252, 824];
  for (const baseX of clusters) {
    for (let i = 0; i < 6; i += 1) {
      const x = baseX + (i - 3) * 7;
      const h = 78 + ((i * 53 + baseX) % 52);
      const sway = Math.sin(state.time * 1.3 + x * 0.05) * 7;
      ctx.strokeStyle = i % 2 ? '#2e6e52' : '#3c8a63';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, VIEW.floor - 4);
      ctx.quadraticCurveTo(x + sway * 0.4, SURFACE + 60, x + sway, SURFACE + 60 - h * 0.55);
      ctx.stroke();
      if (i % 3 === 0) {
        ctx.fillStyle = '#6b4a2a';
        ctx.beginPath();
        ctx.ellipse(x + sway, SURFACE + 52 - h * 0.55, 4.5, 15, sway * 0.02, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function drawDock(ctx, state) {
  // Posts going into the water.
  ctx.fillStyle = '#3a2a1c';
  for (const x of [36, 118, 196]) ctx.fillRect(x, SURFACE - 6, 13, 150);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  for (const x of [36, 118, 196]) ctx.fillRect(x, SURFACE + 40, 13, 110);
  // Planks.
  const deckY = SURFACE - 16;
  for (let i = 0; i < 8; i += 1) {
    ctx.fillStyle = i % 2 ? '#7a5636' : '#86623e';
    ctx.fillRect(8 + i * 27, deckY, 25, 13);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(8 + i * 27, deckY + 10, 25, 3);
  }
  ctx.fillStyle = '#5d4128';
  ctx.fillRect(4, deckY + 13, 222, 7);
  // Bucket and tackle box waiting on the deck.
  ctx.fillStyle = '#b8483a';
  ctx.beginPath();
  ctx.moveTo(34, deckY);
  ctx.lineTo(38, deckY - 26);
  ctx.lineTo(66, deckY - 26);
  ctx.lineTo(70, deckY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#d96a58';
  ctx.fillRect(36, deckY - 29, 32, 5);
  ctx.fillStyle = '#2e6e6a';
  ctx.fillRect(168, deckY - 20, 44, 20);
  ctx.fillStyle = '#3c8a84';
  ctx.fillRect(168, deckY - 26, 44, 8);
  ctx.fillStyle = '#ffcf6b';
  ctx.fillRect(186, deckY - 19, 8, 6);
}

export function rodTip(state) {
  // The rod bends with charge and with a fighting fish.
  const bend = state.phase === 'charging' ? state.charge * 0.5
    : state.phase === 'fighting' && state.hooked ? state.hooked.tension * 0.55
      : 0.08;
  const hand = painted.background ? { x: 320, y: 186 } : { x: 148, y: SURFACE - 96 };
  const angle = -0.72 + bend * 0.55;
  const length = painted.background ? 216 : 178;
  return {
    hand,
    tip: { x: hand.x + Math.cos(angle) * length, y: hand.y + Math.sin(angle) * length },
    bend,
    angle,
  };
}

function drawAngler(ctx, state) {
  const deckY = SURFACE - 16;
  const bob = Math.sin(state.time * 1.6) * 1.6;
  const hip = { x: 126, y: deckY - 62 + bob };
  // Legs and boots.
  ctx.strokeStyle = '#33415e';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(hip.x, hip.y);
  ctx.lineTo(hip.x - 8, deckY - 4);
  ctx.moveTo(hip.x + 4, hip.y);
  ctx.lineTo(hip.x + 18, deckY - 4);
  ctx.stroke();
  ctx.fillStyle = '#2a2018';
  ctx.fillRect(hip.x - 20, deckY - 7, 24, 7);
  ctx.fillRect(hip.x + 8, deckY - 7, 24, 7);
  // Jacket torso, leaning into the fight.
  const lean = state.phase === 'fighting' ? -7 : state.phase === 'charging' ? 4 : 0;
  ctx.strokeStyle = '#c96f2e';
  ctx.lineWidth = 24;
  ctx.beginPath();
  ctx.moveTo(hip.x, hip.y);
  ctx.lineTo(hip.x + 8 + lean, hip.y - 44);
  ctx.stroke();
  ctx.strokeStyle = '#a8561f';
  ctx.lineWidth = 24;
  ctx.beginPath();
  ctx.moveTo(hip.x + 2, hip.y - 8);
  ctx.lineTo(hip.x + 7 + lean, hip.y - 34);
  ctx.stroke();
  // Head, cap and scarf.
  const head = { x: hip.x + 12 + lean, y: hip.y - 62 };
  ctx.fillStyle = '#f0c297';
  ctx.beginPath();
  ctx.arc(head.x, head.y, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2e6e6a';
  ctx.beginPath();
  ctx.arc(head.x, head.y - 3, 14.5, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(head.x + 4, head.y - 7, 20, 5);
  ctx.strokeStyle = '#b8483a';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(head.x - 8, head.y + 13);
  ctx.quadraticCurveTo(head.x + 4, head.y + 19, head.x + 12, head.y + 13);
  ctx.stroke();
  // Arms to the rod handle.
  const { hand } = rodTip(state);
  ctx.strokeStyle = '#c96f2e';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(hip.x + 10 + lean, hip.y - 40);
  ctx.quadraticCurveTo(hand.x - 26, hand.y + 16, hand.x, hand.y);
  ctx.stroke();
  ctx.strokeStyle = '#a8561f';
  ctx.beginPath();
  ctx.moveTo(hip.x + 8 + lean, hip.y - 34);
  ctx.quadraticCurveTo(hand.x - 34, hand.y + 30, hand.x - 12, hand.y + 12);
  ctx.stroke();
  ctx.fillStyle = '#f0c297';
  ctx.beginPath();
  ctx.arc(hand.x, hand.y, 6, 0, Math.PI * 2);
  ctx.fill();
}

export function drawRodAndLine(ctx, state) {
  const { hand, tip, bend } = rodTip(state);
  // Rod as a bending curve.
  ctx.strokeStyle = '#4a3220';
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(hand.x - 14, hand.y + 12);
  ctx.quadraticCurveTo(
    lerp(hand.x, tip.x, 0.55),
    lerp(hand.y, tip.y, 0.55) - 14 + bend * 26,
    tip.x, tip.y,
  );
  ctx.stroke();
  ctx.strokeStyle = '#8a6a44';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(lerp(hand.x, tip.x, 0.45), lerp(hand.y, tip.y, 0.45) - 8 + bend * 14);
  ctx.quadraticCurveTo(lerp(hand.x, tip.x, 0.8), lerp(hand.y, tip.y, 0.8) - 4 + bend * 22, tip.x, tip.y);
  ctx.stroke();
  // Reel.
  ctx.fillStyle = '#c8ccd4';
  ctx.beginPath();
  ctx.arc(hand.x - 2, hand.y + 10, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5a6270';
  ctx.beginPath();
  ctx.arc(hand.x - 2, hand.y + 10, 3, 0, Math.PI * 2);
  ctx.fill();

  const target = lineTarget(state);
  if (!target) return;
  const taut = state.phase === 'fighting' ? clamp(state.hooked.tension, 0, 1) : 0.25;
  const sag = lerp(64, 4, taut);
  ctx.strokeStyle = state.phase === 'fighting' && state.hooked.tension > 0.85
    ? 'rgba(255,120,100,0.95)' : 'rgba(245,248,255,0.88)';
  ctx.lineWidth = state.phase === 'fighting' ? 2 : 1.5;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + target.x) / 2, Math.max(tip.y, target.y) + sag * 0.4, target.x, target.y);
  ctx.stroke();
}

export function lineTarget(state) {
  if (state.phase === 'flying' || state.phase === 'waiting' || state.phase === 'nibble' || state.phase === 'bite') {
    return { x: state.bobber.x, y: state.bobber.y };
  }
  if (state.phase === 'fighting' && state.hooked) {
    const fish = state.hooked.fish;
    return { x: fish.x + (fish.dir || 1) * 30 * (fish.scale || 1), y: fish.y - 4 };
  }
  if (state.phase === 'caught' && state.hooked) {
    return { x: state.hooked.fish.x, y: state.hooked.fish.y };
  }
  return null;
}

export function drawBobber(ctx, state) {
  if (!['waiting', 'nibble', 'bite', 'flying'].includes(state.phase)) return;
  const { x, y } = state.bobber;
  if (state.phase !== 'flying') {
    // The bait itself, hanging at the depth the player chose.
    const depthY = currentDepth(state).y;
    const sway = Math.sin(state.time * 1.8) * 5;
    ctx.save();
    ctx.strokeStyle = 'rgba(245,248,255,0.55)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y + 6);
    ctx.quadraticCurveTo(x + sway * 0.4, (y + depthY) / 2, x + sway, depthY);
    ctx.stroke();
    const glowBait = state.baitId === 'grub';
    if (glowBait) { ctx.shadowColor = 'rgba(140,255,190,0.95)'; ctx.shadowBlur = 16; }
    ctx.fillStyle = glowBait ? '#b8ffd9' : state.baitId === 'corn' ? '#ffd94d' : '#e8b4a0';
    ctx.beginPath();
    ctx.ellipse(x + sway, depthY, 6, 4, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  const dip = state.phase === 'bite' ? 9 : state.phase === 'nibble' ? 3.5 + Math.sin(state.time * 18) * 2 : Math.sin(state.time * 2.6) * 2;
  ctx.save();
  ctx.translate(x, y + dip);
  ctx.fillStyle = '#e8eef4';
  ctx.beginPath();
  ctx.arc(0, 0, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d64541';
  ctx.beginPath();
  ctx.arc(0, 0, 8, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-1.6, -17, 3.2, 10);
  ctx.fillStyle = '#ffcf6b';
  ctx.beginPath();
  ctx.arc(0, -18, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (state.phase === 'bite') {
    ctx.save();
    ctx.translate(x + 20, y - 44 + Math.sin(state.time * 14) * 3);
    ctx.fillStyle = '#ffcf6b';
    ctx.strokeStyle = 'rgba(90,50,0,0.8)';
    ctx.lineWidth = 5;
    ctx.font = '900 44px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.strokeText('!', 0, 0);
    ctx.fillText('!', 0, 0);
    ctx.restore();
  }
}

function drawLanterns(ctx, state, hour) {
  const posts = [58, 204];
  for (const x of posts) {
    ctx.fillStyle = '#3a2a1c';
    ctx.fillRect(x, SURFACE - 118, 7, 104);
    ctx.fillRect(x, SURFACE - 118, 26, 6);
    const lx = x + 24;
    const ly = SURFACE - 92 + Math.sin(state.time * 1.4 + x) * 2;
    const glow = hour.id === 'day' ? 0.25 : 1;
    ctx.save();
    ctx.shadowColor = 'rgba(255,190,90,0.95)';
    ctx.shadowBlur = 36 * glow;
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath();
    ctx.ellipse(lx, ly, 10, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(120,70,20,0.8)';
    ctx.lineWidth = 1.6;
    for (const offset of [-6, 0, 6]) {
      ctx.beginPath();
      ctx.ellipse(lx, ly, Math.max(2, 10 - Math.abs(offset)), 13, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#5d4128';
    ctx.fillRect(lx - 6, ly - 16, 12, 4);
    ctx.fillRect(lx - 6, ly + 12, 12, 4);
    // Lantern light pooling on the water.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const pool = ctx.createRadialGradient(lx + 30, SURFACE + 26, 4, lx + 30, SURFACE + 26, 130);
    pool.addColorStop(0, `rgba(255,190,100,${0.22 * glow})`);
    pool.addColorStop(1, 'rgba(255,190,100,0)');
    ctx.fillStyle = pool;
    ctx.beginPath();
    ctx.ellipse(lx + 30, SURFACE + 26, 130, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawRain(ctx, state) {
  ctx.strokeStyle = 'rgba(200,225,255,0.5)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let i = 0; i < 90; i += 1) {
    const x = ((i * 97 + state.time * 320) % (W + 60)) - 30;
    const y = (i * 61 + state.time * 560) % SURFACE;
    ctx.moveTo(x, y);
    ctx.lineTo(x - 5, y + 15);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(220,240,255,0.35)';
  for (let i = 0; i < 16; i += 1) {
    const x = 240 + ((i * 149) % 640);
    const r = 3 + ((state.time * 22 + i * 7) % 11);
    ctx.beginPath();
    ctx.ellipse(x, SURFACE + 4 + (i % 4) * 6, r, r * 0.32, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawFog(ctx, state) {
  for (let i = 0; i < 6; i += 1) {
    const x = ((i * 230 + state.time * 12) % (W + 340)) - 170;
    const y = SURFACE - 36 + i * 13;
    const gradient = ctx.createRadialGradient(x, y, 8, x, y, 190);
    gradient.addColorStop(0, 'rgba(225,235,245,0.30)');
    gradient.addColorStop(1, 'rgba(225,235,245,0)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.ellipse(x, y, 200, 34, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}
