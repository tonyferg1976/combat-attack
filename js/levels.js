// Level definitions and the wave spawner
'use strict';

// Planned levels (only those with `ready: true` are playable in this build)
const LEVELS = [
  {
    id: 1, name: 'GREEN VALLEY', theme: 'greenValley', music: 'greenValley', ready: true, seed: 11,
    sections: [
      { vehicle: 'tank',  length: 90, boss: 'convoy',   bossMusic: 'miniBoss' },
      { vehicle: 'plane', length: 90, boss: 'gunship',  bossMusic: 'miniBoss' },
      { vehicle: 'plane', length: 95, boss: 'ironclad', bossMusic: 'boss', switchAt: 45, switchTo: 'tank', main: true },
    ],
    waves: {
      tank:  { tanks: 3, turrets: 2, trucks: 2, troops: 2, obstacles: 3, vee: 1, swoop: 1, gunship: 1 },
      plane: { vee: 3, line: 2, swoop: 2, curve: 3, bomber: 1, gunship: 1, drones: 1, ground: 2, aa: 2 },
    },
  },
  {
    id: 2, name: 'DESERT CANYON', theme: 'desertCanyon', music: 'desertCanyon', ready: true, seed: 23,
    sections: [
      { vehicle: 'tank',  length: 90, boss: 'raiders',     bossMusic: 'miniBoss' },
      { vehicle: 'plane', length: 90, boss: 'scorpion',    bossMusic: 'miniBoss' },
      { vehicle: 'tank',  length: 95, boss: 'sandCrawler', bossMusic: 'boss', switchAt: 50, switchTo: 'plane', main: true },
    ],
    waves: {
      tank:  { tanks: 2, buggies: 3, turrets: 1, mortars: 2, obstacles: 2, troops: 1, vee: 1, gunship: 1 },
      plane: { vee: 2, line: 2, curve: 2, swoop: 2, bomber: 2, gunship: 1, drones: 1, ground: 1, aa: 2, buggies: 1 },
    },
  },
  {
    id: 3, name: 'FROZEN TUNDRA', theme: 'frozenTundra', music: 'frozenTundra', ready: true, seed: 37,
    sections: [
      { vehicle: 'plane', length: 90, boss: 'hovercraft',  bossMusic: 'miniBoss' },
      { vehicle: 'tank',  length: 90, boss: 'icebreaker',  bossMusic: 'miniBoss' },
      { vehicle: 'plane', length: 95, boss: 'polarMech',   bossMusic: 'boss', switchAt: 50, switchTo: 'tank', main: true },
    ],
    waves: {
      tank:  { tanks: 3, turrets: 2, aa: 1, obstacles: 3, troops: 1, mortars: 1, swoop: 1, drones: 1 },
      plane: { vee: 2, line: 2, swoop: 2, curve: 2, bomber: 1, gunship: 2, drones: 2, ground: 1, aa: 2 },
    },
  },
  {
    id: 4, name: 'JUNGLE RUINS', theme: 'jungleRuins', music: 'jungleRuins', ready: true, seed: 41,
    sections: [
      { vehicle: 'tank',  length: 90, boss: 'canopyHunter', bossMusic: 'miniBoss' },
      { vehicle: 'plane', length: 90, boss: 'templeGate',   bossMusic: 'miniBoss' },
      { vehicle: 'tank',  length: 95, boss: 'serpent',      bossMusic: 'boss', switchAt: 50, switchTo: 'plane', main: true },
    ],
    waves: {
      tank:  { tanks: 2, turrets: 2, troops: 3, mortars: 2, obstacles: 2, gunship: 2, drones: 1 },
      plane: { vee: 2, swoop: 2, curve: 3, gunship: 2, drones: 2, bomber: 1, ground: 2, aa: 1, mortars: 1 },
    },
  },
  {
    id: 5, name: 'OCEAN STRIKE', theme: 'oceanStrike', music: 'oceanStrike', ready: true, seed: 53,
    sections: [
      { vehicle: 'tank',  length: 90, boss: 'submarine', bossMusic: 'miniBoss' },
      { vehicle: 'plane', length: 90, boss: 'gunboats',  bossMusic: 'miniBoss' },
      { vehicle: 'tank',  length: 95, boss: 'carrier',   bossMusic: 'boss', switchAt: 50, switchTo: 'plane', main: true },
    ],
    waves: {
      tank:  { tanks: 2, turrets: 2, boats: 3, aa: 1, obstacles: 1, vee: 1, swoop: 1, gunship: 1 },
      plane: { vee: 2, line: 2, curve: 2, bomber: 2, gunship: 1, drones: 1, boats: 3, aa: 1 },
    },
  },
  {
    id: 6, name: 'VOLCANO CORE', theme: 'volcanoCore', music: 'volcanoCore', ready: true, seed: 67,
    sections: [
      { vehicle: 'tank',  length: 90, boss: 'magmaGolem', bossMusic: 'miniBoss' },
      { vehicle: 'plane', length: 90, boss: 'lavaDrill',  bossMusic: 'miniBoss' },
      { vehicle: 'plane', length: 95, boss: 'dragonMech', bossMusic: 'boss', switchAt: 50, switchTo: 'tank', main: true },
    ],
    waves: {
      tank:  { tanks: 3, turrets: 2, mortars: 2, obstacles: 2, troops: 1, gunship: 1, swoop: 1 },
      plane: { vee: 2, line: 2, curve: 2, swoop: 2, bomber: 2, gunship: 1, drones: 2, ground: 1, aa: 2 },
    },
  },
  {
    id: 7, name: 'NEON CITY', theme: 'neonCity', music: 'neonCity', ready: true, seed: 71,
    sections: [
      { vehicle: 'plane', length: 90, boss: 'hoverPolice', bossMusic: 'miniBoss' },
      { vehicle: 'tank',  length: 90, boss: 'laserGrid',   bossMusic: 'miniBoss' },
      { vehicle: 'tank',  length: 95, boss: 'titan',       bossMusic: 'boss', switchAt: 50, switchTo: 'plane', main: true },
    ],
    waves: {
      tank:  { tanks: 2, turrets: 2, buggies: 2, troops: 2, aa: 1, obstacles: 1, drones: 2, gunship: 1 },
      plane: { vee: 2, line: 2, curve: 3, swoop: 2, drones: 3, gunship: 2, ground: 1, aa: 2 },
    },
  },
  {
    id: 8, name: 'STORM SKIES', theme: 'stormSkies', music: 'stormSkies', ready: true, seed: 83,
    sections: [
      { vehicle: 'plane', length: 90, boss: 'warBlimp',    bossMusic: 'miniBoss' },
      { vehicle: 'tank',  length: 90, boss: 'teslaTower',  bossMusic: 'miniBoss' },
      { vehicle: 'tank',  length: 95, boss: 'skyFortress', bossMusic: 'boss', switchAt: 45, switchTo: 'plane', main: true },
    ],
    waves: {
      tank:  { tanks: 3, turrets: 2, aa: 2, mortars: 1, obstacles: 2, vee: 1, bomber: 1 },
      plane: { vee: 3, line: 2, curve: 2, swoop: 2, bomber: 2, gunship: 2, drones: 1, aa: 2 },
    },
  },
  {
    id: 9, name: 'ALIEN SWAMP', theme: 'alienSwamp', music: 'alienSwamp', ready: true, seed: 89,
    sections: [
      { vehicle: 'tank',  length: 90, boss: 'spitter',      bossMusic: 'miniBoss' },
      { vehicle: 'plane', length: 90, boss: 'sporeCluster', bossMusic: 'miniBoss' },
      { vehicle: 'tank',  length: 95, boss: 'hiveQueen',    bossMusic: 'boss', switchAt: 50, switchTo: 'plane', main: true },
    ],
    waves: {
      tank:  { crawlers: 4, spores: 2, tanks: 1, turrets: 1, obstacles: 1, drones: 2, swoop: 1 },
      plane: { drones: 3, swoop: 2, curve: 2, vee: 1, bomber: 1, gunship: 1, crawlers: 2, spores: 2 },
    },
  },
  {
    id: 10, name: 'ORBITAL STATION', theme: 'orbitalStation', music: 'orbitalStation', ready: true, seed: 101,
    sections: [
      { vehicle: 'plane', length: 90, boss: 'sentinels',   bossMusic: 'miniBoss' },
      { vehicle: 'tank',  length: 90, boss: 'defenceGrid', bossMusic: 'miniBoss' },
      { vehicle: 'tank',  length: 100, boss: 'mothership', bossMusic: 'finalBoss', switchAt: 50, switchTo: 'plane', main: true },
    ],
    waves: {
      tank:  { turrets: 3, tanks: 2, aa: 2, asteroids: 2, drones: 2, obstacles: 1 },
      plane: { asteroids: 3, vee: 2, curve: 2, swoop: 2, drones: 2, bomber: 2, gunship: 1, aa: 1 },
    },
  },
];

// Wave patterns. Each spawns a group of enemies (possibly staggered).
const WAVES = {
  vee(g) {
    const cx = U.rand(110, W - 110);
    for (let i = 0; i < 5; i++) {
      const o = i - 2;
      g.later(Math.abs(o) * 0.12, () => g.spawn('fighter', cx + o * 34, -30 - Math.abs(o) * 30));
    }
  },
  line(g) {
    const n = U.randi(4, 6);
    for (let i = 0; i < n; i++) g.later(i * 0.18, () => g.spawn('fighter', 50 + i * (W - 100) / (n - 1), -30));
  },
  swoop(g) {
    const x = U.rand(120, W - 120);
    for (let i = 0; i < 5; i++) g.later(i * 0.32, () => g.spawn('swooper', x, -30, { phase: 0, amp: U.rand(70, 110) }));
  },
  curve(g) {
    const left = Math.random() < 0.5;
    const y = U.rand(40, 160);
    for (let i = 0; i < 5; i++) g.later(i * 0.25, () => g.spawn('curve', left ? -30 : W + 30, y));
  },
  bomber(g) {
    const x = U.rand(120, W - 120);
    g.spawn('bomber', x, -50);
    g.later(0.6, () => { g.spawn('fighter', x - 60, -30); g.spawn('fighter', x + 60, -30); });
  },
  gunship(g) {
    const n = Math.random() < 0.5 ? 1 : 2;
    for (let i = 0; i < n; i++) g.spawn('gunship', n === 1 ? U.rand(100, W - 100) : (i ? W - 110 : 110), -40, { hoverY: U.rand(90, 180) });
  },
  drones(g) {
    for (let i = 0; i < 6; i++) g.later(i * 0.2, () => g.spawn('drone', i % 2 ? W - 30 : 30, -20));
  },
  tanks(g) {
    const n = U.randi(2, 3);
    for (let i = 0; i < n; i++) g.spawn('tank', 70 + i * (W - 140) / Math.max(1, n - 1) + U.rand(-20, 20), -40 - U.rand(0, 60), { vx: U.rand(-25, 25) });
  },
  turrets(g) {
    const n = U.randi(2, 3);
    for (let i = 0; i < n; i++) g.spawn('turret', 50 + Math.random() * (W - 100), -30 - i * 70);
  },
  aa(g) {
    const n = U.randi(1, 2);
    for (let i = 0; i < n; i++) g.spawn('aa', 60 + Math.random() * (W - 120), -30 - i * 90);
  },
  ground(g) { (Math.random() < 0.5 ? WAVES.tanks : WAVES.turrets)(g); },
  trucks(g) {
    for (let i = 0; i < 3; i++) g.later(i * 0.7, () => g.spawn('truck', W / 2, -40, { lane: U.rand(-8, 8), spd: 110 }));
  },
  troops(g) {
    const x = U.rand(80, W - 80);
    for (let i = 0; i < 7; i++) g.spawn('soldier', x + U.rand(-50, 50), -20 - U.rand(0, 60));
  },
  buggies(g) {
    const n = U.randi(3, 5);
    for (let i = 0; i < n; i++) g.later(i * 0.35, () => g.spawn('buggy', U.rand(60, W - 60), -30));
  },
  boats(g) {
    const n = U.randi(2, 3);
    for (let i = 0; i < n; i++) g.spawn('boat', Math.random() < 0.5 ? U.rand(30, 120) : U.rand(W - 120, W - 30), -40 - i * 80);
  },
  mortars(g) {
    const n = U.randi(1, 2);
    for (let i = 0; i < n; i++) g.spawn('mortar', U.rand(50, W - 50), -30 - i * 90);
  },
  crawlers(g) {
    const x = U.rand(80, W - 80);
    for (let i = 0; i < 6; i++) g.later(i * 0.25, () => g.spawn('crawler', x + U.rand(-60, 60), -20));
  },
  spores(g) {
    const n = U.randi(1, 2);
    for (let i = 0; i < n; i++) g.spawn('sporePod', U.rand(50, W - 50), -30 - i * 90);
  },
  asteroids(g) {
    const n = U.randi(3, 5);
    for (let i = 0; i < n; i++) g.later(i * 0.4, () => g.spawn('asteroid', U.rand(30, W - 30), -40));
  },
  obstacles(g) {
    const n = U.randi(2, 4);
    for (let i = 0; i < n; i++) g.spawn(Math.random() < 0.65 ? 'rock' : 'crate', 30 + Math.random() * (W - 60), -40 - i * 60);
  },
};

class Spawner {
  constructor(g, level, section) {
    this.g = g; this.level = level; this.sec = section;
    this.t = 0; this.next = 2.0; this.carrierT = 12; this.pausedUntil = 0;
  }
  pickWave() {
    const vehicle = this.g.player.mode;
    const table = this.level.waves[vehicle];
    const entries = Object.entries(table);
    const total = entries.reduce((s, [, w]) => s + w, 0);
    let r = Math.random() * total;
    for (const [k, w] of entries) { if ((r -= w) <= 0) return k; }
    return entries[0][0];
  }
  update(dt) {
    this.t += dt;
    if (this.t < this.pausedUntil) return;
    const p = this.t / this.sec.length;
    this.next -= dt;
    if (this.next <= 0) {
      const name = this.pickWave();
      WAVES[name](this.g);
      // occasional double-up later in the section
      if (p > 0.5 && Math.random() < 0.3) WAVES[this.pickWave()](this.g);
      this.next = U.lerp(3.4, 2.2, p) / this.g.diff.density;
    }
    this.carrierT -= dt;
    if (this.carrierT <= 0) {
      this.carrierT = U.rand(14, 20);
      this.g.spawn('carrier', U.rand(80, W - 80), -40);
    }
  }
  pause(sec) { this.pausedUntil = this.t + sec; this.next = Math.max(this.next, 1); }
}
