// The player's vehicle: a tank on the ground or a fighter plane in the air
'use strict';

const PAINTS = {
  tank: {
    default: { name: 'Steel Blue', price: 0,    body: '#3f78c9', dark: '#23467a', light: '#7fb0f0', accent: '#ffcc33', tread: '#1a1f29' },
    desert:  { name: 'Desert Camo', price: 200, body: '#c9a76a', dark: '#8a6a3a', light: '#ead1a0', accent: '#6b4f2a', tread: '#2a2116' },
    jungle:  { name: 'Jungle Camo', price: 200, body: '#4d6b35', dark: '#2c3f1e', light: '#7fa05a', accent: '#c2b280', tread: '#1a2112' },
    chrome:  { name: 'Chrome',      price: 500, body: '#b9c2cc', dark: '#6c7682', light: '#ffffff', accent: '#3ae0ff', tread: '#22262b' },
    neon:    { name: 'Neon Rider',  price: 800, body: '#1d1d2e', dark: '#0d0d18', light: '#ff3cf0', accent: '#3affd2', tread: '#08080f' },
    gold:    { name: 'Solid Gold',  price: 1500, body: '#e8b923', dark: '#9c7410', light: '#fff1a8', accent: '#c0392b', tread: '#3a2d08' },
  },
  plane: {
    default: { name: 'Sky Ace',     price: 0,    body: '#e9eef5', dark: '#5d7fa8', light: '#ffffff', accent: '#e8412c', glass: '#4fd2ff' },
    arctic:  { name: 'Arctic Fox',  price: 200, body: '#ffffff', dark: '#9fb6c8', light: '#ffffff', accent: '#2d8cff', glass: '#9be7ff' },
    stealth: { name: 'Stealth',     price: 300, body: '#3a3f47', dark: '#1e2126', light: '#5c636e', accent: '#ff3b3b', glass: '#ffb02d' },
    racer:   { name: 'Racer Red',   price: 300, body: '#e8412c', dark: '#8f1d10', light: '#ff8f7d', accent: '#ffffff', glass: '#ffe066' },
    neon:    { name: 'Neon Ghost',  price: 800, body: '#1d1d2e', dark: '#0d0d18', light: '#3affd2', accent: '#ff3cf0', glass: '#3affd2' },
    gold:    { name: 'Solid Gold',  price: 1500, body: '#e8b923', dark: '#9c7410', light: '#fff1a8', accent: '#c0392b', glass: '#ffffff' },
  },
};
const paintOf = (kind) => PAINTS[kind][Save.data.paint[kind]] || PAINTS[kind].default;

class Player {
  constructor(g, mode) {
    this.g = g;
    const up = Save.data.upgrades;
    this.applyUpgrades();
    this.hp = this.maxHp;
    this.lives = 3 + (up.lives || 0);
    const lo = Save.data.loadout;
    this.weapon = Save.data.weaponsOwned.includes(lo) ? lo : 'basic';
    this.wlvl = 1 + Math.min(2, up.startPower || 0);
    this.bombs = 2 + (up.bombs || 0);
    this.setMode(mode);
    this.reset();
  }
  // (re)read permanent shop upgrades — also used after a mid-level shop visit
  applyUpgrades() {
    const up = Save.data.upgrades;
    const newMax = 10 + (up.armor || 0) * 2;
    if (this.maxHp && this.hp !== undefined) this.hp += newMax - this.maxHp;
    this.maxHp = newMax;
    this.speedMul = 1 + (up.speed || 0) * 0.07;
    this.magnetBase = 60 + (up.magnet || 0) * 25;
    this.specialCdMul = 1 - (up.special || 0) * 0.12;
    this.dmgBonus = (up.damage || 0) * 0.08;
  }
  reset() {
    this.x = W / 2; this.y = H - 120;
    this.vx = 0; this.vy = 0;
    this.fireT = 0; this.missileT = 0;
    this.invuln = 2; this.shield = 0; this.rapidT = 0; this.magnetT = 0;
    this.turret = -Math.PI / 2; this.body = 0; this.tread = 0; this.bank = 0; this.recoil = 0;
    this.specialT = 0; this.rollT = 0; this.bombT = 0;
    this.transform = null; this.dead = false; this.respawnT = 0; this.hitFlash = 0;
  }
  setMode(m) {
    this.mode = m;
    this.r = m === 'tank' ? 15 : 9;
  }
  get speed() { return (this.mode === 'tank' ? 175 : 265) * this.speedMul * (this.rollT > 0 ? 1.4 : 1) * (this.slowT > 0 ? 0.55 : 1); }
  get specialMax() { return (this.mode === 'tank' ? 8 : 3.5) * this.specialCdMul; }
  get vulnerable() { return !this.dead && this.invuln <= 0 && this.rollT <= 0 && !this.transform; }
  get magnet() { return this.magnetT > 0 ? 260 : this.magnetBase; }

  startTransform(to) {
    if (this.mode === to) return;
    this.transform = { t: 0, dur: 1.8, to, swapped: false };
    Sound.play('transform');
    this.g.banner(to === 'plane' ? 'TAKE OFF!' : 'TOUCH DOWN!', '#7df9ff', 1.4);
  }

  update(dt) {
    const g = this.g;
    if (this.dead) {
      this.respawnT -= dt;
      if (this.respawnT <= 0) {
        if (this.lives < 0) { g.gameOver(); return; }
        this.dead = false; this.hp = this.maxHp; this.x = W / 2; this.y = H - 110; this.invuln = 2.5;
        this.shield = 0;
      }
      return;
    }
    this.invuln = Math.max(0, this.invuln - dt);
    this.rapidT = Math.max(0, this.rapidT - dt);
    this.magnetT = Math.max(0, this.magnetT - dt);
    this.specialT = Math.max(0, this.specialT - dt);
    this.rollT = Math.max(0, this.rollT - dt);
    this.recoil = Math.max(0, this.recoil - dt * 30);
    this.hitFlash = Math.max(0, this.hitFlash - dt);
    this.slowT = Math.max(0, (this.slowT || 0) - dt);
    this.bombT = Math.max(0, this.bombT - dt);

    // transform animation
    if (this.transform) {
      const tr = this.transform; tr.t += dt;
      if (!tr.swapped && tr.t >= tr.dur * 0.45) {
        tr.swapped = true; this.setMode(tr.to);
        FX.ring(this.x, this.y, '#7df9ff', 360, 0.5, 4); FX.doFlash(0.5, '#bff');
        FX.spark(this.x, this.y, '#7df9ff', 24, 260, 0.6, 3);
      }
      // glide toward centre-bottom
      this.x = U.lerp(this.x, W / 2, dt * 2); this.y = U.lerp(this.y, H - 150, dt * 2);
      if (tr.t >= tr.dur) { this.transform = null; this.invuln = Math.max(this.invuln, 0.8); }
      return;
    }

    // movement
    const ax = Input.axis();
    const drag = Input.consumeDrag();
    const sp = this.speed;
    let mx = ax.x * sp * dt, my = ax.y * sp * dt;
    const icy = (this.mode === 'tank' && g.theme.icy) || g.theme.drift;
    const grip = g.theme.drift ? 3.2 : 2.2;
    if (drag.x || drag.y) {
      const lim = sp * 2.4 * dt;
      const sens = 1.25 * (Save.data.settings.dragSpeed || 1);
      const dx = U.clamp(drag.x * sens, -lim, lim), dy = U.clamp(drag.y * sens, -lim, lim);
      if (icy) { mx += dx * 0.5; my += dy * 0.5; this.ivx = (this.ivx || 0) + dx * 0.5 / dt * 0.12; this.ivy = (this.ivy || 0) + dy * 0.5 / dt * 0.12; }
      else { mx += dx; my += dy; }
    }
    if (icy) {
      // ice: the tank keeps sliding and takes a moment to grip
      const k = Math.min(1, dt * grip);
      this.ivx = U.lerp(this.ivx || 0, ax.x * sp, k); this.ivy = U.lerp(this.ivy || 0, ax.y * sp, k);
      mx = mx - ax.x * sp * dt + this.ivx * dt; my = my - ax.y * sp * dt + this.ivy * dt;
      if (!g.theme.drift && Math.hypot(this.ivx, this.ivy) > 60 && Math.random() < 0.4) FX.spark(this.x + U.rand(-12, 12), this.y + 18, '#e8f6ff', 1, 40, 0.4, 2);
    } else { this.ivx = 0; this.ivy = 0; }
    const ox = this.x, oy = this.y;
    this.x = U.clamp(this.x + mx, 18, W - 18);
    const minY = this.mode === 'tank' ? H * 0.38 : H * 0.2;
    this.y = U.clamp(this.y + my, minY, H - 28);
    if (this.mode === 'tank') g.resolveObstacles(this);
    if (this.mode === 'tank' && g.theme.hazardAt) {
      // lava lakes burn, toxic pools slow and sting
      const hz = g.theme.hazardAt(this.x, this.y, g);
      if (hz) {
        if (hz.slow) this.slowT = Math.max(this.slowT || 0, hz.slow);
        if (this.vulnerable) { this.hurt(hz.dmg); if (!this.warned) { this.warned = true; FX.text(this.x, this.y - 36, hz.label, hz.color, 16, 1.2); } }
        if (Math.random() < 0.5) FX.spark(this.x + U.rand(-14, 14), this.y + U.rand(-14, 14), hz.color, 1, 80, 0.5, 2.5);
      }
    }
    if (this.mode === 'tank' && g.theme.roadClamp) {
      // causeway: water either side pushes the tank back
      const rx = g.theme.roadX(g.bg.dist + (H - this.y)), half = g.theme.roadHalf - 16;
      if (Math.abs(this.x - rx) > half) {
        this.x = rx + Math.sign(this.x - rx) * half; this.ivx = 0;
        if (Math.random() < 0.5) FX.spark(this.x + Math.sign(this.x - rx) * 14, this.y, '#cfefff', 2, 90, 0.4, 2);
      }
    }
    this.vx = (this.x - ox) / Math.max(dt, 1e-4); this.vy = (this.y - oy) / Math.max(dt, 1e-4);

    if (this.mode === 'tank') {
      const moving = Math.abs(this.vx) + Math.abs(this.vy) > 20;
      const target = moving ? Math.atan2(this.vx, -this.vy) * 0.5 : 0;
      this.body += U.angDiff(this.body, target) * Math.min(1, dt * 8);
      this.tread += (g.scrollSpeed * 0.06 + (moving ? 10 : 0)) * dt * 6;
      // auto-aim turret
      const tgt = this.findTarget();
      let want = -Math.PI / 2;
      if (tgt) {
        // lead the target so shells land on moving units
        const tvx = tgt._lx !== undefined ? (tgt.x - tgt._lx) / dt : 0;
        const tvy = tgt._ly !== undefined ? (tgt.y - tgt._ly) / dt : 0;
        tgt._lx = tgt.x; tgt._ly = tgt.y;
        const lead = U.dist(this.x, this.y, tgt.x, tgt.y) / 620;
        want = U.angle(this.x, this.y, tgt.x + U.clamp(tvx, -300, 300) * lead, tgt.y + U.clamp(tvy, -300, 300) * lead);
      }
      this.turret += U.clamp(U.angDiff(this.turret, want), -8 * dt, 8 * dt);
      if (Math.random() < 0.3) FX.smoke(this.x + U.rand(-8, 8), this.y + 20, 1, 'rgba(120,100,70,0.6)');
    } else {
      this.bank = U.approach(this.bank, U.clamp(this.vx / 300, -1, 1), dt * 5);
      if (this.rollT > 0) this.bank = Math.sin((1 - this.rollT / 0.7) * TAU);
      // auto bombs on ground targets under the reticle
      if (this.bombT <= 0) {
        const t = this.pickBombTarget();
        if (t) { Weapons.dropBomb(g, this, t); this.bombT = Math.max(0.24, 0.4 - this.wlvl * 0.03) * (this.rapidT > 0 ? 0.7 : 1); }
      }
    }

    // fire
    this.fireT -= dt;
    const wantFire = Save.data.settings.autoFire || Input.touchMode || Input.held('fire');
    if (wantFire && this.fireT <= 0 && !g.noFire) this.fireT = Weapons.fire(g, this);

    // specials
    if (Input.pressed('special') && this.specialT <= 0) this.doSpecial();
    if (Input.pressed('bomb') && this.bombs > 0) { this.bombs--; g.smartBomb(); }
  }

  findTarget() {
    const ok = (e) => !e.dead && !e.untargetable && !e.invuln && e.y > -10 && e.y < H + 10 && e.x > -10 && e.x < W + 10;
    const score = (e) => U.dist(this.x, this.y, e.x, e.y) + (e.y < this.y ? 0 : 220) - (e.part ? 60 : 0);
    let best = null, bs = Infinity;
    for (const e of this.g.enemies) {
      if (!ok(e)) continue;
      const s = score(e);
      if (s < bs) { bs = s; best = e; }
    }
    // stick with the current target unless something is clearly more urgent
    const cur = this.target;
    if (cur && ok(cur) && this.g.enemies.includes(cur) && best !== cur && score(cur) < bs + 90) best = cur;
    this.target = best;
    return best;
  }

  // Ground target for the plane's guided bombs: something inside the drop zone ahead
  // that isn't already going to be destroyed by bombs in the air.
  pickBombTarget() {
    let best = null, bs = Infinity;
    const dmg = Weapons.bombDamage(this);
    for (const e of this.g.enemies) {
      if (e.dead || e.invuln) continue;
      const ground = e.layer === 'ground' || (e.part && e.bossRef && e.bossRef.def.ground);
      if (!ground) continue;
      const dx = Math.abs(e.x - this.x), dy = this.y - e.y;
      if (dx > 46 + e.r || dy < 40 || dy > 320) continue;
      if ((e._incoming || 0) * dmg >= e.hp) continue;
      const s = dx + Math.abs(dy - 150) * 0.3 + (e._incoming || 0) * 60 + (e.obstacle ? 120 : 0);
      if (s < bs) { bs = s; best = e; }
    }
    return best;
  }

  doSpecial() {
    const g = this.g;
    this.specialT = this.specialMax;
    if (this.mode === 'tank') {
      Sound.play('pound');
      FX.ring(this.x, this.y, '#ffe9a0', 520, 0.45, 6); FX.ring(this.x, this.y, '#ff9f1c', 380, 0.5, 3);
      FX.addShake(10);
      for (let i = 0; i < 18; i++) FX.smoke(this.x + Math.cos(i) * 30, this.y + Math.sin(i) * 30, 1, 'rgba(140,110,70,0.7)');
      const R = 150;
      for (const e of g.enemies) if (!e.dead && U.dist2(e.x, e.y, this.x, this.y) < (R + e.r) ** 2) g.damageEnemy(e, e.boss || e.part ? 6 : 10, e.x, e.y);
      g.clearEnemyBullets(this.x, this.y, R + 30);
    } else {
      Sound.play('roll');
      this.rollT = 0.7;
      FX.ring(this.x, this.y, '#bff', 200, 0.3, 2);
    }
  }

  hurt(amount) {
    if (!this.vulnerable) return false;
    if (this.g.params.get('god') === '1') { this.invuln = 0.3; return false; }
    const g = this.g;
    if (this.shield > 0) {
      this.shield--; this.invuln = 0.6; Sound.play('clang'); FX.ring(this.x, this.y, '#4f8cff', 200, 0.3, 3);
      return false;
    }
    if (this.mode === 'tank') amount *= 0.7;
    amount *= g.diff.dmgTaken;
    this.hp -= amount;
    this.invuln = 0.9; this.hitFlash = 0.15;
    const items = Save.data.items;
    if (this.hp > 0 && this.hp < this.maxHp * 0.25 && (items.repair || 0) > 0) {
      items.repair--; Save.write();
      this.hp = Math.min(this.maxHp, this.hp + this.maxHp * 0.5);
      Sound.play('heal'); FX.text(this.x, this.y - 30, 'REPAIR KIT!', '#3ddc84', 15, 1.2);
    }
    FX.addShake(6); Sound.play('playerHit'); FX.doFlash(0.25, '#f33'); Input.vibrate(45);
    FX.spark(this.x, this.y, '#ffcc66', 10, 200);
    if (this.hp <= 0) this.die();
    return true;
  }

  die() {
    const g = this.g;
    this.dead = true; this.lives--; this.respawnT = 1.8;
    FX.explosion(this.x, this.y, 2.2); FX.addShake(14); Sound.play('death'); Input.vibrate([90, 60, 160]);
    g.stats.deaths++;
    // lose a weapon level
    if (this.wlvl > 1) this.wlvl--; else this.weapon = 'basic';
    this.rapidT = 0;
    g.clearEnemyBullets(this.x, this.y, 9999);
  }

  draw(ctx) {
    if (this.dead) return;
    const blink = this.invuln > 0 && !this.transform && Math.floor(this.invuln * 16) % 2 === 0;
    if (blink) ctx.globalAlpha = 0.45;
    const flash = this.hitFlash > 0;
        if (this.transform) {
      const tr = this.transform, k = tr.t / tr.dur;
      const glow = 1 - Math.abs(k - 0.45) / 0.45;
      if (!tr.swapped) {
        const s = 1 + k * 0.4;
        if (this.mode === 'tank') Draw.tank(ctx, this.x, this.y, 0, -Math.PI / 2, paintOf('tank'), { scale: s, flash: glow > 0.6 });
        else Draw.plane(ctx, this.x, this.y, paintOf('plane'), { scale: s, flash: glow > 0.6 });
      } else {
        const s = 0.6 + Math.min(1, (k - 0.45) / 0.4) * 0.4;
        const spin = (1 - Math.min(1, (k - 0.45) / 0.5)) * TAU;
        if (this.mode === 'plane') Draw.plane(ctx, this.x, this.y, paintOf('plane'), { scale: s * 1.05, bank: Math.sin(spin), flash: glow > 0.6 });
        else Draw.tank(ctx, this.x, this.y, spin, -Math.PI / 2 + spin, paintOf('tank'), { scale: s * 1.05, flash: glow > 0.6 });
      }
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = `rgba(125,249,255,${glow * 0.5})`; ctx.beginPath(); ctx.arc(this.x, this.y, 30 + glow * 20, 0, TAU); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    } else if (this.mode === 'tank') {
      Draw.tank(ctx, this.x, this.y, this.body, this.turret, paintOf('tank'), { tread: this.tread, recoil: this.recoil, flash });
    } else {
      // bomb reticle
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.5;
      const ry = this.y - 150;
      ctx.beginPath(); ctx.arc(this.x, ry, 10, 0, TAU); ctx.moveTo(this.x - 16, ry); ctx.lineTo(this.x - 6, ry); ctx.moveTo(this.x + 6, ry); ctx.lineTo(this.x + 16, ry); ctx.stroke();
      ctx.save(); ctx.shadowColor = 'rgba(0,10,30,0.75)'; ctx.shadowBlur = 7;
      Draw.plane(ctx, this.x, this.y, paintOf('plane'), { bank: this.bank, flash, scale: this.rollT > 0 ? 1.12 : 1 });
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    if (this.slowT > 0) {
      ctx.fillStyle = `rgba(160,220,255,${0.25 + 0.1 * Math.sin(this.g.time * 10)})`;
      ctx.beginPath(); ctx.arc(this.x, this.y, this.r + 10, 0, TAU); ctx.fill();
      if (Math.random() < 0.3) FX.spark(this.x + U.rand(-14, 14), this.y + U.rand(-14, 14), '#dff4ff', 1, 30, 0.5, 1.5);
    }
    if (this.shield > 0) {
      const t = this.g.time;
      ctx.strokeStyle = `rgba(110,170,255,${0.6 + Math.sin(t * 8) * 0.2})`; ctx.lineWidth = 2.5;
      ctx.fillStyle = 'rgba(80,140,255,0.12)';
      ctx.beginPath(); ctx.arc(this.x, this.y, 30, 0, TAU); ctx.fill(); ctx.stroke();
      if (this.shield > 1) { ctx.beginPath(); ctx.arc(this.x, this.y, 34, 0, TAU); ctx.stroke(); }
    }
  }
}
