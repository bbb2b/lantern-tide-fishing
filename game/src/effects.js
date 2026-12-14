// Splashes, ripples, sparkles and floating text — the juice that makes a
// bite read in a still frame and a catch land with weight.

export function createEffects() {
  const particles = [];
  const ripples = [];
  const floaters = [];

  function splash(x, y, strength = 1) {
    for (let i = 0; i < 22 * strength; i += 1) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.7;
      const speed = (60 + Math.random() * 150) * strength;
      particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0, ttl: 0.45 + Math.random() * 0.4,
        size: 1.6 + Math.random() * 2.6,
        color: 'rgba(225,245,255,',
      });
    }
    ripple(x, y, strength);
  }

  function ripple(x, y, strength = 1) {
    ripples.push({ x, y, r: 6, ttl: 1.15, life: 0, strength });
    ripples.push({ x, y, r: 2, ttl: 0.9, life: -0.18, strength: strength * 0.7 });
  }

  function sparkle(x, y, color = 'rgba(255,215,130,') {
    for (let i = 0; i < 26; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 30 + Math.random() * 110;
      particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 34,
        life: 0, ttl: 0.7 + Math.random() * 0.6,
        size: 1.8 + Math.random() * 2.8,
        color,
      });
    }
  }

  function floater(x, y, text, color = '#ffcf6b', size = 24) {
    floaters.push({ x, y, text, color, size, life: 0, ttl: 2.4 });
  }

  function update(dt) {
    for (const p of particles) {
      p.life += dt;
      p.vy += 520 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    for (const r of ripples) { r.life += dt; r.r += dt * 52 * r.strength; }
    for (const f of floaters) { f.life += dt; f.y -= dt * 34; }
    prune(particles);
    prune(ripples);
    prune(floaters);
  }

  function prune(list) {
    for (let i = list.length - 1; i >= 0; i -= 1) {
      if (list[i].life > list[i].ttl) list.splice(i, 1);
    }
  }

  function draw(ctx) {
    for (const r of ripples) {
      if (r.life < 0) continue;
      const alpha = Math.max(0, 0.65 * (1 - r.life / r.ttl));
      ctx.strokeStyle = `rgba(235,248,255,${alpha})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, r.r, r.r * 0.3, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (const p of particles) {
      const alpha = Math.max(0, 1 - p.life / p.ttl);
      ctx.fillStyle = `${p.color}${alpha})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const f of floaters) {
      const alpha = f.life < 1.1 ? 1 : Math.max(0, 1 - (f.life - 1.1) / (f.ttl - 1.1));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `700 ${f.size}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(10,20,40,0.75)';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }
  }

  return { splash, ripple, sparkle, floater, update, draw };
}
