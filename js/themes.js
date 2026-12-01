// Level themes: scrolling ground art, clouds, weather and colour palettes.
'use strict';

const CHUNK_H = 256;

// ---- reusable painters for ground chunks ----
const Paint = {
  patches(ctx, rng, w, h, colors, n, rmin, rmax) {
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = colors[Math.floor(rng() * colors.length)];
      ctx.globalAlpha = 0.35 + rng() * 0.4;
      ctx.beginPath(); ctx.ellipse(rng() * w, rng() * h, rmin + rng() * (rmax - rmin), (rmin + rng() * (rmax - rmin)) * 0.7, rng() * 3, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  },
  speckle(ctx, rng, w, h, color, n, size = 1.5) {
    ctx.fillStyle = color;
    for (let i = 0; i < n; i++) ctx.fillRect(rng() * w, rng() * h, size, size);
  },
  tree(ctx, x, y, r, dark, mid, light) {
    ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.beginPath(); ctx.arc(x + r * 0.45, y + r * 0.55, r, 0, TAU); ctx.fill();
    ctx.fillStyle = dark; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    ctx.fillStyle = mid; ctx.beginPath(); ctx.arc(x - r * 0.2, y - r * 0.2, r * 0.72, 0, TAU); ctx.fill();
    ctx.fillStyle = light; ctx.beginPath(); ctx.arc(x - r * 0.38, y - r * 0.38, r * 0.32, 0, TAU); ctx.fill();
  },
  rock(ctx, x, y, r, base, rng) {
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(x + 3, y + 4, r, r * 0.7, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = U.shade(base, -0.25);
    ctx.beginPath();
    const n = 7;
    for (let i = 0; i < n; i++) { const a = i / n * TAU; const rr = r * (0.75 + rng() * 0.3); i ? ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.8) : ctx.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.8); }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = base; ctx.beginPath(); ctx.ellipse(x - r * 0.15, y - r * 0.15, r * 0.6, r * 0.45, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = U.shade(base, 0.3); ctx.beginPath(); ctx.ellipse(x - r * 0.3, y - r * 0.3, r * 0.25, r * 0.18, 0, 0, TAU); ctx.fill();
  },
  // a winding path following fx(worldY) across a chunk
  path(ctx, fx, wy0, h, width, color, edge, step = 8) {
    for (const [col, wd] of [[edge, width + 6], [color, width]]) {
      ctx.strokeStyle = col; ctx.lineWidth = wd; ctx.lineCap = 'round';
      ctx.beginPath();
      for (let y = -step; y <= h + step; y += step) { const x = fx(wy0 - y); y === -step ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
      ctx.stroke();
    }
  },
  house(ctx, x, y, w, h, roof, wall) {
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(x + 4, y + 5, w, h);
    ctx.fillStyle = wall; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = roof; ctx.fillRect(x - 2, y - 2, w + 4, h / 2 + 2);
    ctx.fillStyle = U.shade(roof, -0.3); ctx.fillRect(x - 2, y + h / 2, w + 4, h / 2 + 2);
    ctx.fillStyle = U.shade(roof, 0.25); ctx.fillRect(x - 2, y + h / 2 - 1, w + 4, 2);
  },
};

// Deterministic hazard pools per chunk (lava lakes, toxic pools) — used both to paint
// the ground and to test whether the tank is standing in one.
function poolsFor(theme, k) {
  theme._pc = theme._pc || new Map();
  if (theme._pc.has(k)) return theme._pc.get(k);
  const rng = U.rng(k * 7919 + theme.poolSeed);
  const out = [], wy0 = (k + 1) * CHUNK_H;
  const n = rng() < theme.poolChance ? (rng() < 0.3 ? 2 : 1) : 0;
  for (let i = 0; i < n; i++) {
    const rx = 30 + rng() * 26, ry = 20 + rng() * 14;
    const y = ry + 12 + rng() * (CHUNK_H - 2 * ry - 24);
    const road = theme.roadX(wy0 - y);
    for (let tries = 0; tries < 6; tries++) {
      const x = rx + 6 + rng() * (W - 2 * rx - 12);
      if (Math.abs(x - road) > rx + 46 && !out.some((p) => Math.abs(p.y - y) < 60)) { out.push({ x, y, rx, ry, ph: rng() * TAU }); break; }
    }
  }
  theme._pc.set(k, out);
  if (theme._pc.size > 40) theme._pc.delete(theme._pc.keys().next().value);
  return out;
}
function poolHazard(theme, x, sy, g) {
  const wy = g.bg.dist + (H - sy), k = Math.floor(wy / CHUNK_H), ly = (k + 1) * CHUNK_H - wy;
  for (const p of poolsFor(theme, k)) {
    const dx = (x - p.x) / p.rx, dy = (ly - p.y) / p.ry;
    if (dx * dx + dy * dy < 0.75) return theme.poolEffect;
  }
  return null;
}

const THEMES = {
  greenValley: {
    name: 'Green Valley',
    sky: '#6fbf4f',
    enemy: { body: '#9a3b34', dark: '#5c2420', light: '#d0705f', accent: '#f0c419', glass: '#ffd36b', tread: '#251a18' },
    enemyAlt: { body: '#7a6a4a', dark: '#4a3f2a', light: '#b3a072', accent: '#d9472b', glass: '#ffd36b', tread: '#221d14' },
    boss: { body: '#5d5f66', dark: '#33353a', light: '#8e929c', accent: '#e0402a', glass: '#ffcf33', tread: '#1a1b1e' },
    bullet: '#ff5a3c',
    clouds: '#ffffff',
    weather: null,
    obstacles: ['rock', 'crate'],
    roadX: (wy) => W / 2 + Math.sin(wy / 340) * 120 + Math.sin(wy / 113) * 26,
    paintChunk(ctx, k, rng) {
      const w = W, h = CHUNK_H, wy0 = (k + 1) * CHUNK_H;
      ctx.fillStyle = '#5aa53f'; ctx.fillRect(0, 0, w, h);
      Paint.patches(ctx, rng, w, h, ['#4e9636', '#67b24a', '#4a8c33', '#73bb55'], 26, 14, 50);
      // fields with crop rows
      const nf = 1 + Math.floor(rng() * 3);
      for (let i = 0; i < nf; i++) {
        const fw = 70 + rng() * 90, fh = 60 + rng() * 90;
        const fy = rng() * (h - fh);
        const rx = this.roadX(wy0 - fy - fh / 2);
        let fx = rng() < 0.5 ? rng() * (rx - 60 - fw) : rx + 60 + rng() * (w - rx - 60 - fw);
        if (fx < -20 || fx + fw > w + 20) continue;
        const fc = ['#c9b458', '#8fbf4a', '#a8743f', '#d6c36a', '#7aa83b'][Math.floor(rng() * 5)];
        ctx.fillStyle = U.shade(fc, -0.2); ctx.fillRect(fx - 2, fy - 2, fw + 4, fh + 4);
        ctx.fillStyle = fc; ctx.fillRect(fx, fy, fw, fh);
        ctx.strokeStyle = U.shade(fc, -0.15); ctx.lineWidth = 2;
        const vert = rng() < 0.5;
        for (let t = 4; t < (vert ? fw : fh); t += 7) {
          ctx.beginPath();
          if (vert) { ctx.moveTo(fx + t, fy); ctx.lineTo(fx + t, fy + fh); } else { ctx.moveTo(fx, fy + t); ctx.lineTo(fx + fw, fy + t); }
          ctx.stroke();
        }
      }
      // pond
      if (rng() < 0.25) {
        const px = rng() < 0.5 ? 40 + rng() * 60 : w - 100 + rng() * 60, py = 40 + rng() * (h - 80);
        ctx.fillStyle = '#3f7d34'; ctx.beginPath(); ctx.ellipse(px, py, 38, 24, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#3c8fc4'; ctx.beginPath(); ctx.ellipse(px, py, 32, 19, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#6cc0ee'; ctx.beginPath(); ctx.ellipse(px - 8, py - 5, 14, 6, 0, 0, TAU); ctx.fill();
      }
      // dirt road
      Paint.path(ctx, (y) => this.roadX(y), wy0, h, 46, '#b8925e', '#8e6c40');
      ctx.strokeStyle = 'rgba(90,60,30,0.35)'; ctx.lineWidth = 3;
      for (const off of [-10, 10]) {
        ctx.beginPath();
        for (let y = -8; y <= h + 8; y += 8) { const x = this.roadX(wy0 - y) + off; y === -8 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
        ctx.stroke();
      }
      // fence posts along road sometimes
      if (rng() < 0.4) {
        ctx.fillStyle = '#6b4a2a';
        for (let y = 0; y < h; y += 14) { ctx.fillRect(this.roadX(wy0 - y) + 34, y, 3, 3); }
      }
      // farmhouse
      if (rng() < 0.35) {
        const hy = 30 + rng() * (h - 70), rx = this.roadX(wy0 - hy);
        const hx = rx > w / 2 ? rx - 110 : rx + 70;
        Paint.house(ctx, hx, hy, 34, 26, ['#b5432f', '#8b5a3c', '#4f6d8f'][Math.floor(rng() * 3)], '#e8dcc0');
      }
      // trees
      const nt = 6 + Math.floor(rng() * 10);
      for (let i = 0; i < nt; i++) {
        const tx = rng() * w, ty = 10 + rng() * (h - 20);
        if (Math.abs(tx - this.roadX(wy0 - ty)) < 40) continue;
        const r = 7 + rng() * 9;
        Paint.tree(ctx, tx, ty, r, '#2f6b26', '#3f8a31', '#63ad4a');
      }
      Paint.speckle(ctx, rng, w, h, 'rgba(255,255,255,0.12)', 60, 2);
    },
  },

  // ======================= LEVEL 2 =======================
  desertCanyon: {
    name: 'Desert Canyon',
    enemy: { body: '#7a3b2e', dark: '#4a2219', light: '#b5654f', accent: '#f2d16b', glass: '#ffd36b', tread: '#2a1712' },
    enemyAlt: { body: '#5b5f47', dark: '#34372a', light: '#8a8f6e', accent: '#e2533b', glass: '#ffd36b', tread: '#1f2018' },
    boss: { body: '#a0703f', dark: '#5e3f20', light: '#d9a868', accent: '#d8362b', glass: '#ffe066', tread: '#2b1d10' },
    bullet: '#ff7a2f', clouds: '#fff3dc', rock: '#b98b5e', dust: 'rgba(210,175,115,0.55)',
    weather: { type: 'sand', n: 22 },
    roadX: (wy) => W / 2 + Math.sin(wy / 420) * 90 + Math.sin(wy / 150) * 20,
    wallL: (wy) => 34 + Math.sin(wy / 260) * 22 + Math.sin(wy / 97) * 10,
    wallR: (wy) => 34 + Math.sin(wy / 310 + 2) * 22 + Math.sin(wy / 83) * 10,
    paintChunk(ctx, k, rng) {
      const w = W, h = CHUNK_H, wy0 = (k + 1) * CHUNK_H;
      ctx.fillStyle = '#dfb56e'; ctx.fillRect(0, 0, w, h);
      Paint.patches(ctx, rng, w, h, ['#e8c483', '#d2a45c', '#c9984f', '#efd29a'], 24, 20, 60);
      // dune ripples
      ctx.strokeStyle = 'rgba(160,110,50,0.22)'; ctx.lineWidth = 2;
      for (let i = 0; i < 14; i++) {
        const x0 = rng() * w, y0 = rng() * h, len = 30 + rng() * 60;
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(x0 + len / 2, y0 - 8, x0 + len, y0); ctx.stroke();
      }
      Paint.path(ctx, (y) => this.roadX(y), wy0, h, 40, '#caa46a', '#ad8549');
      ctx.strokeStyle = 'rgba(120,80,40,0.3)'; ctx.lineWidth = 2;
      for (const off of [-9, 9]) { ctx.beginPath(); for (let y = -8; y <= h + 8; y += 8) { const x = this.roadX(wy0 - y) + off; y === -8 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.stroke(); }
      // cacti & bleached rocks
      for (let i = 0; i < 5; i++) {
        const x = 60 + rng() * (w - 120), y = rng() * h;
        if (Math.abs(x - this.roadX(wy0 - y)) < 40) continue;
        if (rng() < 0.55) {
          ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x + 3, y - 10, 7, 24);
          ctx.fillStyle = '#3f7a3a'; Draw.rrect(ctx, x - 3, y - 14, 7, 26, 3); ctx.fill();
          Draw.rrect(ctx, x - 10, y - 6, 5, 11, 2); ctx.fill(); Draw.rrect(ctx, x + 5, y - 10, 5, 10, 2); ctx.fill();
          ctx.fillStyle = '#62a35a'; ctx.fillRect(x - 1, y - 13, 2, 22);
        } else Paint.rock(ctx, x, y, 6 + rng() * 8, '#d9c3a0', rng);
      }
      // canyon walls (mesa layers)
      for (const side of [-1, 1]) {
        const fw = side < 0 ? this.wallL : this.wallR;
        const edge = (y) => (side < 0 ? fw(wy0 - y) : w - fw(wy0 - y));
        const layers = [['#7a3e22', 0], ['#94502b', 6], ['#b0683a', 12], ['#c98552', 18]];
        for (const [col, inset] of layers) {
          ctx.fillStyle = col; ctx.beginPath();
          ctx.moveTo(side < 0 ? 0 : w, -4);
          for (let y = -4; y <= h + 4; y += 8) ctx.lineTo(edge(y) - side * inset, y);
          ctx.lineTo(side < 0 ? 0 : w, h + 4); ctx.closePath(); ctx.fill();
        }
        ctx.strokeStyle = 'rgba(60,25,10,0.5)'; ctx.lineWidth = 4; ctx.beginPath();
        for (let y = -4; y <= h + 4; y += 8) { const x = edge(y) + side * 2; y === -4 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
        ctx.stroke();
      }
      Paint.speckle(ctx, rng, w, h, 'rgba(120,80,30,0.18)', 90, 2);
    },
    update(g, dt, hz) {
      // sandstorms roll through every so often
      if (hz.stormT === undefined) { hz.stormT = 18; hz.stormK = 0; hz.storm = 0; }
      if (g.phase === 'boss' || g.phase === 'bossWarn') { hz.storm = 0; }
      else if (hz.storm > 0) hz.storm -= dt;
      else if ((hz.stormT -= dt) <= 0) { hz.stormT = U.rand(22, 30); hz.storm = 8; g.banner('SANDSTORM!', '#f2c879', 1.6, 'visibility reduced', 30); Sound.play('roll'); }
      hz.stormK = U.approach(hz.stormK, hz.storm > 0 ? 1 : 0, dt * 0.6);
    },
    drawOver(ctx, g, hz) {
      if (!hz.stormK) return;
      ctx.fillStyle = `rgba(214,168,98,${0.42 * hz.stormK})`; ctx.fillRect(0, 0, W, H);
      const grd = ctx.createRadialGradient(g.player.x, g.player.y, 60, g.player.x, g.player.y, 420);
      grd.addColorStop(0, 'rgba(214,168,98,0)'); grd.addColorStop(1, `rgba(190,140,80,${0.35 * hz.stormK})`);
      ctx.fillStyle = grd; ctx.fillRect(0, 0, W, H);
    },
  },

  // ======================= LEVEL 3 =======================
  frozenTundra: {
    name: 'Frozen Tundra',
    enemy: { body: '#3b4a5c', dark: '#1f2833', light: '#6e8296', accent: '#ff4a3a', glass: '#9be7ff', tread: '#141a21' },
    enemyAlt: { body: '#5d6b4e', dark: '#363f2c', light: '#8b9a78', accent: '#ffb02d', glass: '#9be7ff', tread: '#1b2016' },
    boss: { body: '#4f6b86', dark: '#253545', light: '#8fb0cc', accent: '#ff3b5c', glass: '#6ff0ff', tread: '#1a2430' },
    bullet: '#36b8ff', clouds: '#ffffff', rock: '#a9cde3', dust: 'rgba(240,248,255,0.7)',
    icy: true,
    weather: { type: 'snow', n: 70 },
    roadX: (wy) => W / 2 + Math.sin(wy / 380 + 1) * 110 + Math.sin(wy / 123) * 18,
    paintChunk(ctx, k, rng) {
      const w = W, h = CHUNK_H, wy0 = (k + 1) * CHUNK_H;
      ctx.fillStyle = '#eef4f9'; ctx.fillRect(0, 0, w, h);
      Paint.patches(ctx, rng, w, h, ['#e1ebf3', '#f8fbfe', '#d6e4ef', '#dbe8f2'], 26, 20, 60);
      // frozen lakes with cracks
      if (rng() < 0.6) {
        const lx = rng() * w, ly = 40 + rng() * (h - 80), rx = 50 + rng() * 50, ry = 30 + rng() * 25;
        ctx.fillStyle = '#c6e6f5'; ctx.beginPath(); ctx.ellipse(lx, ly, rx + 5, ry + 5, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#a8d8ef'; ctx.beginPath(); ctx.ellipse(lx, ly, rx, ry, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.ellipse(lx - rx * 0.3, ly - ry * 0.35, rx * 0.4, ry * 0.2, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1.2;
        for (let i = 0; i < 4; i++) {
          let x = lx + (rng() - 0.5) * rx, y = ly + (rng() - 0.5) * ry; ctx.beginPath(); ctx.moveTo(x, y);
          for (let j = 0; j < 4; j++) { x += (rng() - 0.5) * 30; y += (rng() - 0.5) * 20; ctx.lineTo(x, y); }
          ctx.stroke();
        }
      }
      Paint.path(ctx, (y) => this.roadX(y), wy0, h, 44, '#cbd8e4', '#b3c3d3');
      ctx.strokeStyle = 'rgba(120,140,165,0.35)'; ctx.lineWidth = 3;
      for (const off of [-10, 10]) { ctx.beginPath(); for (let y = -8; y <= h + 8; y += 8) { const x = this.roadX(wy0 - y) + off; y === -8 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.stroke(); }
      // pine trees
      const n = 8 + Math.floor(rng() * 10);
      for (let i = 0; i < n; i++) {
        const x = rng() * w, y = 10 + rng() * (h - 20);
        if (Math.abs(x - this.roadX(wy0 - y)) < 42) continue;
        const r = 8 + rng() * 8;
        ctx.fillStyle = 'rgba(70,100,130,0.25)'; ctx.beginPath(); ctx.ellipse(x + r * 0.6, y + r * 0.6, r, r * 0.6, 0.5, 0, TAU); ctx.fill();
        for (const [sc, col] of [[1, '#24493a'], [0.72, '#2f5f4a'], [0.45, '#3c7459']]) {
          ctx.fillStyle = col; ctx.beginPath();
          for (let a = 0; a < 8; a++) { const ang = a / 8 * TAU, rr = r * sc * (a % 2 ? 0.6 : 1); a ? ctx.lineTo(x + Math.cos(ang) * rr, y + Math.sin(ang) * rr) : ctx.moveTo(x + Math.cos(ang) * rr, y + Math.sin(ang) * rr); }
          ctx.closePath(); ctx.fill();
        }
        ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.arc(x - r * 0.25, y - r * 0.25, r * 0.3, 0, TAU); ctx.fill();
      }
      Paint.speckle(ctx, rng, w, h, 'rgba(140,170,200,0.25)', 50, 2);
    },
  },

  // ======================= LEVEL 4 =======================
  jungleRuins: {
    name: 'Jungle Ruins',
    enemy: { body: '#b5651d', dark: '#6e3b10', light: '#e09a58', accent: '#ffe14d', glass: '#ffe066', tread: '#2a1708' },
    enemyAlt: { body: '#5a4a6a', dark: '#352a40', light: '#8d7aa0', accent: '#ff5a3c', glass: '#ffe066', tread: '#1d1624' },
    boss: { body: '#8f8a78', dark: '#5a5648', light: '#bdb8a3', accent: '#3fe0a0', glass: '#3fe0a0', tread: '#2b2a23' },
    bullet: '#ffcf3a', clouds: '#e8fff0', rock: '#7d7a6a', dust: 'rgba(110,80,40,0.5)',
    weather: { type: 'rain', n: 55 },
    roadX: (wy) => W / 2 + Math.sin(wy / 300) * 100 + Math.sin(wy / 107) * 24,
    riverX: (wy) => W / 2 + Math.sin(wy / 520 + 2.4) * 170,
    paintChunk(ctx, k, rng) {
      const w = W, h = CHUNK_H, wy0 = (k + 1) * CHUNK_H;
      ctx.fillStyle = '#2c5e26'; ctx.fillRect(0, 0, w, h);
      Paint.patches(ctx, rng, w, h, ['#24521f', '#356d2d', '#2f6428', '#3f7a33'], 30, 16, 50);
      // river
      Paint.path(ctx, (y) => this.riverX(y), wy0, h, 54, '#3f8f8a', '#5a4a2a');
      ctx.strokeStyle = 'rgba(180,240,230,0.25)'; ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) { const y = rng() * h, x = this.riverX(wy0 - y) + (rng() - 0.5) * 30; ctx.beginPath(); ctx.moveTo(x - 8, y); ctx.quadraticCurveTo(x, y - 3, x + 8, y); ctx.stroke(); }
      // mud trail
      Paint.path(ctx, (y) => this.roadX(y), wy0, h, 38, '#7a5a35', '#5a4024');
      // temple ruins
      if (rng() < 0.55) {
        const rx = 40 + rng() * (w - 80), ry = 30 + rng() * (h - 60);
        if (Math.abs(rx - this.roadX(wy0 - ry)) > 70) {
          for (let i = 0; i < 6; i++) {
            const bx = rx + (rng() - 0.5) * 80, by = ry + (rng() - 0.5) * 50, bs = 12 + rng() * 14;
            ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(bx + 3, by + 4, bs, bs);
            ctx.fillStyle = '#8b8b7a'; ctx.fillRect(bx, by, bs, bs);
            ctx.fillStyle = '#a3a391'; ctx.fillRect(bx, by, bs, 3);
            ctx.fillStyle = 'rgba(70,130,50,0.7)'; ctx.beginPath(); ctx.arc(bx + rng() * bs, by + rng() * bs, 3 + rng() * 4, 0, TAU); ctx.fill();
          }
          ctx.fillStyle = '#9d9d8a'; ctx.beginPath(); ctx.arc(rx, ry, 9, 0, TAU); ctx.fill();
          ctx.strokeStyle = '#6d6d5e'; ctx.lineWidth = 2; ctx.stroke();
        }
      }
      // dense trees
      const n = 14 + Math.floor(rng() * 12);
      for (let i = 0; i < n; i++) {
        const x = rng() * w, y = rng() * h;
        if (Math.abs(x - this.roadX(wy0 - y)) < 34 || Math.abs(x - this.riverX(wy0 - y)) < 36) continue;
        Paint.tree(ctx, x, y, 8 + rng() * 12, '#173d14', '#245a1e', '#3f8a32');
      }
    },
    update(g, dt, hz) {
      // canopy clusters drift in with the ground and hide what is underneath
      if (!hz.canopy) { hz.canopy = []; hz.nextCanopy = 0; }
      if (g.bg.dist > hz.nextCanopy) {
        hz.nextCanopy = g.bg.dist + U.rand(140, 260);
        const blobs = [];
        const cx = U.rand(40, W - 40), n = U.randi(4, 7);
        for (let i = 0; i < n; i++) blobs.push({ dx: U.rand(-70, 70), dy: U.rand(-40, 40), r: U.rand(26, 46), s: Math.random() });
        hz.canopy.push({ x: cx, wy: g.bg.dist + H + 80, blobs });
      }
      hz.canopy = hz.canopy.filter((c) => g.bg.toScreen(c.wy) < H + 140);
    },
    drawCanopy(ctx, g, hz) {
      if (!hz.canopy) return;
      const p = g.player;
      for (const c of hz.canopy) {
        const y = g.bg.toScreen(c.wy);
        const near = p.mode === 'tank' && U.dist(p.x, p.y, c.x, y) < 130;
        ctx.globalAlpha = near ? 0.4 : 0.93;
        for (const b of c.blobs) {
          ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.arc(c.x + b.dx + 10, y + b.dy + 12, b.r, 0, TAU); ctx.fill();
        }
        for (const b of c.blobs) Paint.tree(ctx, c.x + b.dx, y + b.dy, b.r, '#14390f', '#1f5418', '#3c8a2c');
      }
      ctx.globalAlpha = 1;
    },
  },

  // ======================= LEVEL 5 =======================
  oceanStrike: {
    name: 'Ocean Strike',
    enemy: { body: '#5d6670', dark: '#343b42', light: '#8f99a3', accent: '#ff5a3c', glass: '#ffd36b', tread: '#1d2227' },
    enemyAlt: { body: '#3d5a40', dark: '#233524', light: '#6a8a6c', accent: '#ffcc33', glass: '#ffd36b', tread: '#151f16' },
    boss: { body: '#6b747d', dark: '#3a4047', light: '#a3adb6', accent: '#ffcc33', glass: '#7fe6ff', tread: '#1d2125' },
    bullet: '#ffb02d', clouds: '#ffffff', rock: '#9aa3ab', dust: 'rgba(230,245,255,0.6)',
    roadClamp: true, roadHalf: 62, water: true,
    weather: { type: 'spray', n: 26 },
    roadX: (wy) => W / 2 + Math.sin(wy / 380) * 95 + Math.sin(wy / 131) * 18,
    paintChunk(ctx, k, rng) {
      const w = W, h = CHUNK_H, wy0 = (k + 1) * CHUNK_H;
      ctx.fillStyle = '#1f6fb0'; ctx.fillRect(0, 0, w, h);
      Paint.patches(ctx, rng, w, h, ['#2a86c8', '#195f99', '#2478ba', '#1a6aa8'], 24, 30, 70);
      ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 2;
      for (let i = 0; i < 22; i++) { const x = rng() * w, y = rng() * h, l = 8 + rng() * 14; ctx.beginPath(); ctx.moveTo(x - l, y); ctx.quadraticCurveTo(x, y - 4, x + l, y); ctx.stroke(); }
      // islands
      if (rng() < 0.35) {
        const ix = rng() < 0.5 ? 50 + rng() * 40 : w - 90 + rng() * 40, iy = 50 + rng() * (h - 100), ir = 26 + rng() * 18;
        ctx.fillStyle = '#5fb3d9'; ctx.beginPath(); ctx.ellipse(ix, iy, ir + 12, ir * 0.8 + 10, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#ecd49b'; ctx.beginPath(); ctx.ellipse(ix, iy, ir, ir * 0.8, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#5c9a3c'; ctx.beginPath(); ctx.ellipse(ix - 3, iy - 2, ir * 0.6, ir * 0.45, 0, 0, TAU); ctx.fill();
        for (let i = 0; i < 3; i++) {
          const px = ix + (rng() - 0.5) * ir, py = iy + (rng() - 0.5) * ir * 0.6;
          ctx.strokeStyle = '#2f6b26'; ctx.lineWidth = 3;
          for (let j = 0; j < 5; j++) { const a = j / 5 * TAU; ctx.beginPath(); ctx.moveTo(px, py); ctx.quadraticCurveTo(px + Math.cos(a) * 8, py + Math.sin(a) * 8 - 3, px + Math.cos(a) * 13, py + Math.sin(a) * 13); ctx.stroke(); }
        }
      }
      // causeway with pylons, kerbs and lane markings
      const half = this.roadHalf;
      const rx = (y) => this.roadX(wy0 - y);
      ctx.fillStyle = 'rgba(0,30,60,0.35)';
      for (let y = 0; y < h; y += 32) { ctx.fillRect(rx(y) - half - 12, y, 10, 12); ctx.fillRect(rx(y) + half + 2, y, 10, 12); }
      Paint.path(ctx, (yy) => this.roadX(yy), wy0, h, half * 2 + 10, '#8b939b', '#5f6870');
      ctx.strokeStyle = '#b5bdc4'; ctx.lineWidth = 3;
      for (const side of [-1, 1]) { ctx.beginPath(); for (let y = -8; y <= h + 8; y += 8) { const x = rx(y) + side * (half - 2); y === -8 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.stroke(); }
      ctx.fillStyle = '#f2c94c';
      for (let y = (wy0 % 40); y < h; y += 40) ctx.fillRect(rx(y) - 2, y, 4, 18);
      ctx.fillStyle = '#e0e4e8';
      for (let y = 0; y < h; y += 16) { ctx.fillRect(rx(y) - half + 2, y, 3, 3); ctx.fillRect(rx(y) + half - 5, y, 3, 3); }
    },
    drawGround(ctx, g) {
      // twinkling glints on the water
      const d = g.bg.dist, t = g.time;
      ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.5;
      for (let i = 0; i < 36; i++) {
        const x = (i * 137.5 + Math.sin(t * 0.5 + i) * 10) % W;
        const y = ((i * 211 + d) % (H + 40)) - 20;
        if (Math.abs(x - this.roadX(d + H - y)) < this.roadHalf + 6) continue;
        const a = 0.5 + 0.5 * Math.sin(t * 3 + i * 1.7);
        if (a < 0.4) continue;
        ctx.globalAlpha = a; ctx.beginPath(); ctx.moveTo(x - 5, y); ctx.quadraticCurveTo(x, y - 3, x + 5, y); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    },
  },

  // ======================= LEVEL 6 =======================
  volcanoCore: {
    name: 'Volcano Core',
    enemy: { body: '#cfc6b8', dark: '#7a7064', light: '#fffaf0', accent: '#ff3b1f', glass: '#ff8a3a', tread: '#2a2420' },
    enemyAlt: { body: '#9a3a28', dark: '#55190f', light: '#d66a50', accent: '#ffd23f', glass: '#ffd23f', tread: '#200c08' },
    boss: { body: '#6b4f45', dark: '#2e211d', light: '#a8857a', accent: '#ff5a14', glass: '#ffb02d', tread: '#140e0c' },
    bullet: '#ffe066', clouds: '#8a7f7a', rock: '#3b3330', dust: 'rgba(90,80,75,0.6)',
    weather: { type: 'embers', n: 45 },
    poolSeed: 61, poolChance: 0.6, poolEffect: { dmg: 1, label: 'LAVA!', color: '#ff8a3a' },
    hazardAt(x, y, g) { return poolHazard(this, x, y, g); },
    roadX: (wy) => W / 2 + Math.sin(wy / 360 + 0.5) * 100 + Math.sin(wy / 117) * 22,
    paintChunk(ctx, k, rng) {
      const w = W, h = CHUNK_H, wy0 = (k + 1) * CHUNK_H;
      ctx.fillStyle = '#2e2624'; ctx.fillRect(0, 0, w, h);
      Paint.patches(ctx, rng, w, h, ['#3a302c', '#241e1c', '#463a34', '#2a2220'], 28, 18, 55);
      // glowing fissures
      for (let i = 0; i < 4; i++) {
        let x = rng() * w, y = rng() * h; const pts = [[x, y]];
        for (let j = 0; j < 5; j++) { x += (rng() - 0.5) * 50; y += (rng() - 0.5) * 40; pts.push([x, y]); }
        for (const [lw, col] of [[6, 'rgba(255,90,20,0.25)'], [2, '#ff7a1a'], [0.8, '#ffe08a']]) {
          ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); pts.forEach(([px, py], n) => (n ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.stroke();
        }
      }
      Paint.path(ctx, (y) => this.roadX(y), wy0, h, 42, '#5a4d46', '#3a302b');
      // lava lakes
      for (const p of poolsFor(this, k)) {
        ctx.fillStyle = '#1a1210'; ctx.beginPath(); ctx.ellipse(p.x, p.y, p.rx + 7, p.ry + 6, 0, 0, TAU); ctx.fill();
        const gr = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.rx);
        gr.addColorStop(0, '#ffe066'); gr.addColorStop(0.45, '#ff8a1a'); gr.addColorStop(1, '#c2280c');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(60,20,10,0.55)';
        for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.ellipse(p.x + (rng() - 0.5) * p.rx, p.y + (rng() - 0.5) * p.ry, 6 + rng() * 6, 3 + rng() * 3, rng() * 3, 0, TAU); ctx.fill(); }
      }
      // obsidian boulders & steam vents
      for (let i = 0; i < 6; i++) {
        const x = rng() * w, y = rng() * h;
        if (Math.abs(x - this.roadX(wy0 - y)) < 40) continue;
        Paint.rock(ctx, x, y, 6 + rng() * 9, '#3b3330', rng);
      }
      Paint.speckle(ctx, rng, w, h, 'rgba(255,140,60,0.25)', 40, 1.5);
    },
    drawGround(ctx, g) {
      // lava lakes pulse
      const first = Math.floor(g.bg.dist / CHUNK_H);
      ctx.globalCompositeOperation = 'lighter';
      for (let k = first; k <= first + 3; k++) {
        const top = g.bg.toScreen((k + 1) * CHUNK_H);
        for (const p of poolsFor(this, k)) {
          const a = 0.12 + 0.1 * Math.sin(g.time * 3 + p.ph);
          ctx.fillStyle = `rgba(255,150,40,${a})`; ctx.beginPath(); ctx.ellipse(p.x, top + p.y, p.rx + 10, p.ry + 8, 0, 0, TAU); ctx.fill();
        }
      }
      ctx.globalCompositeOperation = 'source-over';
    },
    update(g, dt, hz) {
      // volcanic eruptions rain lava bombs
      if (hz.eruptT === undefined) hz.eruptT = 10;
      if ((hz.eruptT -= dt) <= 0) {
        hz.eruptT = U.rand(9, 14) * (g.phase === 'boss' ? 1.6 : 1);
        if (!hz.warned) { hz.warned = true; g.banner('ERUPTION!', '#ff8a3a', 1.4, 'watch for the red circles', 30); }
        Sound.play('bigExplode'); FX.addShake(6);
        const n = g.phase === 'boss' ? 3 : 5;
        for (let i = 0; i < n; i++) g.later(i * 0.25, () => { const x = U.rand(30, W - 30); g.enemyLob(x, -20, x + U.rand(-30, 30), U.rand(H * 0.35, H - 40), 1.4, { radius: 30, color: '#ff8a1a', dmg: 1.5 }); });
      }
    },
  },

  // ======================= LEVEL 7 =======================
  neonCity: {
    name: 'Neon City',
    enemy: { body: '#5a3fa0', dark: '#2c1d55', light: '#9a85e6', accent: '#ff2bd6', glass: '#2bf0ff', tread: '#120c22' },
    enemyAlt: { body: '#2a7f8a', dark: '#14434a', light: '#5ccad8', accent: '#ffe14d', glass: '#ffe14d', tread: '#0b2226' },
    boss: { body: '#3a3f52', dark: '#1c1f2b', light: '#6f7894', accent: '#ff2bd6', glass: '#2bf0ff', tread: '#0e1016' },
    bullet: '#ff4fd8', clouds: '#5a5f7a', rock: '#4a4a60', dust: 'rgba(80,80,110,0.5)',
    weather: { type: 'rain', n: 45 },
    roadX: (wy) => W / 2 + Math.sin(wy / 520) * 60,
    paintChunk(ctx, k, rng) {
      const w = W, h = CHUNK_H, wy0 = (k + 1) * CHUNK_H;
      ctx.fillStyle = '#14141d'; ctx.fillRect(0, 0, w, h);
      // city blocks between a street grid
      const neon = ['#ff2bd6', '#2bf0ff', '#ffe14d', '#7dff4a', '#ff7a2b'];
      const bw = 80, bh = 64;
      for (let by = -(wy0 % bh) - bh; by < h; by += bh) {
        for (let bx = 0; bx < w; bx += bw) {
          const cx = bx + bw / 2, cy = by + bh / 2;
          if (Math.abs(cx - this.roadX(wy0 - cy)) < 70) continue;
          const r2 = U.rng(((Math.floor((wy0 - by) / bh)) * 131 + bx) | 0);
          const col = ['#24243a', '#2c2a44', '#1f2a3a', '#2a2333'][Math.floor(r2() * 4)];
          ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(bx + 10, by + 10, bw - 12, bh - 12);
          ctx.fillStyle = col; ctx.fillRect(bx + 6, by + 6, bw - 14, bh - 14);
          ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(bx + 6, by + 6, bw - 14, 4);
          // rooftop units
          ctx.fillStyle = '#3d3d55';
          for (let i = 0; i < 3; i++) ctx.fillRect(bx + 12 + r2() * (bw - 34), by + 12 + r2() * (bh - 32), 8, 6);
          if (r2() < 0.55) {
            const nc = neon[Math.floor(r2() * neon.length)];
            ctx.strokeStyle = U.rgba(nc, 0.35); ctx.lineWidth = 6; ctx.strokeRect(bx + 8, by + 8, bw - 18, bh - 18);
            ctx.strokeStyle = nc; ctx.lineWidth = 1.5; ctx.strokeRect(bx + 8, by + 8, bw - 18, bh - 18);
          }
          if (r2() < 0.3) { ctx.fillStyle = 'rgba(255,240,180,0.55)'; for (let i = 0; i < 4; i++) ctx.fillRect(bx + 14 + i * 12, by + bh - 20, 6, 4); }
        }
      }
      // avenue
      Paint.path(ctx, (y) => this.roadX(y), wy0, h, 64, '#23232f', '#3a3a4c');
      ctx.fillStyle = '#ffd23f';
      for (let y = -(wy0 % 36); y < h; y += 36) ctx.fillRect(this.roadX(wy0 - y) - 2, y, 4, 18);
      ctx.fillStyle = 'rgba(255,230,150,0.9)';
      for (let y = -(wy0 % 72); y < h; y += 72) for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(this.roadX(wy0 - y) + s * 40, y, 3, 0, TAU); ctx.fill(); }
    },
    update(g, dt, hz) {
      if (!hz.lights) { hz.lights = [0, 1].map((i) => ({ i, x: W / 2, y: 200 })); hz.spotCd = 4; }
      hz.spotCd -= dt;
      const p = g.player;
      for (const L of hz.lights) {
        L.x = W / 2 + Math.sin(g.time * 0.45 + L.i * 2.3) * 175;
        L.y = 150 + L.i * 230 + Math.sin(g.time * 0.6 + L.i) * 70;
        if (!p.dead && hz.spotCd <= 0 && g.phase === 'waves' && U.dist(p.x, p.y, L.x, L.y) < 62) {
          hz.spotCd = 8; g.banner('SPOTTED!', '#ff2bd6', 1.1, 'drones inbound', 26); Sound.play('warning');
          for (let k = 0; k < 3; k++) g.later(0.3 + k * 0.25, () => g.spawn('drone', U.rand(40, W - 40), -20));
        }
      }
    },
    // the city is dark: ground units are only clearly visible near lights
    drawCanopy(ctx, g, hz) {
      if (!hz.lights) return;
      if (!hz.cv) { hz.cv = document.createElement('canvas'); hz.cv.width = W; hz.cv.height = H; hz.cx = hz.cv.getContext('2d'); }
      const c = hz.cx;
      c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, W, H);
      c.fillStyle = 'rgba(4,4,18,0.62)'; c.fillRect(0, 0, W, H);
      c.globalCompositeOperation = 'destination-out';
      const hole = (x, y, r, a = 1) => { const gr = c.createRadialGradient(x, y, r * 0.2, x, y, r); gr.addColorStop(0, `rgba(0,0,0,${a})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
      if (!g.player.dead) hole(g.player.x, g.player.y, 150);
      for (const L of hz.lights) hole(L.x, L.y, 75);
      for (const e of g.enemies) if (e.part) hole(e.x, e.y, 70, 0.7);
      for (const r of FX.rings) hole(r.x, r.y, 90, 0.6);
      ctx.drawImage(hz.cv, 0, 0, W, H);
      // searchlight beams
      ctx.globalCompositeOperation = 'lighter';
      for (const L of hz.lights) {
        const sx = L.i ? W + 20 : -20, sy = H + 20;
        ctx.fillStyle = 'rgba(200,230,255,0.06)';
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(L.x - 60, L.y); ctx.lineTo(L.x + 60, L.y); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(220,240,255,0.12)'; ctx.beginPath(); ctx.arc(L.x, L.y, 62, 0, TAU); ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
    },
  },

  // ======================= LEVEL 8 =======================
  stormSkies: {
    name: 'Storm Skies',
    enemy: { body: '#b03a2e', dark: '#651f18', light: '#e06a5a', accent: '#ffd23f', glass: '#ffe066', tread: '#2a0f0b' },
    enemyAlt: { body: '#c9a227', dark: '#7a5f10', light: '#f0d470', accent: '#b03a2e', glass: '#fff', tread: '#2a2108' },
    boss: { body: '#5e5a6e', dark: '#2f2c3a', light: '#8f8aa3', accent: '#ffcc33', glass: '#7df9ff', tread: '#16141c' },
    bullet: '#ffe14d', clouds: '#9aa3b0', rock: '#5a5f5a', dust: 'rgba(120,130,120,0.5)',
    weather: { type: 'rain', n: 95 },
    roadX: (wy) => W / 2 + Math.sin(wy / 330 + 2) * 110 + Math.sin(wy / 99) * 16,
    paintChunk(ctx, k, rng) {
      const w = W, h = CHUNK_H, wy0 = (k + 1) * CHUNK_H;
      ctx.fillStyle = '#3b4a3f'; ctx.fillRect(0, 0, w, h);
      Paint.patches(ctx, rng, w, h, ['#33413a', '#45564a', '#2d3a33', '#4f5f50'], 26, 18, 55);
      // wind-swept grass
      ctx.strokeStyle = 'rgba(160,190,150,0.25)'; ctx.lineWidth = 1.5;
      for (let i = 0; i < 40; i++) { const x = rng() * w, y = rng() * h; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 4, y - 4, x + 10, y - 3); ctx.stroke(); }
      // rocky outcrops
      for (let i = 0; i < 7; i++) {
        const x = rng() * w, y = rng() * h;
        if (Math.abs(x - this.roadX(wy0 - y)) < 40) continue;
        Paint.rock(ctx, x, y, 8 + rng() * 14, '#6a6f68', rng);
      }
      Paint.path(ctx, (y) => this.roadX(y), wy0, h, 40, '#6d6a60', '#4a4840');
      // puddles
      ctx.fillStyle = 'rgba(120,150,180,0.35)';
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.ellipse(rng() * w, rng() * h, 10 + rng() * 14, 5 + rng() * 6, 0, 0, TAU); ctx.fill(); }
      for (let i = 0; i < 5; i++) {
        const x = rng() * w, y = rng() * h;
        if (Math.abs(x - this.roadX(wy0 - y)) < 40) continue;
        Paint.tree(ctx, x, y, 7 + rng() * 6, '#1f3328', '#2b4535', '#45644f');
      }
    },
    update(g, dt, hz) {
      if (hz.wind === undefined) { hz.wind = 0; hz.windT = 0; hz.windTarget = 0; hz.strikeT = 6; hz.strikes = []; hz.flash = 0; }
      if ((hz.windT -= dt) <= 0) { hz.windT = U.rand(5, 8); hz.windTarget = Math.random() < 0.25 ? 0 : U.rand(-1, 1) * (g.phase === 'boss' ? 60 : 110); }
      hz.wind = U.approach(hz.wind, hz.windTarget, 40 * dt);
      const p = g.player;
      if (p.mode === 'plane' && !p.dead && !p.transform) p.x = U.clamp(p.x + hz.wind * dt, 18, W - 18);
      // lightning strikes
      if ((hz.strikeT -= dt) <= 0) {
        hz.strikeT = U.rand(3, 5.5);
        hz.strikes.push({ x: U.clamp(p.x + U.rand(-110, 110), 30, W - 30), t: 0, hit: false });
      }
      for (const st of hz.strikes) {
        st.t += dt;
        if (st.t > 1 && !st.hit) {
          st.hit = true; hz.flash = 1; Sound.play('lightning'); Sound.play('explode'); FX.addShake(5);
          if (!p.dead && Math.abs(p.x - st.x) < 24) p.hurt(2);
          for (const e of g.enemies) if (!e.dead && !e.part && Math.abs(e.x - st.x) < 26) g.damageEnemy(e, 6, e.x, e.y);
          FX.spark(st.x, U.rand(H * 0.5, H), '#dfe8ff', 14, 220, 0.4, 2.5);
        }
      }
      hz.strikes = hz.strikes.filter((st) => st.t < 1.25);
      hz.flash = Math.max(0, hz.flash - dt * 4);
    },
    drawOver(ctx, g, hz) {
      ctx.fillStyle = 'rgba(12,20,40,0.22)'; ctx.fillRect(0, 0, W, H);
      if (!hz.strikes) return;
      for (const st of hz.strikes) {
        if (st.t < 1) {
          const a = 0.15 + 0.25 * Math.abs(Math.sin(st.t * 18));
          ctx.fillStyle = `rgba(200,220,255,${a})`; ctx.fillRect(st.x - 22, 0, 44, H);
          ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.setLineDash([8, 8]); ctx.beginPath(); ctx.moveTo(st.x, 0); ctx.lineTo(st.x, H); ctx.stroke(); ctx.setLineDash([]);
        } else {
          ctx.globalCompositeOperation = 'lighter';
          for (const [lw, col] of [[14, 'rgba(160,190,255,0.35)'], [5, 'rgba(220,235,255,0.9)'], [2, '#fff']]) {
            ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(st.x, 0);
            for (let y = 40; y <= H; y += 40) ctx.lineTo(st.x + U.rand(-14, 14), y);
            ctx.stroke();
          }
          ctx.globalCompositeOperation = 'source-over';
        }
      }
      if (hz.flash > 0) { ctx.fillStyle = `rgba(230,240,255,${hz.flash * 0.35})`; ctx.fillRect(0, 0, W, H); }
      if (Math.abs(hz.wind) > 15 && g.player.mode === 'plane') {
        const dir = hz.wind > 0 ? '»»»' : '«««';
        UI.text(ctx, `WIND ${dir}`, hz.wind > 0 ? W - 14 : 14, H - 92, 13, '#cfe3ff', hz.wind > 0 ? 'right' : 'left', { strokeW: 3 });
      }
    },
  },

  // ======================= LEVEL 9 =======================
  alienSwamp: {
    name: 'Alien Swamp',
    enemy: { body: '#7bdc3a', dark: '#3b6e1a', light: '#c2ff8a', accent: '#ff3bd6', glass: '#ff3b3b', tread: '#1a2e0c' },
    enemyAlt: { body: '#9a4fd6', dark: '#4f2370', light: '#c99aff', accent: '#7bff4a', glass: '#ffffff', tread: '#24102f' },
    boss: { body: '#5a7a3a', dark: '#2a3d1a', light: '#9ccf6a', accent: '#ff3bd6', glass: '#ffea3a', tread: '#141f0c' },
    bullet: '#a6ff3a', clouds: '#b9a3d6', rock: '#4a3f5a', dust: 'rgba(120,90,150,0.5)',
    weather: { type: 'spores', n: 40 },
    poolSeed: 97, poolChance: 0.65, poolEffect: { dmg: 0.6, slow: 1.2, label: 'TOXIC!', color: '#7dff4a' },
    hazardAt(x, y, g) { return poolHazard(this, x, y, g); },
    roadX: (wy) => W / 2 + Math.sin(wy / 280 + 1) * 105 + Math.sin(wy / 91) * 20,
    paintChunk(ctx, k, rng) {
      const w = W, h = CHUNK_H, wy0 = (k + 1) * CHUNK_H;
      ctx.fillStyle = '#1f2a2a'; ctx.fillRect(0, 0, w, h);
      Paint.patches(ctx, rng, w, h, ['#2e1f3a', '#1a3333', '#263a2e', '#33244a'], 30, 20, 60);
      Paint.path(ctx, (y) => this.roadX(y), wy0, h, 40, '#4a3f5a', '#2f2640');
      for (const p of poolsFor(this, k)) {
        ctx.fillStyle = '#16301a'; ctx.beginPath(); ctx.ellipse(p.x, p.y, p.rx + 7, p.ry + 6, 0, 0, TAU); ctx.fill();
        const gr = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.rx);
        gr.addColorStop(0, '#d8ff8a'); gr.addColorStop(0.5, '#6dff3a'); gr.addColorStop(1, '#2e8a1a');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(230,255,200,0.5)';
        for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(p.x + (rng() - 0.5) * p.rx, p.y + (rng() - 0.5) * p.ry, 2 + rng() * 3, 0, TAU); ctx.fill(); }
      }
      // tentacle plants
      for (let i = 0; i < 5; i++) {
        const x = rng() * w, y = rng() * h;
        if (Math.abs(x - this.roadX(wy0 - y)) < 40) continue;
        ctx.strokeStyle = '#7a3fa0'; ctx.lineWidth = 3; ctx.lineCap = 'round';
        for (let j = 0; j < 5; j++) { const a = j / 5 * TAU + rng(); ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + Math.cos(a) * 14, y + Math.sin(a) * 14, x + Math.cos(a + 0.8) * 20, y + Math.sin(a + 0.8) * 20); ctx.stroke(); }
        ctx.fillStyle = '#c27bff'; ctx.beginPath(); ctx.arc(x, y, 4, 0, TAU); ctx.fill();
      }
      // glowing mushrooms
      for (let i = 0; i < 9; i++) {
        const x = rng() * w, y = rng() * h;
        if (Math.abs(x - this.roadX(wy0 - y)) < 36) continue;
        const col = rng() < 0.5 ? '#3affd2' : '#ff5ad8', r = 3 + rng() * 6;
        ctx.fillStyle = U.rgba(col, 0.25); ctx.beginPath(); ctx.arc(x, y, r * 2.2, 0, TAU); ctx.fill();
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.3, 0, TAU); ctx.fill();
      }
    },
  },

  // ======================= LEVEL 10 =======================
  orbitalStation: {
    name: 'Orbital Station',
    enemy: { body: '#c9ced6', dark: '#6b7280', light: '#ffffff', accent: '#ff3b5c', glass: '#3affd2', tread: '#22252b' },
    enemyAlt: { body: '#3a7bd5', dark: '#1d3f6e', light: '#7fb0f0', accent: '#ffd23f', glass: '#ffd23f', tread: '#101e33' },
    boss: { body: '#4a4062', dark: '#211b30', light: '#7d70a3', accent: '#3affd2', glass: '#ff3b5c', tread: '#100c18' },
    bullet: '#ff4f7a', clouds: '#000000', rock: '#5a5560', dust: 'rgba(160,170,200,0.4)',
    noClouds: true, drift: true, roadClamp: true, roadHalf: 92,
    weather: { type: 'stars', n: 30 },
    roadX: (wy) => W / 2 + Math.sin(wy / 600) * 70,
    paintChunk(ctx, k, rng) {
      const w = W, h = CHUNK_H, wy0 = (k + 1) * CHUNK_H;
      ctx.fillStyle = '#05060d'; ctx.fillRect(0, 0, w, h);
      // nebula + stars
      for (let i = 0; i < 3; i++) {
        const x = rng() * w, y = rng() * h, r = 60 + rng() * 80;
        const gr = ctx.createRadialGradient(x, y, 0, x, y, r);
        gr.addColorStop(0, rng() < 0.5 ? 'rgba(120,60,200,0.18)' : 'rgba(40,120,220,0.16)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = gr; ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
      for (let i = 0; i < 70; i++) { const s = rng(); ctx.fillStyle = `rgba(255,255,255,${0.3 + s * 0.7})`; ctx.fillRect(rng() * w, rng() * h, s < 0.9 ? 1 : 2, s < 0.9 ? 1 : 2); }
      // station deck
      const half = this.roadHalf, rx = (y) => this.roadX(wy0 - y);
      ctx.strokeStyle = '#2a2f3a'; ctx.lineWidth = 3;
      for (let y = -(wy0 % 48); y < h; y += 48) for (const s of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(rx(y) + s * half, y); ctx.lineTo(rx(y) + s * (half + 30), y + 24); ctx.lineTo(rx(y) + s * half, y + 48); ctx.stroke();
      }
      Paint.path(ctx, (yy) => this.roadX(yy), wy0, h, half * 2, '#3a404a', '#20242c');
      ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1.5;
      for (let y = -(wy0 % 32); y < h; y += 32) { ctx.beginPath(); ctx.moveTo(rx(y) - half + 4, y); ctx.lineTo(rx(y) + half - 4, y); ctx.stroke(); }
      for (const off of [-half / 2, 0, half / 2]) { ctx.beginPath(); for (let y = -8; y <= h + 8; y += 8) { const x = rx(y) + off; y === -8 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.stroke(); }
      ctx.fillStyle = '#4a515e';
      for (let y = -(wy0 % 32) + 16; y < h; y += 64) ctx.fillRect(rx(y) - half + 10, y - 6, 20, 12);
      for (const s of [-1, 1]) { ctx.strokeStyle = '#596170'; ctx.lineWidth = 3; ctx.beginPath(); for (let y = -8; y <= h + 8; y += 8) { const x = rx(y) + s * (half - 2); y === -8 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.stroke(); }
    },
    drawGround(ctx, g) {
      // blinking deck lights
      const on = Math.floor(g.time * 2) % 2;
      const d = g.bg.dist;
      for (let i = 0; i < 12; i++) {
        const y = ((i * 64 + d) % (H + 64)) - 32;
        const rx = this.roadX(d + H - y);
        ctx.fillStyle = (i + on) % 2 ? '#3affd2' : '#ff3b5c';
        for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(rx + s * (this.roadHalf - 8), y, 2.5, 0, TAU); ctx.fill(); }
      }
    },
  },
};

// ---------- scrolling background ----------
class Background {
  constructor(theme, seed, res) {
    this.theme = theme; this.seed = seed; this.res = res || 1;
    this.dist = 0; this.cache = new Map();
    this.clouds = [];
    for (let i = 0; i < 7; i++) this.clouds.push(this.makeCloud(U.rand(-100, H)));
  }
  makeCloud(y) {
    return { x: U.rand(-60, W + 60), y, r: U.rand(30, 70), n: U.randi(4, 7), seed: Math.random() * 1000, high: Math.random() < 0.4, speed: U.rand(1.2, 1.7) };
  }
  chunk(k) {
    let c = this.cache.get(k);
    if (c) return c;
    c = document.createElement('canvas');
    c.width = Math.ceil(W * this.res); c.height = Math.ceil(CHUNK_H * this.res);
    const cx = c.getContext('2d');
    cx.scale(this.res, this.res);
    const rng = U.rng(this.seed * 7919 + k * 104729);
    this.theme.paintChunk(cx, k, rng);
    this.cache.set(k, c);
    // drop old chunks
    for (const key of this.cache.keys()) if (key < k - 6) this.cache.delete(key);
    return c;
  }
  // screen y of a world y
  toScreen(wy) { return H - (wy - this.dist); }
  update(dt, speed, airborne) {
    this.dist += speed * dt;
    const cs = airborne ? 1 : 0.0;
    for (const c of this.clouds) {
      c.y += speed * dt * (c.high ? c.speed : 1.1) * (airborne ? 1 : 1);
      if (c.y - c.r * 2 > H) Object.assign(c, this.makeCloud(-c.r * 2 - U.rand(0, 200)));
    }
    this.cloudAlpha = U.approach(this.cloudAlpha || 0, airborne ? 1 : 0.25, dt * 0.8);
    return cs;
  }
  draw(ctx) {
    const first = Math.floor(this.dist / CHUNK_H);
    for (let k = first; k <= first + Math.ceil(H / CHUNK_H) + 1; k++) {
      const top = this.toScreen((k + 1) * CHUNK_H);
      if (top > H || top + CHUNK_H < 0) continue;
      ctx.drawImage(this.chunk(k), 0, Math.floor(top), W, CHUNK_H + 1);
    }
  }
  drawCloud(ctx, c) {
    const rng = U.rng(c.seed | 0);
    ctx.fillStyle = this.theme.clouds;
    for (let i = 0; i < c.n; i++) {
      const ox = (rng() - 0.5) * c.r * 2, oy = (rng() - 0.5) * c.r * 0.8;
      ctx.beginPath(); ctx.arc(c.x + ox, c.y + oy, c.r * (0.4 + rng() * 0.4), 0, TAU); ctx.fill();
    }
  }
  drawCloudShadows(ctx) {
    if (this.theme.noClouds) return;
    ctx.globalAlpha = 0.12 * this.cloudAlpha;
    const col = this.theme.clouds; this.theme.clouds = '#000';
    for (const c of this.clouds) if (!c.high) { this.drawCloud(ctx, { ...c, x: c.x + 40, y: c.y + 60 }); }
    this.theme.clouds = col; ctx.globalAlpha = 1;
  }
  drawLowClouds(ctx) {
    if (this.theme.noClouds) return;
    ctx.globalAlpha = 0.35 * this.cloudAlpha;
    for (const c of this.clouds) if (!c.high) this.drawCloud(ctx, c);
    ctx.globalAlpha = 1;
  }
  drawHighClouds(ctx) {
    if (this.theme.noClouds) return;
    ctx.globalAlpha = 0.22 * this.cloudAlpha;
    for (const c of this.clouds) if (c.high) this.drawCloud(ctx, c);
    ctx.globalAlpha = 1;
  }
}
