/* Tiny procedural sound effects (no audio files needed). */
(function (root) {
  let ctx = null, muted = false;
  const last = {};

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone({ f = 440, f2 = null, type = 'square', dur = 0.06, vol = 0.05, delay = 0 }) {
    const c = ensure(); if (!c || muted) return;
    const t = c.currentTime + delay;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(c.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }

  // ---- UI sound kit (Tech HUD, chosen on the sound board) ----
  let master = null, noiseBuf = null, echo = null;
  const out = () => { const c = ensure(); if (!c || muted) return null;
    if (!master) { master = c.createGain(); master.gain.value = 0.9; master.connect(c.destination);
      noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    return c; };
  function echoBus(c) {
    if (echo) return echo; const d = c.createDelay(), fb = c.createGain(), wet = c.createGain(), hp = c.createBiquadFilter();
    d.delayTime.value = .075; fb.gain.value = .32; wet.gain.value = .35; hp.type = 'highpass'; hp.frequency.value = 900;
    d.connect(fb).connect(hp).connect(d); d.connect(wet).connect(master); return (echo = d);
  }
  function env(g, t, vol, dur, a = .001) { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + dur); }
  function bp({ f = 1600, type = 'square', q = 8, dur = .03, vol = .05, at = 0, wet = false }) {
    const c = out(); if (!c) return; const t = c.currentTime + at, o = c.createOscillator(), fl = c.createBiquadFilter(), g = c.createGain();
    o.type = type; o.frequency.value = f; fl.type = 'bandpass'; fl.frequency.value = f; fl.Q.value = q; env(g, t, vol, dur);
    o.connect(fl).connect(g).connect(master); if (wet) g.connect(echoBus(c)); o.start(t); o.stop(t + dur + .02);
  }
  function fm({ f = 1320, ratio = 1.5, index = 3, dur = .2, vol = .04, at = 0, wet = false }) {
    const c = out(); if (!c) return; const t = c.currentTime + at, car = c.createOscillator(), mod = c.createOscillator(), mg = c.createGain(), g = c.createGain();
    car.frequency.value = f; mod.frequency.value = f * ratio; mg.gain.setValueAtTime(f * index, t); mg.gain.exponentialRampToValueAtTime(1, t + dur);
    mod.connect(mg).connect(car.frequency); env(g, t, vol, dur, .002); car.connect(g).connect(master); if (wet) g.connect(echoBus(c));
    car.start(t); mod.start(t); car.stop(t + dur + .02); mod.stop(t + dur + .02);
  }
  function noise({ f = 2000, f2 = 0, q = 1, type = 'bandpass', dur = .05, vol = .05, at = 0 }) {
    const c = out(); if (!c) return; const t = c.currentTime + at, src = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
    src.buffer = noiseBuf; fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(f, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    src.connect(fl).connect(g).connect(master); src.start(t, Math.random() * .5); src.stop(t + dur + .02);
  }
  const curves = {};
  function curve(kind) { if (curves[kind]) return curves[kind]; const n = 2048, cv = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; cv[i] = kind === 'crush' ? Math.round(x * 6) / 6 : Math.tanh(x * 6); } return (curves[kind] = cv); }
  // noise or an oscillator pushed through distortion, then filtered: the crunch
  function grit({ src = 'noise', f = 200, f2 = 0, type = 'square', shape = 'crush', filt = 'lowpass', ff = 3000, ff2 = 0, q = 1, dur = .15, vol = .08, at = 0, drive = 1 }) {
    const c = out(); if (!c) return; const t = c.currentTime + at, ws = c.createWaveShaper(), fl = c.createBiquadFilter(), g = c.createGain(), pre = c.createGain();
    ws.curve = curve(shape); pre.gain.value = drive; fl.type = filt; fl.Q.value = q; fl.frequency.setValueAtTime(ff, t); if (ff2) fl.frequency.exponentialRampToValueAtTime(ff2, t + dur);
    let s; if (src === 'noise') { s = c.createBufferSource(); s.buffer = noiseBuf; s.start(t, Math.random() * .5); }
    else { s = c.createOscillator(); s.type = type; s.frequency.setValueAtTime(f, t); if (f2) s.frequency.exponentialRampToValueAtTime(f2, t + dur); s.start(t); }
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(pre).connect(ws).connect(fl).connect(g).connect(master); s.stop(t + dur + .02);
  }
  const boom = (f, f2, dur, vol, at = 0) => grit({ src: 'osc', type: 'sine', f, f2, shape: 'clip', drive: 3, ff: 900, dur, vol, at });
  const crack = (n, span, vol, at = 0) => { for (let i = 0; i < n; i++) noise({ f: 2500 + Math.random() * 5000, q: 6, dur: .012, vol: vol * (1 - i / n), at: at + Math.random() * span }); };

  // every take from the sound board; PICKS chooses one per sound
  const TAKES = {
    hover: { D: () => { noise({ f: 9000, type: 'highpass', dur: .008, vol: .05 }); bp({ f: 4200, type: 'sine', dur: .012, vol: .015 }); } },
    click: { D: () => { bp({ f: 1600, dur: .022, vol: .07 }); bp({ f: 3200, type: 'sine', q: 4, dur: .016, vol: .03, at: .006 }); noise({ f: 8000, type: 'highpass', dur: .006, vol: .05 }); },
             Hard: () => { bp({ f: 900, dur: .018, vol: .08, q: 10 }); noise({ f: 8000, type: 'highpass', dur: .005, vol: .05 }); bp({ f: 120, type: 'sine', q: 1, dur: .02, vol: .08 }); },
             Glass: () => { fm({ f: 2600, ratio: 3.5, index: 1.5, dur: .06, vol: .045, wet: true }); noise({ f: 9000, type: 'highpass', dur: .006, vol: .04 }); } },
    back:  { D: () => { bp({ f: 1400, dur: .028, vol: .06 }); bp({ f: 1050, dur: .034, vol: .06, at: .04 }); },
             Hard: () => { bp({ f: 900, dur: .025, vol: .07 }); bp({ f: 600, dur: .03, vol: .07, at: .035 }); },
             Glass: () => { fm({ f: 1800, ratio: 3.5, index: 1.2, dur: .05, vol: .04, wet: true }); fm({ f: 1200, ratio: 3.5, index: 1.2, dur: .06, vol: .04, at: .05, wet: true }); } },
    tab:   { D: () => [2600, 3100, 2600].forEach((f, i) => bp({ f, type: 'sine', q: 6, dur: .014, vol: .035, at: i * .018 })),
             Hard: () => { bp({ f: 1800, dur: .01, vol: .06 }); bp({ f: 1800, dur: .01, vol: .06, at: .028 }); },
             Glass: () => { fm({ f: 3000, ratio: 2, index: 1, dur: .03, vol: .03 }); fm({ f: 3600, ratio: 2, index: 1, dur: .035, vol: .03, at: .03 }); } },
    open:  { D: () => { [1500, 2100, 1800, 2600, 2300, 3100, 2800, 3500].forEach((f, i) => bp({ f, dur: .014, vol: .03, at: i * .016 })); noise({ f: 5000, type: 'highpass', dur: .14, vol: .012 }); },
             Hard: () => { [600, 900, 1200, 1500, 1800].forEach((f, i) => bp({ f, dur: .018, vol: .05, at: i * .02 })); noise({ f: 4000, type: 'highpass', dur: .1, vol: .015 }); },
             Glass: () => { [2200, 3300, 2700, 3900, 3100, 4200].forEach((f, i) => fm({ f, ratio: 2.5, index: 1, dur: .05, vol: .022, at: i * .022 })); noise({ f: 7000, type: 'highpass', dur: .18, vol: .014 }); } },
    close: { D: () => { [3100, 2600, 2300, 1800, 1500].forEach((f, i) => bp({ f, dur: .014, vol: .03, at: i * .016 })); bp({ f: 900, dur: .02, vol: .05, at: .09 }); },
             Hard: () => { [1800, 1200, 900, 600].forEach((f, i) => bp({ f, dur: .018, vol: .05, at: i * .02 })); bp({ f: 140, type: 'sine', q: 1, dur: .03, vol: .08, at: .08 }); },
             Glass: () => { [3900, 3100, 2200].forEach((f, i) => fm({ f, ratio: 2.5, index: 1, dur: .05, vol: .025, at: i * .03, wet: true })); } },
    deny:  { D: () => { bp({ f: 200, type: 'sawtooth', q: 2, dur: .11, vol: .07 }); bp({ f: 207, type: 'square', q: 2, dur: .11, vol: .04 }); bp({ f: 200, type: 'sawtooth', q: 2, dur: .09, vol: .06, at: .13 }); },
             Hard: () => { bp({ f: 140, q: 3, dur: .06, vol: .09 }); bp({ f: 146, type: 'sawtooth', q: 3, dur: .06, vol: .05 }); bp({ f: 140, q: 3, dur: .06, vol: .09, at: .09 }); },
             Glass: () => fm({ f: 300, ratio: 1.1, index: 8, dur: .16, vol: .06 }) },
    buy:   { D: () => { noise({ f: 8000, type: 'highpass', dur: .006, vol: .05 }); fm({ f: 1320, ratio: 1.5, index: 2.5, dur: .22, vol: .045 }); fm({ f: 1980, ratio: 2, index: 1.5, dur: .2, vol: .025, at: .05 }); },
             Hard: () => { noise({ f: 8000, type: 'highpass', dur: .006, vol: .05 }); [1200, 1800, 2400].forEach(f => bp({ f, dur: .07, vol: .035, q: 9 })); bp({ f: 3600, type: 'sine', dur: .05, vol: .02, at: .06 }); },
             Glass: () => { fm({ f: 1760, ratio: 3.01, index: 3, dur: .35, vol: .04, wet: true }); fm({ f: 2640, ratio: 3.01, index: 2, dur: .28, vol: .025, at: .06, wet: true }); } },
    ability: { D: () => { [700, 940, 1250, 1660, 2200, 2930].forEach((f, i) => bp({ f, dur: .03, vol: .035, at: i * .028 })); fm({ f: 2930, ratio: 1.41, index: 2, dur: .3, vol: .03, at: .17 }); },
             Hard: () => { [400, 600, 800, 1100, 1400, 1800, 2100, 2400].forEach((f, i) => bp({ f, dur: .022, vol: .045, at: i * .022 })); noise({ f: 2000, type: 'highpass', dur: .2, vol: .015 }); },
             Glass: () => { [1320, 1760, 2349, 3136].forEach((f, i) => fm({ f, ratio: 2, index: 2, dur: .12, vol: .03, at: i * .04, wet: true })); noise({ f: 6000, type: 'highpass', dur: .3, vol: .015 }); } },
    plate: { Crunch: () => { noise({ f: 8000, type: 'highpass', dur: .006, vol: .09 }); grit({ ff: 1800, filt: 'bandpass', q: .8, dur: .2, vol: .16 }); boom(110, 38, .24, .2); },
             Shatter: () => { grit({ ff: 2600, filt: 'bandpass', q: .7, dur: .14, vol: .14 }); boom(95, 35, .22, .18); for (let i = 0; i < 7; i++) { const f = 600 + Math.random() * 900; fm({ f, ratio: 2.76, index: 3, dur: .1, vol: .032, at: .05 + i * .028 }); noise({ f: f * 1.3, q: 5, dur: .02, vol: .03, at: .05 + i * .028 }); } },
             'Armor crack': () => { boom(90, 32, .3, .24); grit({ ff: 900, ff2: 300, dur: .22, vol: .12, drive: 2 }); crack(14, .16, .07, .01); } },
    crit:  { Punch: () => { noise({ f: 9000, type: 'highpass', dur: .006, vol: .1 }); grit({ src: 'osc', type: 'square', f: 190, f2: 55, shape: 'clip', drive: 2, ff: 2500, dur: .13, vol: .1 }); grit({ ff: 3000, dur: .07, vol: .1 }); bp({ f: 3000, type: 'sine', dur: .05, vol: .03 }); },
             Smash: () => { boom(75, 28, .3, .26); grit({ ff: 2200, ff2: 500, dur: .12, vol: .14 }); fm({ f: 2400, ratio: 1.41, index: 5, dur: .1, vol: .04 }); },
             'Laser crit': () => { noise({ f: 9000, type: 'highpass', dur: .006, vol: .09 }); grit({ src: 'osc', type: 'sawtooth', f: 2400, f2: 260, ff: 5000, dur: .13, vol: .09 }); boom(80, 35, .14, .18, .02); } },
    tick:  { D: () => bp({ f: 2000, dur: .035, vol: .06 }), Hard: () => bp({ f: 1200, dur: .03, vol: .07 }), Glass: () => fm({ f: 2000, ratio: 2, index: 1, dur: .05, vol: .045 }) },
  };
  // the player's picks from the sound board
  const PICKS = { hover: 'D', click: 'D', back: 'Hard', tab: 'Hard', open: 'D', close: 'Hard', deny: 'D', buy: 'Glass', ability: 'Glass', crit: 'Crunch', tick: 'Glass' };
  TAKES.crit.Crunch = TAKES.plate.Crunch;   // crit uses the crunchy break; plate breaks are silent
  const ui = (name) => { const set = TAKES[name]; if (!set || muted) return; const fn = set[PICKS[name]] || Object.values(set)[0]; try { fn(); } catch (e) {} };

  // throttle so 20 clicks/sec doesn't turn into noise
  function throttled(key, ms, fn) {
    const now = performance.now();
    if (last[key] && now - last[key] < ms) return;
    last[key] = now; fn();
  }

  const SFX = {
    unlock: ensure,
    PICKS,
    toggle() { muted = !muted; return muted; },
    get muted() { return muted; },
    ui(name)    { throttled('ui-' + name, name === 'hover' ? 45 : 30, () => ui(name)); },
    hit(crit)   { crit ? throttled('crit', 60, () => ui('crit')) : throttled('hit', 40, () => tone({ f: 260, f2: 90, dur: 0.07, vol: 0.05 })); },
    hurt()      { throttled('hurt', 70, () => tone({ f: 140, f2: 60, dur: 0.09, vol: 0.05, type: 'sawtooth' })); },
    heal()      { throttled('heal', 50, () => tone({ f: 500, f2: 900, dur: 0.07, vol: 0.035, type: 'sine' })); },
    gain()      { throttled('gain', 40, () => tone({ f: 1200 + Math.random() * 300, dur: 0.04, vol: 0.03, type: 'triangle' })); },
    buy()       { ui('buy'); },
    tick()      { ui('tick'); },
    ability()   { ui('ability'); },
    deny()      { throttled('deny', 250, () => ui('deny')); },
    go()        { tone({ f: 660, f2: 1320, dur: 0.25, vol: 0.06, type: 'square' }); },
    win()       { [523, 659, 784, 1046, 1318].forEach((f, i) => tone({ f, dur: 0.14, vol: 0.06, type: 'triangle', delay: i * 0.09 })); },
    lose()      { [392, 330, 262, 196].forEach((f, i) => tone({ f, dur: 0.2, vol: 0.06, type: 'sawtooth', delay: i * 0.13 })); },
  };

  root.SFX = SFX;
})(window);
