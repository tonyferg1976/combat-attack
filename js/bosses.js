// Boss framework + boss definitions
'use strict';

class Boss {
  constructor(g, id, isMain) {
    this.g = g; this.id = id; this.def = BOSSES[id]; this.isMain = isMain;
    this.name = this.def.name;
    this.x = W / 2; this.y = -160; this.t = 0; this.homeY = this.def.homeY || 150;
    this.state = 'enter'; this.parts = []; this.beams = []; this.dieT = 0;
    this.hpMul = g.diff.bossHp;
    this.def.create(this, g);
    this.totalMax = this.vitalParts().reduce((s, p) => s + p.maxHp, 0);
  }
  part(name, ox, oy, r, hp, opts = {}) {
    const p = Object.assign({
      type: 'part', name, ox, oy, x: this.x + ox, y: this.y + oy, r, hp: hp * this.hpMul, maxHp: hp * this.hpMul,
      part: true, bossRef: this, layer: 'boss', flash: 0, t: 0, dead: false, score: opts.score || 500, coins: opts.coins || 5,
      vital: true, invuln: true, armor: 1,
    }, opts);
    this.parts.push(p); this.g.enemies.push(p);
    return p;
  }
  vitalParts() { return this.parts.filter((p) => p.vital); }
  get hpFrac() {
    const v = this.vitalParts();
    return v.reduce((s, p) => s + Math.max(0, p.hp), 0) / this.totalMax;
  }
  alive(name) { const p = this.parts.find((q) => q.name === name); return p && !p.dead; }
  get(name) { return this.parts.find((q) => q.name === name); }

  update(dt) {
    const g = this.g;
    this.t += dt;
    for (const p of this.parts) { p.x = this.x + p.ox; p.y = this.y + p.oy; p.flash = Math.max(0, p.flash - dt); }
    // beams
    for (let i = this.beams.length - 1; i >= 0; i--) {
      const bm = this.beams[i];
      bm.t += dt;
      if (bm.follow) bm.follow(bm, dt);
      if (bm.t > bm.warn && bm.t < bm.warn + bm.dur) {
        const pl = g.player;
        if (!pl.dead) {
          const ex = bm.x + Math.cos(bm.a) * (bm.len || 1200), ey = bm.y + Math.sin(bm.a) * (bm.len || 1200);
          if (segDist(pl.x, pl.y, bm.x, bm.y, ex, ey) < bm.w / 2 + pl.r * 0.6) { if (bm.slow) pl.slowT = Math.max(pl.slowT || 0, bm.slow); if (!(pl.g.params.get('god') === '1')) pl.hurt(bm.dmg || 2); }
        }
        if (Math.random() < 0.5) { const d = U.rand(20, Math.min(600, bm.len || 600)); FX.spark(bm.x + Math.cos(bm.a) * d, bm.y + Math.sin(bm.a) * d, bm.color || '#ff6040', 1, 100); }
      }
      if (bm.t > bm.warn + bm.dur) this.beams.splice(i, 1);
    }
    if (this.state === 'enter') {
      const done = this.def.enter ? this.def.enter(this, dt, g) : this.defaultEnter(dt);
      if (done) { this.state = 'fight'; for (const p of this.parts) p.invuln = false; this.t = 0; }
    } else if (this.state === 'fight') {
      this.def.update(this, dt, g);
      if (this.vitalParts().every((p) => p.dead)) this.startDeath();
    } else if (this.state === 'dying') {
      this.dieT += dt;
      this.y += 10 * dt;
      if (Math.random() < 0.35) {
        FX.explosion(this.x + U.rand(-this.def.w / 2, this.def.w / 2), this.y + U.rand(-this.def.h / 2, this.def.h / 2), U.rand(0.8, 1.6) * (this.def.dieTime ? 1.5 : 1));
        Sound.play('explode'); FX.addShake(4);
      }
      if (this.dieT > (this.def.dieTime || 2.4)) {
        FX.explosion(this.x, this.y, 5); FX.doFlash(1, '#fff'); FX.addShake(18);
        for (let i = 0; i < 8; i++) FX.explosion(this.x + U.rand(-80, 80), this.y + U.rand(-60, 60), 1.5);
        Sound.play('bigExplode');
        this.state = 'done';
        g.onBossDefeated(this);
      }
    }
  }
  defaultEnter(dt) {
    const ty = this.def.homeY || 150;
    this.y = U.approach(this.y, ty, 90 * dt);
    return this.y >= ty;
  }
  startDeath() {
    const g = this.g;
    this.state = 'dying'; this.dieT = 0; this.beams.length = 0;
    for (const p of this.parts) { if (!p.dead) { p.dead = true; } }
    g.clearEnemyBullets(0, 0, 99999);
    Sound.play('bossDie');
    g.score += this.isMain ? 10000 : 4000;
    FX.text(this.x, this.y, `+${this.isMain ? '10,000' : '4,000'}`, '#ffd23f', 22, 2);
    // shower of coins
    const n = this.isMain ? 40 : 20;
    for (let i = 0; i < n; i++) g.spawnCoin(this.x + U.rand(-70, 70), this.y + U.rand(-50, 50), i % 8 === 0 ? 10 : 1);
    g.spawnPickup(this.x, this.y, this.isMain ? '1' : 'P');
  }
  draw(ctx) {
    if (this.state === 'done') return;
    // beam warnings below boss
    for (const bm of this.beams) {
      const ex = bm.x + Math.cos(bm.a) * (bm.len || 1200), ey = bm.y + Math.sin(bm.a) * (bm.len || 1200);
      if (bm.t < bm.warn) {
        ctx.strokeStyle = `rgba(255,60,60,${0.25 + 0.35 * Math.abs(Math.sin(bm.t * 20))})`; ctx.lineWidth = 2;
        ctx.setLineDash([10, 8]); ctx.beginPath(); ctx.moveTo(bm.x, bm.y); ctx.lineTo(ex, ey); ctx.stroke(); ctx.setLineDash([]);
      } else {
        const k = Math.min(1, (bm.t - bm.warn) / 0.08) * Math.min(1, (bm.warn + bm.dur - bm.t) / 0.15);
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = U.rgba(bm.color || '#ff5030', 0.35 * k); ctx.lineWidth = bm.w * 1.8;
        ctx.beginPath(); ctx.moveTo(bm.x, bm.y); ctx.lineTo(ex, ey); ctx.stroke();
        ctx.strokeStyle = U.rgba(bm.color || '#ff5030', 0.8 * k); ctx.lineWidth = bm.w;
        ctx.beginPath(); ctx.moveTo(bm.x, bm.y); ctx.lineTo(ex, ey); ctx.stroke();
        ctx.strokeStyle = `rgba(255,255,230,${k})`; ctx.lineWidth = bm.w * 0.35;
        ctx.beginPath(); ctx.moveTo(bm.x, bm.y); ctx.lineTo(ex, ey); ctx.stroke();
        ctx.globalCompositeOperation = 'source-over';
      }
    }
    const shake = this.state === 'dying' ? U.rand(-3, 3) : 0;
    ctx.save(); ctx.translate(shake, 0);
    this.def.draw(ctx, this, this.g);
    ctx.restore();
  }
  // ---- attack helpers ----
  fan(x, y, a, n, spread, spd, opts) {
    for (let i = 0; i < n; i++) this.g.enemyShot(x, y, a + (n === 1 ? 0 : (i / (n - 1) - 0.5) * spread), spd, opts);
  }
  ring(x, y, n, spd, off = 0, opts) {
    for (let i = 0; i < n; i++) this.g.enemyShot(x, y, off + i / n * TAU, spd, opts);
  }
  aimAt(x, y) { return U.angle(x, y, this.g.player.x, this.g.player.y); }
  beam(x, y, a, opts = {}) { const b = Object.assign({ x, y, a, w: 18, warn: 0.9, dur: 1.0, t: 0 }, opts); this.beams.push(b); Sound.play('warning'); return b; }
}

function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const t = U.clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy), 0, 1);
  return Math.hypot(px - (ax + dx * t), py - (ay + dy * t));
}

// A simple per-boss timeline helper: runs attack functions on cycling timers.
function every(b, key, interval, fn) {
  b.timers = b.timers || {};
  b.timers[key] = (b.timers[key] ?? interval * 0.5) - b.dt;
  if (b.timers[key] <= 0) { b.timers[key] += interval; fn(); }
}

const BOSSES = {
  // ======================= LEVEL 1 =======================
  convoy: {
    name: 'ARMOURED CONVOY', w: 220, h: 120, homeY: 160, ground: true,
    create(b) {
      b.part('apc', 0, 0, 30, 75, { score: 2000, coins: 10 });
      b.part('escortL', -78, 26, 18, 26, { score: 600, coins: 4 });
      b.part('escortR', 78, 26, 18, 26, { score: 600, coins: 4 });
      b.turret = Math.PI / 2; b.tread = 0; b.dir = 1;
    },
    update(b, dt, g) {
      b.dt = dt; b.tread += dt * 20;
      const rage = !b.alive('escortL') && !b.alive('escortR');
      // weave across the road
      b.x += b.dir * (rage ? 80 : 50) * dt;
      if (b.x > W - 130) b.dir = -1; if (b.x < 130) b.dir = 1;
      b.y = 160 + Math.sin(b.t * 0.8) * 30;
      b.turret += U.clamp(U.angDiff(b.turret, b.aimAt(b.x, b.y)), -2.5 * dt, 2.5 * dt);
      const apc = b.get('apc');
      every(b, 'main', rage ? 1.6 : 2.4, () => {
        b.fan(b.x, b.y + 20, b.turret, rage ? 7 : 5, rage ? 1.1 : 0.8, 190, { kind: 'eshell', r: 5 });
        Sound.play('cannon'); b.recoil = 6;
      });
      every(b, 'triple', 1.1, () => { b.burst = 3; b.burstT = 0; });
      if (b.burst > 0 && !apc.dead) {
        b.burstT -= dt;
        if (b.burstT <= 0) { b.burstT = 0.11; b.burst--; g.enemyShot(b.x, b.y + 20, b.aimAt(b.x, b.y), 250); }
      }
      for (const side of ['escortL', 'escortR']) {
        const e = b.get(side);
        if (e.dead) continue;
        e.aim = U.angle(e.x, e.y, g.player.x, g.player.y);
        every(b, side, 1.4, () => g.enemyShot(e.x, e.y + 10, e.aim, 220));
      }
      if (rage) {
        every(b, 'mines', 2.2, () => { g.enemyShot(b.x + U.rand(-40, 40), b.y + 40, Math.PI / 2, 90, { kind: 'mine', r: 8, life: 9, dmg: 2 }); });
        every(b, 'troops', 4, () => { for (let i = 0; i < 3; i++) g.addEnemy(makeEnemy('soldier', b.x + U.rand(-50, 50), b.y + 40)); });
      }
      b.recoil = Math.max(0, (b.recoil || 0) - dt * 30);
    },
    draw(ctx, b, g) {
      const c = g.theme.boss;
      for (const side of ['escortL', 'escortR']) {
        const e = b.get(side);
        if (e.dead) { // wreck
          ctx.fillStyle = '#2a2a2a'; Draw.rrect(ctx, e.x - 12, e.y - 20, 24, 40, 3); ctx.fill();
          if (Math.random() < 0.2) FX.smoke(e.x, e.y, 1);
          continue;
        }
        Draw.truck(ctx, e.x, e.y, c, { flash: e.flash > 0, scale: 1.3 });
        Draw.turret(ctx, e.x, e.y - 6, e.aim || Math.PI / 2, g.theme.enemy, { scale: 0.6, flash: e.flash > 0 });
      }
      const a = b.get('apc');
      const f = a.flash > 0;
      Draw.tank(ctx, b.x, b.y, Math.PI, b.turret, c, { scale: 2.1, flash: f, tread: b.tread, recoil: b.recoil });
      // armour plates
      ctx.fillStyle = f ? '#fff' : c.accent;
      ctx.fillRect(b.x - 24, b.y - 44, 6, 10); ctx.fillRect(b.x + 18, b.y - 44, 6, 10);
    },
  },

  gunship: {
    name: 'TWIN-ROTOR GUNSHIP', w: 200, h: 220, homeY: 170,
    create(b) {
      b.part('hull', 0, 0, 34, 75, { score: 2500, coins: 12 });
      b.part('podL', -58, 8, 16, 22, { score: 600, coins: 4 });
      b.part('podR', 58, 8, 16, 22, { score: 600, coins: 4 });
      b.rotor = 0; b.gunA = Math.PI / 2; b.mode = 0;
    },
    update(b, dt, g) {
      b.dt = dt; b.rotor += dt * 22;
      const hp = b.hpFrac;
      b.tx = b.tx ?? W / 2;
      every(b, 'move', 3, () => { b.tx = U.rand(110, W - 110); });
      b.x = U.lerp(b.x, b.tx, dt * 1.2);
      b.y = 170 + Math.sin(b.t * 1.3) * 25;
      // chin gun sweep
      b.gunA = Math.PI / 2 + Math.sin(b.t * 2.2) * 0.9;
      every(b, 'chin', hp < 0.5 ? 0.09 : 0.13, () => { g.enemyShot(b.x, b.y + 60, b.gunA, 240, { r: 3.5 }); });
      for (const side of ['podL', 'podR']) {
        const p = b.get(side);
        if (p.dead) continue;
        every(b, side, 2.6, () => {
          for (let i = 0; i < 2; i++) g.enemyShot(p.x, p.y + 10, Math.PI / 2 + (side === 'podL' ? -0.3 : 0.3), 130, { kind: 'emissile', r: 5, homing: 1.4, speed: 210, life: 4, dmg: 1.5 });
          Sound.play('missile');
        });
      }
      if (hp < 0.5) every(b, 'ring', 2.4, () => { b.ring(b.x, b.y, 16, 150, b.t); Sound.play('enemyShot'); });
      if (!b.alive('podL') && !b.alive('podR')) every(b, 'drones', 3.5, () => { for (const s of [-1, 1]) g.addEnemy(makeEnemy('drone', b.x + s * 60, b.y + 20)); });
    },
    draw(ctx, b, g) {
      const c = g.theme.boss, h = b.get('hull'), f = h.flash > 0, p = f ? FLASH : c;
      ctx.save(); ctx.translate(b.x, b.y);
      Draw.shadow(ctx, 40, 70, 70, 34, 0.2);
      // tail & body
      ctx.fillStyle = p.dark; Draw.rrect(ctx, -28, -95, 56, 190, 26); ctx.fill();
      ctx.fillStyle = p.body; Draw.rrect(ctx, -24, -92, 48, 184, 22); ctx.fill();
      ctx.fillStyle = p.light; Draw.rrect(ctx, -12, -84, 10, 150, 5); ctx.fill();
      // side stub wings
      ctx.fillStyle = p.dark; ctx.fillRect(-64, 0, 128, 14);
      // cockpit (front = down)
      ctx.fillStyle = f ? '#fff' : c.glass; ctx.beginPath(); ctx.ellipse(0, 70, 16, 14, 0, 0, Math.PI); ctx.fill();
      // chin gun
      ctx.save(); ctx.translate(0, 60); ctx.rotate(b.gunA - Math.PI / 2);
      ctx.fillStyle = '#222'; ctx.fillRect(-3, 0, 6, 22); ctx.restore();
      ctx.fillStyle = p.accent; ctx.beginPath(); ctx.arc(0, 60, 7, 0, TAU); ctx.fill();
      ctx.restore();
      // pods
      for (const side of ['podL', 'podR']) {
        const pd = b.get(side);
        const pp = pd.flash > 0 ? FLASH : c;
        if (pd.dead) { ctx.fillStyle = '#222'; ctx.fillRect(pd.x - 8, pd.y - 10, 16, 20); if (Math.random() < 0.3) FX.smoke(pd.x, pd.y, 1); continue; }
        ctx.fillStyle = pp.dark; Draw.rrect(ctx, pd.x - 13, pd.y - 20, 26, 40, 8); ctx.fill();
        ctx.fillStyle = pp.accent; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(pd.x - 6 + i * 6, pd.y + 14, 3, 0, TAU); ctx.fill(); }
      }
      // rotors (front & back)
      for (const ry of [-70, 62]) {
        ctx.strokeStyle = 'rgba(25,25,25,0.5)'; ctx.lineWidth = 5;
        for (let i = 0; i < 3; i++) {
          const a = b.rotor * (ry < 0 ? 1 : -1) + i * TAU / 3;
          ctx.beginPath(); ctx.moveTo(b.x, b.y + ry); ctx.lineTo(b.x + Math.cos(a) * 70, b.y + ry + Math.sin(a) * 70); ctx.stroke();
        }
        ctx.fillStyle = 'rgba(0,0,0,0.07)'; ctx.beginPath(); ctx.arc(b.x, b.y + ry, 70, 0, TAU); ctx.fill();
        ctx.fillStyle = '#333'; ctx.beginPath(); ctx.arc(b.x, b.y + ry, 6, 0, TAU); ctx.fill();
      }
    },
  },

  ironclad: {
    name: 'IRONCLAD', w: 230, h: 240, homeY: 185, ground: true,
    create(b) {
      b.part('core', 0, 10, 36, 220, { score: 5000, coins: 20, armor: 0.4 });
      b.part('t1', -78, -70, 18, 32, { score: 800, coins: 4, vital: false });
      b.part('t2', 78, -70, 18, 32, { score: 800, coins: 4, vital: false });
      b.part('t3', -78, 70, 18, 32, { score: 800, coins: 4, vital: false });
      b.part('t4', 78, 70, 18, 32, { score: 800, coins: 4, vital: false });
      b.cannon = Math.PI / 2; b.tread = 0; b.tx = W / 2;
    },
    update(b, dt, g) {
      b.dt = dt; b.tread += dt * 12;
      const core = b.get('core');
      const turretsLeft = ['t1', 't2', 't3', 't4'].filter((n) => b.alive(n)).length;
      core.armor = turretsLeft > 0 ? 0.4 : 1;
      const hp = core.hp / core.maxHp;
      const phase = hp < 0.3 ? 3 : (turretsLeft === 0 || hp < 0.65) ? 2 : 1;
      if (phase !== b.phase) { b.phase = phase; if (phase > 1) { g.banner(phase === 2 ? 'IRONCLAD ENRAGED!' : 'CRITICAL DAMAGE!', '#ff5a3c', 1.2); Sound.play('warning'); } }
      every(b, 'move', 2.8, () => { b.tx = U.rand(130, W - 130); });
      b.x = U.approach(b.x, b.tx, (phase === 3 ? 70 : 40) * dt);
      b.y = 185 + Math.sin(b.t * 0.6) * 18;
      // turrets
      for (const n of ['t1', 't2', 't3', 't4']) {
        const t = b.get(n);
        if (t.dead) continue;
        t.aim = U.angle(t.x, t.y, g.player.x, g.player.y);
        every(b, n, 1.6 + (n === 't2' || n === 't3' ? 0.5 : 0), () => {
          if (n === 't1' || n === 't4') g.enemyShot(t.x, t.y, t.aim, 230);
          else b.fan(t.x, t.y, t.aim, 3, 0.4, 200);
        });
      }
      // main cannon
      if (!b.beamOn) b.cannon += U.clamp(U.angDiff(b.cannon, b.aimAt(b.x, b.y + 10)), -1.4 * dt, 1.4 * dt);
      every(b, 'cannon', phase === 1 ? 2.6 : 2.0, () => {
        if (b.beamOn) return;
        g.enemyShot(b.x + Math.cos(b.cannon) * 60, b.y + 10 + Math.sin(b.cannon) * 60, b.cannon, 170, { kind: 'eshell', r: 10, dmg: 2.5 });
        if (phase >= 2) b.fan(b.x, b.y + 10, b.cannon, 5, 0.9, 160);
        Sound.play('cannon'); FX.addShake(3); b.recoil = 10;
      });
      if (phase >= 2) {
        every(b, 'beam', phase === 3 ? 5.5 : 7, () => {
          b.beamOn = true;
          const start = b.aimAt(b.x, b.y) - 0.6 * (Math.random() < 0.5 ? 1 : -1);
          const bm = b.beam(b.x, b.y + 10, start, { w: 22, warn: 0.9, dur: 1.6, color: '#ff4020' });
          const dir = start < b.aimAt(b.x, b.y) ? 1 : -1;
          bm.follow = (beam, d) => { beam.x = b.x + Math.cos(beam.a) * 60; beam.y = b.y + 10 + Math.sin(beam.a) * 60; if (beam.t > beam.warn) beam.a += dir * 0.75 * d; b.cannon = beam.a; if (beam.t > beam.warn + beam.dur - 0.05) b.beamOn = false; };
        });
        every(b, 'mines', 3, () => { for (const s of [-1, 1]) g.enemyShot(b.x + s * 95, b.y + 100, Math.PI / 2 + s * 0.2, 80, { kind: 'mine', r: 8, life: 10, dmg: 2 }); });
      }
      if (phase === 3) {
        every(b, 'ring', 2.2, () => { b.ring(b.x, b.y + 10, 20, 140, b.t * 0.7); });
        every(b, 'tanks', 6, () => { for (const s of [-1, 1]) g.addEnemy(makeEnemy('tank', U.clamp(b.x + s * 140, 30, W - 30), b.y + 40, { drive: 40, hpMul: g.diff.hp })); });
      }
      b.recoil = Math.max(0, (b.recoil || 0) - dt * 30);
    },
    draw(ctx, b, g) {
      const c = g.theme.boss, core = b.get('core');
      const f = core.flash > 0, p = f ? FLASH : c;
      ctx.save(); ctx.translate(b.x, b.y);
      Draw.shadow(ctx, 8, 14, 125, 130, 0.35);
      // treads
      for (const s of [-1, 1]) {
        ctx.fillStyle = p.tread || '#1a1b1e'; Draw.rrect(ctx, s * 105 - 18, -120, 36, 240, 8); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 3;
        for (let y = -116 + (b.tread % 12); y < 118; y += 12) { ctx.beginPath(); ctx.moveTo(s * 105 - 16, y); ctx.lineTo(s * 105 + 16, y); ctx.stroke(); }
      }
      // hull
      ctx.fillStyle = p.dark; Draw.rrect(ctx, -92, -112, 184, 224, 14); ctx.fill();
      ctx.fillStyle = p.body; Draw.rrect(ctx, -86, -106, 172, 212, 12); ctx.fill();
      // deck plating
      ctx.strokeStyle = U.rgba(p.dark, 0.7); ctx.lineWidth = 2;
      for (let y = -80; y <= 80; y += 40) { ctx.beginPath(); ctx.moveTo(-80, y); ctx.lineTo(80, y); ctx.stroke(); }
      ctx.fillStyle = p.light; ctx.fillRect(-80, -104, 160, 6);
      ctx.fillStyle = p.accent;
      for (const [x, y] of [[-40, -95], [40, -95], [-40, 95], [40, 95]]) { ctx.fillRect(x - 10, y - 3, 20, 6); }
      // hazard stripes at front
      for (let i = -80; i < 80; i += 16) { ctx.fillStyle = (i / 16) % 2 ? '#222' : (f ? '#fff' : '#f0c419'); ctx.fillRect(i, 98, 16, 8); }
      ctx.restore();
      // turrets
      for (const n of ['t1', 't2', 't3', 't4']) {
        const t = b.get(n);
        if (t.dead) { ctx.fillStyle = '#222'; Draw.oct(ctx, t.x, t.y, 15); ctx.fill(); if (Math.random() < 0.15) FX.smoke(t.x, t.y, 1); continue; }
        Draw.turret(ctx, t.x, t.y, t.aim || Math.PI / 2, g.theme.enemy, { flash: t.flash > 0, twin: n === 't2' || n === 't3' });
      }
      // main cannon & core dome
      ctx.save(); ctx.translate(b.x, b.y + 10); ctx.rotate(b.cannon - Math.PI / 2);
      ctx.fillStyle = '#1d1d1f'; ctx.fillRect(-9, 10 - (b.recoil || 0), 18, 74);
      ctx.fillStyle = p.light; ctx.fillRect(-4, 14 - (b.recoil || 0), 4, 64);
      ctx.fillStyle = '#111'; ctx.fillRect(-11, 80 - (b.recoil || 0), 22, 10);
      ctx.restore();
      ctx.fillStyle = p.dark; ctx.beginPath(); ctx.arc(b.x, b.y + 10, 40, 0, TAU); ctx.fill();
      ctx.fillStyle = p.body; ctx.beginPath(); ctx.arc(b.x, b.y + 10, 34, 0, TAU); ctx.fill();
      const glow = core.armor < 1 ? '#7a7f88' : `hsl(${10 + Math.sin(b.t * 8) * 10},90%,55%)`;
      ctx.fillStyle = f ? '#fff' : glow; ctx.beginPath(); ctx.arc(b.x, b.y + 10, 14, 0, TAU); ctx.fill();
      if (core.armor < 1) { ctx.strokeStyle = '#cfd3da'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(b.x, b.y + 10, 20, 0, TAU); ctx.stroke(); }
      if (core.hp < core.maxHp * 0.5 && Math.random() < 0.3) FX.smoke(b.x + U.rand(-60, 60), b.y + U.rand(-60, 60), 1, '#333');
    },
  },
};
