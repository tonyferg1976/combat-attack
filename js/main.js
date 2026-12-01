// Boot: canvas scaling and the main loop
'use strict';

(function () {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  Save.load();
  const s = Save.data.settings;
  Sound.setVolumes(s.music, s.sfx);
  Sound.setMuted(!!s.muted);

  let scale = 1, dpr = 1, rect = { left: 0, top: 0 };
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const vw = window.innerWidth, vh = window.innerHeight;
    scale = Math.min(vw / W, vh / H);
    const cw = Math.floor(W * scale), ch = Math.floor(H * scale);
    canvas.style.width = cw + 'px'; canvas.style.height = ch + 'px';
    canvas.width = Math.floor(cw * dpr); canvas.height = Math.floor(ch * dpr);
    rect = canvas.getBoundingClientRect();
    if (window.game) {
      const res = Math.min(2.5, scale * dpr);
      if (Math.abs(res - game.res) > 0.05) {
        game.res = res;
        if (game.bg) { game.bg.res = res; game.bg.cache.clear(); }
        game.titleBg.res = res; game.titleBg.cache.clear();
      }
    }
  }
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', () => setTimeout(resize, 200));

  Input.attach(canvas, (cx, cy) => {
    rect = canvas.getBoundingClientRect();
    return { x: (cx - rect.left) / rect.width * W, y: (cy - rect.top) / rect.height * H };
  });

  const game = new Game();
  window.game = game;
  resize();

  // Debug / testing shortcuts: ?level=1&section=2&boss=1&god=1
  const lv = parseInt(game.params.get('level'), 10);
  if (lv) game.startLevel(lv - 1, Math.max(0, (parseInt(game.params.get('section'), 10) || 1) - 1));

  const STEP = 1 / 60;
  let acc = 0, last = performance.now();
  function frame(now) {
    let dt = (now - last) / 1000; last = now;
    if (dt > 0.1) dt = 0.1;
    acc += dt;
    let steps = 0;
    while (acc >= STEP && steps < 5) {
      Input.update();
      game.update(STEP);
      Input.endFrame();
      acc -= STEP; steps++;
    }
    if (steps === 5) acc = 0;
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
    game.render(ctx);
    ctx.restore();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
