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
