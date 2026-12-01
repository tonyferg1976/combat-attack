// Bosses for Levels 2–5
'use strict';

function scaled(ctx, x, y, s, fn) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); fn(); ctx.restore(); }
function wreck(ctx, p, r = 12) {
  ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU); ctx.fill();
  if (Math.random() < 0.2) FX.smoke(p.x, p.y, 1);
}
function hpPhase(b, name, a, c) { const p = b.get(name); const f = p.hp / p.maxHp; return f < c ? 3 : f < a ? 2 : 1; }

Object.assign(BOSSES, {
  // ======================= LEVEL 2: DESERT CANYON =======================
  raiders: {
    name: 'DUNE RAIDERS', w: 240, h: 140, homeY: 170, ground: true,
    create(b) {
      b.part('lead', 0, 0, 24, 70, { score: 2200, coins: 10 });
      for (let i = 0; i < 4; i++) b.part('r' + i, 0, 0, 13, 15, { score: 500, coins: 3, vital: false });
      b.orbit = 0; b.homeY = 170;
    },
    update(b, dt, g) {
      b.dt = dt;
      const raiders = [0, 1, 2, 3].map((i) => b.get('r' + i));
      const alive = raiders.filter((r) => !r.dead).length;
      b.orbit += dt * (1.4 + (4 - alive) * 0.35);
      raiders.forEach((r, i) => { const a = b.orbit + i * TAU / 4; r.ox = Math.cos(a) * 100; r.oy = Math.sin(a) * 55; r.rot = a + Math.PI; });
      // leader: patrol, then charge down the screen
      if (b.charge) {
        const c = b.charge; c.t += dt;
        if (c.t < 0.9) { b.x += Math.sin(c.t * 60) * 1.5; }
        else if (c.t < 1.6) { b.y = U.approach(b.y, H - 190, 520 * dt); }
        else { b.y = U.approach(b.y, b.homeY, 200 * dt); if (b.y <= b.homeY) b.charge = null; }
      } else {
        b.x = W / 2 + Math.sin(b.t * 0.7) * 120;
        b.y = b.homeY + Math.sin(b.t * 1.3) * 20;
        every(b, 'charge', 7, () => { b.charge = { t: 0 }; Sound.play('warning'); FX.text(b.x, b.y + 50, 'RAM!', '#ff5a3c', 16, 0.9); });
      }
      if (!b.charge || b.charge.t < 0.9) every(b, 'fan', alive ? 2 : 1.4, () => b.fan(b.x, b.y + 20, b.aimAt(b.x, b.y), alive ? 5 : 7, 0.9, 200));
      raiders.forEach((r, i) => { if (!r.dead) every(b, 'rs' + i, 2.2 + i * 0.15, () => g.aimShot(r, 230, { r: 3.5 })); });
      if (alive === 0) every(b, 'nades', 2.6, () => {
        const p = g.player;
        for (let k = 0; k < 3; k++) g.enemyLob(b.x, b.y, p.x + U.rand(-50, 50), p.y + U.rand(-40, 40), 1.2 + k * 0.1);
      });
      if (Math.random() < 0.5) FX.smoke(b.x + U.rand(-20, 20), b.y - 30, 1, g.theme.dust);
    },
    draw(ctx, b, g) {
      if (b.charge && b.charge.t < 0.9) {
        ctx.fillStyle = `rgba(255,60,40,${0.15 + 0.15 * Math.sin(b.t * 30)})`; ctx.fillRect(b.x - 30, b.y, 60, H);
      }
      for (let i = 0; i < 4; i++) {
        const r = b.get('r' + i);
        if (r.dead) { wreck(ctx, r, 9); continue; }
        scaled(ctx, r.x, r.y, 1.35, () => Draw.buggy(ctx, 0, 0, g.theme.enemy, { flash: r.flash > 0, rot: Math.sin(b.t * 6 + i) * 0.3 }));
      }
      const l = b.get('lead');
      scaled(ctx, b.x, b.y, 2.3, () => Draw.buggy(ctx, 0, 0, g.theme.boss, { flash: l.flash > 0, rot: b.charge ? 0 : Math.sin(b.t) * 0.2 }));
      // flag pole
      ctx.strokeStyle = '#222'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(b.x + 12, b.y - 20); ctx.lineTo(b.x + 12, b.y - 48); ctx.stroke();
      ctx.fillStyle = '#d8362b'; ctx.beginPath(); ctx.moveTo(b.x + 12, b.y - 48); ctx.lineTo(b.x + 30 + Math.sin(b.t * 8) * 3, b.y - 42); ctx.lineTo(b.x + 12, b.y - 36); ctx.fill();
    },
  },

  scorpion: {
    name: 'SCORPION WALKER', w: 220, h: 220, homeY: 190, ground: true,
    create(b) {
      b.part('body', 0, 10, 34, 95, { score: 3000, coins: 12, armor: 0.6 });
      b.part('clawL', -66, 56, 18, 26, { score: 600, coins: 3, vital: false });
      b.part('clawR', 66, 56, 18, 26, { score: 600, coins: 3, vital: false });
      b.part('tail', 0, -82, 16, 32, { score: 800, coins: 4, vital: false });
      b.tx = W / 2; b.leg = 0;
    },
    update(b, dt, g) {
      b.dt = dt;
      const body = b.get('body');
      const claws = (b.alive('clawL') ? 1 : 0) + (b.alive('clawR') ? 1 : 0);
      body.armor = claws ? 0.6 : 1;
      const hard = b.hpFrac < 0.5;
      every(b, 'move', 2.6, () => { b.tx = U.rand(120, W - 120); });
      const px = b.x;
      b.x = U.approach(b.x, b.tx, 60 * dt);
      b.leg += (Math.abs(b.x - px) / dt * 0.05 + 2) * dt;
      b.y = b.homeY + Math.sin(b.t * 1.1) * 14;
      const tail = b.get('tail');
      tail.ox = Math.sin(b.t * 1.8) * 14; tail.oy = -82 + Math.cos(b.t * 2.2) * 6;
      for (const n of ['clawL', 'clawR']) {
        const c = b.get(n);
        c.oy = 56 + Math.max(0, Math.sin(b.t * 3 + (n === 'clawL' ? 0 : 1.5))) * 12;
        if (!c.dead) every(b, n, hard ? 1.5 : 2.1, () => b.fan(c.x, c.y + 10, b.aimAt(c.x, c.y), 3, 0.35, 220));
      }
      if (!tail.dead) every(b, 'sting', hard ? 4 : 5.2, () => {
        const a = b.aimAt(tail.x, tail.y);
        b.beam(tail.x, tail.y, a, { w: 14, warn: 0.8, dur: 0.7, color: '#ff40ff' });
      });
      else every(b, 'ring', 2.4, () => b.ring(body.x, body.y, 16, 150, b.t));
      every(b, 'spit', hard ? 2.2 : 3, () => b.fan(body.x, body.y + 24, b.aimAt(body.x, body.y), 7, 1.1, 170, { kind: 'spit', r: 5 }));
    },
    draw(ctx, b, g) {
      const c = g.theme.boss, body = b.get('body'), f = body.flash > 0, p = f ? FLASH : c;
      // legs
      ctx.strokeStyle = p.dark; ctx.lineWidth = 6; ctx.lineCap = 'round';
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
        const by = b.y - 10 + i * 16, ph = Math.sin(b.leg * 4 + i * 1.3 + (s > 0 ? 1 : 0)) * 8;
        ctx.beginPath(); ctx.moveTo(b.x + s * 22, by); ctx.lineTo(b.x + s * 56, by - 10 + ph); ctx.lineTo(b.x + s * 74, by + 14 + ph); ctx.stroke();
      }
      Draw.shadow(ctx, b.x + 10, b.y + 22, 60, 50, 0.25);
      // tail segments arcing up to the stinger
      const tail = b.get('tail');
      for (let i = 0; i < 6; i++) {
        const k = i / 6;
        const x = U.lerp(b.x, tail.x, k), y = U.lerp(b.y - 20, tail.y, k) - Math.sin(k * Math.PI) * 14;
        ctx.fillStyle = p.dark; ctx.beginPath(); ctx.arc(x, y, 13 - i, 0, TAU); ctx.fill();
        ctx.fillStyle = p.body; ctx.beginPath(); ctx.arc(x, y - 1, 10 - i, 0, TAU); ctx.fill();
      }
      if (tail.dead) wreck(ctx, tail, 10);
      else {
        const tf = tail.flash > 0;
        ctx.fillStyle = tf ? '#fff' : p.dark; ctx.beginPath(); ctx.arc(tail.x, tail.y, 15, 0, TAU); ctx.fill();
        ctx.fillStyle = tf ? '#fff' : `hsl(300,90%,${55 + Math.sin(b.t * 10) * 15}%)`; ctx.beginPath(); ctx.moveTo(tail.x, tail.y + 22); ctx.lineTo(tail.x - 7, tail.y + 4); ctx.lineTo(tail.x + 7, tail.y + 4); ctx.fill();
      }
      // body plates
      ctx.fillStyle = p.dark; ctx.beginPath(); ctx.ellipse(b.x, b.y + 10, 40, 52, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = p.body; ctx.beginPath(); ctx.ellipse(b.x, b.y + 8, 34, 46, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = U.rgba(p.dark, 0.8); ctx.lineWidth = 3;
      for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.ellipse(b.x, b.y + 8 + i * 15, 30 - Math.abs(i) * 4, 4, 0, 0, Math.PI); ctx.stroke(); }
      ctx.fillStyle = f ? '#fff' : '#ff3355';
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(b.x + s * 10, b.y + 46, 4, 0, TAU); ctx.fill(); }
      // claws
      for (const n of ['clawL', 'clawR']) {
        const cl = b.get(n);
        const s = n === 'clawL' ? -1 : 1;
        ctx.strokeStyle = p.dark; ctx.lineWidth = 8;
        ctx.beginPath(); ctx.moveTo(b.x + s * 26, b.y + 26); ctx.lineTo(cl.x, cl.y - 12); ctx.stroke();
        if (cl.dead) { wreck(ctx, cl, 10); continue; }
        const cp = cl.flash > 0 ? FLASH : c;
        const open = 0.35 + Math.max(0, Math.sin(b.t * 3 + (s < 0 ? 0 : 1.5))) * 0.5;
        ctx.fillStyle = cp.body;
        for (const side of [-1, 1]) {
          ctx.save(); ctx.translate(cl.x, cl.y); ctx.rotate(side * open);
          ctx.beginPath(); ctx.ellipse(side * 6, 12, 7, 18, side * 0.2, 0, TAU); ctx.fill();
          ctx.restore();
        }
        ctx.fillStyle = cp.dark; ctx.beginPath(); ctx.arc(cl.x, cl.y, 12, 0, TAU); ctx.fill();
        ctx.fillStyle = cp.accent; ctx.beginPath(); ctx.arc(cl.x, cl.y, 5, 0, TAU); ctx.fill();
      }
    },
  },

  sandCrawler: {
    name: 'SAND CRAWLER', w: 260, h: 260, homeY: 205, ground: true,
    create(b) {
      b.part('core', 0, 10, 38, 330, { score: 6000, coins: 22, armor: 0.45 });
      b.part('hangarL', -88, -58, 22, 42, { score: 900, coins: 5, vital: false });
      b.part('hangarR', 88, -58, 22, 42, { score: 900, coins: 5, vital: false });
      b.part('canL', -84, 70, 16, 32, { score: 700, coins: 4, vital: false });
      b.part('canR', 84, 70, 16, 32, { score: 700, coins: 4, vital: false });
      b.tx = W / 2; b.tread = 0; b.doors = 0;
    },
    update(b, dt, g) {
      b.dt = dt; b.tread += dt * 10;
      const core = b.get('core');
      const hangars = (b.alive('hangarL') ? 1 : 0) + (b.alive('hangarR') ? 1 : 0);
      core.armor = hangars ? 0.45 : 1;
      const hp = core.hp / core.maxHp;
      const phase = hp < 0.3 ? 3 : (hp < 0.6 || hangars === 0) ? 2 : 1;
      if (phase !== b.phase) { if (b.phase) { g.banner(phase === 2 ? 'SAND CRAWLER ENRAGED!' : 'CRITICAL DAMAGE!', '#ff5a3c', 1.2); Sound.play('warning'); } b.phase = phase; }
      every(b, 'move', 3.4, () => { b.tx = U.rand(140, W - 140); });
      b.x = U.approach(b.x, b.tx, 35 * dt);
      b.y = b.homeY + Math.sin(b.t * 0.5) * 14;
      for (const n of ['hangarL', 'hangarR']) {
        const h = b.get(n);
        if (!h.dead) every(b, n, 4.6, () => { b.doors = 1; for (let i = 0; i < 2; i++) g.addEnemy(makeEnemy('drone', h.x + U.rand(-10, 10), h.y + 10)); });
      }
      b.doors = Math.max(0, b.doors - dt);
      for (const n of ['canL', 'canR']) {
        const c = b.get(n);
        if (c.dead) continue;
        c.aim = U.angle(c.x, c.y, g.player.x, g.player.y);
        every(b, n, phase === 3 ? 2.2 : 3.2, () => { const p = g.player; g.enemyLob(c.x, c.y, p.x + p.vx * 0.5, p.y + p.vy * 0.5, 1.3); });
      }
      every(b, 'fan', 2.3, () => b.fan(core.x, core.y + 30, b.aimAt(core.x, core.y), phase === 1 ? 3 : 5, 0.6, 200));
      if (phase >= 2) {
        every(b, 'beam', phase === 3 ? 5.5 : 7.5, () => {
          const start = Math.PI / 2 + (Math.random() < 0.5 ? -0.9 : 0.9);
          const bm = b.beam(core.x, core.y + 30, start, { w: 24, warn: 0.9, dur: 1.8, color: '#ffb347' });
          const dir = start < Math.PI / 2 ? 1 : -1;
          bm.follow = (beam, d) => { beam.x = b.x; beam.y = b.y + 40; if (beam.t > beam.warn) beam.a += dir * 1.0 * d; };
        });
        every(b, 'ring', 3.2, () => b.ring(core.x, core.y, 18, 140, b.t));
      }
      if (phase === 3) every(b, 'barrage', 5, () => { for (let i = 0; i < 5; i++) g.enemyLob(core.x, core.y, U.rand(40, W - 40), U.rand(H * 0.4, H - 40), 1.2 + i * 0.12); });
    },
    draw(ctx, b, g) {
      const c = g.theme.boss, core = b.get('core'), f = core.flash > 0, p = f ? FLASH : c;
      ctx.save(); ctx.translate(b.x, b.y);
      Draw.shadow(ctx, 10, 16, 140, 135, 0.3);
      for (const s of [-1, 1]) {
        ctx.fillStyle = '#2b1d10'; Draw.rrect(ctx, s * 118 - 20, -125, 40, 250, 10); ctx.fill();
        ctx.strokeStyle = 'rgba(255,230,190,0.15)'; ctx.lineWidth = 4;
        for (let y = -120 + (b.tread * 1.2 % 14); y < 122; y += 14) { ctx.beginPath(); ctx.moveTo(s * 118 - 18, y); ctx.lineTo(s * 118 + 18, y); ctx.stroke(); }
      }
      ctx.fillStyle = p.dark; Draw.rrect(ctx, -104, -118, 208, 236, 18); ctx.fill();
      ctx.fillStyle = p.body; Draw.rrect(ctx, -98, -112, 196, 224, 16); ctx.fill();
      ctx.fillStyle = U.rgba(p.light, 0.5); ctx.fillRect(-92, -108, 184, 8);
      // rust streaks + rivets
      ctx.fillStyle = U.rgba(p.dark, 0.5);
      for (let i = 0; i < 9; i++) ctx.fillRect(-90 + i * 21, -96, 3, 200);
      ctx.fillStyle = p.accent; ctx.fillRect(-98, 104, 196, 8);
      ctx.restore();
      for (const n of ['hangarL', 'hangarR']) {
        const h = b.get(n); const hp = h.flash > 0 ? FLASH : c;
        if (h.dead) { wreck(ctx, h, 18); continue; }
        ctx.fillStyle = hp.dark; Draw.rrect(ctx, h.x - 26, h.y - 22, 52, 44, 6); ctx.fill();
        const open = b.doors > 0 ? 10 : 2;
        ctx.fillStyle = '#120c06'; ctx.fillRect(h.x - 18, h.y + 2 - open, 36, open * 2);
        ctx.fillStyle = hp.accent; ctx.fillRect(h.x - 22, h.y - 18, 44, 5);
      }
      for (const n of ['canL', 'canR']) {
        const cn = b.get(n);
        if (cn.dead) { wreck(ctx, cn, 13); continue; }
        Draw.mortar(ctx, cn.x, cn.y, c, { flash: cn.flash > 0, recoil: 0 });
      }
      // bridge
      ctx.fillStyle = p.dark; Draw.rrect(ctx, core.x - 44, core.y - 34, 88, 68, 14); ctx.fill();
      ctx.fillStyle = p.light; Draw.rrect(ctx, core.x - 38, core.y - 28, 76, 56, 12); ctx.fill();
      ctx.fillStyle = f ? '#fff' : (core.armor < 1 ? '#7a6a55' : `hsl(${30 + Math.sin(b.t * 8) * 10},95%,55%)`);
      Draw.rrect(ctx, core.x - 30, core.y + 2, 60, 12, 5); ctx.fill();
      if (core.armor < 1) { ctx.strokeStyle = '#e8d7b8'; ctx.lineWidth = 3; ctx.strokeRect(core.x - 34, core.y - 2, 68, 20); }
      if (core.hp < core.maxHp * 0.5 && Math.random() < 0.3) FX.smoke(b.x + U.rand(-80, 80), b.y + U.rand(-90, 90), 1, '#4a3a2a');
    },
  },

  // ======================= LEVEL 3: FROZEN TUNDRA =======================
  hovercraft: {
    name: 'FROST HOVERCRAFT', w: 170, h: 190, homeY: 160, ground: true,
    create(b) {
      b.part('core', 0, 0, 30, 95, { score: 3000, coins: 12 });
      b.part('gunL', -48, 18, 13, 20, { score: 500, coins: 3, vital: false });
      b.part('gunR', 48, 18, 13, 20, { score: 500, coins: 3, vital: false });
      b.tx = 120;
    },
    update(b, dt, g) {
      b.dt = dt; b.fanR = (b.fanR || 0) + dt * 25;
      const hard = b.hpFrac < 0.5;
      every(b, 'glide', hard ? 2.2 : 3, () => { b.tx = b.tx < W / 2 ? U.rand(W - 140, W - 90) : U.rand(90, 140); });
      const px = b.x;
      b.x = U.lerp(b.x, b.tx, Math.min(1, dt * 1.6));
      b.tilt = U.clamp((b.x - px) / dt / 600, -0.25, 0.25);
      b.y = b.homeY + Math.sin(b.t * 2) * 10;
      if (Math.random() < 0.6) FX.spark(b.x + U.rand(-50, 50), b.y + 60, '#e8f6ff', 1, 60, 0.5, 2);
      every(b, 'arc', hard ? 1.3 : 1.7, () => {
        const a = b.aimAt(b.x, b.y);
        if (hard && Math.random() < 0.5) b.ring(b.x, b.y, 14, 160, b.t, { kind: 'shard', r: 4, color: '#bff0ff' });
        else b.fan(b.x, b.y + 30, a, 9, 1.4, 200, { kind: 'shard', r: 4, color: '#bff0ff' });
      });
      for (const n of ['gunL', 'gunR']) {
        const gp = b.get(n);
        if (!gp.dead) every(b, n, 1.9, () => { for (let i = 0; i < 3; i++) g.enemyShot(gp.x, gp.y, b.aimAt(gp.x, gp.y) + (i - 1) * 0.08, 240, { r: 3.5 }); });
      }
      every(b, 'mines', 3.2, () => g.enemyShot(b.x, b.y + 40, Math.PI / 2, 60, { kind: 'mine', r: 8, life: 9, dmg: 2, color: '#bff0ff' }));
    },
    draw(ctx, b, g) {
      const c = g.theme.boss, core = b.get('core'), f = core.flash > 0, p = f ? FLASH : c;
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.tilt || 0);
      Draw.shadow(ctx, 8, 16, 78, 92, 0.25);
      // skirt
      ctx.fillStyle = '#1e2730'; Draw.rrect(ctx, -70, -80, 140, 170, 40); ctx.fill();
      ctx.fillStyle = p.dark; Draw.rrect(ctx, -60, -70, 120, 150, 32); ctx.fill();
      ctx.fillStyle = p.body; Draw.rrect(ctx, -50, -60, 100, 128, 26); ctx.fill();
      ctx.fillStyle = p.light; Draw.rrect(ctx, -40, -50, 80, 14, 7); ctx.fill();
      // rear fans
      for (const s of [-1, 1]) {
        ctx.fillStyle = '#26313c'; ctx.beginPath(); ctx.arc(s * 26, -56, 22, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(200,230,255,0.6)'; ctx.lineWidth = 4;
        for (let i = 0; i < 3; i++) { const a = b.fanR * s + i * TAU / 3; ctx.beginPath(); ctx.moveTo(s * 26, -56); ctx.lineTo(s * 26 + Math.cos(a) * 19, -56 + Math.sin(a) * 19); ctx.stroke(); }
        ctx.strokeStyle = p.dark; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(s * 26, -56, 22, 0, TAU); ctx.stroke();
      }
      ctx.fillStyle = f ? '#fff' : c.glass; Draw.rrect(ctx, -22, 24, 44, 22, 10); ctx.fill();
      ctx.fillStyle = p.accent; ctx.fillRect(-50, 58, 100, 6);
      ctx.restore();
      for (const n of ['gunL', 'gunR']) {
        const gp = b.get(n);
        if (gp.dead) { wreck(ctx, gp, 10); continue; }
        Draw.turret(ctx, gp.x, gp.y, b.aimAt(gp.x, gp.y), g.theme.enemy, { scale: 0.8, flash: gp.flash > 0, twin: true });
      }
    },
  },

  icebreaker: {
    name: 'ICE-BREAKER CANNON', w: 260, h: 200, homeY: 165, ground: true,
    create(b) {
      b.part('core', 0, 0, 34, 130, { score: 3200, coins: 12, armor: 0.3 });
      b.part('genL', -96, 22, 17, 28, { score: 700, coins: 4, vital: false });
      b.part('genR', 96, 22, 17, 28, { score: 700, coins: 4, vital: false });
      b.aim = Math.PI / 2;
    },
    update(b, dt, g) {
      b.dt = dt;
      const core = b.get('core');
      const gens = (b.alive('genL') ? 1 : 0) + (b.alive('genR') ? 1 : 0);
      core.armor = gens ? 0.3 : 1;
      const hard = b.hpFrac < 0.5;
      b.x = W / 2 + Math.sin(b.t * 0.4) * 50;
      b.y = b.homeY + Math.sin(b.t * 0.7) * 8;
      if (!b.beamOn) b.aim += U.clamp(U.angDiff(b.aim, b.aimAt(b.x, b.y)), -1.2 * dt, 1.2 * dt);
      every(b, 'shell', hard ? 2.2 : 2.9, () => {
        if (b.beamOn) return;
        g.enemyShot(b.x + Math.cos(b.aim) * 70, b.y + Math.sin(b.aim) * 70, b.aim, 150, { r: 12, color: '#7fdcff', split: hard ? 12 : 8, splitAt: 1.1, dmg: 2 });
        Sound.play('cannon'); FX.addShake(4); b.recoil = 10;
      });
      every(b, 'icicles', 4.2, () => {
        for (let i = 0; i < (hard ? 7 : 5); i++) { const x = U.rand(30, W - 30); g.enemyLob(x, -30, x, U.rand(H * 0.4, H - 40), 1.0 + i * 0.08, { radius: 24, color: '#bff0ff', fixed: false }); }
      });
      for (const n of ['genL', 'genR']) {
        const gn = b.get(n);
        if (!gn.dead) every(b, n, 2.1, () => b.fan(gn.x, gn.y, b.aimAt(gn.x, gn.y), 2, 0.2, 230, { kind: 'shard', r: 4, color: '#bff0ff' }));
      }
      if (hard) every(b, 'freeze', 6.5, () => {
        b.beamOn = true;
        const start = b.aimAt(b.x, b.y) + (Math.random() < 0.5 ? -0.7 : 0.7);
        const dir = start > b.aimAt(b.x, b.y) ? -1 : 1;
        const bm = b.beam(b.x, b.y, start, { w: 20, warn: 0.9, dur: 1.4, color: '#8fe8ff', slow: 2, dmg: 1.5 });
        bm.follow = (beam, d) => { beam.x = b.x + Math.cos(beam.a) * 70; beam.y = b.y + Math.sin(beam.a) * 70; if (beam.t > beam.warn) beam.a += dir * 0.9 * d; b.aim = beam.a; if (beam.t > beam.warn + beam.dur - 0.05) b.beamOn = false; };
      });
      b.recoil = Math.max(0, (b.recoil || 0) - dt * 30);
    },
    draw(ctx, b, g) {
      const c = g.theme.boss, core = b.get('core'), f = core.flash > 0, p = f ? FLASH : c;
      // ice shelf
      ctx.fillStyle = 'rgba(120,170,210,0.35)'; ctx.beginPath(); ctx.ellipse(b.x, b.y + 20, 150, 70, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#d4ecfa';
      for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; ctx.beginPath(); ctx.moveTo(b.x + Math.cos(a) * 80, b.y + Math.sin(a) * 50); ctx.lineTo(b.x + Math.cos(a + 0.2) * 120, b.y + Math.sin(a + 0.2) * 72); ctx.lineTo(b.x + Math.cos(a + 0.4) * 80, b.y + Math.sin(a + 0.4) * 50); ctx.fill(); }
      // fortress base
      ctx.fillStyle = p.dark; Draw.oct(ctx, b.x, b.y, 70); ctx.fill();
      ctx.fillStyle = p.body; Draw.oct(ctx, b.x, b.y, 62); ctx.fill();
      ctx.fillStyle = U.rgba(p.light, 0.8); Draw.oct(ctx, b.x - 6, b.y - 6, 30); ctx.fill();
      // generators
      for (const n of ['genL', 'genR']) {
        const gn = b.get(n);
        ctx.strokeStyle = gn.dead ? '#333' : `rgba(120,230,255,${0.4 + 0.3 * Math.sin(b.t * 6)})`; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(gn.x, gn.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        if (gn.dead) { wreck(ctx, gn, 13); continue; }
        const gf = gn.flash > 0;
        ctx.fillStyle = gf ? '#fff' : '#2b4e6a'; Draw.oct(ctx, gn.x, gn.y, 18); ctx.fill();
        ctx.fillStyle = gf ? '#fff' : '#7fe8ff';
        ctx.beginPath(); ctx.moveTo(gn.x, gn.y - 20); ctx.lineTo(gn.x + 9, gn.y); ctx.lineTo(gn.x, gn.y + 12); ctx.lineTo(gn.x - 9, gn.y); ctx.closePath(); ctx.fill();
      }
      // shield bubble while generators run
      if (core.armor < 1) { ctx.strokeStyle = `rgba(140,230,255,${0.5 + 0.2 * Math.sin(b.t * 5)})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(b.x, b.y, 46, 0, TAU); ctx.stroke(); }
      // cannon
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.aim - Math.PI / 2);
      ctx.fillStyle = '#1b2733'; ctx.fillRect(-12, 6 - (b.recoil || 0), 24, 74);
      ctx.fillStyle = p.light; ctx.fillRect(-5, 10 - (b.recoil || 0), 5, 64);
      ctx.fillStyle = '#7fdcff'; ctx.fillRect(-14, 74 - (b.recoil || 0), 28, 10);
      ctx.restore();
      ctx.fillStyle = p.dark; ctx.beginPath(); ctx.arc(b.x, b.y, 28, 0, TAU); ctx.fill();
      ctx.fillStyle = f ? '#fff' : (core.armor < 1 ? '#9fb3c6' : `hsl(195,100%,${55 + Math.sin(b.t * 8) * 10}%)`); ctx.beginPath(); ctx.arc(b.x, b.y, 14, 0, TAU); ctx.fill();
    },
  },

  polarMech: {
    name: 'POLAR MECH', w: 230, h: 240, homeY: 175, ground: true,
    create(b) {
      b.part('core', 0, 0, 36, 320, { score: 6000, coins: 22, armor: 0.5 });
      b.part('armL', -84, 14, 20, 42, { score: 900, coins: 5, vital: false });
      b.part('armR', 84, 14, 20, 42, { score: 900, coins: 5, vital: false });
      b.tx = W / 2; b.step = 0; b.breath = 0; b.gat = 0;
    },
    update(b, dt, g) {
      b.dt = dt;
      const core = b.get('core');
      const arms = (b.alive('armL') ? 1 : 0) + (b.alive('armR') ? 1 : 0);
      core.armor = arms === 2 ? 0.5 : arms === 1 ? 0.75 : 1;
      const hp = core.hp / core.maxHp;
      const phase = hp < 0.3 ? 3 : hp < 0.6 ? 2 : 1;
      if (phase !== b.phase) { if (b.phase) { g.banner(phase === 2 ? 'POLAR MECH OVERCLOCKED!' : 'CRITICAL DAMAGE!', '#ff5a3c', 1.2); Sound.play('warning'); } b.phase = phase; }
      every(b, 'walk', 3, () => { b.tx = U.rand(130, W - 130); });
      const px = b.x;
      b.x = U.approach(b.x, b.tx, 45 * dt);
      b.step += (Math.abs(b.x - px) / dt * 0.04 + 1.2) * dt;
      b.y = b.homeY + Math.abs(Math.sin(b.step * 3)) * -6;
      every(b, 'stomp', phase === 3 ? 3.5 : 5, () => { b.ring(b.x, b.y + 60, phase === 1 ? 16 : 22, 150, b.t); FX.addShake(8); Sound.play('pound'); FX.ring(b.x, b.y + 60, '#e8f6ff', 300, 0.4, 4); });
      const L = b.get('armL'), R = b.get('armR');
      if (!L.dead) {
        every(b, 'gatling', 3, () => { b.gat = 1.4; });
        if (b.gat > 0) { b.gat -= dt; every(b, 'gshot', 0.09, () => g.enemyShot(L.x, L.y + 20, b.aimAt(L.x, L.y) + U.rand(-0.12, 0.12), 260, { r: 3 })); }
      }
      if (!R.dead) every(b, 'missiles', 4.2, () => { for (let i = 0; i < 4; i++) g.enemyShot(R.x, R.y, Math.PI / 2 + (i - 1.5) * 0.4, 120, { kind: 'emissile', r: 5, homing: 1.3, speed: 200, life: 4.5, dmg: 1.5 }); Sound.play('missile'); });
      // freeze breath: a cone of frost that slows you down
      every(b, 'breathGo', phase === 3 ? 4.5 : 6.5, () => { b.breath = 1.5; b.breathA = b.aimAt(b.x, b.y + 30); Sound.play('flame'); });
      if (b.breath > 0) {
        b.breath -= dt;
        b.breathA += U.clamp(U.angDiff(b.breathA, b.aimAt(b.x, b.y + 30)), -0.6 * dt, 0.6 * dt);
        every(b, 'puff', 0.04, () => g.enemyShot(b.x, b.y + 34, b.breathA + U.rand(-0.3, 0.3), U.rand(230, 300), { kind: 'frost', r: 7, life: 0.9, dmg: 0.4, slow: 1.8, color: '#bff0ff' }));
      }
      if (phase >= 2) every(b, 'shards', 2.6, () => b.fan(b.x, b.y + 30, b.aimAt(b.x, b.y), 7, 1.0, 190, { kind: 'shard', r: 4, color: '#bff0ff' }));
    },
    draw(ctx, b, g) {
      const c = g.theme.boss, core = b.get('core'), f = core.flash > 0, p = f ? FLASH : c;
      // legs
      for (const s of [-1, 1]) {
        const lift = Math.max(0, Math.sin(b.step * 3 + (s > 0 ? Math.PI : 0))) * 14;
        ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(b.x + s * 46 + 6, b.y + 92, 26, 12, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = p.dark; Draw.rrect(ctx, b.x + s * 46 - 14, b.y + 20, 28, 64 - lift, 8); ctx.fill();
        ctx.fillStyle = p.body; Draw.rrect(ctx, b.x + s * 46 - 22, b.y + 72 - lift, 44, 22, 8); ctx.fill();
      }
      // torso
      ctx.fillStyle = p.dark; Draw.rrect(ctx, b.x - 62, b.y - 56, 124, 104, 18); ctx.fill();
      ctx.fillStyle = p.body; Draw.rrect(ctx, b.x - 56, b.y - 50, 112, 92, 15); ctx.fill();
      ctx.fillStyle = p.light; Draw.rrect(ctx, b.x - 48, b.y - 44, 96, 12, 6); ctx.fill();
      ctx.fillStyle = p.accent; ctx.fillRect(b.x - 56, b.y + 30, 112, 6);
      // cockpit / breath vent
      ctx.fillStyle = f ? '#fff' : (core.armor < 1 ? '#6d8396' : '#1b2733'); Draw.rrect(ctx, b.x - 26, b.y - 14, 52, 30, 10); ctx.fill();
      ctx.fillStyle = f ? '#fff' : `hsl(190,100%,${b.breath > 0 ? 75 : 55 + Math.sin(b.t * 6) * 8}%)`; Draw.rrect(ctx, b.x - 20, b.y - 8, 40, 18, 8); ctx.fill();
      // arms
      const L = b.get('armL'), R = b.get('armR');
      if (L.dead) wreck(ctx, L, 16); else {
        const lp = L.flash > 0 ? FLASH : c;
        ctx.fillStyle = lp.dark; Draw.rrect(ctx, L.x - 18, L.y - 26, 36, 52, 10); ctx.fill();
        ctx.fillStyle = '#222'; const sp = b.gat > 0 ? b.t * 30 : 0;
        for (let i = 0; i < 3; i++) ctx.fillRect(L.x - 9 + i * 7, L.y + 22 + Math.sin(sp + i) * 1.5, 4, 18);
      }
      if (R.dead) wreck(ctx, R, 16); else {
        const rp = R.flash > 0 ? FLASH : c;
        ctx.fillStyle = rp.dark; Draw.rrect(ctx, R.x - 20, R.y - 26, 40, 52, 8); ctx.fill();
        ctx.fillStyle = rp.accent;
        for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(R.x - 8 + (i % 2) * 16, R.y - 8 + Math.floor(i / 2) * 18, 5, 0, TAU); ctx.fill(); }
      }
    },
  },

  // ======================= LEVEL 4: JUNGLE RUINS =======================
  canopyHunter: {
    name: 'CANOPY HUNTER', w: 140, h: 140, homeY: 170,
    create(b) {
      b.part('core', 0, 0, 26, 90, { score: 3000, coins: 12 });
      b.part('podL', -36, 6, 11, 18, { score: 500, coins: 3, vital: false });
      b.part('podR', 36, 6, 11, 18, { score: 500, coins: 3, vital: false });
      b.mode = 'attack'; b.modeT = 0; b.rotor = 0; b.alpha = 1; b.tx = W / 2; b.ty = 170;
    },
    update(b, dt, g) {
      b.dt = dt; b.rotor += dt * 30; b.modeT += dt;
      const hard = b.hpFrac < 0.5;
      if (b.mode === 'attack' && b.modeT > (hard ? 4 : 5)) {
        b.mode = 'hide'; b.modeT = 0; b.tx = U.rand(80, W - 80); b.ty = U.rand(110, 260);
        for (const p of b.parts) { p.invuln = true; p.ghost = true; }
        for (let i = 0; i < 12; i++) FX.spark(b.x + U.rand(-30, 30), b.y + U.rand(-30, 30), '#3c8a2c', 1, 120, 0.7, 4);
      } else if (b.mode === 'hide' && b.modeT > 2.2) {
        b.mode = 'attack'; b.modeT = 0;
        for (const p of b.parts) { p.invuln = false; p.ghost = false; }
        Sound.play('warning');
        if (hard) b.ring(b.x, b.y, 16, 160, 0);
        for (const n of ['podL', 'podR']) { const pd = b.get(n); if (!pd.dead) for (let i = 0; i < 2; i++) g.enemyShot(pd.x, pd.y, Math.PI / 2 + U.rand(-0.5, 0.5), 140, { kind: 'emissile', r: 5, homing: 1.6, speed: 220, life: 4, dmg: 1.5 }); }
      }
      b.alpha = U.approach(b.alpha, b.mode === 'hide' ? 0.18 : 1, dt * 3);
      b.x = U.lerp(b.x, b.mode === 'hide' ? b.tx : b.x + (g.player.x - b.x) * 0.4, dt * 1.5);
      b.y = U.lerp(b.y, b.mode === 'hide' ? b.ty : b.ty + Math.sin(b.t * 2) * 15, dt * 1.5);
      if (b.mode === 'attack') {
        every(b, 'burst', 1.1, () => { b.burst = 5; });
        if (b.burst > 0) every(b, 'bshot', 0.08, () => { b.burst--; g.aimShot(b.get('core'), 260, { r: 3.5 }); });
        every(b, 'fan', 2.4, () => b.fan(b.x, b.y + 20, b.aimAt(b.x, b.y), 5, 0.8, 190));
      }
    },
    draw(ctx, b, g) {
      const core = b.get('core');
      ctx.globalAlpha = b.alpha;
      const pal = { body: '#4d5f2e', dark: '#2a3519', light: '#7d9150', accent: '#ff5a3c', glass: '#ffcf3a' };
      scaled(ctx, b.x, b.y, 2, () => Draw.heli(ctx, 0, 0, pal, { flash: core.flash > 0, rotor: b.rotor }));
      for (const n of ['podL', 'podR']) {
        const pd = b.get(n);
        if (pd.dead) { wreck(ctx, pd, 8); continue; }
        ctx.fillStyle = pd.flash > 0 ? '#fff' : '#ff5a3c'; Draw.rrect(ctx, pd.x - 6, pd.y - 10, 12, 20, 4); ctx.fill();
      }
      ctx.globalAlpha = 1;
    },
  },

  templeGate: {
    name: 'TEMPLE GATE', w: 460, h: 160, homeY: 120, ground: true,
    create(b) {
      b.part('gem', 0, 20, 26, 100, { score: 3200, coins: 12, armor: 0.35 });
      b.part('e0', -140, 4, 16, 26, { score: 700, coins: 4, vital: false });
      b.part('e1', 140, 4, 16, 26, { score: 700, coins: 4, vital: false });
      b.part('e2', 0, -40, 16, 26, { score: 700, coins: 4, vital: false });
    },
    enter(b, dt) { b.y = U.approach(b.y, 120, 70 * dt); b.x = W / 2; return b.y >= 120; },
    update(b, dt, g) {
      b.dt = dt;
      const gem = b.get('gem');
      const eyes = ['e0', 'e1', 'e2'].filter((n) => b.alive(n));
      gem.armor = eyes.length ? 0.35 : 1;
      const hard = b.hpFrac < 0.5 || eyes.length === 0;
      b.y = 120 + Math.sin(b.t * 0.6) * 6;
      if (eyes.length) every(b, 'flame', hard ? 3 : 4, () => {
        const e = b.get(U.pick(eyes));
        b.beam(e.x, e.y + 10, Math.PI / 2 + U.rand(-0.15, 0.15), { w: 30, warn: 0.8, dur: 1.2, color: '#ff8a00' });
      });
      for (const n of eyes) { const e = b.get(n); every(b, n, 2.3 + (n === 'e2' ? 0.4 : 0), () => b.fan(e.x, e.y, b.aimAt(e.x, e.y), 3, 0.4, 210)); }
      every(b, 'boulder', hard ? 2.2 : 3, () => {
        const a = b.aimAt(b.x, b.y + 40) * 0.5 + Math.PI / 4;
        g.enemyShot(b.x + U.rand(-40, 40), b.y + 50, a, 130, { kind: 'boulder', r: 16, dmg: 2, life: 9 });
        Sound.play('cannon');
      });
      if (hard) {
        every(b, 'gemRing', 2.6, () => b.ring(gem.x, gem.y, 18, 150, b.t, { kind: 'spit', r: 5 }));
        every(b, 'gemBeam', 6, () => {
          const start = Math.PI / 2 - 1;
          const bm = b.beam(gem.x, gem.y, start, { w: 18, warn: 0.9, dur: 1.6, color: '#3fe0a0' });
          bm.follow = (beam, d) => { if (beam.t > beam.warn) beam.a += 1.25 * d; };
        });
      }
    },
    draw(ctx, b, g) {
      const c = g.theme.boss, gem = b.get('gem'), f = gem.flash > 0;
      const y = b.y;
      // wall
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(0, y - 70, W, 160);
      for (let row = 0; row < 5; row++) for (let col = -1; col < 13; col++) {
        const bx = col * 40 + (row % 2 ? 20 : 0), by = y - 80 + row * 30;
        ctx.fillStyle = (row + col) % 3 ? '#8f8a78' : '#9d9884'; ctx.fillRect(bx + 1, by + 1, 38, 28);
        ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(bx + 1, by + 1, 38, 4);
        if ((row * 7 + col * 3) % 5 === 0) { ctx.fillStyle = 'rgba(60,120,40,0.7)'; ctx.beginPath(); ctx.arc(bx + 20, by + 26, 8, 0, Math.PI); ctx.fill(); }
      }
      ctx.fillStyle = '#5a5648'; ctx.fillRect(0, y + 66, W, 8);
      // doorway
      ctx.fillStyle = '#0e0b07'; ctx.beginPath(); ctx.moveTo(b.x - 48, y + 70); ctx.lineTo(b.x - 48, y + 10); ctx.quadraticCurveTo(b.x, y - 30, b.x + 48, y + 10); ctx.lineTo(b.x + 48, y + 70); ctx.fill();
      // eyes
      for (const n of ['e0', 'e1', 'e2']) {
        const e = b.get(n);
        ctx.fillStyle = '#4a4638'; ctx.beginPath(); ctx.ellipse(e.x, e.y, 26, 18, 0, 0, TAU); ctx.fill();
        if (e.dead) { ctx.fillStyle = '#1a1712'; ctx.beginPath(); ctx.ellipse(e.x, e.y, 16, 10, 0, 0, TAU); ctx.fill(); continue; }
        ctx.fillStyle = e.flash > 0 ? '#fff' : `hsl(${25 + Math.sin(b.t * 6) * 10},100%,55%)`;
        ctx.beginPath(); ctx.ellipse(e.x, e.y, 16, 10, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#1a0e00'; ctx.beginPath(); ctx.ellipse(e.x, e.y, 4, 9, 0, 0, TAU); ctx.fill();
      }
      // jade gem
      ctx.save(); ctx.translate(gem.x, gem.y); ctx.rotate(Math.sin(b.t) * 0.1);
      ctx.fillStyle = f ? '#fff' : (gem.armor < 1 ? '#2a6b52' : `hsl(158,75%,${50 + Math.sin(b.t * 5) * 10}%)`);
      ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(20, 0); ctx.lineTo(0, 26); ctx.lineTo(-20, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(8, -2); ctx.lineTo(-4, -4); ctx.fill();
      ctx.restore();
      if (gem.armor < 1) { ctx.strokeStyle = 'rgba(200,190,160,0.8)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(gem.x, gem.y, 30, 0, TAU); ctx.stroke(); }
      void c;
    },
  },

  serpent: {
    name: 'STONE SERPENT', w: 300, h: 300, homeY: 200, ground: true,
    create(b) {
      b.part('head', 0, 0, 28, 300, { score: 6500, coins: 24, armor: 0.5 });
      for (let i = 0; i < 10; i++) b.part('s' + i, 0, -30 - i * 30, 18 - i * 0.6, 24, { score: 400, coins: 2, vital: false });
      b.hist = []; b.path = 0;
    },
    enter(b, dt) {
      b.path += dt * 0.6; b.y = U.approach(b.y, 200, 110 * dt); b.x = W / 2 + Math.sin(b.path * 1.5) * 120;
      BOSSES.serpent.trail(b);
      return b.y >= 200;
    },
    trail(b) {
      b.hist.unshift({ x: b.x, y: b.y });
      if (b.hist.length > 140) b.hist.length = 140;
      for (let i = 0; i < 10; i++) {
        const s = b.get('s' + i), h = b.hist[Math.min(b.hist.length - 1, (i + 1) * 9)];
        s.ox = h.x - b.x; s.oy = h.y - b.y;
      }
    },
    update(b, dt, g) {
      b.dt = dt;
      const head = b.get('head');
      const segs = [...Array(10).keys()].map((i) => b.get('s' + i));
      const alive = segs.filter((s) => !s.dead).length;
      head.armor = alive > 5 ? 0.5 : 1;
      const hp = head.hp / head.maxHp;
      const speed = 0.75 + (10 - alive) * 0.06 + (hp < 0.3 ? 0.25 : 0);
      b.path += dt * speed;
      const px = b.x, py = b.y;
      b.x = W / 2 + Math.sin(b.path * 1.5) * 170;
      b.y = 230 + Math.sin(b.path * 2.6) * 110;
      b.dir = Math.atan2(b.y - py, b.x - px);
      BOSSES.serpent.trail(b);
      every(b, 'spit', hp < 0.5 ? 1.4 : 1.9, () => b.fan(b.x, b.y, b.aimAt(b.x, b.y), 5, 0.7, 210, { kind: 'spit', r: 5 }));
      segs.forEach((s, i) => { if (!s.dead) every(b, 'sg' + i, 3.6 + i * 0.27, () => g.aimShot(s, 200)); });
      if (hp < 0.5) every(b, 'ring', 2.8, () => b.ring(b.x, b.y, 20, 150, b.t, { kind: 'spit', r: 4.5 }));
      if (hp < 0.25) every(b, 'boulders', 3, () => { for (let i = 0; i < 3; i++) g.enemyShot(U.rand(40, W - 40), -20, Math.PI / 2 + U.rand(-0.3, 0.3), 140, { kind: 'boulder', r: 14, dmg: 2, life: 9 }); });
    },
    draw(ctx, b, g) {
      const c = g.theme.boss;
      for (let i = 9; i >= 0; i--) {
        const s = b.get('s' + i);
        if (s.dead) { ctx.fillStyle = 'rgba(60,55,45,0.6)'; ctx.beginPath(); ctx.arc(s.x, s.y, s.r * 0.6, 0, TAU); ctx.fill(); continue; }
        const sp = s.flash > 0 ? FLASH : c;
        Draw.shadow(ctx, s.x + 6, s.y + 8, s.r, s.r * 0.7, 0.25);
        ctx.fillStyle = sp.dark; ctx.beginPath(); ctx.arc(s.x, s.y, s.r + 3, 0, TAU); ctx.fill();
        ctx.fillStyle = sp.body; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, TAU); ctx.fill();
        ctx.fillStyle = sp.light; ctx.beginPath(); ctx.arc(s.x - s.r * 0.3, s.y - s.r * 0.3, s.r * 0.35, 0, TAU); ctx.fill();
        ctx.fillStyle = s.flash > 0 ? '#fff' : `hsl(158,75%,${45 + Math.sin(b.t * 4 + i) * 10}%)`;
        ctx.fillRect(s.x - 3, s.y - 3, 6, 6);
      }
      const head = b.get('head'), f = head.flash > 0, p = f ? FLASH : c;
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate((b.dir || Math.PI / 2) - Math.PI / 2);
      Draw.shadow(ctx, 8, 10, 32, 26, 0.3);
      ctx.fillStyle = p.dark; ctx.beginPath(); ctx.ellipse(0, 6, 32, 38, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = p.body; ctx.beginPath(); ctx.ellipse(0, 4, 27, 33, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = p.light; ctx.beginPath(); ctx.ellipse(0, -6, 14, 10, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#f4efe0'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 8, 32); ctx.lineTo(s * 12, 46); ctx.lineTo(s * 15, 30); ctx.fill(); }
      ctx.fillStyle = f ? '#fff' : (head.armor < 1 ? '#ff5a3c' : '#3fe0a0');
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 13, 14, 6, 4, s * 0.4, 0, TAU); ctx.fill(); }
      ctx.restore();
    },
  },

  // ======================= LEVEL 5: OCEAN STRIKE =======================
  submarine: {
    name: 'SEA DEVIL SUB', w: 120, h: 220, homeY: 190, ground: true,
    create(b) {
      b.part('hull', 0, 10, 28, 100, { score: 3000, coins: 12 });
      b.part('gun', 0, -36, 13, 22, { score: 500, coins: 3, vital: false });
      b.mode = 'up'; b.modeT = 0; b.sub = 0; b.tx = 0; b.ty = 190;
    },
    update(b, dt, g) {
      b.dt = dt; b.modeT += dt;
      const hard = b.hpFrac < 0.5;
      const pickSpot = () => {
        const y = U.rand(150, 260);
        const rx = g.theme.roadX ? g.theme.roadX(g.bg.dist + (H - y)) : W / 2;
        const left = rx > W / 2;
        b.tx = left ? U.rand(60, Math.max(70, rx - 110)) : U.rand(Math.min(W - 70, rx + 110), W - 60); b.ty = y;
      };
      if (b.mode === 'up' && b.modeT > (hard ? 4.5 : 5.5)) {
        b.mode = 'down'; b.modeT = 0; pickSpot();
        for (const p of b.parts) { p.invuln = true; p.ghost = true; }
        FX.ring(b.x, b.y, '#cfefff', 160, 0.5, 3);
      } else if (b.mode === 'down' && b.modeT > 2.6) {
        b.mode = 'up'; b.modeT = 0;
        for (const p of b.parts) { p.invuln = false; p.ghost = false; }
        FX.ring(b.x, b.y, '#ffffff', 220, 0.5, 4); Sound.play('bombHit');
        b.ring(b.x, b.y, hard ? 20 : 14, 150, b.t);
      }
      b.sub = U.approach(b.sub, b.mode === 'down' ? 1 : 0, dt * 2.5);
      if (b.mode === 'down') { b.x = U.lerp(b.x, b.tx, dt * 1.2); b.y = U.lerp(b.y, b.ty, dt * 1.2); if (Math.random() < 0.4) FX.spark(b.x + U.rand(-10, 10), b.y + U.rand(-30, 30), '#e0f6ff', 1, 30, 0.6, 2); }
      else {
        b.y += Math.sin(b.t * 1.5) * 6 * dt;
        every(b, 'torp', hard ? 1.6 : 2.2, () => { for (let i = -1; i <= 1; i++) g.enemyShot(b.x, b.y + 50, b.aimAt(b.x, b.y) + i * 0.3, 110, { kind: 'emissile', r: 5, homing: 1.1, speed: 170, life: 5, dmg: 1.5 }); Sound.play('missile'); });
        const gun = b.get('gun');
        if (!gun.dead) every(b, 'gunb', 1.5, () => { for (let i = 0; i < 3; i++) g.enemyShot(gun.x, gun.y, b.aimAt(gun.x, gun.y) + (i - 1) * 0.1, 240, { r: 3.5 }); });
        if (hard) every(b, 'lob', 3, () => { const p = g.player; g.enemyLob(b.x, b.y, p.x, p.y, 1.3); });
      }
    },
    draw(ctx, b, g) {
      const c = g.theme.boss, hull = b.get('hull'), f = hull.flash > 0, p = f ? FLASH : c;
      const k = b.sub;
      // ripples
      ctx.strokeStyle = `rgba(255,255,255,${0.35 * (1 - k) + 0.15})`; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(b.x, b.y + 10, 40 + Math.sin(b.t * 3) * 4, 96, 0, 0, TAU); ctx.stroke();
      ctx.globalAlpha = 1 - k * 0.8;
      ctx.fillStyle = p.dark; ctx.beginPath(); ctx.ellipse(b.x, b.y + 10, 30, 90, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = p.body; ctx.beginPath(); ctx.ellipse(b.x, b.y + 8, 24, 82, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = p.light; ctx.fillRect(b.x - 3, b.y - 60, 6, 130);
      ctx.fillStyle = p.dark; Draw.rrect(ctx, b.x - 14, b.y - 10, 28, 40, 10); ctx.fill();
      ctx.fillStyle = p.accent; ctx.fillRect(b.x - 24, b.y + 80, 48, 5);
      ctx.fillStyle = f ? '#fff' : '#ff3b3b'; ctx.beginPath(); ctx.arc(b.x, b.y + 88, 4, 0, TAU); ctx.fill();
      const gun = b.get('gun');
      if (gun.dead) wreck(ctx, gun, 9); else Draw.turret(ctx, gun.x, gun.y, b.aimAt(gun.x, gun.y), g.theme.enemy, { scale: 0.75, flash: gun.flash > 0 });
      ctx.globalAlpha = 1;
      if (k > 0.5) { // periscope
        ctx.fillStyle = '#222'; ctx.fillRect(b.x - 2, b.y - 4, 4, 10);
        ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.moveTo(b.x - 8, b.y + 8); ctx.lineTo(b.x, b.y + 2); ctx.lineTo(b.x + 8, b.y + 8); ctx.stroke();
      }
    },
  },

  gunboats: {
    name: 'GUNBOAT PACK', w: 280, h: 140, homeY: 180, ground: true,
    create(b) {
      for (let i = 0; i < 3; i++) b.part('b' + i, (i - 1) * 90, i === 1 ? -30 : 20, 18, 40, { score: 1500, coins: 7 });
      b.aims = [Math.PI / 2, Math.PI / 2, Math.PI / 2];
    },
    update(b, dt, g) {
      b.dt = dt;
      const boats = [0, 1, 2].map((i) => b.get('b' + i));
      const alive = boats.filter((x) => !x.dead).length;
      const fury = alive === 1;
      b.x = W / 2 + Math.sin(b.t * (fury ? 1.2 : 0.6)) * (fury ? 150 : 90);
      b.y = b.homeY + Math.sin(b.t * 0.9) * 30;
      boats.forEach((bt, i) => {
        bt.ox = (i - 1) * 90 + Math.sin(b.t * 1.7 + i) * 18; bt.oy = (i === 1 ? -30 : 20) + Math.cos(b.t * 1.3 + i) * 14;
        if (bt.dead) return;
        b.aims[i] += U.clamp(U.angDiff(b.aims[i], b.aimAt(bt.x, bt.y)), -3 * dt, 3 * dt);
        every(b, 'bt' + i, fury ? 1.0 : 1.8 + i * 0.2, () => { for (let k = 0; k < 3; k++) g.enemyShot(bt.x, bt.y, b.aims[i] + (k - 1) * 0.12, 230, { r: 3.5 }); });
      });
      if (alive <= 2) every(b, 'fan', 2.4, () => { const l = boats.find((x) => !x.dead); if (l) b.fan(l.x, l.y, b.aimAt(l.x, l.y), 7, 1.0, 190); });
      if (fury) {
        every(b, 'ring', 2, () => { const l = boats.find((x) => !x.dead); if (l) b.ring(l.x, l.y, 16, 160, b.t); });
        every(b, 'mines', 2.5, () => { const l = boats.find((x) => !x.dead); if (l) g.enemyShot(l.x, l.y + 20, Math.PI / 2, 70, { kind: 'mine', r: 8, life: 9, dmg: 2 }); });
      }
    },
    draw(ctx, b, g) {
      [0, 1, 2].forEach((i) => {
        const bt = b.get('b' + i);
        if (bt.dead) { ctx.fillStyle = 'rgba(30,30,30,0.6)'; ctx.beginPath(); ctx.ellipse(bt.x, bt.y, 14, 22, 0, 0, TAU); ctx.fill(); if (Math.random() < 0.2) FX.smoke(bt.x, bt.y, 1); return; }
        scaled(ctx, bt.x, bt.y, 1.7, () => Draw.boat(ctx, 0, 0, g.theme.boss, { flash: bt.flash > 0, aim: b.aims[i], t: b.t }));
      });
    },
  },

  carrier: {
    name: 'SUPER CARRIER', w: 240, h: 380, homeY: 200, ground: true,
    create(b) {
      b.part('core', 62, -40, 30, 300, { score: 7000, coins: 26, armor: 0.45 });
      b.part('deck', -34, 30, 26, 60, { score: 1200, coins: 6, vital: false });
      b.part('ciwsL', -76, 130, 14, 30, { score: 700, coins: 4, vital: false });
      b.part('ciwsR', 76, 130, 14, 30, { score: 700, coins: 4, vital: false });
      b.part('radar', 62, -100, 16, 36, { score: 800, coins: 4, vital: false });
      b.dish = 0;
    },
    update(b, dt, g) {
      b.dt = dt; b.dish += dt * 2;
      const core = b.get('core');
      core.armor = b.alive('deck') ? 0.45 : 1;
      const hp = core.hp / core.maxHp;
      const phase = hp < 0.3 ? 3 : hp < 0.6 || !b.alive('deck') ? 2 : 1;
      if (phase !== b.phase) { if (b.phase) { g.banner(phase === 2 ? 'ALL HANDS TO BATTLE STATIONS!' : 'THE CARRIER IS SINKING!', '#ff5a3c', 1.4); Sound.play('warning'); } b.phase = phase; }
      b.x = W / 2 + Math.sin(b.t * 0.35) * 60;
      b.y = b.homeY + Math.sin(b.t * 0.5) * 10;
      if (b.alive('deck')) every(b, 'launch', 5, () => { const d = b.get('deck'); for (let i = 0; i < 2; i++) g.later(i * 0.4, () => { if (!d.dead) g.addEnemy(makeEnemy('fighter', d.x, d.y + 40)); }); Sound.play('roll'); });
      for (const n of ['ciwsL', 'ciwsR']) {
        const cw = b.get(n);
        if (cw.dead) continue;
        cw.aim = U.angle(cw.x, cw.y, g.player.x, g.player.y);
        every(b, n + 'go', 2.6, () => { cw.burst = 8; });
        if (cw.burst > 0) every(b, n, 0.07, () => { cw.burst--; g.enemyShot(cw.x, cw.y, cw.aim + U.rand(-0.08, 0.08), 280, { r: 3 }); });
      }
      const radar = b.alive('radar');
      every(b, 'missiles', phase === 1 ? 4.2 : 3.2, () => {
        for (let i = 0; i < 4; i++) g.enemyShot(core.x, core.y, Math.PI / 2 + (i - 1.5) * 0.35, 150, { kind: 'emissile', r: 5, homing: radar ? 1.6 : 0, speed: 230, life: 5, dmg: 1.5 });
        Sound.play('missile');
      });
      if (phase >= 2) every(b, 'ring', 3, () => b.ring(b.x, b.y + 60, 22, 145, b.t));
      if (phase >= 2) every(b, 'fan', 2.2, () => b.fan(b.x - 30, b.y + 170, b.aimAt(b.x, b.y + 170), 7, 1.1, 200));
      if (phase === 3) every(b, 'barrage', 4.5, () => { for (let i = 0; i < 6; i++) g.enemyLob(core.x, core.y, U.rand(40, W - 40), U.rand(H * 0.45, H - 40), 1.2 + i * 0.1); });
    },
    draw(ctx, b, g) {
      const c = g.theme.boss, core = b.get('core'), f = core.flash > 0, p = f ? FLASH : c;
      ctx.save(); ctx.translate(b.x, b.y);
      // wake
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 4;
      for (let i = 1; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(-100 - i * 14, -230 - i * 20); ctx.lineTo(0, -200); ctx.lineTo(100 + i * 14, -230 - i * 20); ctx.stroke(); }
      ctx.fillStyle = 'rgba(0,20,40,0.35)'; ctx.beginPath(); ctx.ellipse(10, 12, 118, 205, 0, 0, TAU); ctx.fill();
      // hull
      ctx.fillStyle = p.dark;
      ctx.beginPath(); ctx.moveTo(0, 210); ctx.lineTo(100, 140); ctx.lineTo(108, -200); ctx.lineTo(-108, -200); ctx.lineTo(-100, 140); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#4b535b';
      ctx.beginPath(); ctx.moveTo(0, 198); ctx.lineTo(92, 136); ctx.lineTo(100, -192); ctx.lineTo(-100, -192); ctx.lineTo(-92, 136); ctx.closePath(); ctx.fill();
      // runway
      ctx.strokeStyle = '#e8e8e8'; ctx.lineWidth = 2; ctx.setLineDash([14, 10]);
      ctx.beginPath(); ctx.moveTo(-34, 180); ctx.lineTo(-34, -180); ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = '#f2c94c'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-80, -150); ctx.lineTo(10, 60); ctx.stroke();
      ctx.fillStyle = '#e8e8e8'; ctx.font = 'bold 26px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('07', -34, -140);
      // parked jets
      for (let i = 0; i < 3; i++) { Draw.jet(ctx, -78, -120 + i * 40, g.theme.enemy, { rot: Math.PI * 0.5, scale: 0.7 }); }
      ctx.restore();
      // deck catapult
      const d = b.get('deck');
      if (d.dead) wreck(ctx, d, 18); else {
        ctx.fillStyle = d.flash > 0 ? '#fff' : '#2a2f35'; Draw.rrect(ctx, d.x - 10, d.y - 40, 20, 80, 6); ctx.fill();
        ctx.fillStyle = d.flash > 0 ? '#fff' : c.accent; ctx.fillRect(d.x - 8, d.y - 36 + ((b.t * 60) % 70), 16, 6);
      }
      // island / bridge
      ctx.fillStyle = p.dark; Draw.rrect(ctx, core.x - 24, core.y - 70, 48, 120, 10); ctx.fill();
      ctx.fillStyle = p.body; Draw.rrect(ctx, core.x - 19, core.y - 64, 38, 108, 8); ctx.fill();
      ctx.fillStyle = f ? '#fff' : (core.armor < 1 ? `hsl(${45 + Math.sin(b.t * 8) * 10},100%,55%)` : c.glass);
      for (let i = 0; i < 4; i++) ctx.fillRect(core.x - 14, core.y - 20 + i * 12, 28, 6);
      // radar
      const r = b.get('radar');
      if (r.dead) wreck(ctx, r, 10); else {
        ctx.save(); ctx.translate(r.x, r.y); ctx.rotate(b.dish);
        ctx.fillStyle = r.flash > 0 ? '#fff' : '#d0d6dc'; Draw.rrect(ctx, -18, -5, 36, 10, 5); ctx.fill();
        ctx.restore();
        ctx.fillStyle = '#ff3b3b'; ctx.beginPath(); ctx.arc(r.x, r.y, 3, 0, TAU); ctx.fill();
      }
      for (const n of ['ciwsL', 'ciwsR']) {
        const cw = b.get(n);
        if (cw.dead) { wreck(ctx, cw, 11); continue; }
        ctx.fillStyle = cw.flash > 0 ? '#fff' : '#e4e8ec'; ctx.beginPath(); ctx.arc(cw.x, cw.y, 14, 0, TAU); ctx.fill();
        ctx.save(); ctx.translate(cw.x, cw.y); ctx.rotate((cw.aim || Math.PI / 2) - Math.PI / 2);
        ctx.fillStyle = '#333'; ctx.fillRect(-3, 6, 6, 16); ctx.restore();
      }
      if (core.hp < core.maxHp * 0.5 && Math.random() < 0.3) FX.smoke(b.x + U.rand(-90, 90), b.y + U.rand(-180, 180), 1, '#333');
    },
  },
});
