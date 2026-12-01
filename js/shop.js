// The shop: permanent upgrades, consumables, paint jobs and starting weapons
'use strict';

const SHOP = {
  upgrades: [
    { id: 'armor',      name: 'Reinforced Armour', desc: '+2 max health per level',        icon: 'H', color: '#3ddc84', prices: [150, 300, 500, 800, 1200] },
    { id: 'damage',     name: 'Hot Rounds',        desc: '+8% weapon damage per level',    icon: 'D', color: '#ff5a3c', prices: [300, 600, 1000, 1500] },
    { id: 'speed',      name: 'Turbo Engine',      desc: '+7% move speed per level',       icon: '»', color: '#7df9ff', prices: [200, 450, 800] },
    { id: 'startPower', name: 'Pre-Charged Guns',  desc: 'Start each level 1 power higher', icon: 'P', color: '#ffd23f', prices: [400, 1000] },
    { id: 'bombs',      name: 'Bomb Bay',          desc: '+1 smart bomb at the start',     icon: 'B', color: '#ff8c1a', prices: [150, 350, 700] },
    { id: 'special',    name: 'Quick Recharge',    desc: 'Special move recharges 12% faster', icon: 'S', color: '#b46bff', prices: [250, 550, 900] },
    { id: 'magnet',     name: 'Coin Magnet',       desc: 'Pull coins from further away',   icon: 'G', color: '#c0c0c0', prices: [100, 250, 500] },
    { id: 'lives',      name: 'Spare Pilot',       desc: '+1 starting life per level',     icon: '1', color: '#ff3355', prices: [800, 2000] },
  ],
  items: [
    { id: 'shield', name: 'Shield Charge', desc: 'Start your next run with a shield',  icon: 'D', color: '#4f8cff', price: 80,  max: 5 },
    { id: 'repair', name: 'Repair Kit',    desc: 'Auto-heals 50% when health is low', icon: 'H', color: '#3ddc84', price: 100, max: 5 },
    { id: 'bombs',  name: 'Bomb Crate',    desc: '+2 smart bombs on your next run',    icon: 'B', color: '#ff5a3c', price: 120, max: 5 },
    { id: 'life',   name: 'Extra Life',    desc: '+1 life on your next run',           icon: '1', color: '#ff3355', price: 300, max: 3 },
  ],
  weapons: [
    { id: 'basic',   name: 'Cannon',            desc: 'Reliable all-rounder',            price: 0 },
    { id: 'spread',  name: 'Spread Shot',       desc: 'Start with a wide fan of bullets', price: 500 },
    { id: 'laser',   name: 'Laser',             desc: 'Start with piercing beams',       price: 700 },
    { id: 'missile', name: 'Homing Missiles',   desc: 'Start with seeking missiles',     price: 900 },
    { id: 'shock',   name: 'Flame / Lightning', desc: 'Start with flame or chain bolts', price: 900 },
  ],
};
const TABS = ['UPGRADES', 'ITEMS', 'PAINT', 'LOADOUT'];

class Shop {
  constructor(g, onExit) {
    this.g = g; this.onExit = onExit;
    this.tab = 0; this.sel = 0; this.rects = []; this.tabRects = []; this.msg = null; this.t = 0;
    Sound.playMusic(SONGS.shop, 'shop');
  }
  get sd() { return Save.data; }

  // ---------- entries for the current tab ----------
  entries() {
    const sd = this.sd;
    switch (this.tab) {
      case 0: return SHOP.upgrades.map((u) => {
        const lvl = sd.upgrades[u.id] || 0, max = u.prices.length;
        return { ...u, lvl, max, price: lvl < max ? u.prices[lvl] : null, state: lvl >= max ? 'MAX' : 'buy' };
      });
      case 1: return SHOP.items.map((it) => {
        const have = sd.items[it.id] || 0;
        return { ...it, have, state: have >= it.max ? 'FULL' : 'buy' };
      });
      case 2: {
        const out = [];
        for (const kind of ['tank', 'plane']) {
          for (const [id, p] of Object.entries(PAINTS[kind])) {
            const owned = sd.paintsOwned[kind].includes(id);
            out.push({ kind, id, name: p.name, price: p.price, paint: p, owned, equipped: sd.paint[kind] === id, state: sd.paint[kind] === id ? 'EQUIPPED' : owned ? 'equip' : 'buy' });
          }
        }
        return out;
      }
      case 3: return SHOP.weapons.map((w) => {
        const owned = sd.weaponsOwned.includes(w.id);
        return { ...w, owned, equipped: sd.loadout === w.id, state: sd.loadout === w.id ? 'EQUIPPED' : owned ? 'equip' : 'buy' };
      });
    }
    return [];
  }

  // ---------- buying ----------
  activate(e) {
    const sd = this.sd;
    if (e.state === 'MAX' || e.state === 'FULL' || e.state === 'EQUIPPED') { Sound.play('back'); return; }
    if (e.state === 'equip') {
      if (this.tab === 2) sd.paint[e.kind] = e.id; else sd.loadout = e.id;
      Save.write(); Sound.play('select'); this.flash(`${e.name} equipped`, '#7df9ff');
      return;
    }
    if (sd.coins < e.price) { Sound.play('playerHit'); this.flash(`Need ${U.fmt(e.price - sd.coins)} more coins`, '#ff5a3c'); return; }
    sd.coins -= e.price;
    switch (this.tab) {
      case 0: sd.upgrades[e.id] = (sd.upgrades[e.id] || 0) + 1; break;
      case 1: sd.items[e.id] = (sd.items[e.id] || 0) + 1; break;
      case 2: sd.paintsOwned[e.kind].push(e.id); sd.paint[e.kind] = e.id; break;
      case 3: sd.weaponsOwned.push(e.id); sd.loadout = e.id; break;
    }
    Save.write();
    Sound.play('powerup');
    this.flash(`Bought ${e.name}!`, '#ffd23f');
    const r = this.rects[this.sel];
    if (r) { FX.spark(r.x + r.w - 50, r.y + r.h / 2, '#ffd23f', 16, 200, 0.5, 3); FX.ring(r.x + r.w - 50, r.y + r.h / 2, '#ffd23f', 200, 0.35, 3); }
  }
  flash(text, color) { this.msg = { text, color, t: 1.8 }; }

  // ---------- input ----------
  update(dt) {
    this.t += dt;
    if (this.msg && (this.msg.t -= dt) <= 0) this.msg = null;
    const list = this.entries();
    const grid = this.tab === 2;
    const cols = grid ? 3 : 1;
    const setTab = (t) => { this.tab = (t + TABS.length) % TABS.length; this.sel = 0; Sound.play('move'); };
    if (Input.pressed('back')) { Sound.play('back'); this.onExit(); return; }
    if (this.sel === -1) {
      if (Input.pressed('left')) setTab(this.tab - 1);
      if (Input.pressed('right')) setTab(this.tab + 1);
      if (Input.pressed('down') || Input.pressed('confirm')) { this.sel = 0; Sound.play('move'); }
    } else {
      if (Input.pressed('up')) { this.sel = this.sel - cols < 0 ? -1 : this.sel - cols; Sound.play('move'); }
      if (Input.pressed('down')) { this.sel = Math.min(list.length, this.sel + cols); Sound.play('move'); }
      if (grid) {
        if (Input.pressed('left') && this.sel < list.length) { this.sel = Math.max(0, this.sel - 1); Sound.play('move'); }
        if (Input.pressed('right') && this.sel < list.length) { this.sel = Math.min(list.length - 1, this.sel + 1); Sound.play('move'); }
      } else {
        if (Input.pressed('left')) setTab(this.tab - 1);
        if (Input.pressed('right')) setTab(this.tab + 1);
      }
      if (Input.pressed('confirm')) {
        if (this.sel === list.length) { Sound.play('back'); this.onExit(); return; }
        this.activate(list[this.sel]);
      }
    }
    // taps / clicks
    for (const tp of Input.takeTaps()) {
      const inR = (r) => tp.x >= r.x && tp.x <= r.x + r.w && tp.y >= r.y && tp.y <= r.y + r.h;
      this.tabRects.forEach((r, i) => { if (inR(r) && i !== this.tab) setTab(i); });
      if (this.backRect && inR(this.backRect)) { Sound.play('back'); this.onExit(); return; }
      this.rects.forEach((r, i) => {
        if (!inR(r)) return;
        // tapping the price button buys; tapping elsewhere selects (a second tap also buys)
        const onBtn = grid ? tp.y > r.y + r.h - 30 : tp.x > r.x + r.w - 104;
        if (onBtn || this.sel === i) { this.sel = i; this.activate(list[i]); }
        else { this.sel = i; Sound.play('move'); }
      });
    }
    FX.update(dt, 0);
  }

  // ---------- drawing ----------
  draw(ctx) {
    const sd = this.sd, t = this.t;
    ctx.fillStyle = 'rgba(4,10,22,0.86)'; ctx.fillRect(0, 0, W, H);
    UI.text(ctx, 'SHOP', 24, 38, 34, '#ffd23f', 'left', { strokeW: 6 });
    // balance
    UI.panel(ctx, W - 160, 18, 142, 40, { r: 20, fill: 'rgba(0,0,0,0.5)', stroke: 'rgba(255,210,63,0.6)' });
    Draw.coin(ctx, W - 138, 38, t);
    UI.text(ctx, U.fmt(sd.coins), W - 122, 39, 20, '#ffd23f', 'left', { strokeW: 3 });
    // tabs
    this.tabRects = [];
    const tw = (W - 40) / TABS.length;
    TABS.forEach((name, i) => {
      const r = { x: 20 + i * tw, y: 72, w: tw - 6, h: 36 };
      this.tabRects.push(r);
      const on = i === this.tab, foc = on && this.sel === -1;
      ctx.fillStyle = on ? '#ffd23f' : 'rgba(20,32,56,0.9)';
      Draw.rrect(ctx, r.x, r.y, r.w, r.h, 8); ctx.fill();
      if (foc) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); }
      UI.text(ctx, name, r.x + r.w / 2, r.y + r.h / 2 + 1, 13, on ? '#2a1600' : '#cde', 'center', { stroke: false });
    });
    const list = this.entries();
    this.rects = [];
    if (this.tab === 2) this.drawPaints(ctx, list); else this.drawList(ctx, list);
    // back
    const br = { x: W / 2 - 110, y: H - 58, w: 220, h: 42 };
    this.backRect = br;
    const bsel = this.sel === list.length;
    ctx.fillStyle = bsel ? '#ffd23f' : 'rgba(20,32,56,0.9)'; Draw.rrect(ctx, br.x, br.y, br.w, br.h, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(125,249,255,0.35)'; ctx.lineWidth = 2; ctx.stroke();
    UI.text(ctx, 'DONE', W / 2, br.y + 22, 18, bsel ? '#2a1600' : '#fff', 'center', { stroke: false });
    if (this.msg) {
      const a = Math.min(1, this.msg.t * 3);
      ctx.globalAlpha = a;
      UI.panel(ctx, 40, H - 112, W - 80, 40, { r: 20, fill: 'rgba(0,0,0,0.8)', stroke: this.msg.color });
      UI.text(ctx, this.msg.text, W / 2, H - 92, 15, this.msg.color, 'center', { stroke: false });
      ctx.globalAlpha = 1;
    }
    FX.draw(ctx);
  }

  badge(ctx, x, y, icon, color) {
    ctx.fillStyle = U.shade(color, -0.5); Draw.rrect(ctx, x - 19, y - 19, 38, 38, 10); ctx.fill();
    ctx.fillStyle = color; Draw.rrect(ctx, x - 17, y - 17, 34, 34, 9); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.3)'; Draw.rrect(ctx, x - 14, y - 14, 28, 9, 4); ctx.fill();
    UI.text(ctx, icon, x, y + 1, 17, '#fff', 'center', { strokeW: 3, strokeColor: U.shade(color, -0.6) });
  }

  priceBtn(ctx, x, y, e, sel) {
    const w = 92, h = 34;
    let label, fill, col = '#2a1600';
    if (e.state === 'buy') {
      const afford = this.sd.coins >= e.price;
      fill = afford ? '#ffd23f' : '#4a3d1a'; col = afford ? '#2a1600' : '#b8a060';
      label = U.fmt(e.price);
    } else if (e.state === 'equip') { fill = '#7df9ff'; label = 'EQUIP'; }
    else { fill = 'rgba(255,255,255,0.12)'; col = '#9ab'; label = e.state; }
    ctx.fillStyle = fill; Draw.rrect(ctx, x, y, w, h, 8); ctx.fill();
    if (sel) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); }
    if (e.state === 'buy') {
      Draw.coin(ctx, x + 16, y + h / 2, this.t);
      UI.text(ctx, label, x + 30, y + h / 2 + 1, 15, col, 'left', { stroke: false });
    } else UI.text(ctx, label, x + w / 2, y + h / 2 + 1, 13, col, 'center', { stroke: false });
  }

  drawList(ctx, list) {
    const y0 = 122, h = this.tab === 0 ? 58 : this.tab === 1 ? 82 : 76, gap = this.tab === 0 ? 4 : 6;
    list.forEach((e, i) => {
      const r = { x: 16, y: y0 + i * (h + gap), w: W - 32, h };
      this.rects.push(r);
      const sel = i === this.sel;
      ctx.fillStyle = sel ? 'rgba(255,210,63,0.16)' : 'rgba(16,26,46,0.92)';
      Draw.rrect(ctx, r.x, r.y, r.w, r.h, 10); ctx.fill();
      ctx.strokeStyle = sel ? '#ffd23f' : 'rgba(125,249,255,0.2)'; ctx.lineWidth = sel ? 2 : 1; ctx.stroke();
      const cy = r.y + r.h / 2;
      if (this.tab === 3) {
        const info = WEAPON_INFO[e.id];
        this.badge(ctx, r.x + 32, cy, info.letter || 'C', info.color);
      } else this.badge(ctx, r.x + 32, cy, e.icon, e.color);
      UI.text(ctx, e.name, r.x + 62, cy - (this.tab === 0 ? 12 : 14), 15, '#fff', 'left', { stroke: false });
      UI.text(ctx, e.desc, r.x + 62, cy + (this.tab === 0 ? 6 : 4), 11, '#9bb', 'left', { stroke: false, weight: 'normal' });
      if (this.tab === 0) {
        for (let k = 0; k < e.max; k++) {
          ctx.fillStyle = k < e.lvl ? e.color : 'rgba(255,255,255,0.15)';
          Draw.rrect(ctx, r.x + 62 + k * 18, cy + 15, 14, 6, 3); ctx.fill();
        }
      } else if (this.tab === 1) {
        UI.text(ctx, `Owned: ${e.have} / ${e.max}`, r.x + 62, cy + 22, 11, e.have ? '#ffd23f' : '#678', 'left', { stroke: false });
      }
      this.priceBtn(ctx, r.x + r.w - 102, cy - 17, e, sel);
    });
    if (this.tab === 1) UI.text(ctx, 'Items are used up automatically on your next run.', W / 2, y0 + list.length * (h + gap) + 14, 12, '#9ab', 'center', { stroke: false, weight: 'normal' });
    if (this.tab === 3) UI.text(ctx, 'Your equipped weapon is what you start each level with.', W / 2, y0 + list.length * (h + gap) + 14, 12, '#9ab', 'center', { stroke: false, weight: 'normal' });
  }

  drawPaints(ctx, list) {
    const cw = (W - 40) / 3, ch = 112;
    let lastKind = null;
    list.forEach((e, i) => {
      const k = e.kind === 'tank' ? 0 : 1;
      const idx = i - (k ? 6 : 0);
      const col = idx % 3, row = Math.floor(idx / 3);
      const y = 140 + k * 262 + row * (ch + 8);
      if (e.kind !== lastKind) { UI.text(ctx, e.kind === 'tank' ? 'TANK PAINT' : 'PLANE PAINT', 22, y - 12, 13, '#7df9ff', 'left', { stroke: false }); lastKind = e.kind; }
      const r = { x: 20 + col * cw, y, w: cw - 8, h: ch };
      this.rects.push(r);
      const sel = i === this.sel;
      ctx.fillStyle = sel ? 'rgba(255,210,63,0.16)' : 'rgba(16,26,46,0.92)';
      Draw.rrect(ctx, r.x, r.y, r.w, r.h, 10); ctx.fill();
      ctx.strokeStyle = e.equipped ? '#7df9ff' : sel ? '#ffd23f' : 'rgba(125,249,255,0.2)'; ctx.lineWidth = sel || e.equipped ? 2 : 1; ctx.stroke();
      const cx = r.x + r.w / 2, vy = r.y + 36;
      if (e.kind === 'tank') Draw.tank(ctx, cx, vy, 0, -Math.PI / 2 + Math.sin(this.t + i) * 0.4, e.paint, { tread: this.t * 20 });
      else Draw.plane(ctx, cx, vy, e.paint, { bank: Math.sin(this.t * 1.5 + i) * 0.4 });
      UI.text(ctx, e.name, cx, r.y + 70, 12, '#fff', 'center', { stroke: false });
      // button strip
      const bw = r.w - 16, bx = r.x + 8, by = r.y + r.h - 30;
      let label, fill, colr = '#2a1600';
      if (e.state === 'buy') { const ok = this.sd.coins >= e.price; fill = ok ? '#ffd23f' : '#4a3d1a'; colr = ok ? '#2a1600' : '#b8a060'; label = U.fmt(e.price); }
      else if (e.state === 'equip') { fill = '#7df9ff'; label = 'EQUIP'; }
      else { fill = 'rgba(125,249,255,0.18)'; colr = '#7df9ff'; label = '✓ ON'; }
      ctx.fillStyle = fill; Draw.rrect(ctx, bx, by, bw, 24, 6); ctx.fill();
      if (e.state === 'buy') { Draw.coin(ctx, bx + 14, by + 12, this.t); UI.text(ctx, label, bx + bw / 2 + 8, by + 13, 13, colr, 'center', { stroke: false }); }
      else UI.text(ctx, label, bx + bw / 2, by + 13, 12, colr, 'center', { stroke: false });
    });
  }
}
