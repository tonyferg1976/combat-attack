// Menus, HUD and text helpers
'use strict';

const FONT = '"Trebuchet MS", "Segoe UI", Verdana, sans-serif';

const UI = {
  text(ctx, str, x, y, size = 16, color = '#fff', align = 'center', o = {}) {
    ctx.font = `${o.weight || 'bold'} ${size}px ${o.font || FONT}`;
    ctx.textAlign = align; ctx.textBaseline = o.baseline || 'middle';
    if (o.stroke !== false) {
      ctx.lineWidth = o.strokeW || Math.max(3, size / 5); ctx.lineJoin = 'round';
      ctx.strokeStyle = o.strokeColor || 'rgba(0,0,0,0.75)'; ctx.strokeText(str, x, y);
    }
    ctx.fillStyle = color; ctx.fillText(str, x, y);
  },
  panel(ctx, x, y, w, h, o = {}) {
    ctx.fillStyle = o.fill || 'rgba(8,14,28,0.82)';
    Draw.rrect(ctx, x, y, w, h, o.r || 12); ctx.fill();
    ctx.strokeStyle = o.stroke || 'rgba(125,249,255,0.35)'; ctx.lineWidth = 2; ctx.stroke();
  },
  // speaker icon button (struck through when muted)
  speaker(ctx, x, y, r, muted) {
    ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    const s = r / 13;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.moveTo(-7, -3); ctx.lineTo(-3, -3); ctx.lineTo(2, -7); ctx.lineTo(2, 7); ctx.lineTo(-3, 3); ctx.lineTo(-7, 3); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
    if (muted) {
      ctx.strokeStyle = '#ff5a3c'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(4, -4); ctx.lineTo(10, 4); ctx.moveTo(10, -4); ctx.lineTo(4, 4); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.arc(3, 0, 4, -0.9, 0.9); ctx.stroke();
      ctx.beginPath(); ctx.arc(3, 0, 7.5, -0.9, 0.9); ctx.stroke();
    }
    ctx.restore();
  },
  logo(ctx, x, y, t) {
    ctx.save(); ctx.translate(x, y);
    const wob = Math.sin(t * 2) * 2;
    UI.text(ctx, 'COMBAT', 0, -28 + wob, 54, '#ffd23f', 'center', { strokeW: 10, strokeColor: '#3a1d00' });
    UI.text(ctx, 'ATTACK', 0, 24 + wob, 54, '#ff5a3c', 'center', { strokeW: 10, strokeColor: '#3a0a00' });
    UI.text(ctx, 'IRON  &  WING', 0, 66, 18, '#7df9ff', 'center', { strokeW: 4 });
    ctx.restore();
  },
};

// A vertical menu that works with keyboard, gamepad, mouse and touch.
class Menu {
  constructor(items, o = {}) {
    this.items = items; this.sel = items.findIndex((i) => !i.disabled); if (this.sel < 0) this.sel = 0;
    this.x = o.x || W / 2; this.y = o.y || 360; this.w = o.w || 280; this.h = o.h || 46; this.gap = o.gap || 10;
    this.onBack = o.onBack; this.rects = [];
  }
  move(d) {
    const n = this.items.length;
    for (let k = 0; k < n; k++) {
      this.sel = (this.sel + d + n) % n;
      if (!this.items[this.sel].disabled) break;
    }
    Sound.play('move');
  }
  update() {
    if (Input.pressed('up')) this.move(-1);
    if (Input.pressed('down')) this.move(1);
    const it = this.items[this.sel];
    if (it && it.adjust) {
      if (Input.pressed('left')) { it.adjust(-1); Sound.play('move'); }
      if (Input.pressed('right')) { it.adjust(1); Sound.play('move'); }
    }
    if (Input.pressed('confirm') && it && !it.disabled) { this.activate(it, 1); }
    else if (Input.pressed('back') && this.onBack) { Sound.play('back'); this.onBack(); }
    for (const tp of Input.takeTaps()) {
      this.rects.forEach((r, i) => {
        if (tp.x >= r.x && tp.x <= r.x + r.w && tp.y >= r.y && tp.y <= r.y + r.h) {
          const item = this.items[i];
          if (item.disabled) return;
          this.sel = i;
          if (item.adjust) { item.adjust(tp.x < r.x + r.w / 2 ? -1 : 1); Sound.play('move'); }
          else this.activate(item);
        }
      });
    }
    // mouse hover
    const m = Input.mouse;
    this.rects.forEach((r, i) => { if (!this.items[i].disabled && m.x >= r.x && m.x <= r.x + r.w && m.y >= r.y && m.y <= r.y + r.h && this.hoverIdx !== i) { this.hoverIdx = i; this.sel = i; } });
  }
  activate(item, dir) {
    if (item.adjust) { item.adjust(dir || 1); Sound.play('move'); return; }
    Sound.play('select');
    item.action && item.action();
  }
  draw(ctx, t) {
    this.rects = [];
    this.items.forEach((it, i) => {
      const y = this.y + i * (this.h + this.gap);
      const r = { x: this.x - this.w / 2, y, w: this.w, h: this.h };
      this.rects.push(r);
      const sel = i === this.sel;
      ctx.fillStyle = it.disabled ? 'rgba(40,40,50,0.6)' : sel ? 'rgba(255,210,63,0.95)' : 'rgba(10,20,40,0.78)';
      Draw.rrect(ctx, r.x, r.y, r.w, r.h, 10); ctx.fill();
      ctx.strokeStyle = sel ? '#fff6c2' : 'rgba(125,249,255,0.35)'; ctx.lineWidth = 2; ctx.stroke();
      const col = it.disabled ? '#777' : sel ? '#2a1600' : '#fff';
      const label = typeof it.label === 'function' ? it.label() : it.label;
      if (it.adjust) {
        UI.text(ctx, '◀', r.x + 20, y + this.h / 2, 16, col, 'center', { stroke: false });
        UI.text(ctx, '▶', r.x + r.w - 20, y + this.h / 2, 16, col, 'center', { stroke: false });
      }
      UI.text(ctx, label, this.x + (sel && !it.adjust ? Math.sin(t * 8) * 2 : 0), y + this.h / 2 + 1, it.size || 19, col, 'center', { stroke: false });
      if (it.sub) UI.text(ctx, it.sub, this.x, y + this.h - 8, 10, sel ? '#5a3a00' : '#9ab', 'center', { stroke: false });
    });
  }
}

// ---------------- HUD ----------------
const HUD = {
  draw(ctx, g) {
    const p = g.player;
    // top bar
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(0, 0, W, 34);
    UI.text(ctx, U.fmt(g.score), 12, 17, 18, '#fff', 'left');
    // coins
    Draw.coin(ctx, 148, 17, g.time);
    UI.text(ctx, U.fmt(g.runCoins), 160, 17, 16, '#ffd23f', 'left');
    // lives
    const shown = p.lives > 4 ? 1 : Math.max(0, p.lives);
    for (let i = 0; i < shown; i++) {
      ctx.save(); ctx.translate(W - 150 + i * 18, 17); ctx.scale(0.42, 0.42);
      Draw.plane(ctx, 0, 0, paintOf('plane'), { shadow: false, thrust: false });
      ctx.restore();
    }
    if (p.lives > 4) UI.text(ctx, `x${p.lives}`, W - 138, 17, 13, '#fff', 'left');
    // sound button
    UI.speaker(ctx, g.muteBtn.x, g.muteBtn.y, 13, Save.data.settings.muted);
    // pause button
    const pb = g.pauseBtn;
    ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.beginPath(); ctx.arc(pb.x, pb.y, 13, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(pb.x - 5, pb.y - 6, 3, 12); ctx.fillRect(pb.x + 2, pb.y - 6, 3, 12);
    // section progress
    if (g.section && g.phase === 'waves') {
      const k = U.clamp(g.spawner.t / g.section.length, 0, 1);
      ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.fillRect(0, 34, W, 4);
      ctx.fillStyle = '#7df9ff'; ctx.fillRect(0, 34, W * k, 4);
      if (g.section.switchAt) { const sx = W * g.section.switchAt / g.section.length; ctx.fillStyle = '#ffd23f'; ctx.fillRect(sx - 2, 33, 4, 6); }
      ctx.fillStyle = '#ff5a3c'; ctx.fillRect(W - 4, 33, 4, 6);
    }
    // where am I?
    if (g.level && !(g.boss && g.boss.state !== 'done')) UI.text(ctx, `LEVEL ${g.level.id} · SECTION ${g.sectionIdx + 1}`, 10, 50, 11, 'rgba(255,255,255,0.75)', 'left', { strokeW: 3 });
    // boss bar
    if (g.boss && g.boss.state !== 'done') {
      const b = g.boss;
      const k = b.state === 'enter' ? Math.min(1, b.t / 1.5) : b.hpFrac;
      UI.panel(ctx, 20, 44, W - 40, 30, { r: 8, stroke: 'rgba(255,90,60,0.6)' });
      UI.text(ctx, b.name, W / 2, 53, 11, '#ffb4a0', 'center', { stroke: false });
      ctx.fillStyle = '#2a0c08'; ctx.fillRect(30, 61, W - 60, 7);
      const grd = ctx.createLinearGradient(30, 0, W - 30, 0); grd.addColorStop(0, '#ff2d2d'); grd.addColorStop(1, '#ffb02d');
      ctx.fillStyle = grd; ctx.fillRect(30, 61, (W - 60) * k, 7);
    }
    // bottom-left: health + weapon
    const bx = 12, by = H - 46;
    UI.panel(ctx, bx - 4, by - 8, 196, 48, { r: 10, fill: 'rgba(0,0,0,0.45)', stroke: 'rgba(255,255,255,0.15)' });
    ctx.fillStyle = '#3a0d0d'; ctx.fillRect(bx + 4, by, 140, 10);
    const hk = U.clamp(p.hp / p.maxHp, 0, 1);
    ctx.fillStyle = hk > 0.5 ? '#3ddc84' : hk > 0.25 ? '#ffd23f' : '#ff3b3b';
    ctx.fillRect(bx + 4, by, 140 * hk, 10);
    ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 1; ctx.strokeRect(bx + 4, by, 140, 10);
    if (p.shield > 0) { ctx.fillStyle = '#4f8cff'; for (let i = 0; i < p.shield; i++) ctx.fillRect(bx + 148 + i * 10, by, 7, 10); }
    const wi = WEAPON_INFO[p.weapon];
    const wname = p.weapon === 'shock' ? (p.mode === 'tank' ? 'Flamethrower' : 'Lightning') : wi.name;
    UI.text(ctx, wname, bx + 4, by + 24, 13, wi.color, 'left', { strokeW: 3 });
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i < p.wlvl ? wi.color : 'rgba(255,255,255,0.2)';
      ctx.fillRect(bx + 110 + i * 14, by + 19, 10, 10);
    }
    if (p.rapidT > 0) UI.text(ctx, 'RAPID', bx + 190, by + 24, 10, '#ffef5f', 'right', { strokeW: 2 });
    // bottom-right: bombs & special (as touch buttons when on touch)
    const touch = Input.touchMode;
    const sb = g.touchBtns;
    // bomb
    const bb = sb[0], spb = sb[1];
    const drawBtn = (b, label, ready, frac, color) => {
      ctx.fillStyle = touch ? 'rgba(0,0,0,0.35)' : 'rgba(0,0,0,0.4)';
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, TAU); ctx.fill();
      ctx.strokeStyle = ready ? color : 'rgba(255,255,255,0.25)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r - 2, -Math.PI / 2, -Math.PI / 2 + TAU * frac); ctx.stroke();
      UI.text(ctx, label, b.x, b.y, 12, ready ? '#fff' : '#888', 'center', { strokeW: 2 });
    };
    drawBtn(bb, `BOMB ${p.bombs}`, p.bombs > 0, p.bombs > 0 ? 1 : 0, '#ff5a3c');
    const sf = 1 - p.specialT / p.specialMax;
    drawBtn(spb, p.mode === 'tank' ? 'POUND' : 'ROLL', sf >= 1, sf, '#7df9ff');
    if (!touch) {
      UI.text(ctx, 'B', bb.x, bb.y + bb.r + 8, 9, '#aaa', 'center', { strokeW: 2 });
      UI.text(ctx, 'SHIFT', spb.x, spb.y + spb.r + 8, 9, '#aaa', 'center', { strokeW: 2 });
    }
  },
};
