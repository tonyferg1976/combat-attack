// Save data (coins, upgrades, progress, settings) in browser storage
'use strict';

const Save = (() => {
  const KEY = 'combatAttack.save.v1';
  const defaults = () => ({
    coins: 0,
    highScore: 0,
    unlocked: 1,               // highest level unlocked (1-based)
    bestScores: {},            // level -> score
    upgrades: {},              // id -> level (used by the shop)
    items: {},                 // consumables owned
    paint: { tank: 'default', plane: 'default' },
    paintsOwned: { tank: ['default'], plane: ['default'] },
    weaponsOwned: ['basic'],
    loadout: 'basic',
    checkpoint: null,          // {level, section, score, weapon, wlvl, lives, bombs, shield}
    totals: { kills: 0, bosses: 0, coinsEarned: 0, playTime: 0, levelsCleared: 0 },
    settings: { music: 0.6, sfx: 0.8, autoFire: true, difficulty: 1, shake: true, muted: false, flashes: true, touchScheme: 'drag', dragSpeed: 1, vibrate: true },
  });
  let data = defaults();

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const d = JSON.parse(raw);
        const def = defaults();
        data = Object.assign(def, d);
        data.settings = Object.assign(def.settings, d.settings || {});
        data.paint = Object.assign(def.paint, d.paint || {});
        data.paintsOwned = Object.assign(def.paintsOwned, d.paintsOwned || {});
        data.totals = Object.assign(def.totals, d.totals || {});
        data.upgrades = d.upgrades || {}; data.items = d.items || {};
      }
    } catch (e) { data = defaults(); }
    return data;
  }
  function write() {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* storage unavailable */ }
  }
  function reset() { const s = data.settings; data = defaults(); data.settings = s; write(); }

  return { load, write, reset, get data() { return data; } };
})();
