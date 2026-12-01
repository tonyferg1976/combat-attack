// Keyboard, touch, mouse and gamepad input
'use strict';

const Input = (() => {
  const keys = {};
  const pressedQ = new Set();
  const taps = [];
  let toLogical = (x, y) => ({ x, y });
  let dragDX = 0, dragDY = 0;
  const touches = new Map(); // id -> {lx, ly, kind}
  const held = { fire: false, bomb: false, special: false };
  let touchMode = false;
  let mouseX = -1, mouseY = -1;
  // on-screen buttons (logical coords) — set by game while playing
  let buttons = [];
  // floating joystick (touch scheme 'stick')
  let stick = null; // {id, ax, ay, x, y}
  const STICK_R = 46;

  const KEYMAP = {
    ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
    Space: 'fire', KeyJ: 'fire', KeyZ: 'fire',
    KeyB: 'bomb', KeyK: 'bomb', KeyX: 'bomb',
    ShiftLeft: 'special', ShiftRight: 'special', KeyL: 'special', KeyC: 'special',
    KeyP: 'pause', Escape: 'pause',
    Enter: 'confirm', NumpadEnter: 'confirm',
    Backspace: 'back', KeyM: 'mute',
  };

  function onKey(e, down) {
    const a = KEYMAP[e.code];
    if (!a) return;
    e.preventDefault();
    if (down && !keys[a]) {
      pressedQ.add(a);
      if (a === 'fire') pressedQ.add('confirm');
      if (a === 'pause') pressedQ.add('back');
    }
    keys[a] = down;
    touchMode = false;
    Sound.init();
  }
  window.addEventListener('keydown', (e) => onKey(e, true));
  window.addEventListener('keyup', (e) => onKey(e, false));
  window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; pressedQ.add('blur'); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pressedQ.add('blur'); });

  function hitButton(p) {
    for (const b of buttons) if (U.dist2(p.x, p.y, b.x, b.y) < (b.r + 14) * (b.r + 14)) return b;
    return null;
  }

  function attach(canvas, convert) {
    toLogical = convert;
    const opt = { passive: false };
    canvas.addEventListener('touchstart', (e) => {
      e.preventDefault(); Sound.init(); touchMode = true;
      for (const t of e.changedTouches) {
        const p = toLogical(t.clientX, t.clientY);
        const b = hitButton(p);
        if (b) {
          touches.set(t.identifier, { lx: p.x, ly: p.y, kind: b.id });
          held[b.id] = true; pressedQ.add(b.id);
        } else if (buttons.length && Save.data.settings.touchScheme === 'stick' && !stick) {
          // the joystick appears wherever your thumb lands
          stick = { id: t.identifier, ax: p.x, ay: p.y, x: p.x, y: p.y };
          touches.set(t.identifier, { lx: p.x, ly: p.y, kind: 'stick' });
        } else {
          touches.set(t.identifier, { lx: p.x, ly: p.y, kind: 'drag' });
        }
        taps.push(p);
      }
    }, opt);
    canvas.addEventListener('touchmove', (e) => {
      e.preventDefault();
      for (const t of e.changedTouches) {
        const tt = touches.get(t.identifier);
        if (!tt) continue;
        const p = toLogical(t.clientX, t.clientY);
        if (tt.kind === 'drag') { dragDX += p.x - tt.lx; dragDY += p.y - tt.ly; }
        if (tt.kind === 'stick' && stick) {
          stick.x = p.x; stick.y = p.y;
          // drag the base along if the thumb wanders far, so it never 'runs out'
          const dx = stick.x - stick.ax, dy = stick.y - stick.ay, d = Math.hypot(dx, dy);
          if (d > STICK_R * 1.6) { stick.ax = stick.x - dx / d * STICK_R * 1.6; stick.ay = stick.y - dy / d * STICK_R * 1.6; }
        }
        tt.lx = p.x; tt.ly = p.y;
      }
    }, opt);
    const end = (e) => {
      e.preventDefault();
      for (const t of e.changedTouches) {
        const tt = touches.get(t.identifier);
        if (tt && tt.kind === 'stick') stick = null;
        else if (tt && tt.kind !== 'drag') held[tt.kind] = false;
        touches.delete(t.identifier);
      }
    };
    canvas.addEventListener('touchend', (e) => { Sound.init(); end(e); }, opt);
    canvas.addEventListener('touchcancel', end, opt);
    canvas.addEventListener('mousedown', (e) => {
      Sound.init();
      const p = toLogical(e.clientX, e.clientY);
      taps.push(p);
    });
    canvas.addEventListener('mousemove', (e) => {
      const p = toLogical(e.clientX, e.clientY); mouseX = p.x; mouseY = p.y;
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  // gamepad
  const padPrev = {};
  let padAxis = { x: 0, y: 0 };
  function pollPad() {
    padAxis = { x: 0, y: 0 };
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const gp of pads) {
      if (!gp) continue;
      let x = gp.axes[0] || 0, y = gp.axes[1] || 0;
      if (Math.abs(x) < 0.2) x = 0; if (Math.abs(y) < 0.2) y = 0;
      const b = (i) => gp.buttons[i] && gp.buttons[i].pressed;
      if (b(14)) x = -1; if (b(15)) x = 1; if (b(12)) y = -1; if (b(13)) y = 1;
      padAxis = { x, y };
      const map = { fire: b(0) || b(7), bomb: b(1) || b(2), special: b(3) || b(6) || b(5), pause: b(9), back: b(8) };
      for (const k in map) {
        if (map[k] && !padPrev[k]) { pressedQ.add(k); if (k === 'fire') pressedQ.add('confirm'); touchMode = false; Sound.init(); }
        padPrev[k] = map[k];
        keys['pad_' + k] = map[k];
      }
      // menu nav via stick edges
      const nav = { up: y < -0.5, down: y > 0.5, left: x < -0.5, right: x > 0.5 };
      for (const k in nav) { if (nav[k] && !padPrev['n' + k]) pressedQ.add(k); padPrev['n' + k] = nav[k]; }
      break;
    }
  }

  return {
    attach,
    update() { pollPad(); },
    axis() {
      let x = (keys.right ? 1 : 0) - (keys.left ? 1 : 0) + padAxis.x;
      let y = (keys.down ? 1 : 0) - (keys.up ? 1 : 0) + padAxis.y;
      if (stick) {
        const dx = (stick.x - stick.ax) / STICK_R, dy = (stick.y - stick.ay) / STICK_R;
        const m = Math.hypot(dx, dy);
        if (m > 0.12) { x += dx / Math.max(1, m); y += dy / Math.max(1, m); }
      }
      const m = Math.hypot(x, y);
      if (m > 1) { x /= m; y /= m; }
      return { x, y };
    },
    held(a) { return !!(keys[a] || keys['pad_' + a] || held[a]); },
    pressed(a) { return pressedQ.has(a); },
    consumeDrag() { const d = { x: dragDX, y: dragDY }; dragDX = 0; dragDY = 0; return d; },
    get dragging() { for (const t of touches.values()) if (t.kind === 'drag') return true; return false; },
    takeTaps() { return taps.splice(0); },
    putTaps(arr) { taps.unshift(...arr); },
    endFrame() { pressedQ.clear(); },
    setButtons(b) { buttons = b; if (!b.length) stick = null; },
    get stick() { return stick; },
    STICK_R,
    vibrate(ms) {
      if (!Save.data.settings.vibrate || !touchMode || !navigator.vibrate) return;
      try { navigator.vibrate(ms); } catch (e) { /* not supported */ }
    },
    get touchMode() { return touchMode; },
    get mouse() { return { x: mouseX, y: mouseY }; },
  };
})();
