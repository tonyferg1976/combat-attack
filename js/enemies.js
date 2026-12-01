// Regular enemies and ground obstacles
'use strict';

// Every enemy is a plain object; behaviour comes from its type entry.
const ETYPES = {
  // ---------------- AIR ----------------
  fighter: {
    layer: 'air', r: 13, hp: 2, score: 100, coins: 1,
    init(e) { e.vy = 230 + U.rand(0, 40); e.shot = false; },
    update(e, dt, g) {
      if (e.t < 0.8) e.x += U.clamp(g.player.x - e.x, -1, 1) * 60 * dt;
      e.y += e.vy * dt;
      if (!e.shot && e.y > 110 && e.y < g.player.y - 80) { e.shot = true; g.aimShot(e, 230); }
    },
    draw(ctx, e, g) { Draw.jet(ctx, e.x, e.y, g.theme.enemy, { flash: e.flash > 0 }); },
  },
  swooper: {
    layer: 'air', r: 13, hp: 2, score: 120, coins: 1,
    init(e) { e.x0 = e.x; e.amp = e.amp || 80; e.freq = e.freq || 2.4; e.vy = e.vy || 150; e.fireT = U.rand(0.8, 2); },
    update(e, dt, g) {
      e.y += e.vy * dt;
      const nx = e.x0 + Math.sin(e.t * e.freq + (e.phase || 0)) * e.amp;
      e.rot = Math.PI + U.clamp((nx - e.x) / dt / 400, -0.6, 0.6) * -1;
      e.x = nx;
      e.fireT -= dt;
      if (e.fireT <= 0 && e.y > 40 && e.y < H * 0.6) { e.fireT = g.diff.fire(2.2); g.aimShot(e, 210); }
    },
    draw(ctx, e, g) { Draw.jet(ctx, e.x, e.y, g.theme.enemyAlt, { flash: e.flash > 0, rot: e.rot }); },
  },
  curve: {
    // sweeps across from one side in an arc
    layer: 'air', r: 13, hp: 2, score: 120, coins: 1,
    init(e) { e.dir = e.x < W / 2 ? 1 : -1; e.x0 = e.x; e.y0 = e.y; e.spd = e.spd || 210; e.fireT = U.rand(0.6, 1.6); },
    update(e, dt, g) {
      const px = e.x, py = e.y;
      e.x = e.x0 + e.dir * e.t * e.spd;
      e.y = e.y0 + Math.sin(e.t * 1.6) * 160 + e.t * 30;
      e.rot = Math.atan2(e.y - py, e.x - px) - Math.PI / 2;
      e.fireT -= dt;
      if (e.fireT <= 0 && e.x > 20 && e.x < W - 20) { e.fireT = g.diff.fire(2); g.aimShot(e, 200); }
    },
    offscreen(e) { return e.t > 1 && (e.x < -60 || e.x > W + 60 || e.y > H + 60); },
    draw(ctx, e, g) { Draw.jet(ctx, e.x, e.y, g.theme.enemy, { flash: e.flash > 0, rot: e.rot }); },
  },
  bomber: {
    layer: 'air', r: 30, hp: 24, score: 600, coins: 6, dropChance: 0.5,
    init(e) { e.vy = 45; e.fireT = 1.2; },
    update(e, dt, g) {
      e.y += (e.y < 140 ? 90 : e.vy) * dt;
      e.fireT -= dt;
      if (e.fireT <= 0 && e.y > 30) {
        e.fireT = g.diff.fire(1.7);
        const a = U.angle(e.x, e.y, g.player.x, g.player.y);
        for (let i = -1; i <= 1; i++) g.enemyShot(e.x, e.y + 20, a + i * 0.25, 190);
      }
    },
    draw(ctx, e, g) { Draw.bomber(ctx, e.x, e.y, g.theme.enemyAlt, { flash: e.flash > 0 }); },
  },
  gunship: {
    layer: 'air', r: 20, hp: 14, score: 400, coins: 4, dropChance: 0.3,
    init(e) { e.hoverY = e.hoverY || U.rand(90, 200); e.fireT = 1.5; e.burst = 0; e.stay = 7; e.rotor = 0; },
    update(e, dt, g) {
      e.rotor += dt * 30;
      if (e.t < e.stay) {
        e.y = U.lerp(e.y, e.hoverY, dt * 1.5);
        e.x += (g.player.x - e.x) * dt * 0.5;
      } else { e.y += 160 * dt; }
      e.fireT -= dt;
      if (e.fireT <= 0) {
        if (e.burst <= 0) e.burst = 4;
        g.aimShot(e, 250); e.burst--;
        e.fireT = e.burst > 0 ? 0.13 : g.diff.fire(1.8);
      }
    },
    draw(ctx, e, g) { Draw.heli(ctx, e.x, e.y, g.theme.enemy, { flash: e.flash > 0, rotor: e.rotor }); },
  },
  carrier: {
    // supply plane: harmless, always drops a power-up
    layer: 'air', r: 18, hp: 6, score: 300, coins: 3,
    init(e) { e.vy = 70; e.drop = e.drop || U.pick(['S', 'L', 'M', 'F', 'P', 'P', 'H', 'D', 'R', 'B', 'G']); },
    update(e, dt) { e.y += e.vy * dt; e.x += Math.sin(e.t * 1.3) * 30 * dt; },
    draw(ctx, e, g) {
      Draw.plane(ctx, e.x, e.y, { body: '#f2c94c', dark: '#a37b17', light: '#fff2b3', accent: '#2d9cdb', glass: '#2d9cdb' }, { rot: Math.PI, flash: e.flash > 0, scale: 1.2, thrust: false });
      if (!e.flash) { ctx.fillStyle = PICKUPS[e.drop].color; ctx.beginPath(); ctx.arc(e.x, e.y + 2, 5, 0, TAU); ctx.fill(); }
    },
  },
  drone: {
    layer: 'air', r: 9, hp: 1, score: 60, coins: 1,
    init(e) { e.spd = 170; e.ang = Math.PI / 2; },
    update(e, dt, g) {
      const want = U.angle(e.x, e.y, g.player.x, g.player.y);
      if (e.t < 2.5) e.ang += U.clamp(U.angDiff(e.ang, want), -2.4 * dt, 2.4 * dt);
      e.x += Math.cos(e.ang) * e.spd * dt; e.y += Math.sin(e.ang) * e.spd * dt;
    },
    draw(ctx, e, g) {
      const p = e.flash > 0 ? FLASH : g.theme.enemy;
      ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.t * 8);
      Draw.shadow(ctx, 6, 10, 8, 4, 0.2);
      ctx.fillStyle = p.dark; ctx.fillRect(-9, -2, 18, 4); ctx.fillRect(-2, -9, 4, 18);
      ctx.fillStyle = p.body; ctx.beginPath(); ctx.arc(0, 0, 6, 0, TAU); ctx.fill();
      ctx.fillStyle = p.glass; ctx.beginPath(); ctx.arc(0, 0, 2.5, 0, TAU); ctx.fill();
      ctx.restore();
    },
  },

  // ---------------- GROUND ----------------
  tank: {
    layer: 'ground', r: 16, hp: 7, score: 250, coins: 2,
    init(e) { e.turret = Math.PI / 2; e.fireT = U.rand(1, 2.2); e.drive = e.drive ?? U.rand(-20, 30); e.tread = 0; e.body = Math.PI; e.vx = e.vx || 0; },
    update(e, dt, g) {
      e.y += e.drive * dt; e.x += e.vx * dt;
      if (e.x < 20 || e.x > W - 20) e.vx *= -1;
      if (g.theme.roadClamp) e.x = U.lerp(e.x, g.theme.roadX(g.bg.dist + (H - e.y)) + (e.lane || 0), Math.min(1, dt * 4));
      e.tread += dt * 20;
      const want = U.angle(e.x, e.y, g.player.x, g.player.y);
      e.turret += U.clamp(U.angDiff(e.turret, want), -2 * dt, 2 * dt);
      e.fireT -= dt;
      if (e.fireT <= 0 && e.y > 20 && e.y < H - 60) {
        e.fireT = g.diff.fire(2.2);
        g.enemyShot(e.x + Math.cos(e.turret) * 24, e.y + Math.sin(e.turret) * 24, e.turret, 200, { kind: 'eshell', r: 5 });
        e.recoil = 4;
      }
      e.recoil = Math.max(0, (e.recoil || 0) - dt * 20);
    },
    draw(ctx, e, g) { Draw.tank(ctx, e.x, e.y, e.body, e.turret, g.theme.enemy, { flash: e.flash > 0, tread: e.tread, recoil: e.recoil, scale: e.scale || 1 }); },
  },
  turret: {
    layer: 'ground', r: 15, hp: 6, score: 200, coins: 2,
    init(e) { e.aim = Math.PI / 2; e.fireT = U.rand(0.5, 1.8); },
    update(e, dt, g) {
      const want = U.angle(e.x, e.y, g.player.x, g.player.y);
      e.aim += U.clamp(U.angDiff(e.aim, want), -3 * dt, 3 * dt);
      e.fireT -= dt;
      if (e.fireT <= 0 && e.y > 10 && e.y < H - 80) {
        e.fireT = g.diff.fire(1.9);
        g.enemyShot(e.x + Math.cos(e.aim) * 18, e.y + Math.sin(e.aim) * 18, e.aim, 210);
      }
    },
    draw(ctx, e, g) { Draw.turret(ctx, e.x, e.y, e.aim, g.theme.enemyAlt, { flash: e.flash > 0 }); },
  },
  aa: {
    // anti-air: only opens fire on the plane, fast bursts
    layer: 'ground', r: 15, hp: 7, score: 260, coins: 2,
    init(e) { e.aim = Math.PI / 2; e.fireT = U.rand(0.8, 1.6); e.burst = 0; },
    update(e, dt, g) {
      const want = U.angle(e.x, e.y, g.player.x, g.player.y);
      e.aim += U.clamp(U.angDiff(e.aim, want), -3.5 * dt, 3.5 * dt);
      e.fireT -= dt;
      if (e.fireT <= 0 && e.y > 10 && e.y < H - 100) {
        if (e.burst <= 0) e.burst = 3;
        e.burst--;
        const spd = g.player.mode === 'plane' ? 290 : 200;
        g.enemyShot(e.x + Math.cos(e.aim) * 18, e.y + Math.sin(e.aim) * 18, e.aim + U.rand(-0.05, 0.05), spd, { r: 3.5 });
        e.fireT = e.burst > 0 ? 0.12 : g.diff.fire(g.player.mode === 'plane' ? 1.6 : 2.6);
      }
    },
    draw(ctx, e, g) { Draw.turret(ctx, e.x, e.y, e.aim, g.theme.enemy, { flash: e.flash > 0, twin: true }); },
  },
  truck: {
    layer: 'ground', r: 14, hp: 4, score: 150, coins: 3, dropChance: 0.35,
    init(e) { e.spd = e.spd || 90; },
    update(e, dt, g) {
      e.y += e.spd * dt;
      if (g.theme.roadX) {
        const wy = g.bg.dist + (H - e.y);
        const rx = g.theme.roadX(wy) + (e.lane || 0);
        e.rot = U.clamp((rx - e.x) * 0.05, -0.5, 0.5);
        e.x = U.lerp(e.x, rx, dt * 3);
      }
    },
    draw(ctx, e, g) { Draw.truck(ctx, e.x, e.y, g.theme.enemyAlt, { flash: e.flash > 0, rot: e.rot || 0 }); },
  },
  soldier: {
    layer: 'ground', r: 6, hp: 1, score: 30, coins: 0, crushable: true,
    init(e) { e.fireT = U.rand(1.5, 4); e.wx = U.rand(-30, 30); },
    update(e, dt, g) {
      e.x += e.wx * dt; e.y += 18 * dt;
      e.fireT -= dt;
      if (e.fireT <= 0 && e.y > 20 && e.y < H - 120) { e.fireT = g.diff.fire(3.5); g.aimShot(e, 150, { r: 3 }); }
    },
    draw(ctx, e, g) { Draw.soldier(ctx, e.x, e.y, g.theme.enemy, e.t, { flash: e.flash > 0 }); },
  },

  buggy: {
    // fast desert raider that zig-zags down the screen
    layer: 'ground', r: 12, hp: 3, score: 160, coins: 1,
    init(e) { e.ph = Math.random() * TAU; e.fireT = U.rand(0.6, 1.4); e.spd = e.spd || U.rand(90, 130); },
    update(e, dt, g) {
      const px = e.x;
      e.y += e.spd * dt;
      e.x += Math.cos(e.t * 2.6 + e.ph) * 150 * dt;
      e.x = U.clamp(e.x, 16, W - 16);
      e.rot = U.clamp((e.x - px) / dt / 300, -0.6, 0.6);
      if (Math.random() < 0.3) FX.smoke(e.x, e.y - 12, 1, g.theme.dust || 'rgba(200,170,110,0.5)');
      e.fireT -= dt;
      if (e.fireT <= 0 && e.y > 20 && e.y < g.player.y - 60) { e.fireT = g.diff.fire(1.6); g.aimShot(e, 230, { r: 3.5 }); }
    },
    draw(ctx, e, g) { Draw.buggy(ctx, e.x, e.y, g.theme.enemy, { flash: e.flash > 0, rot: e.rot || 0, t: e.t }); },
  },
  boat: {
    // gunboat on open water
    layer: 'ground', r: 16, hp: 6, score: 240, coins: 2, water: true,
    init(e) { e.ph = Math.random() * TAU; e.fireT = U.rand(0.8, 1.6); e.burst = 0; e.aim = Math.PI / 2; },
    update(e, dt, g) {
      e.y += 25 * dt;
      e.x += Math.sin(e.t * 0.9 + e.ph) * 40 * dt;
      e.aim += U.clamp(U.angDiff(e.aim, U.angle(e.x, e.y, g.player.x, g.player.y)), -3 * dt, 3 * dt);
      e.fireT -= dt;
      if (e.fireT <= 0 && e.y > 20 && e.y < H - 100) {
        if (e.burst <= 0) e.burst = 3;
        e.burst--; g.enemyShot(e.x, e.y, e.aim, 220, { r: 3.5 });
        e.fireT = e.burst > 0 ? 0.14 : g.diff.fire(2.0);
      }
    },
    draw(ctx, e, g) { Draw.boat(ctx, e.x, e.y, g.theme.enemy, { flash: e.flash > 0, aim: e.aim, t: e.t }); },
  },
  mortar: {
    // lobs shells at where you are standing — keep moving!
    layer: 'ground', r: 14, hp: 5, score: 220, coins: 2,
    init(e) { e.fireT = U.rand(1, 2.2); },
    update(e, dt, g) {
      e.fireT -= dt;
      if (e.fireT <= 0 && e.y > 10 && e.y < H - 160) {
        e.fireT = g.diff.fire(3.0);
        const p = g.player;
        g.enemyLob(e.x, e.y, p.x + p.vx * 0.4, p.y + p.vy * 0.4, 1.3);
        e.recoil = 1;
      }
      e.recoil = Math.max(0, (e.recoil || 0) - dt * 3);
    },
    draw(ctx, e, g) { Draw.mortar(ctx, e.x, e.y, g.theme.enemyAlt, { flash: e.flash > 0, recoil: e.recoil || 0 }); },
  },

  crawler: {
    // alien bug: skitters straight at you
    layer: 'ground', r: 11, hp: 2, score: 90, coins: 1,
    init(e) { e.spd = U.rand(90, 130); e.ang = Math.PI / 2; },
    update(e, dt, g) {
      const want = U.angle(e.x, e.y, g.player.x, g.player.y);
      if (e.y < g.player.y - 40) e.ang += U.clamp(U.angDiff(e.ang, want), -2 * dt, 2 * dt);
      e.x += Math.cos(e.ang) * e.spd * dt + Math.sin(e.t * 18) * 30 * dt; e.y += Math.sin(e.ang) * e.spd * dt;
    },
    draw(ctx, e, g) {
      const p = e.flash > 0 ? FLASH : g.theme.enemy;
      ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.ang - Math.PI / 2);
      Draw.shadow(ctx, 3, 4, 10, 8, 0.25);
      ctx.strokeStyle = p.dark; ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) for (const s of [-1, 1]) {
        const w = Math.sin(e.t * 20 + i * 2 + (s > 0 ? 1 : 0)) * 3;
        ctx.beginPath(); ctx.moveTo(s * 4, -4 + i * 5); ctx.lineTo(s * 12, -6 + i * 6 + w); ctx.stroke();
      }
      ctx.fillStyle = p.dark; ctx.beginPath(); ctx.ellipse(0, 2, 7, 10, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = p.body; ctx.beginPath(); ctx.ellipse(0, 1, 5.5, 8, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = p.glass; ctx.beginPath(); ctx.arc(-2.5, 8, 1.6, 0, TAU); ctx.arc(2.5, 8, 1.6, 0, TAU); ctx.fill();
      ctx.restore();
    },
  },
  sporePod: {
    // pulsing pod that puffs slowing spores
    layer: 'ground', r: 14, hp: 5, score: 180, coins: 2,
    init(e) { e.fireT = U.rand(1, 2.5); },
    update(e, dt, g) {
      e.fireT -= dt;
      if (e.fireT <= 0 && e.y > 10 && e.y < H - 120) {
        e.fireT = g.diff.fire(2.8);
        for (let i = 0; i < 6; i++) g.enemyShot(e.x, e.y, i / 6 * TAU + e.t, 90, { kind: 'spit', r: 5, color: '#c27bff', slow: 1.2, life: 4 });
        e.puff = 1;
      }
      e.puff = Math.max(0, (e.puff || 0) - dt * 2);
    },
    draw(ctx, e, g) {
      const p = e.flash > 0 ? FLASH : g.theme.enemyAlt;
      const s = 1 + Math.sin(e.t * 4) * 0.06 + e.puff * 0.25;
      ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(e.x + 3, e.y + 5, 15, 10, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = p.dark; ctx.beginPath(); ctx.arc(e.x, e.y, 15 * s, 0, TAU); ctx.fill();
      ctx.fillStyle = p.body; ctx.beginPath(); ctx.arc(e.x, e.y, 12 * s, 0, TAU); ctx.fill();
      ctx.fillStyle = p.light;
      for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + e.t * 0.5; ctx.beginPath(); ctx.arc(e.x + Math.cos(a) * 7 * s, e.y + Math.sin(a) * 7 * s, 2.5, 0, TAU); ctx.fill(); }
      ctx.fillStyle = e.flash > 0 ? '#fff' : `rgba(220,160,255,${0.6 + 0.4 * Math.sin(e.t * 5)})`; ctx.beginPath(); ctx.arc(e.x, e.y, 4 * s, 0, TAU); ctx.fill();
    },
  },
  asteroid: {
    // drifting space rock: shoot it or steer round it
    layer: 'air', r: 20, hp: 8, score: 120, coins: 1,
    init(e) { e.r = e.r || U.rand(14, 28); e.hp = e.r / 2.5; e.vx = U.rand(-40, 40); e.vy = U.rand(70, 130); e.rot = 0; e.vr = U.rand(-2, 2); e.seed = Math.random() * 1e6; },
    update(e, dt) { e.x += e.vx * dt; e.y += e.vy * dt; e.rot += e.vr * dt; },
    draw(ctx, e) {
      const rng = U.rng(e.seed | 0);
      ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.rot);
      ctx.fillStyle = e.flash > 0 ? '#fff' : '#5a5560';
      ctx.beginPath();
      for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, rr = e.r * (0.75 + rng() * 0.3); i ? ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = e.flash > 0 ? '#fff' : '#79737f'; ctx.beginPath(); ctx.arc(-e.r * 0.25, -e.r * 0.25, e.r * 0.45, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc((rng() - 0.5) * e.r, (rng() - 0.5) * e.r, e.r * (0.12 + rng() * 0.12), 0, TAU); ctx.fill(); }
      ctx.restore();
    },
  },

  // ---------------- OBSTACLES (block the tank) ----------------
  rock: {
    layer: 'ground', r: 22, hp: 12, score: 20, coins: 1, obstacle: true, untargetable: true,
    init(e) { e.r = e.r || U.rand(18, 28); e.seed = Math.random() * 1e6; },
    update() {},
    draw(ctx, e, g) {
      const rng = U.rng(e.seed | 0);
      Paint.rock(ctx, e.x, e.y, e.r, e.flash > 0 ? '#ffffff' : (g.theme.rock || '#8c8577'), rng);
      if (e.hp < e.maxHp * 0.5) { ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(e.x - e.r * 0.4, e.y - e.r * 0.3); ctx.lineTo(e.x, e.y); ctx.lineTo(e.x + e.r * 0.2, e.y + e.r * 0.4); ctx.stroke(); }
    },
  },
  crate: {
    layer: 'ground', r: 14, hp: 3, score: 40, coins: 2, obstacle: true, untargetable: true, dropChance: 0.35,
    init() {},
    update() {},
    draw(ctx, e) {
      const f = e.flash > 0;
      ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(e.x - 12, e.y - 9, 26, 24);
      ctx.fillStyle = f ? '#fff' : '#9b6a35'; ctx.fillRect(e.x - 14, e.y - 14, 28, 28);
      ctx.strokeStyle = f ? '#fff' : '#5e3d1a'; ctx.lineWidth = 3;
      ctx.strokeRect(e.x - 12, e.y - 12, 24, 24);
      ctx.beginPath(); ctx.moveTo(e.x - 12, e.y - 12); ctx.lineTo(e.x + 12, e.y + 12); ctx.stroke();
      ctx.fillStyle = f ? '#fff' : '#c8914f'; ctx.fillRect(e.x - 12, e.y - 13, 24, 3);
    },
  },
};

function makeEnemy(type, x, y, opts = {}) {
  const T = ETYPES[type];
  const e = Object.assign({
    type, x, y, vx: 0, vy: 0, t: 0, flash: 0, dead: false,
    r: T.r, layer: T.layer, score: T.score, coins: T.coins,
    obstacle: !!T.obstacle, untargetable: !!T.untargetable, crushable: !!T.crushable,
  }, opts);
  T.init(e);
  e.hp = (opts.hp || T.hp) * (T.obstacle ? 1 : (opts.hpMul || 1));
  e.maxHp = e.hp;
  return e;
}
