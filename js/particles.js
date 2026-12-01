// Particles, explosions, floating text, screen shake
'use strict';

const FX = {
  parts: [],
  texts: [],
  rings: [],
  shake: 0,
  flash: 0,
  flashColor: '#fff',

  reset() { this.parts.length = 0; this.texts.length = 0; this.rings.length = 0; this.shake = 0; this.flash = 0; },

  spark(x, y, color, n = 6, speed = 160, life = 0.35, size = 2) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, s = speed * (0.3 + Math.random() * 0.7);
      this.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life, max: life, color, size: size * (0.6 + Math.random() * 0.8), kind: 'spark', drag: 3 });
    }
  },
  smoke(x, y, n = 3, color = '#555') {
    for (let i = 0; i < n; i++) {
      this.parts.push({ x: x + U.rand(-6, 6), y: y + U.rand(-6, 6), vx: U.rand(-20, 20), vy: U.rand(-30, 10), life: U.rand(0.6, 1.1), max: 1.1, color, size: U.rand(5, 10), kind: 'smoke', drag: 1, grow: 14 });
    }
  },
  explosion(x, y, scale = 1, colors) {
    const cols = colors || ['#fff6c2', '#ffd23f', '#ff8c1a', '#ff4b1f'];
    const n = Math.floor(10 * scale + 6);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, s = U.rand(40, 240) * Math.sqrt(scale);
      this.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: U.rand(0.3, 0.7), max: 0.7, color: U.pick(cols), size: U.rand(3, 7) * Math.sqrt(scale), kind: 'fire', drag: 4, grow: -4 });
    }
    for (let i = 0; i < n / 2; i++) {
      const a = Math.random() * TAU, s = U.rand(30, 100) * Math.sqrt(scale);
      this.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: U.rand(0.7, 1.4), max: 1.4, color: U.pick(['#3a3a3a', '#555', '#6b6b6b']), size: U.rand(6, 12) * Math.sqrt(scale), kind: 'smoke', drag: 2.5, grow: 16 });
    }
    // debris
    for (let i = 0; i < Math.floor(4 * scale); i++) {
      const a = Math.random() * TAU, s = U.rand(120, 320);
      this.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: U.rand(0.4, 0.9), max: 0.9, color: '#2a2a2a', size: U.rand(2, 4), kind: 'debris', drag: 1.5, rot: Math.random() * TAU, vr: U.rand(-12, 12) });
    }
    this.rings.push({ x, y, r: 6 * scale, vr: 260 * Math.sqrt(scale), life: 0.35, max: 0.35, color: '#fff3b0', w: 3 * Math.sqrt(scale) });
  },
  ring(x, y, color, speed = 300, life = 0.4, w = 3) {
    this.rings.push({ x, y, r: 4, vr: speed, life, max: life, color, w });
  },
  text(x, y, str, color = '#fff', size = 14, life = 0.9) {
    this.texts.push({ x, y, str, color, size, life, max: life });
  },
  addShake(v) { if (Save.data.settings.shake) this.shake = Math.min(18, this.shake + v); },
  doFlash(v, color = '#fff') { if (!Save.data.settings.flashes) return; this.flash = Math.max(this.flash, v); this.flashColor = color; },

  update(dt, scroll) {
    for (let i = this.parts.length - 1; i >= 0; i--) {
      const p = this.parts[i];
      p.life -= dt;
      if (p.life <= 0) { this.parts.splice(i, 1); continue; }
      const d = Math.exp(-p.drag * dt);
      p.vx *= d; p.vy *= d;
      p.x += p.vx * dt; p.y += (p.vy + (p.kind === 'smoke' ? scroll * 0.5 : 0)) * dt;
      if (p.grow) p.size = Math.max(0.5, p.size + p.grow * dt);
      if (p.rot !== undefined) p.rot += p.vr * dt;
    }
    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i]; t.life -= dt; t.y -= 40 * dt;
      if (t.life <= 0) this.texts.splice(i, 1);
    }
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i]; r.life -= dt; r.r += r.vr * dt;
      if (r.life <= 0) this.rings.splice(i, 1);
    }
    if (this.parts.length > 900) this.parts.splice(0, this.parts.length - 900);
    this.shake = Math.max(0, this.shake - 30 * dt);
    this.flash = Math.max(0, this.flash - 2.5 * dt);
  },

  draw(ctx) {
    // smoke first (below fire)
    for (const p of this.parts) {
      if (p.kind !== 'smoke') continue;
      ctx.globalAlpha = Math.max(0, p.life / p.max) * 0.45;
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, TAU); ctx.fill();
    }
    ctx.globalCompositeOperation = 'lighter';
    for (const p of this.parts) {
      if (p.kind !== 'fire' && p.kind !== 'spark') continue;
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, TAU); ctx.fill();
    }
    for (const r of this.rings) {
      ctx.globalAlpha = Math.max(0, r.life / r.max);
      ctx.strokeStyle = r.color; ctx.lineWidth = r.w;
      ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, TAU); ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
    for (const p of this.parts) {
      if (p.kind !== 'debris') continue;
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.fillRect(-p.size, -p.size / 2, p.size * 2, p.size); ctx.restore();
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const t of this.texts) {
      ctx.globalAlpha = Math.min(1, t.life / t.max * 2);
      ctx.font = `bold ${t.size}px "Trebuchet MS", Verdana, sans-serif`;
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.7)';
      ctx.strokeText(t.str, t.x, t.y);
      ctx.fillStyle = t.color; ctx.fillText(t.str, t.x, t.y);
    }
    ctx.globalAlpha = 1;
  },
};
