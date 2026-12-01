// Vector "sprites" for vehicles and units. All art is drawn in code.
'use strict';

const FLASH = { body: '#ffffff', dark: '#ffffff', light: '#ffffff', accent: '#ffffff', glass: '#ffffff', tread: '#ffffff' };

const Draw = {
  rrect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  },
  shadow(ctx, x, y, rx, ry, a = 0.3) {
    ctx.fillStyle = `rgba(0,0,0,${a})`;
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fill();
  },
  pal(c, flash) { return flash ? FLASH : c; },

  // Tank: angle 0 = facing up the screen. turret = absolute angle (radians, -PI/2 = up)
  tank(ctx, x, y, angle, turret, c, o = {}) {
    const s = o.scale || 1, p = this.pal(c, o.flash);
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    this.shadow(ctx, 3, 4, 17, 21, 0.35);
    ctx.save(); ctx.rotate(angle);
    // treads
    const ph = (o.tread || 0) % 6;
    for (const side of [-1, 1]) {
      ctx.fillStyle = p.tread || '#1c1f24';
      this.rrect(ctx, side * 13 - 5, -19, 10, 38, 3); ctx.fill();
      ctx.strokeStyle = o.flash ? '#fff' : 'rgba(255,255,255,0.13)'; ctx.lineWidth = 1.5;
      for (let ty = -18 + ph; ty < 18; ty += 6) { ctx.beginPath(); ctx.moveTo(side * 13 - 4, ty); ctx.lineTo(side * 13 + 4, ty); ctx.stroke(); }
    }
    // hull
    ctx.fillStyle = p.dark; this.rrect(ctx, -11, -17, 22, 34, 4); ctx.fill();
    ctx.fillStyle = p.body; this.rrect(ctx, -10, -16, 20, 30, 4); ctx.fill();
    ctx.fillStyle = p.light; ctx.fillRect(-8, -15, 16, 3);
    ctx.fillStyle = p.accent; ctx.fillRect(-9, 10, 18, 3);
    ctx.restore();
    // turret
    ctx.rotate(turret + Math.PI / 2);
    ctx.fillStyle = p.dark; ctx.fillRect(-3, -27 + (o.recoil || 0), 6, 22);
    ctx.fillStyle = p.light; ctx.fillRect(-2, -27 + (o.recoil || 0), 2, 20);
    ctx.fillStyle = '#111'; ctx.fillRect(-3.5, -29 + (o.recoil || 0), 7, 4);
    ctx.fillStyle = p.dark; ctx.beginPath(); ctx.arc(0, 1, 10, 0, TAU); ctx.fill();
    ctx.fillStyle = p.body; ctx.beginPath(); ctx.arc(0, 0, 8.5, 0, TAU); ctx.fill();
    ctx.fillStyle = p.light; ctx.beginPath(); ctx.arc(-2.5, -2.5, 3, 0, TAU); ctx.fill();
    ctx.fillStyle = p.accent; ctx.beginPath(); ctx.arc(2, 3, 2, 0, TAU); ctx.fill();
    ctx.restore();
  },

  // Fighter plane, nose up. bank -1..1 squashes the wings for a rolling look.
  plane(ctx, x, y, c, o = {}) {
    const s = o.scale || 1, p = this.pal(c, o.flash);
    const bank = o.bank || 0;
    ctx.save(); ctx.translate(x, y);
    if (o.shadow !== false) this.shadow(ctx, 16 * s, 26 * s, 20 * s * (1 - Math.abs(bank) * 0.3), 10 * s, 0.22);
    if (o.rot) ctx.rotate(o.rot);
    ctx.scale(s * (1 - Math.abs(bank) * 0.35), s);
    // engine glow
    if (!o.flash && o.thrust !== false) {
      ctx.globalCompositeOperation = 'lighter';
      const fl = 6 + Math.random() * 5;
      ctx.fillStyle = 'rgba(255,170,60,0.85)';
      ctx.beginPath(); ctx.moveTo(-4, 17); ctx.lineTo(0, 17 + fl); ctx.lineTo(4, 17); ctx.fill();
      ctx.fillStyle = 'rgba(120,200,255,0.8)';
      ctx.beginPath(); ctx.moveTo(-2, 17); ctx.lineTo(0, 13 + fl); ctx.lineTo(2, 17); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    }
    // wings
    ctx.fillStyle = p.dark;
    ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(22, 8); ctx.lineTo(22, 12); ctx.lineTo(4, 8); ctx.lineTo(-4, 8); ctx.lineTo(-22, 12); ctx.lineTo(-22, 8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = p.body;
    ctx.beginPath(); ctx.moveTo(0, -5); ctx.lineTo(20, 8); ctx.lineTo(4, 6); ctx.lineTo(-4, 6); ctx.lineTo(-20, 8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = p.accent; ctx.fillRect(16, 7, 5, 3); ctx.fillRect(-21, 7, 5, 3);
    // tail
    ctx.fillStyle = p.dark;
    ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(9, 18); ctx.lineTo(-9, 18); ctx.closePath(); ctx.fill();
    // fuselage
    ctx.fillStyle = p.body;
    ctx.beginPath(); ctx.moveTo(0, -22); ctx.quadraticCurveTo(5, -10, 4, 17); ctx.lineTo(-4, 17); ctx.quadraticCurveTo(-5, -10, 0, -22); ctx.fill();
    ctx.fillStyle = p.light;
    ctx.beginPath(); ctx.moveTo(0, -21); ctx.quadraticCurveTo(2, -10, 1.5, 14); ctx.lineTo(0, 14); ctx.closePath(); ctx.fill();
    // cockpit
    ctx.fillStyle = p.glass || '#7fd8ff';
    ctx.beginPath(); ctx.ellipse(0, -9, 2.6, 5.5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fillRect(-1, -12, 1, 3);
    ctx.restore();
  },

  // Enemy jet (nose pointing along rot, default down)
  jet(ctx, x, y, c, o = {}) {
    const s = o.scale || 1, p = this.pal(c, o.flash);
    ctx.save(); ctx.translate(x, y);
    this.shadow(ctx, 12 * s, 20 * s, 14 * s, 7 * s, 0.2);
    ctx.rotate(o.rot === undefined ? Math.PI : o.rot); ctx.scale(s, s);
    ctx.fillStyle = p.dark;
    ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(16, 6); ctx.lineTo(16, 10); ctx.lineTo(0, 4); ctx.lineTo(-16, 10); ctx.lineTo(-16, 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = p.body;
    ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(4, 10); ctx.lineTo(8, 14); ctx.lineTo(-8, 14); ctx.lineTo(-4, 10); ctx.closePath(); ctx.fill();
    ctx.fillStyle = p.accent; ctx.fillRect(-16, 6, 4, 3); ctx.fillRect(12, 6, 4, 3);
    ctx.fillStyle = p.glass || '#ffcf5a';
    ctx.beginPath(); ctx.ellipse(0, -6, 2, 4, 0, 0, TAU); ctx.fill();
    ctx.restore();
  },

  bomber(ctx, x, y, c, o = {}) {
    const s = o.scale || 1, p = this.pal(c, o.flash);
    ctx.save(); ctx.translate(x, y);
    this.shadow(ctx, 18 * s, 30 * s, 34 * s, 12 * s, 0.22);
    ctx.rotate(Math.PI); ctx.scale(s, s);
    ctx.fillStyle = p.dark;
    ctx.beginPath(); ctx.moveTo(-40, 4); ctx.lineTo(40, 4); ctx.lineTo(36, 12); ctx.lineTo(-36, 12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = p.body;
    ctx.beginPath(); ctx.moveTo(-38, 2); ctx.lineTo(38, 2); ctx.lineTo(34, 9); ctx.lineTo(-34, 9); ctx.closePath(); ctx.fill();
    // engines
    for (const ex of [-24, -12, 12, 24]) { ctx.fillStyle = p.dark; ctx.fillRect(ex - 3, -4, 6, 10); ctx.fillStyle = '#222'; ctx.fillRect(ex - 2, -6, 4, 2); }
    ctx.fillStyle = p.body; this.rrect(ctx, -6, -24, 12, 48, 6); ctx.fill();
    ctx.fillStyle = p.light; ctx.fillRect(-2, -20, 3, 38);
    ctx.fillStyle = p.dark; ctx.fillRect(-14, 18, 28, 5);
    ctx.fillStyle = p.glass || '#ffcf5a'; ctx.beginPath(); ctx.ellipse(0, -16, 3, 5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = p.accent; ctx.beginPath(); ctx.arc(0, 4, 4, 0, TAU); ctx.fill();
    ctx.restore();
  },

  heli(ctx, x, y, c, o = {}) {
    const s = o.scale || 1, p = this.pal(c, o.flash);
    ctx.save(); ctx.translate(x, y);
    this.shadow(ctx, 14 * s, 22 * s, 14 * s, 9 * s, 0.22);
    ctx.rotate(o.rot || 0); ctx.scale(s, s);
    // tail
    ctx.fillStyle = p.dark; ctx.fillRect(-2, -26, 4, 22);
    ctx.fillRect(-7, -27, 14, 3);
    // body (nose down = +y)
    ctx.fillStyle = p.body; ctx.beginPath(); ctx.ellipse(0, 4, 10, 14, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = p.light; ctx.beginPath(); ctx.ellipse(-3, 0, 3, 8, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = p.glass || '#9be7ff'; ctx.beginPath(); ctx.ellipse(0, 12, 6, 5, 0, 0, Math.PI); ctx.fill();
    // stub wings w/ pods
    ctx.fillStyle = p.dark; ctx.fillRect(-16, 2, 32, 4);
    ctx.fillStyle = p.accent; ctx.fillRect(-17, 0, 4, 9); ctx.fillRect(13, 0, 4, 9);
    // rotor
    const ph = o.rotor || 0;
    ctx.strokeStyle = o.flash ? '#fff' : 'rgba(30,30,30,0.55)'; ctx.lineWidth = 3;
    for (let i = 0; i < 2; i++) {
      const a = ph + i * Math.PI / 2;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * 24, 4 + Math.sin(a) * 24); ctx.lineTo(-Math.cos(a) * 24, 4 - Math.sin(a) * 24); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(0,0,0,0.08)'; ctx.beginPath(); ctx.arc(0, 4, 24, 0, TAU); ctx.fill();
    ctx.fillStyle = '#333'; ctx.beginPath(); ctx.arc(0, 4, 2.5, 0, TAU); ctx.fill();
    ctx.restore();
  },

  turret(ctx, x, y, aim, c, o = {}) {
    const s = o.scale || 1, p = this.pal(c, o.flash);
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    // bunker base (octagon)
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    this.oct(ctx, 2, 3, 17); ctx.fill();
    ctx.fillStyle = p.dark; this.oct(ctx, 0, 0, 16); ctx.fill();
    ctx.fillStyle = p.body; this.oct(ctx, 0, 0, 13); ctx.fill();
    ctx.rotate(aim - Math.PI / 2);
    ctx.fillStyle = '#222'; ctx.fillRect(-2.5, 4, 5, 16);
    if (o.twin) { ctx.fillRect(-6.5, 4, 4, 14); ctx.fillRect(2.5, 4, 4, 14); }
    ctx.fillStyle = p.light; ctx.beginPath(); ctx.arc(0, 0, 8, 0, TAU); ctx.fill();
    ctx.fillStyle = p.accent; ctx.beginPath(); ctx.arc(0, 0, 3.5, 0, TAU); ctx.fill();
    ctx.restore();
  },
  oct(ctx, cx, cy, r) {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + Math.PI / 8; const px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
    ctx.closePath();
  },

  truck(ctx, x, y, c, o = {}) {
    const s = o.scale || 1, p = this.pal(c, o.flash);
    ctx.save(); ctx.translate(x, y); ctx.rotate(o.rot || 0); ctx.scale(s, s);
    this.shadow(ctx, 3, 3, 12, 22, 0.3);
    ctx.fillStyle = '#1b1b1b';
    for (const wy of [-12, 2, 12]) { ctx.fillRect(-11, wy - 3, 3, 7); ctx.fillRect(8, wy - 3, 3, 7); }
    // cargo
    ctx.fillStyle = p.dark; this.rrect(ctx, -9, -18, 18, 26, 2); ctx.fill();
    ctx.fillStyle = p.body; this.rrect(ctx, -8, -17, 16, 24, 2); ctx.fill();
    ctx.strokeStyle = p.dark; ctx.lineWidth = 1;
    for (let i = -14; i < 6; i += 5) { ctx.beginPath(); ctx.moveTo(-7, i); ctx.lineTo(7, i); ctx.stroke(); }
    // cab (front = +y, driving down)
    ctx.fillStyle = p.accent; this.rrect(ctx, -8, 10, 16, 10, 3); ctx.fill();
    ctx.fillStyle = p.glass || '#8fd3ff'; ctx.fillRect(-6, 16, 12, 3);
    ctx.restore();
  },

  soldier(ctx, x, y, c, t, o = {}) {
    const p = this.pal(c, o.flash);
    ctx.save(); ctx.translate(x, y);
    const leg = Math.sin(t * 14) * 2;
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(1, 2, 4, 3, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = p.dark; ctx.fillRect(-3, -1 + leg, 2, 4); ctx.fillRect(1, -1 - leg, 2, 4);
    ctx.fillStyle = p.body; ctx.beginPath(); ctx.arc(0, -1, 3.5, 0, TAU); ctx.fill();
    ctx.fillStyle = p.light; ctx.beginPath(); ctx.arc(0, -2, 2.2, 0, TAU); ctx.fill();
    ctx.fillStyle = '#222'; ctx.fillRect(2, 0, 1.5, 5);
    ctx.restore();
  },

  buggy(ctx, x, y, c, o = {}) {
    const p = this.pal(c, o.flash);
    ctx.save(); ctx.translate(x, y); ctx.rotate(o.rot || 0);
    this.shadow(ctx, 3, 3, 11, 15, 0.3);
    ctx.fillStyle = '#1a1a1a';
    for (const [wx, wy] of [[-10, -9], [10, -9], [-10, 9], [10, 9]]) { this.rrect(ctx, wx - 3, wy - 5, 6, 10, 2); ctx.fill(); }
    ctx.fillStyle = p.dark; this.rrect(ctx, -8, -13, 16, 27, 5); ctx.fill();
    ctx.fillStyle = p.body; this.rrect(ctx, -7, -11, 14, 22, 4); ctx.fill();
    ctx.strokeStyle = o.flash ? '#fff' : '#222'; ctx.lineWidth = 2;
    ctx.strokeRect(-6, -4, 12, 9);
    ctx.fillStyle = p.accent; ctx.beginPath(); ctx.arc(0, 0, 3, 0, TAU); ctx.fill();
    ctx.fillStyle = '#222'; ctx.fillRect(-1, 4, 2, 9);
    ctx.restore();
  },
  boat(ctx, x, y, c, o = {}) {
    const p = this.pal(c, o.flash);
    ctx.save(); ctx.translate(x, y);
    // wake
    ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 2;
    for (let i = 1; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(-8 - i * 5, -18 - i * 8); ctx.lineTo(0, -16); ctx.lineTo(8 + i * 5, -18 - i * 8); ctx.stroke(); }
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(4, 4, 13, 22, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = p.dark;
    ctx.beginPath(); ctx.moveTo(0, 24); ctx.lineTo(12, 8); ctx.lineTo(11, -18); ctx.lineTo(-11, -18); ctx.lineTo(-12, 8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = p.body;
    ctx.beginPath(); ctx.moveTo(0, 21); ctx.lineTo(10, 7); ctx.lineTo(9, -16); ctx.lineTo(-9, -16); ctx.lineTo(-10, 7); ctx.closePath(); ctx.fill();
    ctx.fillStyle = p.light; this.rrect(ctx, -6, -12, 12, 10, 3); ctx.fill();
    ctx.fillStyle = p.glass || '#9be7ff'; ctx.fillRect(-5, -4, 10, 2);
    ctx.rotate((o.aim || Math.PI / 2) - Math.PI / 2);
    ctx.fillStyle = '#222'; ctx.fillRect(-2, 0, 4, 14);
    ctx.fillStyle = p.accent; ctx.beginPath(); ctx.arc(0, 0, 5, 0, TAU); ctx.fill();
    ctx.restore();
  },
  mortar(ctx, x, y, c, o = {}) {
    const p = this.pal(c, o.flash);
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.arc(3, 4, 16, 0, TAU); ctx.fill();
    // sandbag ring
    ctx.fillStyle = o.flash ? '#fff' : '#b59a6a';
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; ctx.beginPath(); ctx.ellipse(Math.cos(a) * 13, Math.sin(a) * 13, 5, 4, a, 0, TAU); ctx.fill(); }
    ctx.fillStyle = p.dark; ctx.beginPath(); ctx.arc(0, 0, 9, 0, TAU); ctx.fill();
    const s = 1 + o.recoil * 0.25;
    ctx.fillStyle = '#2a2a2a'; ctx.beginPath(); ctx.arc(0, 0, 6 * s, 0, TAU); ctx.fill();
    ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(0, 0, 3.5 * s, 0, TAU); ctx.fill();
    ctx.fillStyle = p.accent; ctx.fillRect(-9, -2, 3, 4);
    ctx.restore();
  },

  // supply pod pickup
  pod(ctx, x, y, letter, color, t) {
    ctx.save(); ctx.translate(x, y);
    const bob = Math.sin(t * 5) * 2;
    ctx.translate(0, bob);
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(3, 14 - bob, 11, 4, 0, 0, TAU); ctx.fill();
    ctx.globalCompositeOperation = 'lighter';
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 22);
    glow.addColorStop(0, U.rgba(color, 0.55)); glow.addColorStop(1, U.rgba(color, 0));
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, 22, 0, TAU); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    ctx.rotate(Math.sin(t * 3) * 0.15);
    ctx.fillStyle = U.shade(color, -0.45); this.rrect(ctx, -11, -11, 22, 22, 6); ctx.fill();
    ctx.fillStyle = color; this.rrect(ctx, -10, -10, 20, 20, 5); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; this.rrect(ctx, -8, -8, 16, 6, 3); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 3; ctx.strokeStyle = U.shade(color, -0.6); ctx.strokeText(letter, 0, 1);
    ctx.fillText(letter, 0, 1);
    ctx.restore();
  },

  coin(ctx, x, y, t, big) {
    const s = big ? 1.4 : 1;
    const w = Math.abs(Math.cos(t * 6)) * 6 * s + 1;
    ctx.fillStyle = '#8a5a00'; ctx.beginPath(); ctx.ellipse(x, y, w + 1, 7 * s, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = big ? '#7df9ff' : '#ffd23f'; ctx.beginPath(); ctx.ellipse(x, y, w, 6 * s, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fillRect(x - w * 0.3, y - 4 * s, Math.max(1, w * 0.3), 3 * s);
  },
};
