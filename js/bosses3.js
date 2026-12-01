// Bosses for Levels 6–10, including the final boss
'use strict';

function phaseOf(b, frac, label2, label3, g) {
  const ph = frac < 0.3 ? 3 : frac < 0.6 ? 2 : 1;
  if (ph !== b.phase) {
    if (b.phase) { g.banner(ph === 2 ? label2 : label3, '#ff5a3c', 1.3); Sound.play('warning'); }
    b.phase = ph;
  }
  return ph;
}
function glowDot(ctx, x, y, r, col, a = 1) {
  ctx.globalCompositeOperation = 'lighter';
  const gr = ctx.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, U.rgba(col, 0.9 * a)); gr.addColorStop(1, U.rgba(col, 0));
  ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
}

Object.assign(BOSSES, {
  // ======================= LEVEL 6: VOLCANO CORE =======================
  magmaGolem: {
    name: 'MAGMA GOLEM', w: 220, h: 200, homeY: 180, ground: true,
    create(b) {
      b.part('core', 0, 0, 28, 110, { score: 3200, coins: 12, armor: 0.25 });
      [[-34, -30], [34, -30], [-34, 30], [34, 30]].forEach(([x, y], i) => b.part('p' + i, x, y, 16, 22, { score: 400, coins: 2, vital: false }));
      b.part('fistL', -84, 34, 18, 32, { score: 700, coins: 4, vital: false });
      b.part('fistR', 84, 34, 18, 32, { score: 700, coins: 4, vital: false });
      b.tx = W / 2; b.step = 0;
    },
    update(b, dt, g) {
      b.dt = dt;
      const core = b.get('core');
      const plates = [0, 1, 2, 3].filter((i) => b.alive('p' + i)).length;
      core.armor = plates ? 0.25 + (4 - plates) * 0.12 : 1;
      const hard = b.hpFrac < 0.5;
      every(b, 'move', 3, () => { b.tx = U.rand(130, W - 130); });
      const px = b.x; b.x = U.approach(b.x, b.tx, 40 * dt); b.step += (Math.abs(b.x - px) / dt * 0.05 + 1) * dt;
      b.y = b.homeY + Math.abs(Math.sin(b.step * 2.5)) * -5;
      for (const n of ['fistL', 'fistR']) {
        const f = b.get(n), s = n === 'fistL' ? -1 : 1;
        f.oy = 34 + Math.sin(b.t * 2 + s) * 8 + (b.slam > 0 ? 20 * Math.sin((1 - b.slam) * Math.PI) : 0);
        if (!f.dead) every(b, n, hard ? 2.1 : 2.8, () => { const p = g.player; g.enemyLob(f.x, f.y, p.x + p.vx * 0.5, p.y + p.vy * 0.5, 1.3, { radius: 32, color: '#ff8a1a', dmg: 1.5 }); });
      }
      every(b, 'slam', 6, () => { b.slam = 1; });
      if (b.slam > 0) { b.slam -= dt * 2; if (b.slam <= 0) { b.ring(b.x, b.y + 50, hard ? 22 : 16, 150, b.t, { color: '#ff8a1a' }); FX.addShake(10); Sound.play('pound'); FX.ring(b.x, b.y + 50, '#ff8a1a', 320, 0.45, 5); } }
      if (plates === 0 || hard) every(b, 'magma', 1.7, () => b.fan(core.x, core.y + 20, b.aimAt(core.x, core.y), 5, 0.8, 200, { color: '#ff8a1a' }));
      if (hard) every(b, 'geyser', 5.5, () => b.beam(core.x, core.y + 20, b.aimAt(core.x, core.y), { w: 22, warn: 0.9, dur: 0.9, color: '#ff6a1a' }));
    },
    draw(ctx, b, g) {
      const core = b.get('core'), f = core.flash > 0;
      Draw.shadow(ctx, b.x + 10, b.y + 16, 90, 70, 0.35);
      // arms
      for (const n of ['fistL', 'fistR']) {
        const fs = b.get(n);
        ctx.strokeStyle = '#2a201d'; ctx.lineWidth = 18; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(b.x + Math.sign(fs.ox) * 44, b.y - 6); ctx.lineTo(fs.x, fs.y - 10); ctx.stroke();
        if (fs.dead) { wreck(ctx, fs, 14); continue; }
        const rng = U.rng(n.length * 99);
        Paint.rock(ctx, fs.x, fs.y, 22, fs.flash > 0 ? '#ffffff' : '#4a3d38', rng);
        glowDot(ctx, fs.x, fs.y, 16, '#ff8a1a', 0.6);
      }
      // body
      ctx.fillStyle = f ? '#fff' : '#2a201d'; Draw.oct(ctx, b.x, b.y, 62); ctx.fill();
      ctx.fillStyle = f ? '#fff' : '#3d322e'; Draw.oct(ctx, b.x - 3, b.y - 3, 54); ctx.fill();
      // core glow
      glowDot(ctx, b.x, b.y, 46, '#ff6a1a', core.armor < 1 ? 0.5 : 1);
      ctx.fillStyle = f ? '#fff' : `hsl(${28 + Math.sin(b.t * 6) * 8},100%,${core.armor < 1 ? 35 : 58}%)`;
      ctx.beginPath(); ctx.arc(b.x, b.y, 18, 0, TAU); ctx.fill();
      // armour plates
      for (let i = 0; i < 4; i++) {
        const p = b.get('p' + i);
        if (p.dead) continue;
        ctx.fillStyle = p.flash > 0 ? '#fff' : '#574a44'; Draw.oct(ctx, p.x, p.y, 18); ctx.fill();
        ctx.strokeStyle = '#ff7a1a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(p.x - 8, p.y - 4); ctx.lineTo(p.x + 2, p.y + 2); ctx.lineTo(p.x + 9, p.y - 6); ctx.stroke();
      }
      // eyes
      ctx.fillStyle = '#ffe066'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(b.x + s * 14, b.y + 40, 5, 3, 0, 0, TAU); ctx.fill(); }
    },
  },

  lavaDrill: {
    name: 'LAVA DRILL', w: 160, h: 180, homeY: 200, ground: true,
    create(b) {
      b.part('core', 0, 0, 28, 115, { score: 3200, coins: 12 });
      b.part('ventL', -42, 26, 12, 20, { score: 400, coins: 3, vital: false });
      b.part('ventR', 42, 26, 12, 20, { score: 400, coins: 3, vital: false });
      b.mode = 'up'; b.modeT = 0; b.spin = 0; b.dig = 0; b.ty = 200;
    },
    update(b, dt, g) {
      b.dt = dt; b.modeT += dt; b.spin += dt * (b.mode === 'up' ? 10 : 20);
      const hard = b.hpFrac < 0.5;
      if (b.mode === 'up' && b.modeT > (hard ? 4 : 5)) {
        b.mode = 'down'; b.modeT = 0;
        for (const p of b.parts) { p.invuln = true; p.ghost = true; }
        FX.explosion(b.x, b.y, 1.2, ['#6b5a4a', '#3a302b', '#ff8a1a']); Sound.play('bombHit');
      } else if (b.mode === 'down') {
        const p = g.player;
        b.x = U.lerp(b.x, p.x, dt * 1.4); b.ty = U.clamp(p.y - 190, 140, 330); b.y = U.lerp(b.y, b.ty, dt * 1.4);
        if (Math.random() < 0.5) FX.smoke(b.x + U.rand(-16, 16), b.y + U.rand(-16, 16), 1, 'rgba(110,90,75,0.7)');
        if (b.modeT > 2.6) {
          b.mode = 'up'; b.modeT = 0;
          for (const pp of b.parts) { pp.invuln = false; pp.ghost = false; }
          FX.explosion(b.x, b.y, 2, ['#ffe066', '#ff8a1a', '#ff3b1f']); FX.addShake(10); Sound.play('bigExplode');
          b.ring(b.x, b.y, hard ? 22 : 16, 160, b.t, { color: '#ff8a1a' });
          for (let i = 0; i < 4; i++) g.enemyLob(b.x, b.y, b.x + U.rand(-150, 150), b.y + U.rand(80, 300), 1.1 + i * 0.1, { radius: 28, color: '#ff8a1a' });
        }
      }
      if (b.mode === 'up') {
        every(b, 'spiral', hard ? 0.12 : 0.16, () => { for (let k = 0; k < 3; k++) g.enemyShot(b.x, b.y, b.spin * 0.3 + k * TAU / 3, 150, { color: '#ffb02d' }); });
        for (const n of ['ventL', 'ventR']) { const v = b.get(n); if (!v.dead) every(b, n, 1.6, () => g.aimShot(v, 240)); }
      }
    },
    draw(ctx, b, g) {
      const core = b.get('core'), f = core.flash > 0, c = g.theme.boss, p = f ? FLASH : c;
      if (b.mode === 'down') {
        ctx.fillStyle = 'rgba(40,30,25,0.8)'; ctx.beginPath(); ctx.ellipse(b.x, b.y, 34, 26, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#ff7a1a'; ctx.lineWidth = 2;
        for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + b.t; ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x + Math.cos(a) * 30, b.y + Math.sin(a) * 22); ctx.stroke(); }
        ctx.strokeStyle = `rgba(255,60,40,${0.4 + 0.4 * Math.sin(b.t * 12)})`; ctx.beginPath(); ctx.arc(b.x, b.y, 46, 0, TAU); ctx.stroke();
        return;
      }
      Draw.shadow(ctx, b.x + 8, b.y + 12, 60, 70, 0.35);
      for (const s of [-1, 1]) { ctx.fillStyle = '#1a1210'; Draw.rrect(ctx, b.x + s * 46 - 10, b.y - 60, 20, 110, 6); ctx.fill(); }
      ctx.fillStyle = p.dark; Draw.rrect(ctx, b.x - 40, b.y - 62, 80, 96, 14); ctx.fill();
      ctx.fillStyle = p.body; Draw.rrect(ctx, b.x - 34, b.y - 56, 68, 84, 12); ctx.fill();
      ctx.fillStyle = p.accent; ctx.fillRect(b.x - 34, b.y - 20, 68, 6);
      // drill head (front = down)
      ctx.save(); ctx.translate(b.x, b.y + 40); ctx.rotate(b.spin);
      ctx.fillStyle = f ? '#fff' : '#8a8f99'; ctx.beginPath(); ctx.arc(0, 0, 30, 0, TAU); ctx.fill();
      ctx.fillStyle = f ? '#fff' : '#c9ced6';
      for (let i = 0; i < 8; i++) { ctx.save(); ctx.rotate(i * TAU / 8); ctx.beginPath(); ctx.moveTo(-5, 18); ctx.lineTo(0, 34); ctx.lineTo(5, 18); ctx.fill(); ctx.restore(); }
      ctx.fillStyle = '#ff8a1a'; ctx.beginPath(); ctx.arc(0, 0, 9, 0, TAU); ctx.fill();
      ctx.restore();
      for (const n of ['ventL', 'ventR']) {
        const v = b.get(n);
        if (v.dead) { wreck(ctx, v, 9); continue; }
        ctx.fillStyle = v.flash > 0 ? '#fff' : '#2a2220'; ctx.beginPath(); ctx.arc(v.x, v.y, 11, 0, TAU); ctx.fill();
        glowDot(ctx, v.x, v.y, 14, '#ff8a1a', 0.7 + 0.3 * Math.sin(b.t * 9));
      }
    },
  },

  dragonMech: {
    name: 'INFERNO DRAGON MECH', w: 280, h: 260, homeY: 175,
    create(b) {
      b.part('head', 0, 62, 26, 330, { score: 7500, coins: 26 });
      b.part('wingL', -100, -6, 22, 50, { score: 1000, coins: 5, vital: false });
      b.part('wingR', 100, -6, 22, 50, { score: 1000, coins: 5, vital: false });
      b.part('tail', 0, -96, 16, 45, { score: 900, coins: 4, vital: false });
      b.flap = 0; b.tx = W / 2;
    },
    update(b, dt, g) {
      b.dt = dt; b.flap += dt * 4;
      const head = b.get('head');
      const ph = phaseOf(b, head.hp / head.maxHp, 'THE DRAGON TAKES FLIGHT!', 'INFERNO MODE!', g);
      if (b.dive) {
        const d = b.dive; d.t += dt;
        if (d.t < 0.9) b.x += Math.sin(d.t * 50) * 1.5;
        else if (d.t < 1.5) b.y = U.approach(b.y, 400, 520 * dt);
        else { b.y = U.approach(b.y, b.homeY, 220 * dt); if (b.y <= b.homeY) b.dive = null; }
      } else {
        every(b, 'move', 2.8, () => { b.tx = U.rand(140, W - 140); });
        b.x = U.lerp(b.x, b.tx, dt * 0.9);
        b.y = b.homeY + Math.sin(b.t * 1.4) * 16;
        if (ph >= 2) every(b, 'dive', ph === 3 ? 7 : 9, () => { b.dive = { t: 0 }; Sound.play('warning'); FX.text(b.x, b.y + 90, 'DIVE!', '#ff5a3c', 16, 1); });
      }
      for (const n of ['wingL', 'wingR']) {
        const w = b.get(n);
        w.oy = -6 + Math.sin(b.flap) * 8;
        if (!w.dead) every(b, n, ph === 3 ? 1.6 : 2.2, () => b.fan(w.x, w.y, b.aimAt(w.x, w.y), 3, 0.4, 220, { color: '#ffb02d' }));
      }
      const tail = b.get('tail');
      tail.ox = Math.sin(b.t * 2) * 18;
      if (!tail.dead) every(b, 'tailMines', 3.5, () => g.enemyShot(tail.x, tail.y, Math.PI / 2 + U.rand(-0.6, 0.6), 90, { kind: 'mine', r: 8, life: 9, dmg: 2, color: '#ff8a1a' }));
      // fire breath sweep
      every(b, 'breath', ph === 3 ? 4.2 : 6, () => {
        if (b.dive) return;
        const base = b.aimAt(head.x, head.y), dir = Math.random() < 0.5 ? -1 : 1;
        const bm = b.beam(head.x, head.y + 20, base - dir * 0.7, { w: 26, warn: 0.8, dur: 1.5, color: '#ff6a1a', len: 520 });
        bm.follow = (beam, d) => { beam.x = head.x; beam.y = head.y + 20; if (beam.t > beam.warn) beam.a += dir * 0.95 * d; };
      });
      if (ph >= 2) every(b, 'rings', 3, () => b.ring(head.x, head.y, 20, 150, b.t, { color: '#ffb02d' }));
      if (ph === 3) every(b, 'spiral', 0.1, () => g.enemyShot(b.x, b.y, b.t * 3, 160, { color: '#ff8a1a', r: 4 }));
    },
    draw(ctx, b, g) {
      const c = g.theme.boss, head = b.get('head'), f = head.flash > 0, p = f ? FLASH : c;
      if (b.dive && b.dive.t < 0.9) { ctx.fillStyle = `rgba(255,60,40,${0.12 + 0.12 * Math.sin(b.t * 30)})`; ctx.fillRect(b.x - 60, b.y, 120, H); }
      Draw.shadow(ctx, b.x + 30, b.y + 60, 130, 50, 0.2);
      // wings
      for (const s of [-1, 1]) {
        const w = b.get(s < 0 ? 'wingL' : 'wingR'), wp = w.flash > 0 ? FLASH : c;
        const fl = Math.sin(b.flap) * 10;
        ctx.fillStyle = w.dead ? '#2a201d' : wp.body;
        ctx.strokeStyle = w.dead ? '#111' : wp.dark; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(b.x + s * 22, b.y - 30); ctx.lineTo(b.x + s * 150, b.y - 60 + fl); ctx.lineTo(b.x + s * 135, b.y + 10 + fl); ctx.lineTo(b.x + s * 100, b.y + 30 + fl); ctx.lineTo(b.x + s * 60, b.y + 20); ctx.lineTo(b.x + s * 22, b.y + 20); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = w.dead ? '#111' : '#ff8a3a'; ctx.lineWidth = 2;
        for (let i = 1; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(b.x + s * 24, b.y - 20); ctx.lineTo(b.x + s * (60 + i * 28), b.y - 50 + i * 18 + fl); ctx.stroke(); }
        if (!w.dead) glowDot(ctx, w.x, w.y, 18, '#ff8a1a', 0.8);
      }
      // tail
      const tail = b.get('tail');
      for (let i = 0; i < 6; i++) { const k = i / 6; ctx.fillStyle = p.dark; ctx.beginPath(); ctx.arc(U.lerp(b.x, tail.x, k), U.lerp(b.y - 30, tail.y, k), 12 - i, 0, TAU); ctx.fill(); }
      if (tail.dead) wreck(ctx, tail, 10); else { ctx.fillStyle = tail.flash > 0 ? '#fff' : c.accent; ctx.beginPath(); ctx.moveTo(tail.x, tail.y - 18); ctx.lineTo(tail.x + 12, tail.y + 6); ctx.lineTo(tail.x - 12, tail.y + 6); ctx.fill(); }
      // body
      ctx.fillStyle = p.dark; ctx.beginPath(); ctx.ellipse(b.x, b.y, 34, 52, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = p.body; ctx.beginPath(); ctx.ellipse(b.x, b.y - 2, 28, 46, 0, 0, TAU); ctx.fill();
      for (let i = -2; i <= 2; i++) { ctx.fillStyle = p.light; ctx.fillRect(b.x - 16 + Math.abs(i) * 3, b.y + i * 14 - 2, 32 - Math.abs(i) * 6, 4); }
      glowDot(ctx, b.x, b.y, 24, '#ff6a1a', 0.7 + 0.3 * Math.sin(b.t * 5));
      // neck + head
      ctx.strokeStyle = p.dark; ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(b.x, b.y + 30); ctx.lineTo(head.x, head.y - 10); ctx.stroke();
      ctx.fillStyle = p.dark; ctx.beginPath(); ctx.moveTo(head.x - 22, head.y - 14); ctx.lineTo(head.x + 22, head.y - 14); ctx.lineTo(head.x + 12, head.y + 30); ctx.lineTo(head.x - 12, head.y + 30); ctx.closePath(); ctx.fill();
      ctx.fillStyle = p.body; ctx.beginPath(); ctx.moveTo(head.x - 17, head.y - 10); ctx.lineTo(head.x + 17, head.y - 10); ctx.lineTo(head.x + 9, head.y + 24); ctx.lineTo(head.x - 9, head.y + 24); ctx.closePath(); ctx.fill();
      for (const s of [-1, 1]) { ctx.fillStyle = p.dark; ctx.beginPath(); ctx.moveTo(head.x + s * 14, head.y - 12); ctx.lineTo(head.x + s * 26, head.y - 34); ctx.lineTo(head.x + s * 8, head.y - 14); ctx.fill(); }
      ctx.fillStyle = f ? '#fff' : '#ffe066'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(head.x + s * 9, head.y + 4, 4, 2.5, s * 0.4, 0, TAU); ctx.fill(); }
      glowDot(ctx, head.x, head.y + 28, 12, '#ff8a1a', 0.8);
    },
  },

  // ======================= LEVEL 7: NEON CITY =======================
  hoverPolice: {
    name: 'HOVER POLICE', w: 180, h: 150, homeY: 160,
    create(b) {
      b.part('core', 0, 0, 30, 115, { score: 3200, coins: 12 });
      b.part('gun', 0, 40, 12, 22, { score: 500, coins: 3, vital: false });
      b.part('bay', 0, -40, 14, 26, { score: 600, coins: 3, vital: false });
      b.sx = W / 2; b.sy = H - 150; b.lock = 0; b.burst = 0;
    },
    update(b, dt, g) {
      b.dt = dt;
      const p = g.player, hard = b.hpFrac < 0.5;
      b.x = U.lerp(b.x, U.clamp(p.x, 100, W - 100), dt * 0.8);
      b.y = b.homeY + Math.sin(b.t * 1.7) * 18;
      // spotlight chases the player; stay in it too long and it locks on
      b.sx = U.lerp(b.sx, p.x, dt * (hard ? 1.3 : 0.9)); b.sy = U.lerp(b.sy, p.y, dt * (hard ? 1.3 : 0.9));
      const inLight = !p.dead && U.dist(p.x, p.y, b.sx, b.sy) < 46;
      b.lock = inLight ? b.lock + dt : Math.max(0, b.lock - dt * 2);
      if (b.lock > 0.9) { b.lock = 0; b.burst = 8; Sound.play('warning'); FX.text(p.x, p.y - 40, 'LOCKED!', '#ff2bd6', 15, 0.8); }
      if (b.burst > 0) every(b, 'burstShot', 0.07, () => { b.burst--; g.enemyShot(b.x, b.y + 30, b.aimAt(b.x, b.y) + U.rand(-0.04, 0.04), 300, { r: 3.5 }); });
      const gun = b.get('gun');
      if (!gun.dead) every(b, 'gun', 1.7, () => b.fan(gun.x, gun.y, b.aimAt(gun.x, gun.y), 3, 0.35, 230));
      const bay = b.get('bay');
      if (!bay.dead) every(b, 'drones', hard ? 3.5 : 4.5, () => { for (const s of [-1, 1]) g.addEnemy(makeEnemy('drone', bay.x + s * 20, bay.y)); });
      if (hard) every(b, 'ring', 2.6, () => b.ring(b.x, b.y, 16, 160, b.t));
    },
    draw(ctx, b, g) {
      const c = g.theme.boss, core = b.get('core'), f = core.flash > 0, p = f ? FLASH : c;
      // spotlight
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = `rgba(220,240,255,${0.07 + b.lock * 0.12})`;
      ctx.beginPath(); ctx.moveTo(b.x - 10, b.y + 40); ctx.lineTo(b.sx - 46, b.sy); ctx.lineTo(b.sx + 46, b.sy); ctx.lineTo(b.x + 10, b.y + 40); ctx.fill();
      ctx.fillStyle = `rgba(230,245,255,${0.16 + b.lock * 0.3})`; ctx.beginPath(); ctx.arc(b.sx, b.sy, 46, 0, TAU); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
      if (b.lock > 0) { ctx.strokeStyle = '#ff2bd6'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(b.sx, b.sy, 46, -Math.PI / 2, -Math.PI / 2 + TAU * b.lock / 0.9); ctx.stroke(); }
      Draw.shadow(ctx, b.x + 24, b.y + 40, 70, 30, 0.2);
      ctx.fillStyle = p.dark; Draw.rrect(ctx, b.x - 74, b.y - 34, 148, 68, 30); ctx.fill();
      ctx.fillStyle = f ? '#fff' : '#e8ecf4'; Draw.rrect(ctx, b.x - 66, b.y - 28, 132, 56, 26); ctx.fill();
      ctx.fillStyle = p.body; Draw.rrect(ctx, b.x - 66, b.y - 6, 132, 12, 6); ctx.fill();
      ctx.fillStyle = f ? '#fff' : c.glass; Draw.rrect(ctx, b.x - 26, b.y + 8, 52, 16, 7); ctx.fill();
      // light bar
      const on = Math.floor(b.t * 8) % 2;
      ctx.fillStyle = on ? '#ff2b4a' : '#5a1020'; Draw.rrect(ctx, b.x - 30, b.y - 22, 28, 9, 4); ctx.fill();
      ctx.fillStyle = on ? '#1e3a8a' : '#2b8cff'; Draw.rrect(ctx, b.x + 2, b.y - 22, 28, 9, 4); ctx.fill();
      glowDot(ctx, b.x + (on ? -16 : 16), b.y - 18, 30, on ? '#ff2b4a' : '#2b8cff', 0.6);
      // hover jets
      for (const s of [-1, 1]) glowDot(ctx, b.x + s * 58, b.y + 24, 14, '#2bf0ff', 0.8);
      const gun = b.get('gun'), bay = b.get('bay');
      if (gun.dead) wreck(ctx, gun, 9); else Draw.turret(ctx, gun.x, gun.y, b.aimAt(gun.x, gun.y), g.theme.enemy, { scale: 0.7, flash: gun.flash > 0 });
      if (bay.dead) wreck(ctx, bay, 10); else { ctx.fillStyle = bay.flash > 0 ? '#fff' : '#1c1f2b'; Draw.rrect(ctx, bay.x - 16, bay.y - 10, 32, 20, 5); ctx.fill(); ctx.fillStyle = c.accent; ctx.fillRect(bay.x - 12, bay.y - 2, 24, 4); }
    },
  },

  laserGrid: {
    name: 'ROOFTOP LASER GRID', w: 420, h: 200, homeY: 150, ground: true,
    create(b) {
      b.part('core', 0, 0, 26, 125, { score: 3200, coins: 12, armor: 0.35 });
      b.part('eTL', -180, -40, 15, 28, { score: 600, coins: 3, vital: false });
      b.part('eTR', 180, -40, 15, 28, { score: 600, coins: 3, vital: false });
      b.part('eBL', -190, 90, 15, 28, { score: 600, coins: 3, vital: false });
      b.part('eBR', 190, 90, 15, 28, { score: 600, coins: 3, vital: false });
      b.dish = 0;
    },
    enter(b, dt) { b.x = W / 2; b.y = U.approach(b.y, 150, 90 * dt); return b.y >= 150; },
    update(b, dt, g) {
      b.dt = dt; b.dish += dt * 1.5;
      const core = b.get('core');
      const em = ['eTL', 'eTR', 'eBL', 'eBR'].filter((n) => b.alive(n)).map((n) => b.get(n));
      core.armor = em.length ? 0.35 : 1;
      const hard = b.hpFrac < 0.5 || em.length < 2;
      b.y = 150 + Math.sin(b.t * 0.5) * 6;
      every(b, 'pattern', hard ? 3.4 : 4.2, () => {
        if (!em.length) return;
        const kind = U.pick(['sweep', 'aim', 'cross']);
        if (kind === 'sweep') {
          // a sweeping fence with a gap: get into the gap!
          const gap = U.rand(90, W - 90), gw = 70;
          const L = em.find((e) => e.ox < 0) || em[0], R = em.find((e) => e.ox > 0) || em[0];
          const mk = (src, toX) => {
            const bm = b.beam(src.x, src.y, src.x < toX ? 0 : Math.PI, { w: 14, warn: 1.0, dur: 2.2, color: '#ff2bd6', len: Math.abs(toX - src.x) });
            bm.follow = (beam, d) => { beam.x = src.x; if (beam.t > beam.warn) beam.y += 150 * d; else beam.y = src.y + 40; };
            bm.y = src.y + 40;
          };
          mk(L, gap - gw / 2); mk(R, gap + gw / 2);
        } else if (kind === 'aim') {
          for (const e of em) b.beam(e.x, e.y, b.aimAt(e.x, e.y), { w: 10, warn: 1.1, dur: 0.5, color: '#2bf0ff' });
        } else {
          for (const e of em) if (e.oy < 0) b.beam(e.x, e.y, e.ox < 0 ? 1.1 : Math.PI - 1.1, { w: 12, warn: 1.0, dur: 0.9, color: '#ffe14d' });
        }
      });
      every(b, 'coreFan', 2.2, () => b.fan(core.x, core.y + 20, b.aimAt(core.x, core.y), hard ? 7 : 5, 1.0, 200));
      if (hard) every(b, 'coreRing', 3, () => b.ring(core.x, core.y, 18, 150, b.t));
    },
    draw(ctx, b, g) {
      const c = g.theme.boss, core = b.get('core'), f = core.flash > 0, p = f ? FLASH : c;
      // rooftop slab
      ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(b.x - 225, b.y - 75, 450, 200);
      ctx.fillStyle = '#26263a'; ctx.fillRect(b.x - 220, b.y - 70, 440, 190);
      ctx.strokeStyle = 'rgba(255,43,214,0.5)'; ctx.lineWidth = 2; ctx.strokeRect(b.x - 214, b.y - 64, 428, 178);
      ctx.strokeStyle = 'rgba(255,255,255,0.05)';
      for (let x = -200; x <= 200; x += 40) { ctx.beginPath(); ctx.moveTo(b.x + x, b.y - 64); ctx.lineTo(b.x + x, b.y + 114); ctx.stroke(); }
      // mast + dish
      ctx.fillStyle = p.dark; Draw.oct(ctx, b.x, b.y, 34); ctx.fill();
      ctx.fillStyle = p.body; Draw.oct(ctx, b.x, b.y, 28); ctx.fill();
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.dish);
      ctx.fillStyle = f ? '#fff' : '#d0d6dc'; ctx.beginPath(); ctx.ellipse(0, 0, 24, 9, 0, 0, TAU); ctx.fill();
      ctx.restore();
      glowDot(ctx, b.x, b.y, 18, core.armor < 1 ? '#ff2bd6' : '#2bf0ff', 0.9);
      for (const n of ['eTL', 'eTR', 'eBL', 'eBR']) {
        const e = b.get(n);
        ctx.strokeStyle = e.dead ? '#333' : 'rgba(43,240,255,0.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        if (e.dead) { wreck(ctx, e, 11); continue; }
        ctx.fillStyle = e.flash > 0 ? '#fff' : '#1c1f2b'; Draw.oct(ctx, e.x, e.y, 17); ctx.fill();
        glowDot(ctx, e.x, e.y, 16, '#ff2bd6', 0.6 + 0.4 * Math.sin(b.t * 6 + e.ox));
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(e.x, e.y, 4, 0, TAU); ctx.fill();
      }
    },
  },

  titan: {
    name: 'TITAN ROBOT', w: 320, h: 240, homeY: 160, ground: true,
    create(b) {
      b.part('head', 0, -6, 30, 340, { score: 7500, coins: 26, armor: 0.45 });
      b.part('fistL', -124, 76, 26, 55, { score: 1000, coins: 5, vital: false });
      b.part('fistR', 124, 76, 26, 55, { score: 1000, coins: 5, vital: false });
      b.part('podL', -92, -46, 16, 36, { score: 700, coins: 4, vital: false });
      b.part('podR', 92, -46, 16, 36, { score: 700, coins: 4, vital: false });
      b.slams = {};
    },
    update(b, dt, g) {
      b.dt = dt;
      const head = b.get('head');
      head.armor = (b.alive('fistL') || b.alive('fistR')) ? 0.45 : 1;
      const ph = phaseOf(b, head.hp / head.maxHp, 'TITAN OVERDRIVE!', 'TITAN CRITICAL!', g);
      b.x = W / 2 + Math.sin(b.t * 0.4) * 40;
      b.y = b.homeY + Math.sin(b.t * 0.8) * 8;
      // fist slams onto your position
      for (const n of ['fistL', 'fistR']) {
        const f = b.get(n), home = n === 'fistL' ? [-124, 76] : [124, 76];
        const s = b.slams[n];
        if (f.dead) continue;
        if (!s) { f.ox = U.lerp(f.ox, home[0], dt * 3); f.oy = U.lerp(f.oy, home[1], dt * 3); continue; }
        s.t += dt;
        if (s.t < 1) { f.ox = U.lerp(f.ox, s.tx - b.x, dt * 4); f.oy = U.lerp(f.oy, s.ty - b.y - 40, dt * 4); }
        else if (!s.hit) {
          s.hit = true; f.ox = s.tx - b.x; f.oy = s.ty - b.y;
          FX.explosion(s.tx, s.ty, 1.6, ['#ccc', '#888', '#ffd23f']); FX.addShake(12); Sound.play('pound');
          b.ring(s.tx, s.ty, ph === 1 ? 12 : 18, 150, b.t);
          const p = g.player; if (!p.dead && U.dist(p.x, p.y, s.tx, s.ty) < 56) p.hurt(2);
        } else if (s.t > 1.6) b.slams[n] = null;
      }
      every(b, 'slam', ph === 1 ? 4 : 2.8, () => {
        const free = ['fistL', 'fistR'].filter((n) => b.alive(n) && !b.slams[n]);
        if (!free.length) return;
        const n = U.pick(free), p = g.player;
        b.slams[n] = { t: 0, tx: U.clamp(p.x, 40, W - 40), ty: U.clamp(p.y, 260, H - 60), hit: false };
      });
      // eye laser tracks you
      every(b, 'eye', ph === 3 ? 4 : 5.5, () => {
        const bm = b.beam(head.x, head.y + 20, b.aimAt(head.x, head.y), { w: 18, warn: 0.9, dur: 1.6, color: '#ff2bd6' });
        bm.follow = (beam, d) => { beam.x = head.x; beam.y = head.y + 20; if (beam.t > beam.warn) beam.a += U.clamp(U.angDiff(beam.a, b.aimAt(head.x, head.y)), -0.7 * d, 0.7 * d); };
      });
      for (const n of ['podL', 'podR']) {
        const pd = b.get(n);
        if (!pd.dead) every(b, n, 4.4, () => { for (let i = 0; i < 3; i++) g.enemyShot(pd.x, pd.y, -Math.PI / 2 + (i - 1) * 0.5, 160, { kind: 'emissile', r: 5, homing: 1.5, speed: 220, life: 5, dmg: 1.5 }); Sound.play('missile'); });
      }
      if (ph >= 2) every(b, 'fan', 2.2, () => b.fan(head.x, head.y + 30, b.aimAt(head.x, head.y), 7, 1.1, 200));
      if (ph === 3) every(b, 'spiral', 0.11, () => { for (const k of [0, Math.PI]) g.enemyShot(head.x, head.y, b.t * 2.2 + k, 160, { r: 4 }); });
    },
    draw(ctx, b, g) {
      const c = g.theme.boss, head = b.get('head'), f = head.flash > 0, p = f ? FLASH : c;
      for (const n of ['fistL', 'fistR']) {
        const s = b.slams[n];
        if (s && !s.hit) { ctx.strokeStyle = `rgba(255,43,214,${0.4 + 0.5 * (s.t)})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(s.tx, s.ty, 56, 0, TAU); ctx.stroke(); ctx.fillStyle = `rgba(255,43,214,${0.15 * s.t})`; ctx.fill(); }
      }
      Draw.shadow(ctx, b.x + 14, b.y + 20, 150, 80, 0.3);
      // arms
      for (const n of ['fistL', 'fistR']) {
        const fs = b.get(n), sx = b.x + (n === 'fistL' ? -96 : 96);
        ctx.strokeStyle = p.dark; ctx.lineWidth = 22; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(sx, b.y - 20); ctx.lineTo(fs.x, fs.y - 10); ctx.stroke();
        ctx.strokeStyle = p.body; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(sx, b.y - 20); ctx.lineTo(fs.x, fs.y - 10); ctx.stroke();
        if (fs.dead) { wreck(ctx, fs, 20); continue; }
        const fp = fs.flash > 0 ? FLASH : c;
        ctx.fillStyle = fp.dark; Draw.rrect(ctx, fs.x - 28, fs.y - 26, 56, 52, 12); ctx.fill();
        ctx.fillStyle = fp.body; Draw.rrect(ctx, fs.x - 23, fs.y - 21, 46, 42, 10); ctx.fill();
        ctx.fillStyle = fp.light; for (let i = 0; i < 4; i++) ctx.fillRect(fs.x - 20 + i * 11, fs.y + 10, 8, 8);
      }
      // shoulders + torso
      ctx.fillStyle = p.dark; Draw.rrect(ctx, b.x - 120, b.y - 74, 240, 110, 26); ctx.fill();
      ctx.fillStyle = p.body; Draw.rrect(ctx, b.x - 112, b.y - 66, 224, 94, 22); ctx.fill();
      ctx.fillStyle = p.light; Draw.rrect(ctx, b.x - 100, b.y - 60, 200, 10, 5); ctx.fill();
      ctx.strokeStyle = U.rgba(c.accent, 0.8); ctx.lineWidth = 2; ctx.strokeRect(b.x - 104, b.y - 58, 208, 80);
      for (const n of ['podL', 'podR']) {
        const pd = b.get(n);
        if (pd.dead) { wreck(ctx, pd, 12); continue; }
        ctx.fillStyle = pd.flash > 0 ? '#fff' : '#1c1f2b'; Draw.rrect(ctx, pd.x - 18, pd.y - 14, 36, 28, 6); ctx.fill();
        ctx.fillStyle = c.accent; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(pd.x - 10 + i * 10, pd.y, 3.5, 0, TAU); ctx.fill(); }
      }
      // head with visor
      ctx.fillStyle = p.dark; Draw.rrect(ctx, head.x - 34, head.y - 30, 68, 60, 16); ctx.fill();
      ctx.fillStyle = p.body; Draw.rrect(ctx, head.x - 28, head.y - 24, 56, 48, 13); ctx.fill();
      ctx.fillStyle = f ? '#fff' : (head.armor < 1 ? '#ff2bd6' : '#2bf0ff'); Draw.rrect(ctx, head.x - 22, head.y + 6, 44, 10, 5); ctx.fill();
      glowDot(ctx, head.x, head.y + 11, 26, head.armor < 1 ? '#ff2bd6' : '#2bf0ff', 0.6);
    },
  },

  // ======================= LEVEL 8: STORM SKIES =======================
  warBlimp: {
    name: 'WAR BLIMP', w: 200, h: 300, homeY: 190,
    create(b) {
      b.part('gondola', 0, 50, 24, 120, { score: 3400, coins: 12 });
      b.part('engL', -64, -40, 14, 26, { score: 500, coins: 3, vital: false });
      b.part('engR', 64, -40, 14, 26, { score: 500, coins: 3, vital: false });
      b.part('bay', 0, -20, 16, 32, { score: 700, coins: 4, vital: false });
      b.prop = 0; b.side = 1;
    },
    update(b, dt, g) {
      b.dt = dt; b.prop += dt * 20;
      const engines = (b.alive('engL') ? 1 : 0) + (b.alive('engR') ? 1 : 0);
      const hard = b.hpFrac < 0.5;
      b.x = W / 2 + Math.sin(b.t * (0.2 + engines * 0.15)) * 100;
      b.y = b.homeY + (2 - engines) * 18 + Math.sin(b.t * 0.7) * 10;
      b.tilt = (2 - engines) * 0.06 * (b.alive('engL') ? 1 : -1);
      const gd = b.get('gondola');
      every(b, 'broadside', 1.4, () => { b.side *= -1; b.fan(gd.x + b.side * 20, gd.y, Math.PI / 2 + b.side * 0.7, 5, 0.6, 190); });
      every(b, 'aim', 2, () => { for (let i = 0; i < 3; i++) g.later(i * 0.1, () => g.aimShot(gd, 250, { r: 3.5 })); });
      const bay = b.get('bay');
      if (!bay.dead) every(b, 'bombs', hard ? 2 : 2.7, () => { for (let i = 0; i < 3; i++) g.enemyLob(bay.x, bay.y, U.rand(40, W - 40), U.rand(H * 0.45, H - 40), 1.4 + i * 0.12, { radius: 30 }); });
      for (const n of ['engL', 'engR']) { const e = b.get(n); if (!e.dead) every(b, n, 2.5, () => g.aimShot(e, 220)); }
      if (hard) every(b, 'ring', 2.8, () => b.ring(gd.x, gd.y, 18, 150, b.t));
    },
    draw(ctx, b, g) {
      const c = g.theme.boss, gd = b.get('gondola'), f = gd.flash > 0, p = f ? FLASH : c;
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.tilt || 0);
      Draw.shadow(ctx, 40, 70, 80, 150, 0.18);
      // fins
      ctx.fillStyle = p.dark;
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 20, -120); ctx.lineTo(s * 60, -150); ctx.lineTo(s * 40, -100); ctx.closePath(); ctx.fill(); }
      // envelope
      ctx.fillStyle = p.dark; ctx.beginPath(); ctx.ellipse(0, -10, 62, 145, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = p.body; ctx.beginPath(); ctx.ellipse(0, -12, 55, 138, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = U.rgba(p.dark, 0.6); ctx.lineWidth = 2;
      for (const x of [-30, 0, 30]) { ctx.beginPath(); ctx.ellipse(0, -12, Math.abs(x) + 1, 138, 0, 0, TAU); ctx.stroke(); }
      ctx.fillStyle = U.rgba(p.light, 0.6); ctx.beginPath(); ctx.ellipse(-20, -40, 12, 90, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = c.accent; ctx.fillRect(-55, 20, 110, 8);
      ctx.restore();
      // gondola
      ctx.fillStyle = p.dark; Draw.rrect(ctx, gd.x - 22, gd.y - 26, 44, 60, 10); ctx.fill();
      ctx.fillStyle = f ? '#fff' : c.glass; for (let i = 0; i < 3; i++) ctx.fillRect(gd.x - 14, gd.y - 14 + i * 12, 28, 5);
      const bay = b.get('bay');
      if (bay.dead) wreck(ctx, bay, 12); else { ctx.fillStyle = bay.flash > 0 ? '#fff' : '#1c1a24'; Draw.rrect(ctx, bay.x - 16, bay.y - 12, 32, 24, 5); ctx.fill(); ctx.strokeStyle = c.accent; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(bay.x, bay.y - 12); ctx.lineTo(bay.x, bay.y + 12); ctx.stroke(); }
      for (const n of ['engL', 'engR']) {
        const e = b.get(n);
        if (e.dead) { wreck(ctx, e, 10); if (Math.random() < 0.3) FX.smoke(e.x, e.y, 1, '#333'); continue; }
        ctx.fillStyle = e.flash > 0 ? '#fff' : p.dark; Draw.rrect(ctx, e.x - 10, e.y - 16, 20, 32, 8); ctx.fill();
        ctx.strokeStyle = 'rgba(30,30,30,0.6)'; ctx.lineWidth = 3;
        for (let i = 0; i < 2; i++) { const a = b.prop + i * Math.PI / 2; ctx.beginPath(); ctx.moveTo(e.x + Math.cos(a) * 18, e.y + 18 + Math.sin(a) * 5); ctx.lineTo(e.x - Math.cos(a) * 18, e.y + 18 - Math.sin(a) * 5); ctx.stroke(); }
      }
    },
  },

  teslaTower: {
    name: 'TESLA TOWER', w: 300, h: 220, homeY: 160, ground: true,
    create(b) {
      b.part('core', 0, 0, 30, 125, { score: 3400, coins: 12, armor: 0.3 });
      b.part('pyA', -140, 70, 16, 30, { score: 600, coins: 3, vital: false });
      b.part('pyB', 140, 70, 16, 30, { score: 600, coins: 3, vital: false });
      b.part('pyC', 0, -80, 16, 30, { score: 600, coins: 3, vital: false });
      b.orbA = 0;
    },
    update(b, dt, g) {
      b.dt = dt; b.orbA += dt;
      const core = b.get('core');
      const py = ['pyA', 'pyB', 'pyC'].filter((n) => b.alive(n)).map((n) => b.get(n));
      core.armor = py.length ? 0.3 : 1;
      const hard = b.hpFrac < 0.5 || py.length === 0;
      b.x = W / 2 + Math.sin(b.t * 0.3) * 30;
      b.y = b.homeY + Math.sin(b.t * 0.6) * 6;
      // arcs between pylons / tower
      every(b, 'arc', hard ? 2.6 : 3.4, () => {
        const nodes = [core, ...py];
        if (nodes.length < 2) return;
        const a = U.pick(nodes), bb = U.pick(nodes.filter((n) => n !== a));
        const len = U.dist(a.x, a.y, bb.x, bb.y);
        b.beam(a.x, a.y, U.angle(a.x, a.y, bb.x, bb.y), { w: 12, warn: 0.7, dur: 1.2, color: '#9ad8ff', len });
      });
      every(b, 'zap', hard ? 2.2 : 3, () => b.beam(core.x, core.y, b.aimAt(core.x, core.y), { w: 10, warn: 0.9, dur: 0.35, color: '#c8e6ff' }));
      every(b, 'orbs', 2.4, () => b.ring(core.x, core.y, hard ? 14 : 10, 110, b.orbA, { color: '#9ad8ff', r: 6 }));
      for (const p of py) every(b, p.name, 2.6, () => g.aimShot(p, 220, { color: '#9ad8ff' }));
      if (hard) every(b, 'strike', 2.2, () => {
        const x = U.clamp(g.player.x + U.rand(-80, 80), 30, W - 30);
        b.beam(x, -10, Math.PI / 2, { w: 30, warn: 1.0, dur: 0.25, color: '#e8f2ff' });
      });
    },
    draw(ctx, b, g) {
      const c = g.theme.boss, core = b.get('core'), f = core.flash > 0;
      for (const n of ['pyA', 'pyB', 'pyC']) {
        const p = b.get(n);
        ctx.strokeStyle = p.dead ? '#333' : `rgba(150,210,255,${0.3 + 0.3 * Math.random()})`; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(core.x, core.y);
        for (let k = 1; k <= 5; k++) ctx.lineTo(U.lerp(core.x, p.x, k / 5) + (k < 5 ? U.rand(-8, 8) : 0), U.lerp(core.y, p.y, k / 5) + (k < 5 ? U.rand(-8, 8) : 0));
        ctx.stroke();
        if (p.dead) { wreck(ctx, p, 12); continue; }
        ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.arc(p.x + 4, p.y + 6, 18, 0, TAU); ctx.fill();
        ctx.fillStyle = p.flash > 0 ? '#fff' : '#5e5a6e'; ctx.beginPath(); ctx.arc(p.x, p.y, 16, 0, TAU); ctx.fill();
        for (let i = 0; i < 3; i++) { ctx.strokeStyle = '#c9b8a0'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(p.x, p.y, 12 - i * 4, 0, TAU); ctx.stroke(); }
        glowDot(ctx, p.x, p.y, 14, '#9ad8ff', 0.8);
      }
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.arc(b.x + 8, b.y + 12, 56, 0, TAU); ctx.fill();
      ctx.fillStyle = f ? '#fff' : c.dark; ctx.beginPath(); ctx.arc(b.x, b.y, 54, 0, TAU); ctx.fill();
      for (let i = 0; i < 5; i++) { ctx.strokeStyle = f ? '#fff' : (i % 2 ? '#b87333' : '#d9955a'); ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(b.x, b.y, 48 - i * 8, 0, TAU); ctx.stroke(); }
      glowDot(ctx, b.x, b.y, 44, core.armor < 1 ? '#ffffff' : '#9ad8ff', 0.6 + 0.4 * Math.sin(b.t * 10));
      ctx.fillStyle = '#e8f6ff'; ctx.beginPath(); ctx.arc(b.x, b.y, 9, 0, TAU); ctx.fill();
      if (Math.random() < 0.3) FX.spark(b.x + U.rand(-40, 40), b.y + U.rand(-40, 40), '#cfeaff', 2, 120, 0.25, 1.5);
    },
  },

  skyFortress: {
    name: 'SKY FORTRESS', w: 300, h: 340, homeY: 195,
    create(b) {
      b.part('bridge', 0, 70, 30, 340, { score: 8000, coins: 26, armor: 0.45 });
      [[-108, -80], [108, -80], [-108, 60], [108, 60]].forEach(([x, y], i) => b.part('prop' + i, x, y, 18, 40, { score: 700, coins: 4, vital: false }));
      b.part('cannL', -66, -6, 14, 32, { score: 700, coins: 4, vital: false });
      b.part('cannR', 66, -6, 14, 32, { score: 700, coins: 4, vital: false });
      b.rot = 0;
    },
    update(b, dt, g) {
      b.dt = dt; b.rot += dt * 18;
      const br = b.get('bridge');
      const props = [0, 1, 2, 3].filter((i) => b.alive('prop' + i)).length;
      br.armor = props >= 3 ? 0.45 : props >= 1 ? 0.7 : 1;
      const ph = phaseOf(b, br.hp / br.maxHp, 'ALL GUNS FIRING!', 'THE FORTRESS IS FALLING!', g);
      b.x = W / 2 + Math.sin(b.t * 0.3) * 50;
      b.y = b.homeY + Math.sin(b.t * 0.6) * 10 + (4 - props) * 4;
      for (const n of ['cannL', 'cannR']) {
        const cn = b.get(n), s = n === 'cannL' ? -1 : 1;
        if (!cn.dead) every(b, n, ph === 1 ? 2 : 1.4, () => b.fan(cn.x, cn.y, Math.PI / 2 + s * 0.45, 5, 0.5, 200));
      }
      every(b, 'missiles', 4, () => { for (let i = 0; i < 4; i++) g.enemyShot(br.x, br.y, Math.PI / 2 + (i - 1.5) * 0.4, 140, { kind: 'emissile', r: 5, homing: 1.4, speed: 220, life: 5, dmg: 1.5 }); Sound.play('missile'); });
      if (ph >= 2) {
        every(b, 'launch', 6, () => { for (const s of [-1, 1]) g.addEnemy(makeEnemy('fighter', b.x + s * 80, b.y + 40)); });
        every(b, 'beam', 6.5, () => {
          const dir = Math.random() < 0.5 ? 1 : -1;
          const bm = b.beam(br.x, br.y + 20, Math.PI / 2 - dir * 0.8, { w: 22, warn: 0.9, dur: 1.6, color: '#ffcc33' });
          bm.follow = (beam, d) => { beam.x = br.x; beam.y = br.y + 20; if (beam.t > beam.warn) beam.a += dir * 1.0 * d; };
        });
      }
      if (ph === 3) {
        every(b, 'spiral', 0.1, () => g.enemyShot(br.x, br.y, b.t * 2.6, 160, { r: 4 }));
        every(b, 'bombs', 3.2, () => { for (let i = 0; i < 5; i++) g.enemyLob(b.x, b.y, U.rand(40, W - 40), U.rand(H * 0.45, H - 40), 1.2 + i * 0.1, { radius: 30 }); });
      }
    },
    draw(ctx, b, g) {
      const c = g.theme.boss, br = b.get('bridge'), f = br.flash > 0, p = f ? FLASH : c;
      Draw.shadow(ctx, b.x + 40, b.y + 80, 150, 170, 0.18);
      // outriggers
      ctx.strokeStyle = p.dark; ctx.lineWidth = 10;
      for (const y of [-80, 60]) { ctx.beginPath(); ctx.moveTo(b.x - 108, b.y + y); ctx.lineTo(b.x + 108, b.y + y); ctx.stroke(); }
      // hull
      ctx.fillStyle = p.dark; Draw.rrect(ctx, b.x - 70, b.y - 150, 140, 290, 40); ctx.fill();
      ctx.fillStyle = p.body; Draw.rrect(ctx, b.x - 62, b.y - 142, 124, 274, 34); ctx.fill();
      ctx.fillStyle = '#7a6448'; Draw.rrect(ctx, b.x - 46, b.y - 120, 92, 160, 12); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1.5;
      for (let y = -116; y < 40; y += 10) { ctx.beginPath(); ctx.moveTo(b.x - 44, b.y + y); ctx.lineTo(b.x + 44, b.y + y); ctx.stroke(); }
      ctx.fillStyle = c.accent; ctx.fillRect(b.x - 62, b.y + 110, 124, 8);
      // bridge
      ctx.fillStyle = p.dark; Draw.rrect(ctx, br.x - 30, br.y - 22, 60, 50, 10); ctx.fill();
      ctx.fillStyle = f ? '#fff' : (br.armor < 1 ? `hsl(${45 + Math.sin(b.t * 8) * 10},100%,55%)` : c.glass);
      for (let i = 0; i < 3; i++) ctx.fillRect(br.x - 22, br.y - 12 + i * 12, 44, 6);
      for (const n of ['cannL', 'cannR']) {
        const cn = b.get(n);
        if (cn.dead) { wreck(ctx, cn, 11); continue; }
        Draw.turret(ctx, cn.x, cn.y, Math.PI / 2 + (n === 'cannL' ? -0.45 : 0.45), g.theme.enemy, { scale: 0.85, flash: cn.flash > 0, twin: true });
      }
      for (let i = 0; i < 4; i++) {
        const pr = b.get('prop' + i);
        if (pr.dead) { wreck(ctx, pr, 12); if (Math.random() < 0.2) FX.smoke(pr.x, pr.y, 1, '#333'); continue; }
        ctx.fillStyle = pr.flash > 0 ? '#fff' : p.dark; ctx.beginPath(); ctx.arc(pr.x, pr.y, 14, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(30,30,30,0.55)'; ctx.lineWidth = 5;
        for (let k = 0; k < 3; k++) { const a = b.rot * (i % 2 ? 1 : -1) + k * TAU / 3; ctx.beginPath(); ctx.moveTo(pr.x, pr.y); ctx.lineTo(pr.x + Math.cos(a) * 34, pr.y + Math.sin(a) * 34); ctx.stroke(); }
        ctx.fillStyle = 'rgba(0,0,0,0.08)'; ctx.beginPath(); ctx.arc(pr.x, pr.y, 34, 0, TAU); ctx.fill();
      }
    },
  },

  // ======================= LEVEL 9: ALIEN SWAMP =======================
  spitter: {
    name: 'SPITTER BEAST', w: 200, h: 200, homeY: 175, ground: true,
    create(b) {
      b.part('head', 0, 28, 28, 125, { score: 3400, coins: 12 });
      b.part('sacL', -50, -26, 16, 28, { score: 600, coins: 3, vital: false });
      b.part('sacR', 50, -26, 16, 28, { score: 600, coins: 3, vital: false });
      b.tx = W / 2; b.leg = 0;
    },
    update(b, dt, g) {
      b.dt = dt;
      const head = b.get('head'), hard = b.hpFrac < 0.5;
      every(b, 'move', 2.4, () => { b.tx = U.rand(120, W - 120); });
      const px = b.x; b.x = U.approach(b.x, b.tx, 70 * dt); b.leg += (Math.abs(b.x - px) / dt * 0.06 + 1.5) * dt;
      b.y = b.homeY + Math.sin(b.t * 1.3) * 12;
      every(b, 'spit', hard ? 2.3 : 3, () => { const p = g.player; for (let i = 0; i < 3; i++) g.enemyLob(head.x, head.y, p.x + U.rand(-60, 60), p.y + U.rand(-50, 50), 1.1 + i * 0.12, { radius: 26, color: '#a6ff3a', puddle: true }); });
      every(b, 'fan', 1.9, () => b.fan(head.x, head.y + 20, b.aimAt(head.x, head.y), 7, 1.0, 200, { kind: 'spit', r: 5 }));
      for (const n of ['sacL', 'sacR']) { const s = b.get(n); if (!s.dead) every(b, n, 3.2, () => { for (let i = 0; i < 3; i++) g.enemyShot(s.x, s.y, -Math.PI / 2 + U.rand(-1, 1), 80, { kind: 'spit', r: 6, color: '#c27bff', homing: 1.2, speed: 140, life: 5, slow: 1.2 }); }); }
      if (hard) {
        every(b, 'roar', 4, () => { b.ring(head.x, head.y, 20, 150, b.t, { kind: 'spit', r: 4.5 }); FX.addShake(6); Sound.play('pound'); });
        every(b, 'brood', 5, () => { for (let i = 0; i < 4; i++) g.addEnemy(makeEnemy('crawler', b.x + U.rand(-60, 60), b.y + 40)); });
      }
    },
    draw(ctx, b, g) {
      const c = g.theme.boss, head = b.get('head'), f = head.flash > 0, p = f ? FLASH : c;
      ctx.strokeStyle = p.dark; ctx.lineWidth = 7; ctx.lineCap = 'round';
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
        const y = b.y - 20 + i * 22, w = Math.sin(b.leg * 4 + i + (s > 0 ? 1 : 0)) * 8;
        ctx.beginPath(); ctx.moveTo(b.x + s * 30, y); ctx.lineTo(b.x + s * 64, y - 12 + w); ctx.lineTo(b.x + s * 80, y + 16 + w); ctx.stroke();
      }
      Draw.shadow(ctx, b.x + 10, b.y + 16, 60, 58, 0.3);
      ctx.fillStyle = p.dark; ctx.beginPath(); ctx.ellipse(b.x, b.y - 10, 50, 58, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = p.body; ctx.beginPath(); ctx.ellipse(b.x, b.y - 12, 44, 52, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = U.rgba(c.accent, 0.5); for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(b.x + Math.cos(i) * 26, b.y - 14 + Math.sin(i * 1.7) * 28, 5, 0, TAU); ctx.fill(); }
      for (const n of ['sacL', 'sacR']) {
        const s = b.get(n);
        if (s.dead) { ctx.fillStyle = '#2a1a33'; ctx.beginPath(); ctx.arc(s.x, s.y, 10, 0, TAU); ctx.fill(); continue; }
        const pulse = 1 + Math.sin(b.t * 4 + s.ox) * 0.08;
        ctx.fillStyle = s.flash > 0 ? '#fff' : '#7a3fa0'; ctx.beginPath(); ctx.arc(s.x, s.y, 18 * pulse, 0, TAU); ctx.fill();
        glowDot(ctx, s.x, s.y, 16 * pulse, '#c27bff', 0.9);
      }
      ctx.fillStyle = p.dark; ctx.beginPath(); ctx.ellipse(head.x, head.y, 28, 24, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = p.light; ctx.beginPath(); ctx.ellipse(head.x, head.y - 2, 22, 18, 0, 0, TAU); ctx.fill();
      const open = Math.abs(Math.sin(b.t * 3)) * 0.4;
      for (const s of [-1, 1]) { ctx.save(); ctx.translate(head.x + s * 12, head.y + 16); ctx.rotate(s * open); ctx.fillStyle = p.dark; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(s * 10, 14, 0, 22); ctx.lineTo(-s * 4, 8); ctx.fill(); ctx.restore(); }
      ctx.fillStyle = f ? '#fff' : '#ffea3a'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(head.x + s * 9, head.y + 2, 4, 0, TAU); ctx.fill(); }
    },
  },

  sporeCluster: {
    name: 'SPORE POD CLUSTER', w: 240, h: 240, homeY: 175, ground: true,
    create(b) {
      b.part('heart', 0, 0, 28, 130, { score: 3400, coins: 12, armor: 0.3 });
      for (let i = 0; i < 5; i++) b.part('pod' + i, 0, 0, 16, 24, { score: 500, coins: 3, vital: false });
      b.rot = 0; b.pulse = 0;
    },
    update(b, dt, g) {
      b.dt = dt;
      const heart = b.get('heart');
      const pods = [0, 1, 2, 3, 4].map((i) => b.get('pod' + i));
      const alive = pods.filter((p) => !p.dead);
      heart.armor = alive.length ? 0.3 : 1;
      const hard = b.hpFrac < 0.5 || !alive.length;
      b.rot += dt * (0.5 + (5 - alive.length) * 0.15);
      pods.forEach((p, i) => { const a = b.rot + i * TAU / 5; p.ox = Math.cos(a) * 88; p.oy = Math.sin(a) * 70; });
      b.x = W / 2 + Math.sin(b.t * 0.4) * 50;
      b.y = b.homeY + Math.sin(b.t * 0.9) * 10;
      every(b, 'pulse', hard ? 1.0 : 1.4, () => {
        if (!alive.length) return;
        b.pi = ((b.pi || 0) + 1) % alive.length;
        const p = alive[b.pi];
        p.burst = 1;
        b.ring(p.x, p.y, 8, 95, b.t, { kind: 'spit', r: 6, color: '#c27bff', slow: 1.2, life: 5 });
      });
      every(b, 'beat', 1.2, () => { b.pulse = 1; });
      b.pulse = Math.max(0, b.pulse - dt * 3);
      every(b, 'fan', 2.2, () => b.fan(heart.x, heart.y + 20, b.aimAt(heart.x, heart.y), 5, 0.7, 210, { kind: 'spit', r: 5 }));
      if (hard) {
        every(b, 'spiral', 0.12, () => { for (const k of [0, TAU / 3, TAU * 2 / 3]) g.enemyShot(heart.x, heart.y, b.t * 1.8 + k, 140, { kind: 'spit', r: 4.5 }); });
        every(b, 'puddles', 3.5, () => { const p = g.player; g.enemyLob(heart.x, heart.y, p.x, p.y, 1.2, { radius: 26, color: '#a6ff3a', puddle: true }); });
      }
    },
    draw(ctx, b, g) {
      const heart = b.get('heart'), f = heart.flash > 0;
      // tendrils
      ctx.strokeStyle = '#4f2370'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      for (let i = 0; i < 5; i++) {
        const p = b.get('pod' + i);
        ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.quadraticCurveTo((b.x + p.x) / 2 + Math.sin(b.t + i) * 20, (b.y + p.y) / 2, p.x, p.y); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(b.x + 8, b.y + 12, 50, 40, 0, 0, TAU); ctx.fill();
      const s = 1 + b.pulse * 0.12;
      ctx.fillStyle = f ? '#fff' : '#5a2a4a'; ctx.beginPath(); ctx.arc(b.x, b.y, 44 * s, 0, TAU); ctx.fill();
      ctx.fillStyle = f ? '#fff' : '#8a3a6a'; ctx.beginPath(); ctx.arc(b.x, b.y, 36 * s, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#3a1530'; ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x + Math.cos(a) * 34 * s, b.y + Math.sin(a) * 34 * s); ctx.stroke(); }
      glowDot(ctx, b.x, b.y, 28 * s, heart.armor < 1 ? '#ff3bd6' : '#7dff4a', 0.8);
      for (let i = 0; i < 5; i++) {
        const p = b.get('pod' + i);
        if (p.dead) { ctx.fillStyle = '#2a1a33'; ctx.beginPath(); ctx.arc(p.x, p.y, 9, 0, TAU); ctx.fill(); continue; }
        p.burst = Math.max(0, (p.burst || 0) - 0.05);
        const ps = 1 + (p.burst || 0) * 0.3 + Math.sin(b.t * 5 + i) * 0.05;
        ctx.fillStyle = p.flash > 0 ? '#fff' : '#3b6e1a'; ctx.beginPath(); ctx.arc(p.x, p.y, 18 * ps, 0, TAU); ctx.fill();
        ctx.fillStyle = p.flash > 0 ? '#fff' : '#7bdc3a'; ctx.beginPath(); ctx.arc(p.x, p.y, 13 * ps, 0, TAU); ctx.fill();
        glowDot(ctx, p.x, p.y, 12 * ps, '#c27bff', 0.9);
      }
    },
  },

  hiveQueen: {
    name: 'HIVE QUEEN', w: 260, h: 300, homeY: 185,
    create(b) {
      b.part('thorax', 0, 20, 30, 340, { score: 8000, coins: 26 });
      [[-38, -60], [38, -60], [-24, -104], [24, -104]].forEach(([x, y], i) => b.part('egg' + i, x, y, 15, 34, { score: 700, coins: 4, vital: false }));
      b.flap = 0; b.tx = W / 2;
    },
    update(b, dt, g) {
      b.dt = dt; b.flap += dt * 22;
      const th = b.get('thorax');
      const ph = phaseOf(b, th.hp / th.maxHp, 'THE QUEEN IS ENRAGED!', 'THE QUEEN IS DESPERATE!', g);
      if (b.charge) {
        const c = b.charge; c.t += dt;
        if (c.t < 0.8) b.x += Math.sin(c.t * 50) * 1.5;
        else if (c.t < 1.5) { b.x = U.approach(b.x, c.tx, 600 * dt); b.y = U.approach(b.y, 380, 450 * dt); }
        else { b.y = U.approach(b.y, b.homeY, 220 * dt); if (b.y <= b.homeY) b.charge = null; }
      } else {
        every(b, 'move', 2.6, () => { b.tx = U.rand(130, W - 130); });
        b.x = U.lerp(b.x, b.tx, dt * 1.1);
        b.y = b.homeY + Math.sin(b.t * 1.6) * 16;
        if (ph === 3) every(b, 'charge', 6, () => { b.charge = { t: 0, tx: U.clamp(g.player.x, 100, W - 100) }; Sound.play('warning'); FX.text(b.x, b.y + 80, 'CHARGE!', '#ff3bd6', 16, 1); });
      }
      for (let i = 0; i < 4; i++) {
        const e = b.get('egg' + i);
        if (!e.dead) every(b, 'egg' + i, 5 + i * 0.5, () => g.addEnemy(makeEnemy(i < 2 ? 'drone' : 'crawler', e.x, e.y + 10)));
      }
      every(b, 'fan', ph === 1 ? 2.2 : 1.6, () => b.fan(th.x, th.y + 40, b.aimAt(th.x, th.y), ph === 1 ? 5 : 7, 0.9, 210, { kind: 'spit', r: 5 }));
      every(b, 'acidRain', ph === 1 ? 6.5 : 5, () => { for (let i = 0; i < (ph === 1 ? 5 : 7); i++) g.enemyLob(b.x, b.y, U.rand(40, W - 40), U.rand(H * 0.4, H - 40), 1.1 + i * 0.1, { radius: 26, color: '#a6ff3a', puddle: true }); });
      if (ph >= 2) every(b, 'swarm', 5, () => { for (let i = 0; i < 4; i++) g.later(i * 0.2, () => g.addEnemy(makeEnemy('drone', b.x + U.rand(-80, 80), b.y))); });
      if (ph >= 2) every(b, 'ring', 3, () => b.ring(th.x, th.y, 20, 150, b.t, { kind: 'spit', r: 4.5 }));
      if (ph === 3) every(b, 'spiral', 0.11, () => g.enemyShot(th.x, th.y, b.t * 2.5, 160, { kind: 'spit', r: 4 }));
    },
    draw(ctx, b, g) {
      const c = g.theme.boss, th = b.get('thorax'), f = th.flash > 0, p = f ? FLASH : c;
      if (b.charge && b.charge.t < 0.8) { ctx.fillStyle = `rgba(255,59,214,${0.12 + 0.12 * Math.sin(b.t * 30)})`; ctx.fillRect(b.charge.tx - 60, b.y, 120, H); }
      Draw.shadow(ctx, b.x + 30, b.y + 60, 110, 70, 0.18);
      // wings
      const fl = Math.sin(b.flap) * 0.25;
      ctx.fillStyle = 'rgba(200,230,255,0.28)'; ctx.strokeStyle = 'rgba(220,240,255,0.5)'; ctx.lineWidth = 1.5;
      for (const s of [-1, 1]) for (const k of [0, 1]) {
        ctx.save(); ctx.translate(b.x + s * 18, b.y + 4 + k * 22); ctx.rotate(s * (0.5 + k * 0.5 + fl));
        ctx.beginPath(); ctx.ellipse(s * 70, 0, 72, 24, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.restore();
      }
      // abdomen with egg sacs
      for (let i = 0; i < 5; i++) { ctx.fillStyle = i % 2 ? p.dark : p.body; ctx.beginPath(); ctx.ellipse(b.x, b.y - 30 - i * 20, 46 - i * 5, 16, 0, 0, TAU); ctx.fill(); }
      for (let i = 0; i < 4; i++) {
        const e = b.get('egg' + i);
        if (e.dead) { ctx.fillStyle = '#1a2410'; ctx.beginPath(); ctx.arc(e.x, e.y, 9, 0, TAU); ctx.fill(); continue; }
        ctx.fillStyle = e.flash > 0 ? '#fff' : '#ffea3a'; ctx.beginPath(); ctx.ellipse(e.x, e.y, 13, 16, 0, 0, TAU); ctx.fill();
        glowDot(ctx, e.x, e.y, 16, '#ffea3a', 0.7 + 0.3 * Math.sin(b.t * 5 + i));
      }
      // thorax + head
      ctx.fillStyle = p.dark; ctx.beginPath(); ctx.ellipse(th.x, th.y, 34, 30, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = p.body; ctx.beginPath(); ctx.ellipse(th.x, th.y - 2, 28, 24, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = p.dark; ctx.beginPath(); ctx.ellipse(th.x, th.y + 40, 24, 20, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = f ? '#fff' : '#ff3bd6'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(th.x + s * 12, th.y + 42, 8, 10, s * 0.3, 0, TAU); ctx.fill(); }
      ctx.strokeStyle = p.dark; ctx.lineWidth = 4;
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(th.x + s * 8, th.y + 56); ctx.quadraticCurveTo(th.x + s * 20, th.y + 70, th.x + s * 6, th.y + 78); ctx.stroke(); }
    },
  },

  // ======================= LEVEL 10: ORBITAL STATION =======================
  sentinels: {
    name: 'TWIN SENTINELS', w: 300, h: 200, homeY: 190,
    create(b) {
      b.part('A', -110, 0, 22, 75, { score: 2400, coins: 9 });
      b.part('B', 110, 0, 22, 75, { score: 2400, coins: 9 });
      b.ang = 0; b.tether = 0;
    },
    update(b, dt, g) {
      b.dt = dt;
      const A = b.get('A'), B = b.get('B');
      const both = !A.dead && !B.dead;
      b.ang += dt * (both ? 0.9 : 1.6);
      const R = 110 + Math.sin(b.t * 0.7) * 20;
      A.ox = Math.cos(b.ang) * R; A.oy = Math.sin(b.ang) * R * 0.55;
      B.ox = -A.ox; B.oy = -A.oy;
      b.x = W / 2 + Math.sin(b.t * 0.5) * 50; b.y = b.homeY + Math.sin(b.t * 0.8) * 20;
      // energy tether between the pair: 3s on, 2s off
      b.tetherT = (b.tetherT || 0) + dt;
      const cyc = b.tetherT % 5;
      b.tether = both ? (cyc < 0.8 ? 1 : cyc < 3.8 ? 2 : 0) : 0;
      if (b.tether === 2) {
        const p = g.player;
        if (!p.dead && segDist(p.x, p.y, A.x, A.y, B.x, B.y) < 9 + p.r * 0.5) p.hurt(2);
      }
      for (const s of [A, B]) {
        if (s.dead) continue;
        every(b, 'shot' + s.name, both ? 1.8 : 1.0, () => { for (let i = 0; i < 3; i++) g.later(i * 0.1, () => { if (!s.dead) g.aimShot(s, 260, { r: 3.5 }); }); });
        if (!both) every(b, 'ring' + s.name, 2.2, () => b.ring(s.x, s.y, 18, 160, b.t));
      }
    },
    draw(ctx, b, g) {
      const A = b.get('A'), B = b.get('B'), c = g.theme.boss;
      if (b.tether) {
        const on = b.tether === 2;
        ctx.globalCompositeOperation = 'lighter';
        for (const [lw, col] of on ? [[18, 'rgba(58,255,210,0.25)'], [7, 'rgba(58,255,210,0.8)'], [2, '#fff']] : [[2, `rgba(58,255,210,${0.3 + 0.4 * Math.abs(Math.sin(b.t * 20))})`]]) {
          ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.stroke();
        }
        ctx.globalCompositeOperation = 'source-over';
      }
      for (const s of [A, B]) {
        if (s.dead) { wreck(ctx, s, 14); continue; }
        const p = s.flash > 0 ? FLASH : c;
        ctx.save(); ctx.translate(s.x, s.y);
        ctx.rotate(b.t * (s.name === 'A' ? 2 : -2));
        ctx.strokeStyle = p.light; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 30, 0, TAU * 0.7); ctx.stroke();
        ctx.restore();
        ctx.fillStyle = p.dark; Draw.oct(ctx, s.x, s.y, 24); ctx.fill();
        ctx.fillStyle = p.body; Draw.oct(ctx, s.x, s.y, 19); ctx.fill();
        glowDot(ctx, s.x, s.y, 18, '#3affd2', 0.9);
        ctx.fillStyle = '#ff3b5c'; ctx.beginPath(); ctx.arc(s.x, s.y, 5, 0, TAU); ctx.fill();
      }
    },
  },

  defenceGrid: {
    name: 'CORE DEFENCE GRID', w: 340, h: 200, homeY: 165, ground: true,
    create(b) {
      b.part('core', 0, 0, 28, 135, { score: 3600, coins: 13, armor: 0.3 });
      [[-80, -50], [80, -50], [-80, 50], [80, 50]].forEach(([x, y], i) => b.part('node' + i, x, y, 14, 26, { score: 500, coins: 3, vital: false }));
      b.part('turL', -152, 20, 16, 32, { score: 600, coins: 3, vital: false });
      b.part('turR', 152, 20, 16, 32, { score: 600, coins: 3, vital: false });
      b.spin = 0;
    },
    update(b, dt, g) {
      b.dt = dt;
      const core = b.get('core');
      const nodes = [0, 1, 2, 3].filter((i) => b.alive('node' + i)).map((i) => b.get('node' + i));
      core.armor = nodes.length ? 0.3 : 1;
      const hard = b.hpFrac < 0.5 || !nodes.length;
      b.x = W / 2 + Math.sin(b.t * 0.3) * 24; b.y = b.homeY;
      // rotating cross of beams from the core
      every(b, 'cross', hard ? 5.5 : 7, () => {
        const start = Math.random() * TAU, dir = Math.random() < 0.5 ? 1 : -1, n = hard ? 4 : 3;
        for (let k = 0; k < n; k++) {
          const bm = b.beam(core.x, core.y, start + k * TAU / n, { w: 14, warn: 1.1, dur: 2.4, color: '#3affd2', len: 330 });
          bm.follow = (beam, d) => { beam.x = core.x; beam.y = core.y; if (beam.t > beam.warn) beam.a += dir * 0.55 * d; };
        }
      });
      for (const n of nodes) every(b, n.name, 2.8, () => b.ring(n.x, n.y, 8, 120, b.t, { r: 4 }));
      for (const tn of ['turL', 'turR']) {
        const t = b.get(tn);
        if (t.dead) continue;
        t.aim = U.angle(t.x, t.y, g.player.x, g.player.y);
        every(b, tn, 1.8, () => { for (let i = 0; i < 4; i++) g.later(i * 0.09, () => { if (!t.dead) g.enemyShot(t.x, t.y, t.aim, 270, { r: 3.5 }); }); });
      }
      if (hard) every(b, 'spiral', 0.13, () => { for (const k of [0, Math.PI]) g.enemyShot(core.x, core.y, b.t * 2 + k, 150, { r: 4 }); });
    },
    draw(ctx, b, g) {
      const c = g.theme.boss, core = b.get('core'), f = core.flash > 0, p = f ? FLASH : c;
      // reactor platform
      ctx.fillStyle = 'rgba(0,0,0,0.4)'; Draw.oct(ctx, b.x + 6, b.y + 8, 120); ctx.fill();
      ctx.fillStyle = '#2a2f3a'; Draw.oct(ctx, b.x, b.y, 118); ctx.fill();
      ctx.strokeStyle = 'rgba(58,255,210,0.18)'; ctx.lineWidth = 1;
      for (let i = -100; i <= 100; i += 20) { ctx.beginPath(); ctx.moveTo(b.x + i, b.y - 100); ctx.lineTo(b.x + i, b.y + 100); ctx.moveTo(b.x - 100, b.y + i); ctx.lineTo(b.x + 100, b.y + i); ctx.stroke(); }
      for (let i = 0; i < 4; i++) {
        const n = b.get('node' + i);
        ctx.strokeStyle = n.dead ? '#333' : 'rgba(58,255,210,0.6)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(n.x, n.y); ctx.lineTo(core.x, core.y); ctx.stroke();
        if (n.dead) { wreck(ctx, n, 10); continue; }
        ctx.fillStyle = n.flash > 0 ? '#fff' : '#3d4452'; Draw.oct(ctx, n.x, n.y, 15); ctx.fill();
        glowDot(ctx, n.x, n.y, 14, '#3affd2', 0.8);
      }
      for (const tn of ['turL', 'turR']) {
        const t = b.get(tn);
        if (t.dead) { wreck(ctx, t, 12); continue; }
        Draw.turret(ctx, t.x, t.y, t.aim || Math.PI / 2, g.theme.enemy, { flash: t.flash > 0, twin: true });
      }
      ctx.fillStyle = p.dark; Draw.oct(ctx, core.x, core.y, 34); ctx.fill();
      ctx.fillStyle = p.body; Draw.oct(ctx, core.x, core.y, 28); ctx.fill();
      glowDot(ctx, core.x, core.y, 30, core.armor < 1 ? '#ff3b5c' : '#3affd2', 0.7 + 0.3 * Math.sin(b.t * 6));
      if (core.armor < 1) { ctx.fillStyle = '#ff3b5c'; ctx.beginPath(); ctx.arc(core.x, core.y, 10, 0, TAU); ctx.fill(); }
      else { ctx.strokeStyle = 'rgba(58,255,210,0.7)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(core.x, core.y, 40, 0, TAU); ctx.stroke(); }
    },
  },

  // ======================= FINAL BOSS =======================
  mothership: {
    name: 'THE MOTHERSHIP', w: 440, h: 260, homeY: 175, dieTime: 5,
    create(b) {
      b.part('core', 0, 0, 36, 560, { score: 30000, coins: 60, armor: 0.15 });
      b.part('hangarL', -138, 18, 24, 70, { score: 1500, coins: 6, vital: false });
      b.part('hangarR', 138, 18, 24, 70, { score: 1500, coins: 6, vital: false });
      [[-190, -36], [-70, 64], [70, 64], [190, -36]].forEach(([x, y], i) => b.part('gun' + i, x, y, 16, 45, { score: 900, coins: 4, vital: false }));
      b.ring_ = 0; b.stage = 1; b.arsenal = 0; b.eye = Math.PI / 2;
    },
    update(b, dt, g) {
      b.dt = dt; b.ring_ += dt;
      const core = b.get('core');
      const outer = ['hangarL', 'hangarR', 'gun0', 'gun1', 'gun2', 'gun3'].filter((n) => b.alive(n)).map((n) => b.get(n));
      const frac = core.hp / core.maxHp;
      const stage = frac < 0.35 ? 3 : (outer.length === 0 || frac < 0.75) ? 2 : 1;
      if (stage !== b.stage) {
        b.stage = stage;
        if (stage === 2) { g.banner('CORE EXPOSED!', '#3affd2', 1.8, 'the Mothership unleashes its arsenal', 34); }
        if (stage === 3) { g.banner('FINAL STAND!', '#ff3b5c', 2, 'everything it has left', 40); FX.doFlash(0.6, '#f33'); }
        Sound.play('warning');
      }
      core.armor = stage === 1 ? 0.15 : 1;
      b.x = W / 2 + Math.sin(b.t * 0.35) * (stage === 3 ? 70 : 40);
      b.y = b.homeY + Math.sin(b.t * 0.7) * 10;
      b.eye += U.clamp(U.angDiff(b.eye, b.aimAt(core.x, core.y)), -2 * dt, 2 * dt);

      // stage 1: hangars + gun batteries
      for (const n of ['hangarL', 'hangarR']) {
        const h = b.get(n);
        if (!h.dead) every(b, n, 5, () => { for (let i = 0; i < 2; i++) g.later(i * 0.3, () => { if (!h.dead) g.addEnemy(makeEnemy(i ? 'drone' : 'fighter', h.x, h.y + 20)); }); });
      }
      for (let i = 0; i < 4; i++) {
        const gn = b.get('gun' + i);
        if (!gn.dead) every(b, 'gun' + i, 1.9 + i * 0.15, () => b.fan(gn.x, gn.y, b.aimAt(gn.x, gn.y), 3, 0.35, 220));
      }
      if (stage === 1) every(b, 'eyeRing', 3.2, () => b.ring(core.x, core.y, 14, 140, b.t));

      // stage 2+: the arsenal — attacks borrowed from every boss you've beaten
      if (stage >= 2) every(b, 'arsenal', stage === 3 ? 2.8 : 3.4, () => {
        const moves = BOSSES.mothership.arsenal;
        const m = moves[b.arsenal % moves.length]; b.arsenal++;
        FX.text(core.x, core.y + 70, m.name, '#3affd2', 13, 1.2);
        m.fn(b, g, core);
      });
      if (stage === 3) {
        every(b, 'spiral', 0.08, () => { for (const k of [0, TAU / 3, TAU * 2 / 3]) g.enemyShot(core.x, core.y, b.t * 1.7 + k, 150, { r: 4, color: '#ff4f7a' }); });
        every(b, 'aimed', 1.4, () => b.fan(core.x, core.y + 30, b.aimAt(core.x, core.y), 5, 0.5, 240));
      }
    },
    arsenal: [
      { name: 'IRONCLAD BEAM', fn(b, g, core) {
        const dir = Math.random() < 0.5 ? 1 : -1;
        const bm = b.beam(core.x, core.y + 30, b.aimAt(core.x, core.y) - dir * 0.7, { w: 24, warn: 0.9, dur: 1.6, color: '#ff4020' });
        bm.follow = (beam, d) => { beam.x = core.x; beam.y = core.y + 30; if (beam.t > beam.warn) beam.a += dir * 0.9 * d; };
      } },
      { name: 'SCORPION SPIT', fn(b, g, core) { b.fan(core.x, core.y + 30, b.aimAt(core.x, core.y), 11, 1.4, 190, { kind: 'spit', r: 5 }); } },
      { name: 'ICE-BREAKER SHELLS', fn(b, g, core) { for (const s of [-0.4, 0, 0.4]) g.enemyShot(core.x, core.y + 30, b.aimAt(core.x, core.y) + s, 150, { r: 11, color: '#7fdcff', split: 8, splitAt: 1.0, dmg: 2 }); } },
      { name: 'CARRIER MISSILES', fn(b, g, core) { for (let i = 0; i < 6; i++) g.enemyShot(core.x, core.y, Math.PI / 2 + (i - 2.5) * 0.35, 150, { kind: 'emissile', r: 5, homing: 1.5, speed: 230, life: 5, dmg: 1.5 }); Sound.play('missile'); } },
      { name: 'TEMPLE BOULDERS', fn(b, g) { for (let i = 0; i < 4; i++) g.enemyShot(U.rand(40, W - 40), -20, Math.PI / 2 + U.rand(-0.2, 0.2), 140, { kind: 'boulder', r: 15, dmg: 2, life: 9 }); } },
      { name: 'SAND CRAWLER BARRAGE', fn(b, g, core) { for (let i = 0; i < 6; i++) g.enemyLob(core.x, core.y, U.rand(40, W - 40), U.rand(H * 0.4, H - 40), 1.2 + i * 0.1); } },
      { name: 'SERPENT RINGS', fn(b, g, core) { b.ring(core.x, core.y, 22, 150, b.t, { kind: 'spit', r: 5 }); g.later(0.5, () => b.ring(core.x, core.y, 22, 150, b.t + 0.15, { kind: 'spit', r: 5 })); } },
      { name: 'LASER GRID', fn(b, g) {
        const gap = U.rand(90, W - 90), gw = 74;
        for (const [sx, toX] of [[0, gap - gw / 2], [W, gap + gw / 2]]) {
          const bm = b.beam(sx, 250, sx < toX ? 0 : Math.PI, { w: 14, warn: 1.0, dur: 2.0, color: '#ff2bd6', len: Math.abs(toX - sx) });
          bm.follow = (beam, d) => { if (beam.t > beam.warn) beam.y += 160 * d; };
        }
      } },
    ],
    draw(ctx, b, g) {
      const c = g.theme.boss, core = b.get('core'), f = core.flash > 0, p = c;
      Draw.shadow(ctx, b.x + 20, b.y + 40, 230, 80, 0.25);
      // saucer hull
      ctx.fillStyle = p.dark; ctx.beginPath(); ctx.ellipse(b.x, b.y, 238, 104, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = p.body; ctx.beginPath(); ctx.ellipse(b.x, b.y - 4, 228, 96, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = U.rgba(p.light, 0.5); ctx.beginPath(); ctx.ellipse(b.x, b.y - 30, 170, 40, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = U.rgba(p.dark, 0.8); ctx.lineWidth = 3;
      for (const r of [190, 140, 90]) { ctx.beginPath(); ctx.ellipse(b.x, b.y - 4, r, r * 0.42, 0, 0, TAU); ctx.stroke(); }
      // running lights
      for (let i = 0; i < 18; i++) {
        const a = i / 18 * TAU + b.ring_ * 0.8;
        const on = (i + Math.floor(b.t * 6)) % 3 === 0;
        ctx.fillStyle = on ? '#3affd2' : '#1d4a40';
        ctx.beginPath(); ctx.arc(b.x + Math.cos(a) * 214, b.y - 4 + Math.sin(a) * 88, 4, 0, TAU); ctx.fill();
      }
      for (const n of ['hangarL', 'hangarR']) {
        const h = b.get(n);
        if (h.dead) { wreck(ctx, h, 20); continue; }
        ctx.fillStyle = h.flash > 0 ? '#fff' : '#120e1a'; Draw.rrect(ctx, h.x - 28, h.y - 16, 56, 32, 8); ctx.fill();
        ctx.fillStyle = c.accent; ctx.fillRect(h.x - 24, h.y - 2 + Math.sin(b.t * 3) * 6, 48, 4);
      }
      for (let i = 0; i < 4; i++) {
        const gn = b.get('gun' + i);
        if (gn.dead) { wreck(ctx, gn, 12); continue; }
        Draw.turret(ctx, gn.x, gn.y, b.aimAt(gn.x, gn.y), g.theme.enemy, { flash: gn.flash > 0, twin: true, scale: 0.9 });
      }
      // the eye
      const open = core.armor < 1 ? 1 : 0.35;
      ctx.fillStyle = '#0a0812'; ctx.beginPath(); ctx.ellipse(core.x, core.y, 46, 40 * open + 4, 0, 0, TAU); ctx.fill();
      if (open > 0.5) {
        ctx.fillStyle = f ? '#fff' : '#f2f0ff'; ctx.beginPath(); ctx.ellipse(core.x, core.y, 40, 34, 0, 0, TAU); ctx.fill();
        const ex = core.x + Math.cos(b.eye) * 12, ey = core.y + Math.sin(b.eye) * 10;
        ctx.fillStyle = b.stage === 3 ? '#ff3b5c' : '#3affd2'; ctx.beginPath(); ctx.arc(ex, ey, 18, 0, TAU); ctx.fill();
        ctx.fillStyle = '#05040a'; ctx.beginPath(); ctx.arc(ex, ey, 8, 0, TAU); ctx.fill();
        glowDot(ctx, ex, ey, 40, b.stage === 3 ? '#ff3b5c' : '#3affd2', 0.6);
      } else {
        ctx.strokeStyle = '#3affd2'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(core.x, core.y, 46, 18, 0, 0, TAU); ctx.stroke();
        glowDot(ctx, core.x, core.y, 30, '#3affd2', 0.5);
      }
    },
  },
});
