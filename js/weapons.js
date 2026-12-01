// Player weapons, bullets and pickups
'use strict';

const WEAPON_INFO = {
  basic:  { name: 'Cannon',   letter: '',  color: '#ffe066' },
  spread: { name: 'Spread',   letter: 'S', color: '#ff9f1c' },
  laser:  { name: 'Laser',    letter: 'L', color: '#3ae0ff' },
  missile:{ name: 'Missiles', letter: 'M', color: '#ff4fa3' },
  shock:  { name: 'Flame / Lightning', letter: 'F', color: '#b46bff' },
};

const PICKUPS = {
  S: { color: '#ff9f1c', label: 'SPREAD',   kind: 'weapon', weapon: 'spread' },
  L: { color: '#20c8f0', label: 'LASER',    kind: 'weapon', weapon: 'laser' },
  M: { color: '#ff4fa3', label: 'MISSILES', kind: 'weapon', weapon: 'missile' },
  F: { color: '#a45bff', label: 'FLAME / BOLT', kind: 'weapon', weapon: 'shock' },
  P: { color: '#ffd23f', label: 'POWER UP', kind: 'power' },
  H: { color: '#3ddc84', label: 'REPAIR',   kind: 'heal' },
  D: { color: '#4f8cff', label: 'SHIELD',   kind: 'shield' },
  B: { color: '#ff5a3c', label: 'BOMB +1',  kind: 'bomb' },
  R: { color: '#ffef5f', label: 'RAPID FIRE', kind: 'rapid' },
  G: { color: '#c0c0c0', label: 'MAGNET',   kind: 'magnet' },
  '1': { color: '#ff3355', label: '1-UP',   kind: 'life' },
};

const Weapons = {
  // returns cooldown seconds
  fire(g, p) {
    const lvl = p.wlvl; // 1..5
    const tank = p.mode === 'tank';
    const ang = tank ? p.turret : -Math.PI / 2;
    const ox = p.x + Math.cos(ang) * (tank ? 26 : 20), oy = p.y + Math.sin(ang) * (tank ? 26 : 20);
    const layer = tank ? 'both' : 'air';
    const rapid = p.rapidT > 0 ? 0.62 : 1;
    const dmgMul = 1 + (p.dmgBonus || 0);
    const shoot = (a, spd, opts) => g.addBullet(Object.assign({
      x: ox, y: oy, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, r: 4, dmg: 1 * dmgMul, owner: 'player', kind: 'bullet', layer, life: 1.6, color: '#ffe066',
    }, opts));

    switch (p.weapon) {
      case 'basic': {
        if (tank) {
          const n = lvl >= 4 ? 3 : lvl >= 2 ? 2 : 1;
          for (let i = 0; i < n; i++) {
            const off = (i - (n - 1) / 2) * 7;
            g.addBullet({ x: ox + Math.cos(ang + Math.PI / 2) * off, y: oy + Math.sin(ang + Math.PI / 2) * off, vx: Math.cos(ang) * 620, vy: Math.sin(ang) * 620, r: 5, dmg: (2.4 + lvl * 0.35) * dmgMul, owner: 'player', kind: 'shell', layer, life: 1.3, color: '#ffe066' });
          }
          p.recoil = 4; Sound.play('cannon');
          return 0.18 * rapid;
        }
        const n = Math.min(lvl, 4);
        for (let i = 0; i < n; i++) {
          const off = (i - (n - 1) / 2) * 9;
          g.addBullet({ x: p.x + off, y: oy, vx: 0, vy: -760, r: 4, dmg: (1 + lvl * 0.1) * dmgMul, owner: 'player', kind: 'bullet', layer, life: 1.2, color: '#ffe066' });
        }
        if (lvl >= 5) { shoot(ang - 0.15, 720, {}); shoot(ang + 0.15, 720, {}); }
        Sound.play('shot');
        return 0.1 * rapid;
      }
      case 'spread': {
        const n = [3, 5, 5, 7, 9][lvl - 1];
        const arc = [0.35, 0.5, 0.6, 0.75, 0.95][lvl - 1] * (tank ? 0.6 : 1);
        for (let i = 0; i < n; i++) {
          const a = ang + (i / (n - 1) - 0.5) * arc;
          shoot(a, 620, { kind: 'spread', dmg: (tank ? 1.6 : 0.85) * dmgMul, r: 4, color: '#ff9f1c', life: 0.9 });
        }
        Sound.play('spread');
        return (tank ? 0.22 : 0.15) * rapid;
      }
      case 'laser': {
        const n = lvl >= 3 ? 2 : 1;
        for (let i = 0; i < n; i++) {
          const off = n === 1 ? 0 : (i ? 8 : -8);
          const px = ox + Math.cos(ang + Math.PI / 2) * off, py = oy + Math.sin(ang + Math.PI / 2) * off;
          g.addBullet({ x: px, y: py, vx: Math.cos(ang) * 1100, vy: Math.sin(ang) * 1100, r: 4 + lvl * 0.6, dmg: (0.9 + lvl * 0.25) * (tank ? 1.6 : 1) * dmgMul, owner: 'player', kind: 'laser', layer, life: 0.8, pierce: 3 + lvl, color: '#3ae0ff', ang });
        }
        if (lvl >= 5) { shoot(ang - 0.25, 1000, { kind: 'laser', pierce: 4, dmg: 1 * dmgMul, color: '#3ae0ff', ang: ang - 0.25 }); shoot(ang + 0.25, 1000, { kind: 'laser', pierce: 4, dmg: 1 * dmgMul, color: '#3ae0ff', ang: ang + 0.25 }); }
        Sound.play('laser');
        return (tank ? 0.14 : 0.1) * rapid;
      }
      case 'missile': {
        // main gun + homing missiles on alternate timer
        if (tank) g.addBullet({ x: ox, y: oy, vx: Math.cos(ang) * 620, vy: Math.sin(ang) * 620, r: 5, dmg: 2.2 * dmgMul, owner: 'player', kind: 'shell', layer, life: 1.3, color: '#ffe066' });
        else { shoot(ang, 760, { x: p.x - 5 }); shoot(ang, 760, { x: p.x + 5 }); }
        p.missileT -= 1;
        if (p.missileT <= 0) {
          p.missileT = tank ? 2 : 3;
          const n = [2, 2, 4, 4, 6][lvl - 1];
          for (let i = 0; i < n; i++) {
            const side = i % 2 ? 1 : -1;
            const a = ang + side * (0.6 + Math.floor(i / 2) * 0.35);
            g.addBullet({ x: p.x + side * 12, y: p.y, vx: Math.cos(a) * 220, vy: Math.sin(a) * 220, r: 5, dmg: (1.8 + lvl * 0.3) * dmgMul, owner: 'player', kind: 'missile', layer, life: 2.4, homing: 7, speed: 520, color: '#ff4fa3', ang: a });
          }
          Sound.play('missile');
        } else Sound.play(tank ? 'cannon' : 'shot');
        if (tank) p.recoil = 3;
        return (tank ? 0.22 : 0.13) * rapid;
      }
      case 'shock': {
        if (tank) {
          // flamethrower cone
          const n = 2 + Math.floor(lvl / 2);
          for (let i = 0; i < n; i++) {
            const a = ang + U.rand(-0.22, 0.22) * (1 + lvl * 0.08);
            const spd = U.rand(330, 420) + lvl * 20;
            g.addBullet({ x: ox, y: oy, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, r: 7, grow: 30, dmg: (0.32 + lvl * 0.06) * dmgMul, owner: 'player', kind: 'flame', layer, life: 0.42 + lvl * 0.04, pierce: 99, hitOnce: true, color: '#ff8c1a' });
          }
          Sound.play('flame');
          return 0.05 * rapid;
        }
        // lightning chain
        const range = 340 + lvl * 25;
        let from = { x: p.x, y: p.y - 18 };
        const hit = new Set();
        const chains = 1 + lvl;
        const pts = [from];
        for (let c = 0; c < chains; c++) {
          let best = null, bd = (c === 0 ? range : 150) ** 2;
          for (const e of g.enemies) {
            if (e.dead || hit.has(e) || e.y < -20 || (e.layer === 'ground' && !e.boss && !e.part)) continue;
            const d = U.dist2(from.x, from.y, e.x, e.y);
            if (d < bd && (c > 0 || e.y < p.y)) { bd = d; best = e; }
          }
          if (!best) break;
          hit.add(best);
          g.damageEnemy(best, (1.1 + lvl * 0.3) * dmgMul, best.x, best.y);
          from = { x: best.x, y: best.y }; pts.push(from);
        }
        if (pts.length === 1) pts.push({ x: p.x + U.rand(-30, 30), y: p.y - 180 });
        g.bolts.push({ pts, life: 0.09 });
        Sound.play('lightning');
        return 0.13 * rapid;
      }
    }
    return 0.2;
  },

  // plane bombs: guided onto a locked ground target, damage ground units only
  bombDamage(p) { return (5 + p.wlvl * 0.8) * (1 + (p.dmgBonus || 0)); },
  dropBomb(g, p, target) {
    const tx = target ? target.x : p.x, ty = target ? target.y : p.y - 150;
    const flight = target ? U.clamp((p.y - ty) / 520, 0.28, 0.55) : 0.5;
    if (target) target._incoming = (target._incoming || 0) + 1;
    g.addBullet({ x: p.x, y: p.y - 8, tx, ty, target, kind: 'bomb', owner: 'player', layer: 'ground', r: 4, dmg: 0, life: flight, vx: 0, vy: 0, sx: p.x, sy: p.y - 8, color: '#333' });
    Sound.play('bombDrop');
  },

  drawBullet(ctx, b) {
    switch (b.kind) {
      case 'bullet': case 'spread':
        ctx.fillStyle = U.rgba(b.color, 0.35);
        ctx.beginPath(); ctx.arc(b.x, b.y, b.r + 3, 0, TAU); ctx.fill();
        ctx.fillStyle = b.color; ctx.beginPath(); ctx.ellipse(b.x, b.y, b.r * 0.7, b.r * 1.4, Math.atan2(b.vy, b.vx) + Math.PI / 2, 0, TAU); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(b.x, b.y, b.r * 0.4, 0, TAU); ctx.fill();
        break;
      case 'shell':
        ctx.fillStyle = U.rgba('#ffb020', 0.4); ctx.beginPath(); ctx.arc(b.x, b.y, b.r + 4, 0, TAU); ctx.fill();
        ctx.fillStyle = '#ffe066'; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, TAU); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(b.x, b.y, b.r * 0.45, 0, TAU); ctx.fill();
        break;
      case 'laser': {
        const a = b.ang !== undefined ? b.ang : Math.atan2(b.vy, b.vx);
        const len = 34;
        ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(a);
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = U.rgba(b.color, 0.35); Draw.rrect(ctx, -len, -b.r - 2, len + 6, b.r * 2 + 4, b.r + 2); ctx.fill();
        ctx.fillStyle = b.color; Draw.rrect(ctx, -len + 4, -b.r * 0.6, len, b.r * 1.2, b.r * 0.6); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.fillRect(-len + 8, -1, len - 6, 2);
        ctx.restore(); ctx.globalCompositeOperation = 'source-over';
        break;
      }
      case 'missile': {
        const a = Math.atan2(b.vy, b.vx);
        ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(a);
        ctx.fillStyle = '#ddd'; ctx.fillRect(-8, -2.5, 12, 5);
        ctx.fillStyle = b.color; ctx.beginPath(); ctx.moveTo(4, -2.5); ctx.lineTo(9, 0); ctx.lineTo(4, 2.5); ctx.fill();
        ctx.fillStyle = '#888'; ctx.fillRect(-9, -4, 3, 8);
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = 'rgba(255,180,60,0.9)'; ctx.beginPath(); ctx.moveTo(-8, -2); ctx.lineTo(-15 - Math.random() * 5, 0); ctx.lineTo(-8, 2); ctx.fill();
        ctx.restore(); ctx.globalCompositeOperation = 'source-over';
        break;
      }
      case 'flame': {
        const t = 1 - b.life / b.max;
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = t < 0.3 ? 'rgba(255,240,150,0.8)' : t < 0.6 ? 'rgba(255,140,30,0.6)' : 'rgba(200,50,20,0.35)';
        ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, TAU); ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
        break;
      }
      case 'bomb': {
        const t = 1 - b.life / b.max;
        const s = 1 - t * 0.6;
        ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(b.x + 6 * (1 - t), b.y + 8 * (1 - t), 4 * s, 2.5 * s, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#3a3a3a'; ctx.beginPath(); ctx.ellipse(b.x, b.y, 3.5 * s, 6 * s, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#c33'; ctx.fillRect(b.x - 3 * s, b.y + 3 * s, 6 * s, 2 * s);
        break;
      }
      // ---- enemy bullets ----
      case 'orb': default:
        ctx.fillStyle = U.rgba(b.color, 0.35); ctx.beginPath(); ctx.arc(b.x, b.y, b.r + 3.5, 0, TAU); ctx.fill();
        ctx.fillStyle = b.color; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, TAU); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(b.x, b.y, b.r * 0.45, 0, TAU); ctx.fill();
        break;
      case 'eshell':
        ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(b.x, b.y, b.r + 1.5, 0, TAU); ctx.fill();
        ctx.fillStyle = b.color; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, TAU); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(b.x - 1, b.y - 1, b.r * 0.35, 0, TAU); ctx.fill();
        break;
      case 'emissile': {
        const a = Math.atan2(b.vy, b.vx);
        ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(a);
        ctx.fillStyle = '#eee'; ctx.fillRect(-9, -3, 14, 6);
        ctx.fillStyle = '#e23'; ctx.beginPath(); ctx.moveTo(5, -3); ctx.lineTo(11, 0); ctx.lineTo(5, 3); ctx.fill();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = 'rgba(255,160,40,0.9)'; ctx.beginPath(); ctx.moveTo(-9, -2); ctx.lineTo(-17 - Math.random() * 6, 0); ctx.lineTo(-9, 2); ctx.fill();
        ctx.restore(); ctx.globalCompositeOperation = 'source-over';
        break;
      }
      case 'lob': {
        const k = b.age / b.flight, sc = 1 + Math.sin(k * Math.PI) * 0.8;
        ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.arc(U.lerp(b.sx, b.tx, k), U.lerp(b.sy, b.ty, k), 4, 0, TAU); ctx.fill();
        ctx.fillStyle = '#2b2b2b'; ctx.beginPath(); ctx.arc(b.x, b.y, 5 * sc, 0, TAU); ctx.fill();
        ctx.fillStyle = b.color; ctx.beginPath(); ctx.arc(b.x - 1.5 * sc, b.y - 1.5 * sc, 2 * sc, 0, TAU); ctx.fill();
        break;
      }
      case 'shard': {
        const a = Math.atan2(b.vy, b.vx);
        ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(a);
        ctx.fillStyle = 'rgba(170,230,255,0.35)'; ctx.beginPath(); ctx.ellipse(0, 0, b.r * 2.4, b.r * 1.3, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#bff0ff'; ctx.beginPath(); ctx.moveTo(b.r * 2, 0); ctx.lineTo(0, b.r * 0.8); ctx.lineTo(-b.r * 1.6, 0); ctx.lineTo(0, -b.r * 0.8); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.fillRect(-b.r * 0.6, -0.8, b.r * 1.8, 1.6);
        ctx.restore();
        break;
      }
      case 'frost':
        ctx.fillStyle = `rgba(190,235,255,${Math.max(0, b.life / 0.9) * 0.6})`;
        ctx.beginPath(); ctx.arc(b.x, b.y, b.r + b.age * 18, 0, TAU); ctx.fill();
        break;
      case 'boulder': {
        ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(b.x + 4, b.y + 6, b.r, b.r * 0.7, 0, 0, TAU); ctx.fill();
        ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.age * 4);
        ctx.fillStyle = '#6f6656'; ctx.beginPath(); ctx.arc(0, 0, b.r, 0, TAU); ctx.fill();
        ctx.fillStyle = '#8d8470'; ctx.beginPath(); ctx.arc(-b.r * 0.3, -b.r * 0.3, b.r * 0.55, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#4a4438'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-b.r * 0.6, 0); ctx.lineTo(b.r * 0.5, b.r * 0.4); ctx.stroke();
        ctx.restore();
        break;
      }
      case 'spit':
        ctx.fillStyle = 'rgba(140,255,90,0.3)'; ctx.beginPath(); ctx.arc(b.x, b.y, b.r + 4, 0, TAU); ctx.fill();
        ctx.fillStyle = '#7dff4a'; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, TAU); ctx.fill();
        ctx.fillStyle = '#eaffd0'; ctx.beginPath(); ctx.arc(b.x - 1, b.y - 1, b.r * 0.35, 0, TAU); ctx.fill();
        break;
      case 'puddle': {
        const a = Math.min(1, b.life / 0.6) * Math.min(1, b.age * 4);
        ctx.globalAlpha = a * 0.85;
        ctx.fillStyle = '#2e8a1a'; ctx.beginPath(); ctx.ellipse(b.x, b.y, b.r + 3, b.r * 0.7 + 3, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#7dff4a'; ctx.beginPath(); ctx.ellipse(b.x, b.y, b.r, b.r * 0.7, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#d8ff8a'; ctx.beginPath(); ctx.arc(b.x - 6 + Math.sin(b.age * 5) * 3, b.y - 3, 3, 0, TAU); ctx.fill();
        ctx.globalAlpha = 1;
        break;
      }
      case 'mine':
        ctx.fillStyle = '#333'; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, TAU); ctx.fill();
        ctx.fillStyle = (Math.floor(b.age * 6) % 2) ? '#ff3030' : '#661010';
        ctx.beginPath(); ctx.arc(b.x, b.y, b.r * 0.4, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#555'; ctx.lineWidth = 2;
        for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + b.age; ctx.beginPath(); ctx.moveTo(b.x + Math.cos(a) * b.r, b.y + Math.sin(a) * b.r); ctx.lineTo(b.x + Math.cos(a) * (b.r + 4), b.y + Math.sin(a) * (b.r + 4)); ctx.stroke(); }
        break;
    }
  },
};
