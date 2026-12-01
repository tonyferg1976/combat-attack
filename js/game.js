// Game state, flow, collisions and rendering
'use strict';

const DIFFS = [
  { name: 'EASY',   hp: 0.8,  bossHp: 0.75, fireMul: 0.72, bulletSpeed: 0.85, dmgTaken: 0.65, density: 0.85 },
  { name: 'NORMAL', hp: 1,    bossHp: 1,    fireMul: 1,    bulletSpeed: 1,    dmgTaken: 1,    density: 1 },
  { name: 'HARD',   hp: 1.25, bossHp: 1.3,  fireMul: 1.3,  bulletSpeed: 1.12, dmgTaken: 1.3,  density: 1.2 },
];

class Game {
  constructor() {
    this.state = 'title';
    this.time = 0; this.res = 1;
    this.enemies = []; this.bullets = []; this.ebullets = []; this.pickups = []; this.coins = []; this.bolts = []; this.queue = [];
    this.score = 0; this.runCoins = 0; this.continues = 0;
    this.pauseBtn = { x: W - 20, y: 17, r: 14 };
    this.muteBtn = { x: W - 52, y: 17, r: 14 };      // in-game HUD
    this.menuMuteBtn = { x: 30, y: H - 30, r: 20 };  // on every menu screen
    this.touchBtns = [{ id: 'bomb', x: W - 50, y: H - 74, r: 36 }, { id: 'special', x: W - 128, y: H - 52, r: 31 }];
    this.shopBtn = { x: W / 2, y: H * 0.64, w: 200, h: 48 };
    this.params = new URLSearchParams(location.search);
    this.titleBg = new Background(THEMES.greenValley, 3, 1);
    this.banners = [];
    this.goTitle();
  }
  get diff() {
    const d = DIFFS[Save.data.settings.difficulty] || DIFFS[1];
    const lv = this.level && this.state !== 'title' ? this.level.id - 1 : 0;
    const fm = d.fireMul * (1 + lv * 0.06);
    return Object.assign({}, d, {
      fire: (base) => base / fm * U.rand(0.85, 1.15),
      hp: d.hp * (1 + lv * 0.12), bossHp: d.bossHp * (1 + lv * 0.35),
      bulletSpeed: d.bulletSpeed * (1 + lv * 0.03), density: d.density * (1 + lv * 0.04),
    });
  }
  // level music; boss tracks are transposed per level so each level sounds different
  music(key) {
    let def = SONGS[key];
    const lv = this.level ? this.level.id - 1 : 0;
    if (key === 'boss' || key === 'miniBoss') def = Object.assign({}, def, { root: def.root + [0, 2, -2, 3, -3, 5, 1, -1, 4, -4][lv % 10] });
    Sound.playMusic(def, key + '#' + lv);
  }

  // ======================= SCREENS =======================
  goTitle() {
    this.state = 'title'; this.banners = [];
    Input.setButtons([]);
    Sound.playMusic(SONGS.title, 'title');
    const cp = Save.data.checkpoint;
    const items = [];
    if (cp && LEVELS[cp.level] && LEVELS[cp.level].ready) items.push({ label: 'CONTINUE', sub: `Level ${cp.level + 1} · Section ${cp.section + 1}`, action: () => this.startLevel(cp.level, cp.section, cp) });
    items.push(
      { label: cp ? 'NEW GAME' : 'PLAY', action: () => this.startLevel(Math.min(Save.data.unlocked, LEVELS.filter((l) => l.ready).length) - 1) },
      { label: 'LEVEL SELECT', action: () => this.goLevels() },
      { label: 'SHOP', action: () => this.goShop(() => this.goTitle()) },
      { label: 'SETTINGS', action: () => this.goSettings('title') },
      { label: 'HOW TO PLAY', action: () => this.goHowTo() },
    );
    this.menu = new Menu(items, { y: items.length > 5 ? 300 : 330, h: 46, gap: 8 });
  }
  goLevels() {
    this.state = 'levels';
    const items = LEVELS.map((l, i) => {
      const locked = !l.ready || i + 1 > Save.data.unlocked;
      const best = Save.data.bestScores[l.id];
      return {
        label: `${l.id}. ${l.name}`, size: 16, disabled: locked,
        sub: !l.ready ? 'coming soon' : locked ? 'locked' : best ? `best ${U.fmt(best)}${l.id === LEVELS.length && Save.data.gameComplete ? '  ★ GAME COMPLETE' : ''}` : '',
        action: () => this.startLevel(i),
      };
    });
    items.push({ label: 'BACK', action: () => this.goTitle() });
    this.menu = new Menu(items, { y: 92, h: 42, gap: 6, w: 300, onBack: () => this.goTitle() });
  }
  goSettings(from) {
    const prevState = this.state;
    this.settingsFrom = from;
    this.state = 'settings'; this.banners = [];
    const s = Save.data.settings;
    const apply = () => { Sound.setVolumes(s.music, s.sfx); Save.write(); };
    const pct = (v) => `${Math.round(v * 10)}`;
    this.menu = new Menu([
      { label: () => `SOUND  ${s.muted ? 'OFF' : 'ON'}`, adjust: () => this.toggleMute() },
      { label: () => `MUSIC  ${pct(s.music)}`, adjust: (d) => { s.music = U.clamp(Math.round((s.music + d * 0.1) * 10) / 10, 0, 1); apply(); } },
      { label: () => `SOUND FX  ${pct(s.sfx)}`, adjust: (d) => { s.sfx = U.clamp(Math.round((s.sfx + d * 0.1) * 10) / 10, 0, 1); apply(); Sound.play('coin'); } },
      { label: () => `AUTO-FIRE  ${s.autoFire ? 'ON' : 'OFF'}`, adjust: () => { s.autoFire = !s.autoFire; apply(); } },
      { label: () => `DIFFICULTY  ${DIFFS[s.difficulty].name}`, adjust: (d) => { s.difficulty = (s.difficulty + d + 3) % 3; apply(); }, disabled: from === 'pause' },
      { label: () => `SCREEN SHAKE  ${s.shake ? 'ON' : 'OFF'}`, adjust: () => { s.shake = !s.shake; apply(); } },
      { label: () => `FLASH EFFECTS  ${s.flashes ? 'ON' : 'OFF'}`, adjust: () => { s.flashes = !s.flashes; apply(); } },
      { label: 'CONTROLS  ›', action: () => this.goControls(from, prevState) },
      { label: () => this.resetArm ? 'TAP AGAIN TO ERASE ALL' : 'RESET PROGRESS', disabled: from === 'pause', action: () => {
        if (!this.resetArm) { this.resetArm = true; setTimeout(() => { this.resetArm = false; }, 3000); return; }
        this.resetArm = false; Save.reset(); this.banner('PROGRESS RESET', '#ff5a3c', 1.4, '', 24);
      } },
      { label: 'BACK', action: () => this.leaveSettings(prevState) },
    ], { y: 140, h: 42, w: 320, gap: 7, onBack: () => this.leaveSettings(prevState) });
  }
  goControls(from, prevState) {
    this.state = 'settings'; this.settingsPage = 'controls';
    const s = Save.data.settings;
    const back = () => { this.settingsPage = null; this.state = prevState; this.goSettings(from); };
    const fsOn = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
    this.menu = new Menu([
      { label: () => `TOUCH MOVE  ${s.touchScheme === 'stick' ? 'JOYSTICK' : 'DRAG'}`, adjust: () => { s.touchScheme = s.touchScheme === 'stick' ? 'drag' : 'stick'; Save.write(); } },
      { label: () => `DRAG SPEED  ${s.dragSpeed.toFixed(2)}x`, adjust: (d) => { s.dragSpeed = U.clamp(Math.round((s.dragSpeed + d * 0.25) * 4) / 4, 0.5, 2); Save.write(); } },
      { label: () => `VIBRATION  ${s.vibrate ? 'ON' : 'OFF'}`, adjust: () => { s.vibrate = !s.vibrate; Save.write(); if (s.vibrate) Input.vibrate(60); } },
      { label: () => `FULLSCREEN  ${fsOn() ? 'ON' : 'OFF'}`, action: () => this.toggleFullscreen() },
      { label: 'BACK', action: back },
    ], { y: 220, h: 46, w: 320, gap: 9, onBack: back });
  }
  toggleFullscreen() {
    const el = document.documentElement, d = document;
    try {
      if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
      else if (el.requestFullscreen) el.requestFullscreen().catch(() => this.fsUnsupported());
      else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
      else this.fsUnsupported();
    } catch (e) { this.fsUnsupported(); }
  }
  fsUnsupported() { this.banner('FULLSCREEN NOT AVAILABLE', '#ffd23f', 2.2, 'tip: use Share → Add to Home Screen', 20); }
  leaveSettings() {
    this.settingsPage = null;
    if (this.settingsFrom === 'pause') { this.state = 'play'; this.pause(); } else this.goTitle();
  }
  goShop(onExit) {
    this.state = 'shop'; this.banners = [];
    Input.setButtons([]); Input.takeTaps();
    this.shop = new Shop(this, () => { this.shop = null; onExit(); });
  }
  goHowTo() {
    this.state = 'howto';
    this.menu = new Menu([{ label: 'BACK', action: () => this.goTitle() }], { y: H - 80, onBack: () => this.goTitle() });
  }
  pause() {
    if (this.state !== 'play') return;
    this.state = 'pause';
    Input.setButtons([]);
    this.menu = new Menu([
      { label: 'RESUME', action: () => this.resume() },
      { label: () => `SOUND  ${Save.data.settings.muted ? 'OFF' : 'ON'}`, adjust: () => this.toggleMute() },
      { label: 'RESTART LEVEL', action: () => this.startLevel(this.levelIdx) },
      { label: 'SETTINGS', action: () => { this.state = 'play'; this.goSettings('pause'); } },
      { label: 'QUIT TO TITLE', action: () => this.goTitle() },
    ], { y: 280, onBack: () => this.resume() });
    Sound.play('back');
  }
  resume() { this.state = 'play'; Input.setButtons(this.touchBtns); Input.takeTaps(); }

  // ======================= LEVEL FLOW =======================
  startLevel(idx, secIdx = 0, cp = null) {
    const level = LEVELS[idx];
    if (!level || !level.ready) return;
    this.level = level; this.levelIdx = idx;
    this.theme = THEMES[level.theme];
    this.bg = new Background(this.theme, level.seed, this.res);
    this.score = 0; this.runCoins = 0; this.continues = 0; this.time = 0;
    this.stats = { kills: 0, deaths: 0, time: 0 };
    this.enemies = []; this.bullets = []; this.ebullets = []; this.pickups = []; this.coins = []; this.bolts = []; this.queue = [];
    this.banners = []; FX.reset();
    this.hz = { wx: [] };
    const p = this.player = new Player(this, level.sections[secIdx].vehicle);
    if (cp) {
      this.score = cp.score || 0;
      p.weapon = cp.weapon; p.wlvl = cp.wlvl; p.lives = cp.lives; p.bombs = cp.bombs; p.shield = cp.shield || 0;
    }
    // consumables from the shop are used up at the start of a run
    const it = Save.data.items, used = [];
    if (it.shield > 0) { it.shield--; p.shield = Math.min(2, p.shield + 1); used.push('SHIELD'); }
    if (it.bombs > 0) { it.bombs--; p.bombs += 2; used.push('+2 BOMBS'); }
    if (it.life > 0) { it.life--; p.lives++; used.push('+1 LIFE'); }
    if (used.length) { Save.write(); this.later(3.2, () => this.banner('SHOP ITEMS ACTIVE', '#3ddc84', 1.6, used.join(' · '), 22)); }
    this.scrollSpeed = 60;
    this.state = 'play';
    Input.setButtons(this.touchBtns); Input.takeTaps();
    this.hintT = Save.data.seenTouchHint ? 0 : 7;
    this.startSection(secIdx, true);
  }
  startSection(i, first) {
    this.sectionIdx = i;
    this.section = this.level.sections[i];
    this.spawner = new Spawner(this, this.level, this.section);
    this.phase = 'intro'; this.phaseT = 0; this.boss = null; this.gate = null; this.gateSpawned = false;
    this.music(this.level.music);
    if (first) this.banner(`LEVEL ${this.level.id}`, '#ffd23f', 2.6, this.level.name, 40);
    this.later(first ? 1.2 : 0, () => this.banner(`SECTION ${i + 1}`, '#7df9ff', 1.8, i === 2 ? 'MAIN BOSS AHEAD' : 'MINI-BOSS AHEAD'));
    if (this.player.mode !== this.section.vehicle) this.later(0.3, () => this.player.startTransform(this.section.vehicle));
    if (this.params.get('boss') === '1') { this.spawner.t = this.section.length - 1; this.phase = 'waves'; }
  }
  banner(text, color = '#fff', dur = 1.6, sub = '', size = 34) {
    this.banners.push({ text, color, dur, t: 0, sub, size });
  }
  later(delay, fn) { this.queue.push({ t: delay, fn }); }

  saveCheckpoint(level, section) {
    const p = this.player;
    Save.data.checkpoint = { level, section, score: this.score, weapon: p.weapon, wlvl: p.wlvl, lives: Math.max(1, p.lives), bombs: p.bombs, shield: p.shield };
    Save.write();
  }
  commitTotals() {
    const t = Save.data.totals;
    t.kills += this.stats.kills - (this.stats.committedKills || 0); this.stats.committedKills = this.stats.kills;
    t.playTime += this.stats.time - (this.stats.committedTime || 0); this.stats.committedTime = this.stats.time;
  }
  onBossDefeated(b) {
    Input.vibrate([60, 40, 60, 40, 200]);
    Save.data.totals.bosses++;
    this.commitTotals();
    this.phase = 'clear'; this.phaseT = 0;
    Sound.stopMusic(0.5);
    setTimeout(() => Sound.play('victory'), 600);
    this.banner(b.isMain ? 'BOSS DESTROYED!' : 'MINI-BOSS DOWN!', '#ffd23f', 2.6, `SECTION ${this.sectionIdx + 1} CLEAR`);
    Save.write();
  }
  levelComplete() {
    this.finalWin = this.levelIdx === LEVELS.length - 1;
    this.state = 'levelclear';
    Input.setButtons([]);
    const sd = Save.data;
    const lvlBonus = 5000 + Math.max(0, 3 - this.stats.deaths) * 2500;
    this.clearBonus = lvlBonus; this.score += lvlBonus;
    sd.unlocked = Math.max(sd.unlocked, this.level.id + 1);
    sd.bestScores[this.level.id] = Math.max(sd.bestScores[this.level.id] || 0, this.score);
    sd.highScore = Math.max(sd.highScore, this.score);
    sd.totals.levelsCleared++;
    this.commitTotals();
    const next = LEVELS[this.levelIdx + 1];
    sd.checkpoint = next && next.ready ? { level: this.levelIdx + 1, section: 0, score: this.score, weapon: this.player.weapon, wlvl: this.player.wlvl, lives: Math.max(1, this.player.lives), bombs: this.player.bombs, shield: this.player.shield } : null;
    Save.write();
    Sound.playMusic(SONGS.shop, 'shop');
    this.makeLevelClearMenu();
  }
  makeLevelClearMenu() {
    this.state = 'levelclear';
    const next = LEVELS[this.levelIdx + 1];
    if (this.finalWin) {
      Save.data.gameComplete = true; Save.write();
      this.menu = new Menu([
        { label: 'SHOP', action: () => this.goShop(() => this.makeLevelClearMenu()) },
        { label: 'PLAY AGAIN', action: () => this.startLevel(this.levelIdx) },
        { label: 'TITLE SCREEN', action: () => this.goTitle() },
      ], { y: 520, h: 44, gap: 8 });
      return;
    }
    this.menu = new Menu([
      next && next.ready ? { label: `NEXT: ${next.name}`, action: () => this.startLevel(this.levelIdx + 1, 0, Save.data.checkpoint) } : { label: 'MORE LEVELS COMING SOON', disabled: true },
      { label: 'SHOP', action: () => this.goShop(() => this.makeLevelClearMenu()) },
      { label: 'PLAY AGAIN', action: () => this.startLevel(this.levelIdx) },
      { label: 'TITLE SCREEN', action: () => this.goTitle() },
    ], { y: 462, h: 44, gap: 8 });
  }
  gameOver() {
    if (this.state !== 'play') return;
    this.state = 'gameover';
    Input.setButtons([]);
    Sound.stopMusic(0.5); Sound.play('gameOver');
    Save.data.highScore = Math.max(Save.data.highScore, this.score);
    this.commitTotals();
    Save.write();
    this.makeGameOverMenu();
  }
  makeGameOverMenu() {
    this.state = 'gameover';
    const cost = 100 * (this.continues + 1);
    const cp = Save.data.checkpoint;
    const items = [
      { label: `CONTINUE (${cost} coins)`, sub: `keep going from here · you have ${U.fmt(Save.data.coins)}`, disabled: Save.data.coins < cost, action: () => this.doContinue(cost) },
    ];
    if (cp && cp.level === this.levelIdx && cp.section > 0) items.push({ label: `RETRY SECTION ${cp.section + 1}`, action: () => this.startLevel(cp.level, cp.section, cp) });
    items.push(
      { label: 'RETRY LEVEL', action: () => this.startLevel(this.levelIdx) },
      { label: 'SHOP', action: () => this.goShop(() => this.makeGameOverMenu()) },
      { label: 'TITLE SCREEN', action: () => this.goTitle() },
    );
    this.menu = new Menu(items, { y: 372, h: 44, gap: 8 });
  }
  doContinue(cost) {
    Save.data.coins -= cost; Save.write();
    this.continues++;
    const p = this.player;
    p.lives = 2; p.dead = false; p.hp = p.maxHp; p.invuln = 3; p.x = W / 2; p.y = H - 110;
    this.state = 'play'; Input.setButtons(this.touchBtns);
    this.music(this.boss ? this.section.bossMusic : this.level.music);
  }

  // ======================= SPAWNING =======================
  spawn(type, x, y, opts = {}) {
    const T = ETYPES[type];
    if (T.obstacle && this.player.mode !== 'tank') return null;
    if (T.water && !this.theme.water) type = 'tank';
    if (this.theme.roadClamp && T.layer === 'ground' && !ETYPES[type].water && type !== 'soldier') {
      // on Ocean Strike, land units sit on the causeway
      const rx = this.theme.roadX(this.bg.dist + (H - y));
      x = rx + U.clamp(x - W / 2, -1, 1) * U.rand(0, this.theme.roadHalf - 18);
      opts.lane = x - rx; opts.vx = 0;
    }
    if (ETYPES[type].water && this.theme.roadClamp) {
      const rx = this.theme.roadX(this.bg.dist + (H - y));
      if (Math.abs(x - rx) < this.theme.roadHalf + 40) x = rx + (x < rx ? -1 : 1) * (this.theme.roadHalf + U.rand(50, 120));
      x = U.clamp(x, 24, W - 24);
    }
    const e = makeEnemy(type, x, y, Object.assign({ hpMul: this.diff.hp }, opts));
    if (this.theme.rock && T.obstacle) e.tint = this.theme.rock;
    this.enemies.push(e);
    return e;
  }
  addEnemy(e) { if (!e.obstacle) e.hp *= this.diff.hp; e.maxHp = e.hp; this.enemies.push(e); return e; }
  addBullet(b) { b.max = b.life; b.age = 0; this.bullets.push(b); return b; }
  enemyShot(x, y, a, spd, o = {}) {
    spd *= this.diff.bulletSpeed;
    const b = Object.assign({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, r: 4.5, dmg: 1, kind: 'orb', color: this.theme.bullet, life: 7, age: 0 }, o);
    if (b.speed) b.speed *= this.diff.bulletSpeed;
    this.ebullets.push(b);
    Sound.play('enemyShot');
    return b;
  }
  // a mortar shell that arcs to a point on the ground and explodes there
  enemyLob(x, y, tx, ty, flight = 1.4, o = {}) {
    const b = Object.assign({ kind: 'lob', x, y, sx: x, sy: y, tx, ty, flight, life: flight, age: 0, r: 6, dmg: 1.5, radius: 34, vx: 0, vy: 0, color: this.theme.bullet }, o);
    this.ebullets.push(b); Sound.play('bombDrop');
    return b;
  }
  aimShot(e, spd, o) { return this.enemyShot(e.x, e.y, U.angle(e.x, e.y, this.player.x, this.player.y), spd, o); }
  spawnCoin(x, y, value = 1) {
    const a = Math.random() * TAU, s = U.rand(30, 140);
    const mul = this.level ? 1 + Math.floor((this.level.id - 1) / 3) : 1;
    this.coins.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, value: value * mul, big: value > 1, t: Math.random() * 3, life: 12 });
  }
  spawnPickup(x, y, type) {
    this.pickups.push({ x, y, type, t: 0, vy: -60, life: 14 });
  }

  // ======================= COMBAT =======================
  damageEnemy(e, dmg, hx, hy) {
    if (e.dead) return;
    if (e.invuln) { Sound.play('clang'); FX.spark(hx, hy, '#ccc', 2, 80); return; }
    dmg *= e.armor || 1;
    e.hp -= dmg;
    // brief white hit-flash, rate-limited so heavily-hit targets keep their colours
    if (!(e.nextFlash > this.time)) { e.flash = 0.05; e.nextFlash = this.time + (e.part ? 0.3 : 0.14); }
    if ((e.armor || 1) < 1) Sound.play('clang'); else Sound.play('hit');
    if (e.hp <= 0) this.killEnemy(e);
  }
  killEnemy(e) {
    if (e.dead) return;
    e.dead = true;
    this.stats.kills++;
    this.score += e.score;
    const big = e.r > 24 || e.part;
    FX.explosion(e.x, e.y, e.obstacle ? 0.7 : big ? 2 : e.r > 12 ? 1.1 : 0.6, e.obstacle && e.type === 'rock' ? ['#bbb', '#888', '#ccc'] : undefined);
    FX.addShake(big ? 7 : 2);
    Sound.play(big ? 'bigExplode' : 'explode');
    if (e.score >= 100) FX.text(e.x, e.y - 10, `${e.score}`, '#fff', 12, 0.7);
    for (let i = 0; i < e.coins; i++) this.spawnCoin(e.x, e.y, 1);
    const T = ETYPES[e.type];
    const chance = T ? (T.dropChance ?? 0.04) : 0;
    if (e.drop) this.spawnPickup(e.x, e.y, e.drop);
    else if (Math.random() < chance) this.spawnPickup(e.x, e.y, U.pick(['P', 'P', 'S', 'L', 'M', 'F', 'H', 'D', 'R', 'B', 'G']));
    if (e.part && e.bossRef) e.bossRef.onPart && e.bossRef.onPart(e);
  }
  smartBomb() {
    Sound.play('smartBomb'); Input.vibrate(70); FX.doFlash(1, '#fff'); FX.addShake(16);
    FX.ring(this.player.x, this.player.y, '#fff', 900, 0.6, 8);
    for (const e of this.enemies) {
      if (e.dead || e.y < -20 || e.y > H + 20) continue;
      this.damageEnemy(e, e.part ? 12 : 25, e.x, e.y);
    }
    this.clearEnemyBullets(0, 0, 99999);
  }
  clearEnemyBullets(x, y, r) {
    for (let i = this.ebullets.length - 1; i >= 0; i--) {
      const b = this.ebullets[i];
      if (U.dist2(b.x, b.y, x, y) < r * r) { FX.spark(b.x, b.y, '#fff', 2, 60, 0.25); this.ebullets.splice(i, 1); this.score += 5; }
    }
  }
  resolveObstacles(p) {
    for (const e of this.enemies) {
      if (!e.obstacle || e.dead) continue;
      const rr = e.r + p.r - 2;
      const d2 = U.dist2(p.x, p.y, e.x, e.y);
      if (d2 < rr * rr) {
        const d = Math.sqrt(d2) || 1;
        const nx = (p.x - e.x) / d, ny = (p.y - e.y) / d;
        p.x = e.x + nx * rr; p.y = e.y + ny * rr;
        if (p.y > H - 24 || p.x < 14 || p.x > W - 14) { // squeezed against the screen edge
          p.x = U.clamp(p.x, 18, W - 18); p.y = U.clamp(p.y, H * 0.38, H - 28);
          this.damageEnemy(e, 999, e.x, e.y); p.hurt(1);
        }
      }
    }
  }
  canHit(b, e) {
    if (e.layer === 'boss') return b.kind !== 'bomb';
    if (e.obstacle) return b.layer === 'both' || b.layer === 'ground';
    if (b.layer === 'both') return true;
    return b.layer === e.layer;
  }

  // ======================= UPDATE =======================
  update(dt) {
    this.time += dt;
    for (const bn of this.banners) bn.t += dt;
    this.banners = this.banners.filter((b) => b.t < b.dur);

    if (this.state !== 'play') this.checkMuteTap(this.menuMuteBtn, 30);
    if (this.state === 'shop') { this.titleBg.update(dt, 40, true); if (Input.pressed('mute')) this.toggleMute(); this.shop.update(dt); return; }
    if (this.state === 'title' || this.state === 'levels' || this.state === 'settings' || this.state === 'howto') {
      this.titleBg.update(dt, 60, true);
      if (Input.pressed('mute')) this.toggleMute();
      this.menu.update();
      FX.update(dt, 0);
      return;
    }
    if (this.state === 'pause' || this.state === 'gameover' || this.state === 'levelclear') {
      if (Input.pressed('mute')) this.toggleMute();
      if (this.state === 'levelclear') { this.bg.update(dt, 40, this.player.mode === 'plane'); FX.update(dt, 40); }
      this.menu.update();
      return;
    }
    if (this.state !== 'play') return;

    // ---- pause ----
    const otherTaps = [];
    for (const tp of Input.takeTaps()) {
      if (U.dist2(tp.x, tp.y, this.pauseBtn.x, this.pauseBtn.y) < 22 * 22) { this.pause(); return; }
      if (U.dist2(tp.x, tp.y, this.muteBtn.x, this.muteBtn.y) < 20 * 20) this.toggleMute();
      else otherTaps.push(tp);
    }
    if (this.phase === 'clear') Input.putTaps(otherTaps);
    if (Input.pressed('pause') || Input.pressed('blur')) { this.pause(); return; }
    if (Input.pressed('mute')) this.toggleMute();

    const p = this.player;
    this.stats.time += dt;
    // ---- scrolling ----
    const base = p.mode === 'tank' ? 60 : 120;
    const want = base * (this.phase === 'boss' ? 0.6 : 1);
    this.scrollSpeed = U.approach(this.scrollSpeed, want, 80 * dt);
    this.bg.update(dt, this.scrollSpeed, p.mode === 'plane');
    if (this.theme.update) this.theme.update(this, dt, this.hz);
    this.updateWeather(dt);

    // ---- scheduled events ----
    for (let i = this.queue.length - 1; i >= 0; i--) {
      const q = this.queue[i]; q.t -= dt;
      if (q.t <= 0) { this.queue.splice(i, 1); q.fn(); }
    }

    // ---- section phases ----
    this.phaseT += dt;
    switch (this.phase) {
      case 'intro':
        if (this.phaseT > 2.4) { this.phase = 'waves'; this.phaseT = 0; }
        break;
      case 'waves':
        this.spawner.update(dt);
        if (this.section.switchAt && !this.gateSpawned && this.spawner.t >= this.section.switchAt) {
          this.gateSpawned = true; this.spawner.pause(7);
          this.gate = { y: -120, to: this.section.switchTo, triggered: false };
          this.banner('SWITCH GATE AHEAD', '#ffd23f', 1.8, this.section.switchTo === 'tank' ? 'prepare to land' : 'prepare for take-off');
          Sound.play('gate');
        }
        if (this.spawner.t >= this.section.length) {
          this.phase = 'bossWarn'; this.phaseT = 0;
          Sound.stopMusic(0.6); Sound.play('warning');
          this.banner('WARNING', '#ff3b3b', 2.8, this.section.main ? 'MAIN BOSS APPROACHING' : 'MINI-BOSS APPROACHING', 52);
        }
        break;
      case 'bossWarn':
        if (this.phaseT > 3) {
          this.phase = 'boss'; this.phaseT = 0;
          this.boss = new Boss(this, this.section.boss, !!this.section.main);
          this.music(this.section.bossMusic);
        }
        break;
      case 'boss':
        break;
      case 'clear': {
        const canShop = this.sectionIdx + 1 < this.level.sections.length && this.phaseT > 1;
        if (canShop) {
          let go = Input.pressed('confirm') && !Input.held('fire');
          for (const tp of Input.takeTaps()) { const sb = this.shopBtn; if (Math.abs(tp.x - sb.x) < sb.w / 2 && Math.abs(tp.y - sb.y) < sb.h / 2) go = true; }
          if (go) {
            this.saveCheckpoint(this.levelIdx, this.sectionIdx + 1);
            const next = this.sectionIdx + 1;
            this.goShop(() => { this.player.applyUpgrades(); this.state = 'play'; Input.setButtons(this.touchBtns); Input.takeTaps(); this.startSection(next); });
            return;
          }
        }
        if (this.phaseT > (canShop ? 5 : 4)) {
          if (this.sectionIdx + 1 < this.level.sections.length) {
            this.saveCheckpoint(this.levelIdx, this.sectionIdx + 1);
            this.startSection(this.sectionIdx + 1);
          } else this.levelComplete();
          return;
        }
        break;
      }
    }
    if (this.boss) { this.boss.update(dt); if (this.boss.state === 'done' && this.phase !== 'clear') this.boss = null; }

    // ---- switch gate ----
    if (this.gate) {
      const gt = this.gate;
      gt.y += this.scrollSpeed * dt * 1.6;
      if (!gt.triggered && gt.y >= p.y - 30) { gt.triggered = true; p.startTransform(gt.to); }
      if (gt.y > H + 140) this.gate = null;
    }

    this.noFire = this.phase === 'clear';
    p.update(dt);
    if (this.state !== 'play') return;

    this.updateEnemies(dt);
    this.updateBullets(dt);
    this.updateEnemyBullets(dt);
    this.updateLoot(dt);
    this.collide();
    for (let i = this.bolts.length - 1; i >= 0; i--) { this.bolts[i].life -= dt; if (this.bolts[i].life <= 0) this.bolts.splice(i, 1); }
    FX.update(dt, this.scrollSpeed);
  }

  updateEnemies(dt) {
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.dead) { this.enemies.splice(i, 1); continue; }
      if (e.part) continue;
      const T = ETYPES[e.type];
      e.t += dt; e.flash = Math.max(0, e.flash - dt);
      T.update(e, dt, this);
      if (e.layer === 'ground') e.y += this.scrollSpeed * dt;
      const off = T.offscreen ? T.offscreen(e) : (e.t > 0.5 && (e.y > H + 80 || e.x < -120 || e.x > W + 120 || e.y < -400));
      if (off) this.enemies.splice(i, 1);
    }
  }
  updateBullets(dt) {
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      b.life -= dt; b.age += dt;
      if (b.kind === 'bomb') {
        // guided: follow the locked target; otherwise the impact point drifts with the ground
        if (b.target && !b.target.dead) { b.tx = b.target.x; b.ty = b.target.y; }
        else b.ty += this.scrollSpeed * dt;
        const k = U.easeInOut(Math.min(1, 1 - b.life / b.max));
        b.x = U.lerp(b.sx, b.tx, k); b.y = U.lerp(b.sy, b.ty, k);
        if (b.life <= 0) {
          this.bullets.splice(i, 1);
          if (b.target) b.target._incoming = Math.max(0, (b.target._incoming || 1) - 1);
          FX.explosion(b.x, b.y, 0.9); Sound.play('bombHit'); FX.addShake(2);
          const dmg = Weapons.bombDamage(this.player);
          for (const e of this.enemies) {
            if (e.dead || (e.layer !== 'ground' && !(e.part && e.bossRef.def.ground))) continue;
            if (U.dist2(e.x, e.y, b.x, b.y) < (48 + e.r) ** 2) this.damageEnemy(e, (e === b.target ? dmg : dmg * 0.6) * (e.part ? 0.6 : 1), b.x, b.y);
          }
        }
        continue;
      }
      if (b.homing) {
        let best = null, bd = 1e9;
        for (const e of this.enemies) {
          if (e.dead || e.untargetable || !this.canHit(b, e) || e.y < -20) continue;
          const d = U.dist2(b.x, b.y, e.x, e.y);
          if (d < bd) { bd = d; best = e; }
        }
        const sp = Math.min(b.speed, Math.hypot(b.vx, b.vy) + 900 * dt);
        let a = Math.atan2(b.vy, b.vx);
        if (best) a += U.clamp(U.angDiff(a, U.angle(b.x, b.y, best.x, best.y)), -b.homing * dt, b.homing * dt);
        else a += U.clamp(U.angDiff(a, -Math.PI / 2), -2 * dt, 2 * dt);
        b.vx = Math.cos(a) * sp; b.vy = Math.sin(a) * sp;
        if (Math.random() < 0.5) FX.smoke(b.x, b.y, 1, 'rgba(200,200,200,0.5)');
      }
      if (b.grow) b.r += b.grow * dt;
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.life <= 0 || b.dead || b.y < -40 || b.y > H + 40 || b.x < -40 || b.x > W + 40) this.bullets.splice(i, 1);
    }
  }
  updateEnemyBullets(dt) {
    const p = this.player;
    for (let i = this.ebullets.length - 1; i >= 0; i--) {
      const b = this.ebullets[i];
      b.life -= dt; b.age += dt;
      if (b.homing && b.age < 2.2 && !p.dead) {
        const a0 = Math.atan2(b.vy, b.vx);
        const a = a0 + U.clamp(U.angDiff(a0, U.angle(b.x, b.y, p.x, p.y)), -b.homing * dt, b.homing * dt);
        const sp = Math.min(b.speed || 200, Math.hypot(b.vx, b.vy) + 200 * dt);
        b.vx = Math.cos(a) * sp; b.vy = Math.sin(a) * sp;
        if (Math.random() < 0.4) FX.smoke(b.x, b.y, 1, 'rgba(220,220,220,0.5)');
      }
      if (b.kind === 'lob') {
        b.ty += this.scrollSpeed * dt * (b.fixed ? 0 : 1);
        const k = b.age / b.flight;
        b.x = U.lerp(b.sx, b.tx, k); b.y = U.lerp(b.sy, b.ty, k) - Math.sin(k * Math.PI) * 90;
        if (b.age >= b.flight) {
          FX.explosion(b.tx, b.ty, 0.9, b.puddle ? ['#d8ff8a', '#7dff4a', '#3a8a1a'] : undefined); Sound.play('bombHit'); FX.addShake(3);
          if (b.puddle) this.ebullets.push({ kind: 'puddle', persist: true, x: b.tx, y: b.ty, vx: 0, vy: 0, r: 24, dmg: 0.6, slow: 1.2, life: 5, max: 5, age: 0 });
          if (!p.dead && p.vulnerable && U.dist2(p.x, p.y, b.tx, b.ty) < (b.radius + p.r * 0.5) ** 2) {
            if (this.params.get('god') !== '1') p.hurt(b.dmg);
          }
          this.ebullets.splice(i, 1);
        }
        continue;
      }
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.split && b.age >= (b.splitAt || 1)) {
        // cluster shell bursts into shards
        for (let k = 0; k < b.split; k++) this.enemyShot(b.x, b.y, k / b.split * TAU + b.age, 170, { kind: 'shard', r: 4, color: '#bff0ff' });
        FX.ring(b.x, b.y, '#bff0ff', 220, 0.3, 3); Sound.play('clang');
        this.ebullets.splice(i, 1); continue;
      }
      if (b.kind === 'puddle') b.y += this.scrollSpeed * dt;
      if (b.kind === 'mine') { b.vx *= Math.exp(-dt); b.vy *= Math.exp(-1.5 * dt); b.y += this.scrollSpeed * dt; }
      if (b.life <= 0 || b.y < -60 || b.y > H + 40 || b.x < -40 || b.x > W + 40) {
        if (b.kind === 'mine' && b.life <= 0) FX.explosion(b.x, b.y, 0.5);
        this.ebullets.splice(i, 1);
      }
    }
  }
  updateLoot(dt) {
    const p = this.player;
    const mag = p.magnet;
    for (let i = this.coins.length - 1; i >= 0; i--) {
      const c = this.coins[i];
      c.t += dt; c.life -= dt;
      c.vx *= Math.exp(-3 * dt); c.vy *= Math.exp(-3 * dt);
      c.x += c.vx * dt; c.y += c.vy * dt + this.scrollSpeed * 0.5 * dt;
      if (!p.dead) {
        const d = U.dist(c.x, c.y, p.x, p.y);
        if (d < mag) { const s = 520 * (1 - d / mag) + 120; c.x += (p.x - c.x) / d * s * dt; c.y += (p.y - c.y) / d * s * dt; }
        if (d < p.r + 14) {
          this.coins.splice(i, 1);
          this.runCoins += c.value; Save.data.coins += c.value; Save.data.totals.coinsEarned += c.value; this.score += 10 * c.value;
          Sound.play('coin');
          continue;
        }
      }
      if (c.life <= 0 || c.y > H + 20) this.coins.splice(i, 1);
    }
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const k = this.pickups[i];
      k.t += dt; k.life -= dt;
      k.vy = U.approach(k.vy, 45, 120 * dt);
      k.y += (k.vy + this.scrollSpeed * 0.25) * dt;
      k.x += Math.sin(k.t * 2) * 20 * dt;
      if (!p.dead && U.dist2(k.x, k.y, p.x, p.y) < (p.r + 20) ** 2) { this.applyPickup(k.type, k.x, k.y); this.pickups.splice(i, 1); continue; }
      if (k.life <= 0 || k.y > H + 30) this.pickups.splice(i, 1);
    }
  }
  applyPickup(type, x, y) {
    const p = this.player, P = PICKUPS[type];
    let label = P.label;
    switch (P.kind) {
      case 'weapon':
        if (p.weapon === P.weapon) { if (p.wlvl < 5) p.wlvl++; else { this.score += 1000; label = 'MAX! +1000'; } }
        else { p.weapon = P.weapon; label = P.weapon === 'shock' ? (p.mode === 'tank' ? 'FLAMETHROWER' : 'LIGHTNING') : P.label; }
        Sound.play('powerup'); break;
      case 'power':
        if (p.wlvl < 5) { p.wlvl++; label = `POWER ${p.wlvl}`; } else { this.score += 1000; label = 'MAX! +1000'; }
        Sound.play('powerup'); break;
      case 'heal': p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.4); Sound.play('heal'); break;
      case 'shield': p.shield = Math.min(2, p.shield + 1); Sound.play('shield'); break;
      case 'bomb': p.bombs = Math.min(6, p.bombs + 1); Sound.play('pickup'); break;
      case 'rapid': p.rapidT = 12; Sound.play('pickup'); break;
      case 'magnet': p.magnetT = 15; Sound.play('pickup'); break;
      case 'life': p.lives++; Sound.play('oneUp'); break;
    }
    FX.text(x, y - 14, label, P.color, 15, 1.1);
    FX.ring(x, y, P.color, 160, 0.3, 2);
    this.score += 50;
  }

  collide() {
    const p = this.player;
    // player bullets vs enemies
    for (const b of this.bullets) {
      if (b.kind === 'bomb' || b.dead) continue;
      for (const e of this.enemies) {
        if (e.dead || !this.canHit(b, e)) continue;
        if (b.hitSet && b.hitSet.has(e)) continue;
        const rr = b.r + e.r;
        if (U.dist2(b.x, b.y, e.x, e.y) > rr * rr) continue;
        this.damageEnemy(e, b.dmg, b.x, b.y);
        if (b.kind !== 'flame') FX.spark(b.x, b.y, b.color, 3, 120, 0.2);
        if (b.pierce > 0) { b.pierce--; (b.hitSet = b.hitSet || new Set()).add(e); }
        else { b.dead = true; break; }
      }
    }
    if (p.dead || p.transform) return;
    const hr = p.r * 0.6;
    // enemy bullets vs player
    for (let i = this.ebullets.length - 1; i >= 0; i--) {
      const b = this.ebullets[i];
      if (b.kind === 'lob') continue;
      const rr = b.r + hr;
      if (U.dist2(b.x, b.y, p.x, p.y) < rr * rr && p.vulnerable) {
        if (b.slow) { p.slowT = Math.max(p.slowT || 0, b.slow); }
        if (this.params.get('god') !== '1') p.hurt(b.dmg || 1);
        else p.invuln = 0.3;
        if (b.kind === 'mine' || b.kind === 'emissile') FX.explosion(b.x, b.y, 0.6);
        if (!b.persist) this.ebullets.splice(i, 1);
        if (p.dead) return;
      }
    }
    // bodies
    for (const e of this.enemies) {
      if (e.dead || e.obstacle) continue;
      const rr = e.r + p.r * 0.8;
      if (U.dist2(e.x, e.y, p.x, p.y) > rr * rr) continue;
      if (e.part) { if (p.vulnerable && !e.ghost) p.hurt(1); continue; }
      if (p.mode === 'plane' && e.layer === 'air') {
        if (p.vulnerable) { p.hurt(2); this.damageEnemy(e, 8, e.x, e.y); }
      } else if (p.mode === 'tank' && e.layer === 'ground') {
        if (e.crushable) { this.killEnemy(e); FX.text(e.x, e.y, 'CRUSH!', '#ffd23f', 12, 0.6); }
        else if (p.vulnerable) { p.hurt(1.5); this.damageEnemy(e, 5, e.x, e.y); }
      }
    }
  }

  checkMuteTap(btn, rad) {
    const taps = Input.takeTaps(), keep = [];
    for (const tp of taps) {
      if (U.dist2(tp.x, tp.y, btn.x, btn.y) < rad * rad) this.toggleMute(); else keep.push(tp);
    }
    Input.putTaps(keep);
  }
  toggleMute() {
    const s = Save.data.settings; s.muted = !s.muted; Sound.setMuted(s.muted); Save.write();
    this.banner(s.muted ? 'SOUND OFF' : 'SOUND ON', '#fff', 0.8, '', 20);
  }

  // ======================= RENDER =======================
  render(ctx) {
    ctx.save();
    if (FX.shake > 0 && (this.state === 'play')) ctx.translate(U.rand(-FX.shake, FX.shake) * 0.5, U.rand(-FX.shake, FX.shake) * 0.5);
    switch (this.state) {
      case 'title': case 'levels': case 'settings': case 'howto': this.renderMenus(ctx); break;
      case 'shop': this.titleBg.draw(ctx); this.shop.draw(ctx); break;
      default: this.renderPlay(ctx);
    }
    ctx.restore();
    // banners
    this.drawBanners(ctx);
    if (this.state === 'pause') this.renderOverlay(ctx, 'PAUSED', '#7df9ff');
    if (this.state === 'gameover') this.renderGameOver(ctx);
    if (this.state === 'levelclear') this.renderLevelClear(ctx);
    if (this.state !== 'play') UI.speaker(ctx, this.menuMuteBtn.x, this.menuMuteBtn.y, this.menuMuteBtn.r, Save.data.settings.muted);
    if (this.state === 'settings' && this.settingsFrom === 'pause') { /* drawn in renderMenus */ }
  }

  renderPlay(ctx) {
    const p = this.player;
    this.bg.draw(ctx);
    if (this.theme.drawGround) this.theme.drawGround(ctx, this, this.hz);
    if (p.mode === 'plane') this.bg.drawCloudShadows(ctx);
    if (this.gate) this.drawGate(ctx, this.gate);
    // ground layer
    for (const e of this.enemies) if (!e.part && e.layer === 'ground') ETYPES[e.type].draw(ctx, e, this);
    if (this.boss && this.boss.def.ground) this.boss.draw(ctx);
    for (const b of this.ebullets) if (b.kind === 'mine' || b.kind === 'puddle') Weapons.drawBullet(ctx, b);
    for (const b of this.ebullets) if (b.kind === 'lob') this.drawLobTarget(ctx, b);
    if (p.mode === 'plane') {
      ctx.strokeStyle = `rgba(255,70,50,${0.6 + 0.4 * Math.sin(this.time * 20)})`; ctx.lineWidth = 2;
      for (const e of this.enemies) {
        if (!e._incoming || e.dead) continue;
        const r = e.r + 6, c = 6;
        for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
          ctx.beginPath(); ctx.moveTo(e.x + sx * r, e.y + sy * (r - c)); ctx.lineTo(e.x + sx * r, e.y + sy * r); ctx.lineTo(e.x + sx * (r - c), e.y + sy * r); ctx.stroke();
        }
      }
    }
    for (const b of this.bullets) if (b.kind === 'bomb') Weapons.drawBullet(ctx, b);
    if (p.mode === 'tank' || (p.transform && p.transform.to === 'plane' && !p.transform.swapped)) p.draw(ctx);
    if (this.theme.drawCanopy) this.theme.drawCanopy(ctx, this, this.hz);
    // air layer
    this.bg.drawLowClouds(ctx);
    for (const e of this.enemies) if (!e.part && e.layer === 'air') ETYPES[e.type].draw(ctx, e, this);
    if (this.boss && !this.boss.def.ground) this.boss.draw(ctx);
    for (const c of this.coins) Draw.coin(ctx, c.x, c.y, c.t, c.big);
    for (const k of this.pickups) {
      if (k.life < 3 && Math.floor(k.life * 8) % 2) continue;
      Draw.pod(ctx, k.x, k.y, PICKUPS[k.type].label[0] === '1' ? '1UP' : k.type, PICKUPS[k.type].color, k.t);
    }
    if (p.mode === 'plane' && !(p.transform && p.transform.to === 'plane' && !p.transform.swapped)) p.draw(ctx);
    for (const b of this.bullets) if (b.kind !== 'bomb') Weapons.drawBullet(ctx, b);
    for (const b of this.ebullets) if (b.kind !== 'mine' && b.kind !== 'puddle') Weapons.drawBullet(ctx, b);
    this.drawBolts(ctx);
    FX.draw(ctx);
    this.bg.drawHighClouds(ctx);
    this.drawWeather(ctx);
    if (this.theme.drawOver) this.theme.drawOver(ctx, this, this.hz);
    if (FX.flash > 0) { ctx.globalAlpha = Math.min(0.7, FX.flash); ctx.fillStyle = FX.flashColor; ctx.fillRect(-20, -20, W + 40, H + 40); ctx.globalAlpha = 1; }
    if (this.phase === 'bossWarn') {
      const a = 0.15 + 0.12 * Math.sin(this.phaseT * 10);
      ctx.fillStyle = `rgba(255,0,0,${a})`; ctx.fillRect(0, 0, W, H);
    }
    HUD.draw(ctx, this);
    this.drawTouchExtras(ctx);
  }
  drawTouchExtras(ctx) {
    // floating joystick
    const st = Input.stick;
    if (st) {
      ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(st.ax, st.ay, Input.STICK_R, 0, TAU); ctx.fill(); ctx.stroke();
      const dx = st.x - st.ax, dy = st.y - st.ay, d = Math.hypot(dx, dy), k = d > Input.STICK_R ? Input.STICK_R / d : 1;
      ctx.fillStyle = 'rgba(125,249,255,0.55)'; ctx.beginPath(); ctx.arc(st.ax + dx * k, st.ay + dy * k, 20, 0, TAU); ctx.fill();
    }
    // between-section shop button
    if (this.phase === 'clear' && this.phaseT > 1 && this.sectionIdx + 1 < this.level.sections.length) {
      const sb = this.shopBtn, pulse = 1 + Math.sin(this.time * 5) * 0.03;
      ctx.save(); ctx.translate(sb.x, sb.y); ctx.scale(pulse, pulse);
      ctx.fillStyle = '#ffd23f'; Draw.rrect(ctx, -sb.w / 2, -sb.h / 2, sb.w, sb.h, 12); ctx.fill();
      ctx.strokeStyle = '#fff6c2'; ctx.lineWidth = 2; ctx.stroke();
      UI.text(ctx, 'VISIT SHOP', 0, -4, 19, '#2a1600', 'center', { stroke: false });
      UI.text(ctx, Input.touchMode ? 'tap before the next section' : 'press ENTER', 0, 14, 10, '#5a3a00', 'center', { stroke: false });
      ctx.restore();
    }
    // first-time controls hint
    if (this.hintT > 0 && (this.phase === 'intro' || this.phase === 'waves')) {
      this.hintT -= 1 / 60;
      if (this.hintT <= 0) { Save.data.seenTouchHint = true; Save.write(); }
      const a = Math.min(1, this.hintT);
      ctx.globalAlpha = a;
      UI.panel(ctx, 40, H - 250, W - 80, 104, { r: 14, fill: 'rgba(0,0,0,0.7)' });
      const touch = Input.touchMode;
      const lines = touch
        ? [Save.data.settings.touchScheme === 'stick' ? 'Touch & hold anywhere for a joystick' : 'Drag anywhere to move', 'Firing is automatic', 'BOMB clears the screen · POUND/ROLL is your special']
        : ['Arrows / WASD to move', 'Firing is automatic · B = smart bomb', 'SHIFT = special · P = pause'];
      lines.forEach((l, i) => UI.text(ctx, l, W / 2, H - 226 + i * 26, i ? 13 : 16, i ? '#dfe' : '#7df9ff', 'center', { stroke: false }));
      if (touch) {
        const hx = W / 2 + Math.sin(this.time * 2.5) * 60;
        ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.arc(hx, H - 300, 12, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(hx, H - 300, 20, 0, TAU); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
  }

  updateWeather(dt) {
    const wt = this.theme.weather;
    if (!wt) return;
    const wx = this.hz.wx;
    const target = wt.n * (this.hz.stormK ? 1 + this.hz.stormK * 3 : 1);
    while (wx.length < target) wx.push({ x: U.rand(-40, W + 40), y: U.rand(-H, H), s: Math.random(), ph: Math.random() * TAU });
    if (wx.length > target + 5) wx.length = Math.ceil(target);
    for (const f of wx) {
      switch (wt.type) {
        case 'snow': f.x += Math.sin(this.time * 1.5 + f.ph) * 20 * dt - 10 * dt; f.y += (40 + f.s * 50 + this.scrollSpeed * 0.6) * dt; break;
        case 'sand': f.x += (220 + f.s * 300) * dt * (0.3 + (this.hz.stormK || 0)); f.y += (20 + this.scrollSpeed * 0.5) * dt; break;
        case 'rain': f.x -= 60 * dt; f.y += (620 + f.s * 200) * dt; break;
        case 'spray': f.y += (this.scrollSpeed + 30) * dt; f.x += Math.sin(this.time + f.ph) * 10 * dt; break;
        case 'embers': f.x += Math.sin(this.time + f.ph) * 30 * dt; f.y -= (30 + f.s * 50) * dt; if (f.y < -10) { f.y = H + 10; f.x = U.rand(0, W); } break;
        case 'spores': f.x += Math.sin(this.time * 0.6 + f.ph) * 22 * dt; f.y += (this.scrollSpeed * 0.3 + 12) * dt; break;
        case 'stars': f.y += (300 + f.s * 500) * dt; break;
        case 'fireflies': f.x += Math.sin(this.time * 0.7 + f.ph) * 25 * dt; f.y += (this.scrollSpeed * 0.4 + Math.cos(this.time + f.ph) * 15) * dt; break;
      }
      if (f.y > H + 10) { f.y = -10; f.x = U.rand(-40, W + 40); }
      if (f.x > W + 40) f.x = -40; if (f.x < -40) f.x = W + 40;
    }
  }
  drawWeather(ctx) {
    const wt = this.theme.weather;
    if (!wt) return;
    for (const f of this.hz.wx) {
      switch (wt.type) {
        case 'snow': ctx.fillStyle = `rgba(255,255,255,${0.5 + f.s * 0.5})`; ctx.beginPath(); ctx.arc(f.x, f.y, 1 + f.s * 2.2, 0, TAU); ctx.fill(); break;
        case 'sand': ctx.strokeStyle = `rgba(240,200,130,${0.25 + f.s * 0.35})`; ctx.lineWidth = 1 + f.s; ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.x - 10 - f.s * 18, f.y - 2); ctx.stroke(); break;
        case 'rain': ctx.strokeStyle = 'rgba(190,220,255,0.35)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.x - 3, f.y + 14); ctx.stroke(); break;
        case 'spray': ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(f.x, f.y, 2, 2); break;
        case 'embers': { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,${120 + f.s * 100 | 0},40,${0.5 + 0.4 * Math.sin(this.time * 6 + f.ph)})`; ctx.fillRect(f.x, f.y, 2 + f.s * 2, 2 + f.s * 2); ctx.globalCompositeOperation = 'source-over'; break; }
        case 'spores': { const a = 0.35 + 0.4 * Math.abs(Math.sin(this.time * 2 + f.ph)); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(190,120,255,${a})`; ctx.beginPath(); ctx.arc(f.x, f.y, 2 + f.s * 2, 0, TAU); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; break; }
        case 'stars': ctx.strokeStyle = `rgba(200,220,255,${0.25 + f.s * 0.5})`; ctx.lineWidth = 1 + f.s; ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.x, f.y - 8 - f.s * 22); ctx.stroke(); break;
        case 'fireflies': { const a = 0.4 + 0.6 * Math.abs(Math.sin(this.time * 3 + f.ph)); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(220,255,120,${a * 0.6})`; ctx.beginPath(); ctx.arc(f.x, f.y, 2.5, 0, TAU); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; break; }
      }
    }
  }
  drawLobTarget(ctx, b) {
    const k = b.age / b.flight;
    ctx.strokeStyle = `rgba(255,60,40,${0.4 + 0.5 * k})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(b.tx, b.ty, b.radius, 0, TAU); ctx.stroke();
    ctx.fillStyle = `rgba(255,60,40,${0.12 + 0.2 * k})`;
    ctx.beginPath(); ctx.arc(b.tx, b.ty, b.radius * k, 0, TAU); ctx.fill();
  }
  drawGate(ctx, gt) {
    const y = gt.y, h = 110;
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(0, y - h / 2 + 6, W, h);
    ctx.fillStyle = '#3b4048'; ctx.fillRect(0, y - h / 2, W, h);
    ctx.fillStyle = '#4a515b'; ctx.fillRect(0, y - h / 2, W, 6); ctx.fillRect(0, y + h / 2 - 6, W, 6);
    // dashed centre
    ctx.fillStyle = '#e8e8e8';
    for (let x = 10; x < W; x += 40) ctx.fillRect(x, y - 3, 22, 6);
    // chevrons
    ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 5;
    for (let i = 0; i < 5; i++) {
      const cx = 60 + i * 90, cy = y + (gt.to === 'plane' ? 26 : -26);
      const d = gt.to === 'plane' ? -1 : 1;
      ctx.beginPath(); ctx.moveTo(cx - 16, cy - d * 8); ctx.lineTo(cx, cy + d * 8); ctx.lineTo(cx + 16, cy - d * 8); ctx.stroke();
    }
    // glowing edge lights
    const on = Math.floor(this.time * 6) % 2;
    for (let x = 8; x < W; x += 32) {
      ctx.fillStyle = on ? '#7df9ff' : '#2a6f7a';
      ctx.beginPath(); ctx.arc(x, y - h / 2 + 3, 3, 0, TAU); ctx.arc(x + 16, y + h / 2 - 3, 3, 0, TAU); ctx.fill();
    }
    UI.text(ctx, gt.to === 'plane' ? 'TAKE-OFF' : 'LANDING', W / 2, y - (gt.to === 'plane' ? 28 : -28), 18, '#fff', 'center', { strokeW: 4 });
  }
  drawBolts(ctx) {
    ctx.globalCompositeOperation = 'lighter';
    for (const bl of this.bolts) {
      for (const [w, col] of [[7, 'rgba(160,100,255,0.35)'], [3, 'rgba(210,180,255,0.9)'], [1.2, '#fff']]) {
        ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath();
        for (let i = 0; i < bl.pts.length - 1; i++) {
          const a = bl.pts[i], b = bl.pts[i + 1];
          ctx.moveTo(a.x, a.y);
          const segs = 6;
          for (let s = 1; s <= segs; s++) {
            const k = s / segs;
            const j = s === segs ? 0 : 9;
            ctx.lineTo(U.lerp(a.x, b.x, k) + U.rand(-j, j), U.lerp(a.y, b.y, k) + U.rand(-j, j));
          }
        }
        ctx.stroke();
      }
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  drawBanners(ctx) {
    let y = H * 0.36;
    for (const bn of this.banners) {
      const k = bn.t / bn.dur;
      const a = Math.min(1, bn.t * 5, (bn.dur - bn.t) * 4);
      const slide = (1 - U.easeOut(Math.min(1, bn.t * 4))) * 120;
      ctx.globalAlpha = Math.max(0, a);
      ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(0, y - bn.size * 0.75, W, bn.size * 1.5 + (bn.sub ? 22 : 0));
      UI.text(ctx, bn.text, W / 2 + slide, y, bn.size, bn.color, 'center', { strokeW: 6 });
      if (bn.sub) UI.text(ctx, bn.sub, W / 2 - slide, y + bn.size * 0.5 + 12, 15, '#fff', 'center', { strokeW: 4 });
      y += bn.size * 1.5 + (bn.sub ? 30 : 10);
      void k;
    }
    ctx.globalAlpha = 1;
  }

  renderMenus(ctx) {
    const inPause = this.state === 'settings' && this.settingsFrom === 'pause';
    if (inPause) { this.renderPlay(ctx); ctx.fillStyle = 'rgba(0,5,15,0.75)'; ctx.fillRect(0, 0, W, H); }
    else {
      this.titleBg.draw(ctx);
      this.titleBg.drawLowClouds(ctx);
      ctx.fillStyle = 'rgba(0,8,20,0.45)'; ctx.fillRect(0, 0, W, H);
    }
    const t = this.time;
    if (this.state === 'title') {
      // flying hero craft
      Draw.tank(ctx, 52, 470 + Math.sin(t * 2) * 4, 0, -Math.PI / 2 + Math.sin(t) * 0.4, paintOf('tank'), { tread: t * 30 });
      Draw.plane(ctx, 340, 230 + Math.sin(t * 1.6) * 10, paintOf('plane'), { bank: Math.sin(t * 1.3) * 0.5, scale: 1.4 });
      UI.logo(ctx, W / 2, 130, t);
      this.menu.draw(ctx, t);
      UI.text(ctx, `HIGH SCORE ${U.fmt(Save.data.highScore)}`, W / 2, H - 52, 14, '#ffd23f');
      Draw.coin(ctx, W / 2 - 40, H - 28, t);
      UI.text(ctx, U.fmt(Save.data.coins), W / 2 - 28, H - 28, 14, '#ffd23f', 'left');
      UI.text(ctx, 'v1.0', W - 8, H - 10, 10, 'rgba(255,255,255,0.5)', 'right', { stroke: false });
    } else if (this.state === 'levels') {
      UI.text(ctx, 'SELECT LEVEL', W / 2, 50, 30, '#ffd23f');
      this.menu.draw(ctx, t);
    } else if (this.state === 'settings') {
      UI.text(ctx, this.settingsPage === 'controls' ? 'CONTROLS' : 'SETTINGS', W / 2, this.settingsPage === 'controls' ? 150 : 90, 34, '#7df9ff');
      if (this.settingsPage === 'controls') {
        UI.text(ctx, 'DRAG: your vehicle follows your finger.', W / 2, H - 170, 13, '#9ab', 'center', { stroke: false, weight: 'normal' });
        UI.text(ctx, 'JOYSTICK: a thumb-stick appears where you touch.', W / 2, H - 150, 13, '#9ab', 'center', { stroke: false, weight: 'normal' });
      }
      this.menu.draw(ctx, t);
      UI.text(ctx, 'M = mute anytime', W / 2, H - 40, 12, '#9ab');
    } else if (this.state === 'howto') {
      UI.text(ctx, 'HOW TO PLAY', W / 2, 50, 30, '#7df9ff');
      UI.panel(ctx, 20, 80, W - 40, H - 180);
      const lines = [
        ['MOVE', 'Arrows / WASD  ·  drag on touch'],
        ['FIRE', 'Automatic (Space if auto-fire off)'],
        ['SMART BOMB', 'B  ·  clears the screen'],
        ['SPECIAL', 'Shift  ·  Tank POUND / Plane ROLL'],
        ['PAUSE', 'P or Esc  ·  M or 🔊 button to mute'],
        ['', ''],
        ['TANK', 'Tough. Turret auto-aims. Rocks block you.'],
        ['', 'Crush soldiers by driving over them.'],
        ['PLANE', 'Fast. Bullets hit air units only —'],
        ['', 'bombs drop on ground units in the reticle.'],
        ['SWITCH', 'Drive / fly over a gate to transform.'],
        ['', ''],
        ['PICKUPS', 'S Spread · L Laser · M Missiles'],
        ['', 'F Flame/Lightning · P Power · H Repair'],
        ['', 'D Shield · R Rapid · G Magnet · B Bomb'],
        ['COINS', 'Spend them in the SHOP on upgrades,'],
        ['', 'items, paint jobs and starting weapons.'],
      ];
      lines.forEach(([a, b], i) => {
        UI.text(ctx, a, 40, 112 + i * 27, 13, '#ffd23f', 'left', { stroke: false });
        UI.text(ctx, b, 140, 112 + i * 27, 13, '#dfe', 'left', { stroke: false, weight: 'normal' });
      });
      this.menu.draw(ctx, t);
    }
    FX.draw(ctx);
  }
  renderVictory(ctx) {
    const t = this.time;
    ctx.fillStyle = 'rgba(2,4,14,0.86)'; ctx.fillRect(0, 0, W, H);
    // fireworks
    if (Math.random() < 0.08) { const x = U.rand(40, W - 40), y = U.rand(40, 260); FX.explosion(x, y, 1.2, [U.pick(['#ffd23f', '#7df9ff', '#ff4fa3', '#3ddc84']), '#fff']); Sound.play('explode'); }
    UI.text(ctx, 'MISSION', W / 2, 92 + Math.sin(t * 2) * 3, 50, '#ffd23f', 'center', { strokeW: 9, strokeColor: '#3a1d00' });
    UI.text(ctx, 'COMPLETE!', W / 2, 144 + Math.sin(t * 2) * 3, 50, '#ff5a3c', 'center', { strokeW: 9, strokeColor: '#3a0a00' });
    UI.text(ctx, 'The Mothership is destroyed. Earth is safe.', W / 2, 192, 15, '#7df9ff', 'center', { strokeW: 3 });
    Draw.tank(ctx, W / 2 - 70, 250, 0, -Math.PI / 2 + Math.sin(t) * 0.5, paintOf('tank'), { tread: t * 30 });
    Draw.plane(ctx, W / 2 + 70, 246 + Math.sin(t * 2) * 6, paintOf('plane'), { bank: Math.sin(t * 1.5) * 0.4, scale: 1.2 });
    UI.panel(ctx, 50, 290, W - 100, 206);
    const tot = Save.data.totals;
    const rows = [
      ['Final level score', U.fmt(this.score)],
      ['High score', U.fmt(Save.data.highScore)],
      ['Enemies destroyed (all time)', U.fmt(tot.kills)],
      ['Bosses defeated (all time)', U.fmt(tot.bosses)],
      ['Coins earned (all time)', U.fmt(tot.coinsEarned)],
    ];
    rows.forEach(([a, b], i) => {
      UI.text(ctx, a, 72, 320 + i * 36, 14, '#cde', 'left', { stroke: false });
      UI.text(ctx, b, W - 72, 320 + i * 36, 15, i === 0 ? '#ffd23f' : '#fff', 'right', { stroke: false });
    });
    this.menu.draw(ctx, t);
    FX.draw(ctx);
  }
  renderOverlay(ctx, title, color) {
    ctx.fillStyle = 'rgba(0,5,15,0.7)'; ctx.fillRect(0, 0, W, H);
    UI.text(ctx, title, W / 2, 220, 48, color);
    this.menu.draw(ctx, this.time);
  }
  renderGameOver(ctx) {
    ctx.fillStyle = 'rgba(20,0,0,0.72)'; ctx.fillRect(0, 0, W, H);
    UI.text(ctx, 'GAME OVER', W / 2, 200, 54, '#ff3b3b', 'center', { strokeW: 8 });
    UI.text(ctx, `SCORE ${U.fmt(this.score)}`, W / 2, 270, 22, '#fff');
    UI.text(ctx, `HIGH SCORE ${U.fmt(Save.data.highScore)}`, W / 2, 302, 15, '#ffd23f');
    UI.text(ctx, `Coins collected: ${this.runCoins}`, W / 2, 340, 14, '#ffd23f');
    this.menu.draw(ctx, this.time);
  }
  renderLevelClear(ctx) {
    if (this.finalWin) return this.renderVictory(ctx);
    ctx.fillStyle = 'rgba(0,10,25,0.75)'; ctx.fillRect(0, 0, W, H);
    UI.text(ctx, 'LEVEL CLEAR!', W / 2, 120, 46, '#ffd23f', 'center', { strokeW: 8 });
    UI.text(ctx, this.level.name, W / 2, 168, 20, '#7df9ff');
    UI.panel(ctx, 60, 200, W - 120, 240);
    const secs = Math.floor(this.stats.time);
    const rows = [
      ['Enemies destroyed', U.fmt(this.stats.kills)],
      ['Coins collected', U.fmt(this.runCoins)],
      ['Lives lost', `${this.stats.deaths}`],
      ['Time', `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`],
      ['Clear bonus', `+${U.fmt(this.clearBonus)}`],
      ['FINAL SCORE', U.fmt(this.score)],
    ];
    rows.forEach(([a, b], i) => {
      const last = i === rows.length - 1;
      UI.text(ctx, a, 84, 232 + i * 36, last ? 18 : 15, last ? '#ffd23f' : '#cde', 'left', { stroke: false });
      UI.text(ctx, b, W - 84, 232 + i * 36, last ? 18 : 15, last ? '#ffd23f' : '#fff', 'right', { stroke: false });
    });
    this.menu.draw(ctx, this.time);
  }
}
