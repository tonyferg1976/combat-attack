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
    ctx.globalAlpha = 0.12 * this.cloudAlpha;
    const col = this.theme.clouds; this.theme.clouds = '#000';
    for (const c of this.clouds) if (!c.high) { this.drawCloud(ctx, { ...c, x: c.x + 40, y: c.y + 60 }); }
    this.theme.clouds = col; ctx.globalAlpha = 1;
  }
  drawLowClouds(ctx) {
    ctx.globalAlpha = 0.35 * this.cloudAlpha;
    for (const c of this.clouds) if (!c.high) this.drawCloud(ctx, c);
    ctx.globalAlpha = 1;
  }
  drawHighClouds(ctx) {
    ctx.globalAlpha = 0.22 * this.cloudAlpha;
    for (const c of this.clouds) if (c.high) this.drawCloud(ctx, c);
    ctx.globalAlpha = 1;
  }
}
