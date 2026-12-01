// Sound engine: every sound and tune is synthesised with the Web Audio API.
'use strict';

const Sound = (() => {
  let ctx = null, master, musicBus, sfxBus, noiseBuf, comp;
  let musicVol = 0.6, sfxVol = 0.8, muted = false;
  const last = {};

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4;
    master = ctx.createGain(); master.gain.value = muted ? 0 : 1;
    musicBus = ctx.createGain(); musicBus.gain.value = musicVol * 0.55;
    sfxBus = ctx.createGain(); sfxBus.gain.value = sfxVol;
    musicBus.connect(master); sfxBus.connect(master);
    master.connect(comp); comp.connect(ctx.destination);
    // white noise buffer
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    if (pendingSong) { const s = pendingSong; pendingSong = null; playMusic(s); }
  }

  function setVolumes(m, s) {
    musicVol = m; sfxVol = s;
    if (!ctx) return;
    musicBus.gain.setTargetAtTime(m * 0.55, ctx.currentTime, 0.05);
    sfxBus.gain.setTargetAtTime(s, ctx.currentTime, 0.05);
  }
  function setMuted(m) {
    muted = m;
    if (ctx) master.gain.setTargetAtTime(m ? 0 : 1, ctx.currentTime, 0.03);
  }

  // ---------- primitives ----------
  function tone(type, f0, f1, dur, vol, delay = 0, bus = sfxBus, attack = 0.005) {
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(Math.max(20, f0), t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(bus);
    o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, vol, fType, f0, f1, delay = 0, bus = sfxBus, q = 1) {
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource(); src.buffer = noiseBuf;
    src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = fType; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(bus);
    src.start(t, Math.random()); src.stop(t + dur + 0.02);
  }
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

  // ---------- sound effects ----------
  const FX = {
    shot()      { tone('square', 1100, 520, 0.06, 0.05); },
    spread()    { tone('triangle', 900, 380, 0.07, 0.07); },
    laser()     { tone('sawtooth', 1800, 240, 0.12, 0.035); tone('sine', 2400, 1200, 0.1, 0.03); },
    missile()   { noise(0.25, 0.08, 'bandpass', 2500, 500, 0, sfxBus, 3); tone('sine', 300, 120, 0.2, 0.04); },
    flame()     { noise(0.12, 0.06, 'lowpass', 1400, 500); },
    lightning() { tone('sawtooth', 120, 2600, 0.06, 0.04); noise(0.08, 0.06, 'highpass', 3000, 6000); },
    cannon()    { tone('square', 240, 60, 0.14, 0.07); noise(0.1, 0.1, 'lowpass', 1600, 300); },
    bombDrop()  { tone('sine', 1200, 300, 0.25, 0.03); },
    bombHit()   { noise(0.3, 0.2, 'lowpass', 1200, 120); tone('sine', 140, 40, 0.3, 0.12); },
    enemyShot() { tone('sine', 700, 350, 0.08, 0.025); },
    hit()       { tone('square', 340, 200, 0.03, 0.03); },
    clang()     { tone('square', 1600, 1400, 0.04, 0.02); tone('triangle', 800, 760, 0.06, 0.02); },
    explode()   { noise(0.45, 0.3, 'lowpass', 1800, 90); tone('sine', 130, 35, 0.35, 0.18); },
    bigExplode() {
      noise(1.3, 0.45, 'lowpass', 2200, 60); tone('sine', 90, 25, 1.1, 0.3);
      noise(0.6, 0.25, 'bandpass', 600, 100, 0.15);
    },
    pickup()    { [523, 659, 784, 1046].forEach((f, i) => tone('triangle', f, f, 0.08, 0.08, i * 0.05)); },
    powerup()   { [392, 523, 659, 784, 1046, 1318].forEach((f, i) => tone('square', f, f, 0.07, 0.045, i * 0.045)); },
    coin()      { tone('square', 988, 988, 0.05, 0.035); tone('square', 1319, 1319, 0.14, 0.035, 0.05); },
    shield()    { tone('sine', 300, 1200, 0.35, 0.08); tone('triangle', 600, 1800, 0.35, 0.03); },
    heal()      { [440, 554, 659, 880].forEach((f, i) => tone('sine', f, f * 1.01, 0.12, 0.07, i * 0.06)); },
    oneUp()     { [659, 784, 1318, 1046, 1175, 1568].forEach((f, i) => tone('square', f, f, 0.09, 0.05, i * 0.08)); },
    playerHit() { tone('sawtooth', 260, 70, 0.28, 0.09); noise(0.2, 0.15, 'lowpass', 1500, 200); },
    death() {
      tone('sawtooth', 600, 40, 1.0, 0.09); FX.bigExplode();
    },
    warning() {
      for (let i = 0; i < 6; i++) tone('square', i % 2 ? 520 : 780, i % 2 ? 520 : 780, 0.28, 0.05, i * 0.3, sfxBus, 0.02);
    },
    transform() {
      tone('sawtooth', 120, 1400, 1.1, 0.05); noise(1.1, 0.08, 'bandpass', 300, 5000, 0, sfxBus, 2);
      [523, 784, 1046].forEach((f, i) => tone('triangle', f, f, 0.15, 0.07, 1.0 + i * 0.07));
    },
    select()    { tone('square', 660, 660, 0.05, 0.05); tone('square', 990, 990, 0.08, 0.05, 0.05); },
    move()      { tone('square', 440, 440, 0.03, 0.03); },
    back()      { tone('square', 500, 300, 0.08, 0.04); },
    pound()     { tone('sine', 110, 25, 0.6, 0.3); noise(0.6, 0.3, 'lowpass', 600, 50); },
    roll()      { noise(0.45, 0.1, 'bandpass', 400, 3000, 0, sfxBus, 4); },
    smartBomb() { tone('sawtooth', 2000, 80, 0.8, 0.07); FX.bigExplode(); },
    bossDie() {
      for (let i = 0; i < 6; i++) { noise(0.5, 0.3, 'lowpass', 2000, 80, i * 0.22); tone('sine', 120, 30, 0.4, 0.15, i * 0.22); }
      FX.bigExplode();
    },
    victory() {
      const n = [72, 72, 72, 72, 68, 70, 72, 70, 72];
      const d = [0.12, 0.12, 0.12, 0.36, 0.36, 0.36, 0.24, 0.12, 0.8];
      let t = 0;
      n.forEach((m, i) => { tone('square', mtof(m), mtof(m), d[i] * 0.95, 0.06, t); tone('triangle', mtof(m - 12), mtof(m - 12), d[i] * 0.95, 0.07, t); t += d[i]; });
    },
    gameOver() {
      [67, 66, 65, 64].forEach((m, i) => tone('triangle', mtof(m), mtof(m - 0.5), 0.5, 0.09, i * 0.5));
      tone('sawtooth', mtof(40), mtof(28), 1.6, 0.05, 2.0);
    },
    gate()      { tone('sine', 600, 900, 0.2, 0.04); },
  };
  const THROTTLE = { shot: 0.05, spread: 0.06, laser: 0.07, flame: 0.08, lightning: 0.07, enemyShot: 0.06, hit: 0.035, clang: 0.05, explode: 0.05, coin: 0.04, missile: 0.08, cannon: 0.06 };

  function play(name) {
    if (!ctx || muted || !FX[name]) return;
    const now = ctx.currentTime;
    const th = THROTTLE[name] || 0;
    if (th && last[name] && now - last[name] < th) return;
    last[name] = now;
    try { FX[name](); } catch (e) { /* ignore */ }
  }

  // ---------- music sequencer ----------
  let song = null, songGain = null, pendingSong = null, step = 0, nextTime = 0, timer = null, curName = null;

  function parseBar(str) {
    // tokens: number = note (scale degree), '_' = hold, '-' = rest
    const toks = str.trim().split(/\s+/);
    const out = new Array(16).fill(null);
    for (let i = 0; i < 16; i++) {
      const tk = toks[i];
      if (tk === undefined || tk === '-' || tk === '_') continue;
      let len = 1;
      while (toks[i + len] === '_') len++;
      out[i] = { d: parseInt(tk, 10), len };
    }
    return out;
  }
  function compile(def) {
    const s = Object.assign({ leadWave: 'square', bassWave: 'triangle', leadVol: 0.05, bassVol: 0.09, padVol: 0, swing: 0, leadOct: 1 }, def);
    s.leadBars = (def.lead || []).map(parseBar);
    s.bassBars = (def.bass || ['0 - 0 - 0 - 0 - 0 - 0 - 0 - 0 -']).map(parseBar);
    s.totalBars = Math.max(s.prog.length, s.leadBars.length);
    return s;
  }
  function degToMidi(s, d) {
    const sc = s.scale, n = sc.length;
    const oct = Math.floor(d / n);
    const idx = ((d % n) + n) % n;
    return s.root + sc[idx] + 12 * oct;
  }

  function kick(t) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(160, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.14);
    g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    o.connect(g); g.connect(songGain); o.start(t); o.stop(t + 0.18);
  }
  function drumNoise(t, dur, vol, type, f) {
    const src = ctx.createBufferSource(); src.buffer = noiseBuf;
    const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f;
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(fl); fl.connect(g); g.connect(songGain);
    src.start(t, Math.random()); src.stop(t + dur + 0.01);
  }
  function note(t, midi, dur, wave, vol) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = wave; o.frequency.setValueAtTime(mtof(midi), t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.setValueAtTime(vol * 0.8, t + dur * 0.6);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(songGain); o.start(t); o.stop(t + dur + 0.02);
  }

  function scheduleStep(t) {
    const s = song;
    const bar = Math.floor(step / 16) % s.totalBars;
    const i = step % 16;
    const sd = 60 / s.bpm / 4;
    const chordDeg = s.prog[bar % s.prog.length];
    // drums
    const dr = s.drums || {};
    if (dr.k && dr.k[i] === 'x') kick(t);
    if (dr.s && dr.s[i] === 'x') { drumNoise(t, 0.14, 0.22, 'highpass', 1200); }
    if (dr.h && dr.h[i] === 'x') drumNoise(t, 0.035, 0.08, 'highpass', 7000);
    if (dr.o && dr.o[i] === 'x') drumNoise(t, 0.18, 0.06, 'highpass', 6000);
    // bass: degrees relative to chord root
    const bb = s.bassBars[bar % s.bassBars.length][i];
    if (bb) note(t, degToMidi(s, chordDeg + bb.d), bb.len * sd * 0.9, s.bassWave, s.bassVol);
    // pad (chord tones) on beat 1
    if (s.padVol && i === 0) {
      [0, 2, 4].forEach((o) => note(t, degToMidi(s, chordDeg + o) + 12, sd * 16 * 0.95, 'sine', s.padVol));
    }
    // lead: absolute scale degrees
    if (s.leadBars.length) {
      const lb = s.leadBars[bar % s.leadBars.length][i];
      if (lb) note(t, degToMidi(s, lb.d) + 12 * s.leadOct, lb.len * sd * 0.92, s.leadWave, s.leadVol);
    }
    // arp (chord tones relative, every arpEvery steps)
    if (s.arp && i % s.arp.every === 0) {
      const tones = [0, 2, 4, 7];
      const k = (i / s.arp.every) % tones.length;
      note(t, degToMidi(s, chordDeg + tones[k]) + 12 * (s.arp.oct || 1), sd * s.arp.every * 0.7, s.arp.wave || 'square', s.arp.vol || 0.02);
    }
  }
  function tick() {
    if (!ctx || !song) return;
    const sd = 60 / song.bpm / 4;
    while (nextTime < ctx.currentTime + 0.15) {
      const swingOff = (step % 2 === 1) ? song.swing * sd : 0;
      scheduleStep(nextTime + swingOff);
      nextTime += sd; step++;
    }
  }
  function playMusic(def, name) {
    if (name && name === curName && song) return;
    if (!ctx) { pendingSong = def; curName = name; return; }
    stopMusic(0.4);
    curName = name;
    if (!def) return;
    song = compile(def);
    songGain = ctx.createGain(); songGain.gain.value = 0.0001;
    songGain.gain.exponentialRampToValueAtTime(1, ctx.currentTime + 0.3);
    songGain.connect(musicBus);
    step = 0; nextTime = ctx.currentTime + 0.1;
    timer = setInterval(tick, 25);
    tick();
  }
  function stopMusic(fade = 0.3) {
    curName = null;
    if (timer) { clearInterval(timer); timer = null; }
    if (songGain && ctx) {
      const g = songGain;
      g.gain.cancelScheduledValues(ctx.currentTime);
      g.gain.setValueAtTime(g.gain.value || 0.5, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + fade);
      setTimeout(() => { try { g.disconnect(); } catch (e) { /* */ } }, fade * 1000 + 300);
    }
    song = null; songGain = null;
  }

  return { init, play, playMusic, stopMusic, setVolumes, setMuted, get ready() { return !!ctx; }, get muted() { return muted; } };
})();

// ---------- song book ----------
const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const MINOR = [0, 2, 3, 5, 7, 8, 10];
const HMINOR = [0, 2, 3, 5, 7, 8, 11];

const SONGS = {
  title: {
    bpm: 112, root: 50, scale: MAJOR, prog: [0, 5, 3, 4], leadOct: 1, padVol: 0.018,
    leadWave: 'square', leadVol: 0.04,
    lead: [
      '7 _ _ _ 4 _ 7 _ 9 _ _ _ 8 _ 7 _',
      '9 _ _ _ 7 _ 5 _ 4 _ _ _ - - 2 _',
      '3 _ _ _ 5 _ 7 _ 10 _ _ _ 9 _ 7 _',
      '8 _ _ _ _ _ 6 _ 4 _ _ _ _ _ - -',
    ],
    bass: ['0 _ _ - 0 - 4 _ 0 _ _ - 0 - 7 -'],
    drums: { k: 'x.......x.......', s: '....x.......x...', h: '..x...x...x...x.' },
  },
  greenValley: {
    bpm: 140, root: 48, scale: MAJOR, prog: [0, 4, 5, 3], leadOct: 1,
    leadWave: 'square', leadVol: 0.042, bassWave: 'triangle', bassVol: 0.1,
    arp: { every: 2, oct: 2, vol: 0.012, wave: 'triangle' },
    lead: [
      '7 _ 9 _ 11 _ 9 _ 7 _ 4 _ 7 _ _ _',
      '8 _ 6 _ 4 _ 6 _ 8 _ _ _ 11 _ _ _',
      '9 _ 7 _ 5 _ 7 _ 9 _ 11 _ 12 _ _ _',
      '10 _ 9 _ 8 _ 7 _ 8 _ _ _ - - 4 _',
      '7 - 7 9 11 _ 11 _ 14 _ 11 _ 9 _ 7 _',
      '8 - 8 9 8 _ 6 _ 4 _ 6 _ 8 _ 11 _',
      '12 _ 11 _ 9 _ 11 _ 12 _ 14 _ 12 _ 11 _',
      '10 _ 9 _ 10 _ 11 _ 7 _ _ _ _ _ - -',
    ],
    bass: ['0 - 0 4 0 - 0 4 0 - 0 4 0 - 7 4'],
    drums: { k: 'x...x...x...x...', s: '....x.......x..x', h: 'x.x.x.x.x.x.x.x.' },
  },
  boss: {
    bpm: 168, root: 45, scale: HMINOR, prog: [0, 5, 6, 0], leadOct: 1,
    leadWave: 'sawtooth', leadVol: 0.03, bassWave: 'square', bassVol: 0.06,
    lead: [
      '7 - 7 - 10 - 7 - 11 _ 10 _ 9 _ 7 _',
      '5 - 5 - 7 - 5 - 9 _ 7 _ 5 _ 4 _',
      '6 - 6 - 8 - 6 - 10 _ 9 _ 8 _ 6 _',
      '7 _ 11 _ 10 _ 9 _ 7 _ _ _ 4 _ 6 _',
    ],
    bass: ['0 0 7 0 0 0 7 0 0 0 7 0 0 7 0 7'],
    drums: { k: 'x...x...x...x.x.', s: '....x.......x...', h: 'xxxxxxxxxxxxxxxx' },
  },
  miniBoss: {
    bpm: 156, root: 47, scale: MINOR, prog: [0, 0, 5, 4], leadOct: 1,
    leadWave: 'square', leadVol: 0.03, bassWave: 'sawtooth', bassVol: 0.05,
    lead: [
      '7 - 9 - 10 _ 9 - 7 - 4 - 7 _ _ _',
      '7 - 9 - 10 _ 12 - 11 _ 10 _ 9 _ _ _',
      '5 - 7 - 8 _ 7 - 5 - 2 - 5 _ _ _',
      '4 - 6 - 8 _ 11 _ 10 _ 8 _ 6 _ 4 _',
    ],
    bass: ['0 - 0 0 - 0 0 - 0 - 0 0 - 0 3 4'],
    drums: { k: 'x..x..x.x..x..x.', s: '....x.......x...', h: 'x.xxx.xxx.xxx.xx' },
  },
  desertCanyon: {
    bpm: 132, root: 50, scale: [0, 1, 4, 5, 7, 8, 10], prog: [0, 0, 1, 0], leadOct: 1,
    leadWave: 'sawtooth', leadVol: 0.028, bassWave: 'triangle', bassVol: 0.11,
    lead: [
      '7 _ 8 _ 9 _ 8 _ 7 _ _ _ 4 _ 5 _',
      '6 _ 5 _ 4 _ 5 _ 7 _ _ _ - - - -',
      '7 _ 8 _ 9 _ 11 _ 10 _ 9 _ 8 _ 7 _',
      '8 _ 7 _ 6 _ 5 _ 4 _ _ _ _ _ - -',
    ],
    bass: ['0 - 0 7 0 - 0 7 0 - 0 7 1 - 0 -'],
    drums: { k: 'x..x..x.x..x..x.', s: '....x.......x...', h: '..x...x...x...x.' },
  },
  frozenTundra: {
    bpm: 116, root: 52, scale: MINOR, prog: [0, 5, 2, 6], leadOct: 1, padVol: 0.02,
    leadWave: 'triangle', leadVol: 0.065, bassWave: 'sine', bassVol: 0.12,
    arp: { every: 2, oct: 2, vol: 0.014, wave: 'triangle' },
    lead: [
      '7 _ _ _ 9 _ 10 _ 9 _ _ _ 7 _ 4 _',
      '5 _ _ _ 7 _ 9 _ 7 _ _ _ 5 _ 4 _',
      '2 _ _ _ 4 _ 6 _ 9 _ _ _ 7 _ 6 _',
      '6 _ _ _ 8 _ 9 _ 11 _ _ _ - - - -',
    ],
    bass: ['0 _ _ _ 4 _ _ _ 0 _ _ _ 4 _ 7 _'],
    drums: { k: 'x.......x.......', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' },
  },
  jungleRuins: {
    bpm: 128, root: 48, scale: [0, 2, 4, 7, 9], prog: [0, 0, 3, 2], leadOct: 1,
    leadWave: 'square', leadVol: 0.035, bassWave: 'triangle', bassVol: 0.12,
    lead: [
      '5 _ 7 _ 8 _ 7 5 - 3 _ 5 _ _ _',
      '5 _ 7 _ 9 _ 8 7 - 5 _ 7 _ _ _',
      '8 _ 7 _ 5 _ 3 _ 2 _ 3 _ 5 _ _ _',
      '3 _ 2 _ 0 _ 2 _ 3 _ _ _ - - - -',
    ],
    bass: ['0 - - 0 - - 2 - 0 - - 0 - 3 - -'],
    drums: { k: 'x..x..x...x..x..', s: '....x..x....x...', h: 'x.xxx.xxx.xxx.xx', o: '..........x.....' },
  },
  oceanStrike: {
    bpm: 148, root: 53, scale: [0, 2, 4, 5, 7, 9, 10], prog: [0, 6, 3, 0], leadOct: 1,
    leadWave: 'square', leadVol: 0.038, bassWave: 'square', bassVol: 0.045,
    lead: [
      '7 _ 9 _ 11 _ 12 _ 11 _ 9 _ 7 _ 9 _',
      '6 _ 8 _ 10 _ 8 _ 6 _ 4 _ 6 _ _ _',
      '10 _ 9 _ 10 _ 12 _ 14 _ 12 _ 10 _ 9 _',
      '7 _ 6 _ 7 _ 9 _ 7 _ _ _ - - - -',
    ],
    bass: ['0 - 0 - 4 - 0 - 0 - 0 - 4 - 6 -'],
    drums: { k: 'x...x...x...x...', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', o: '..x...x...x...x.' },
  },
  volcanoCore: {
    bpm: 138, root: 45, scale: [0, 1, 3, 5, 7, 8, 10], prog: [0, 1, 0, 6], leadOct: 1,
    leadWave: 'sawtooth', leadVol: 0.03, bassWave: 'sawtooth', bassVol: 0.05,
    lead: [
      '7 _ _ 8 7 _ 5 _ 7 _ _ _ 4 _ 3 _',
      '8 _ _ 7 8 _ 10 _ 8 _ _ _ 7 _ _ _',
      '7 _ _ 8 7 _ 5 _ 3 _ 4 _ 5 _ 7 _',
      '6 _ 5 _ 4 _ 3 _ 1 _ _ _ 0 _ _ _',
    ],
    bass: ['0 0 - 0 0 - 0 7 0 0 - 0 0 - 1 0'],
    drums: { k: 'x.x...x.x.x...x.', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' },
  },
  neonCity: {
    bpm: 118, root: 49, scale: MINOR, prog: [0, 5, 2, 6], leadOct: 1, padVol: 0.016,
    leadWave: 'square', leadVol: 0.034, bassWave: 'sawtooth', bassVol: 0.045,
    arp: { every: 1, oct: 2, vol: 0.012, wave: 'square' },
    lead: [
      '7 _ _ _ _ _ 9 _ 10 _ 9 _ 7 _ _ _',
      '5 _ _ _ _ _ 7 _ 9 _ 7 _ 5 _ 4 _',
      '2 _ _ _ 4 _ 5 _ 7 _ _ _ 9 _ _ _',
      '8 _ _ _ 7 _ 6 _ 4 _ _ _ - - - -',
    ],
    bass: ['0 - 0 - 0 - 0 - 0 - 0 - 0 - 7 -'],
    drums: { k: 'x...x...x...x...', s: '....x.......x...', h: '..x...x...x...x.', o: '......x.......x.' },
  },
  stormSkies: {
    bpm: 152, root: 47, scale: HMINOR, prog: [0, 5, 3, 4], leadOct: 1,
    leadWave: 'sawtooth', leadVol: 0.03, bassWave: 'triangle', bassVol: 0.12,
    lead: [
      '7 _ 9 _ 10 _ 11 _ 10 _ 9 _ 7 _ 6 _',
      '5 _ 7 _ 8 _ 10 _ 8 _ 7 _ 5 _ _ _',
      '3 _ 5 _ 7 _ 8 _ 10 _ 8 _ 7 _ 5 _',
      '4 _ 6 _ 7 _ 9 _ 11 _ _ _ - - - -',
    ],
    bass: ['0 0 7 0 0 0 7 0 0 0 7 0 0 7 0 7'],
    drums: { k: 'x...x...x..xx...', s: '....x.......x...', h: 'xxxxxxxxxxxxxxxx' },
  },
  alienSwamp: {
    bpm: 104, root: 46, scale: [0, 1, 3, 6, 7, 10], prog: [0, 0, 3, 1], leadOct: 1, padVol: 0.018,
    leadWave: 'triangle', leadVol: 0.06, bassWave: 'sine', bassVol: 0.14,
    lead: [
      '6 _ _ 7 _ _ 9 _ _ _ 8 _ _ _ 6 _',
      '7 _ _ 6 _ _ 4 _ _ _ 3 _ _ _ - -',
      '6 _ _ 8 _ _ 9 _ 10 _ 9 _ 8 _ 6 _',
      '4 _ _ _ 3 _ _ _ 1 _ _ _ 0 _ _ _',
    ],
    bass: ['0 _ _ 0 _ _ 3 _ 0 _ _ 0 _ 1 _ _'],
    drums: { k: 'x.....x...x.....', s: '........x.......', h: '..x..x..x..x..x.' },
  },
  orbitalStation: {
    bpm: 124, root: 50, scale: [0, 2, 4, 6, 7, 9, 11], prog: [0, 1, 5, 4], leadOct: 1, padVol: 0.02,
    leadWave: 'triangle', leadVol: 0.06, bassWave: 'triangle', bassVol: 0.11,
    arp: { every: 2, oct: 2, vol: 0.016, wave: 'sine' },
    lead: [
      '7 _ _ _ 11 _ _ _ 10 _ 9 _ 7 _ _ _',
      '8 _ _ _ 10 _ _ _ 11 _ 12 _ 13 _ _ _',
      '12 _ _ _ 11 _ 9 _ 7 _ _ _ 9 _ _ _',
      '6 _ 7 _ 9 _ 11 _ 14 _ _ _ - - - -',
    ],
    bass: ['0 _ _ 4 _ _ 0 _ 0 _ _ 4 _ _ 7 _'],
    drums: { k: 'x.......x.x.....', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' },
  },
  finalBoss: {
    bpm: 176, root: 45, scale: HMINOR, prog: [0, 5, 3, 4, 0, 5, 6, 4], leadOct: 1,
    leadWave: 'sawtooth', leadVol: 0.032, bassWave: 'square', bassVol: 0.055,
    arp: { every: 1, oct: 2, vol: 0.01, wave: 'square' },
    lead: [
      '7 _ 7 9 10 _ 9 7 11 _ _ _ 10 _ 9 _',
      '8 _ 8 9 10 _ 12 _ 10 _ 9 _ 8 _ 7 _',
      '5 _ 7 _ 8 _ 10 _ 12 _ 10 _ 8 _ 7 _',
      '6 _ 8 _ 11 _ 13 _ 14 _ _ _ 13 _ 11 _',
      '14 _ 13 _ 12 _ 11 _ 10 _ 9 _ 8 _ 7 _',
      '8 _ 10 _ 12 _ 10 _ 8 _ 7 _ 5 _ _ _',
      '6 _ 8 _ 9 _ 11 _ 13 _ 11 _ 9 _ 8 _',
      '7 _ _ _ 11 _ _ _ 14 _ _ _ - - - -',
    ],
    bass: ['0 0 7 0 0 0 7 0 0 0 7 0 0 7 0 7'],
    drums: { k: 'x.x.x.x.x.x.x.x.', s: '....x.......x..x', h: 'xxxxxxxxxxxxxxxx', o: '..x...x...x...x.' },
  },
  shop: {
    bpm: 100, root: 53, scale: MAJOR, prog: [0, 3, 1, 4], leadOct: 1, swing: 0.25,
    leadWave: 'triangle', leadVol: 0.06, bassWave: 'sine', bassVol: 0.12,
    lead: [
      '4 _ - 7 _ - 9 _ 7 _ - - 4 _ - -',
      '5 _ - 7 _ - 10 _ 9 _ 7 _ 5 _ - -',
      '3 _ - 5 _ - 8 _ 7 _ 5 _ 3 _ - -',
      '4 _ 5 _ 6 _ 8 _ 11 _ _ _ - - - -',
    ],
    bass: ['0 - - - 4 - - - 0 - - - 4 - 2 -'],
    drums: { k: 'x.......x.......', s: '....x.......x...', h: '..x...x...x...x.' },
  },
};
