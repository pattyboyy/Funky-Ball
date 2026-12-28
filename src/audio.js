// All sound is synthesised: plucked strings, drums, bells, the rumble of the ball, and the wind.
export const hz = (n) => 220 * 2 ** (n / 12);

// How the ball sounds on each surface: the pitch and loudness of the rumble, and a knock every so many metres.
const ROLL = {
  stone: { f: 110, span: 620, q: 1.1, vol: 0.95, every: 1.5, note: 900, fall: 0.6, ring: 0.03, loud: 0.05, type: 'triangle' },
  wood: { f: 90, span: 300, q: 2.2, vol: 0.8, every: 0.75, note: 235, fall: 0.6, ring: 0.06, loud: 0.17, type: 'sine' },
  scale: { f: 240, span: 900, q: 1.5, vol: 0.7, every: 1.1, note: 1480, fall: 0.92, ring: 0.09, loud: 0.05, type: 'sine' },
  silk: { f: 220, span: 260, q: 0.7, vol: 0.55 },
  cloud: { f: 480, span: 300, q: 0.4, vol: 0.28 },
};

// One bar of each arrangement. A dot is a rest; digits pick a chord note, a length or a loudness.
const MOODS = {
  garden: { len: 16, bass: '0.......0.......', chord: '..0...1...2...0.', lead: '1..11.1.1..11...', taiko: '4.....4...4.....' },
  bridge: { len: 16, bass: '0...0...0...0...', chord: '..1...2...1...2.', lead: '1..11.1.1..11...', taiko: '5..4..5...5.4.4.', wood: '..1...12..1...12' },
  waltz: { len: 12, bass: '0.....0.....', chord: '..1.2...1.2.', lead: '2.1.1.2...1.', voice: 'flute', loud: 0.13, soft: 0.42, wood: '..1.1...1.1.' },
  drums: { len: 16, bass: '0.......0.0.....', lead: '1.......1..1....', taiko: '8..56.5.7.5.6.67', wood: '....2.......2...', low: 0.85 },
  dragon: { len: 16, bass: '0.2.0.2.0.2.0.2.', chord: '...1..2....1..2.', lead: '2.112...3..1....', voice: 'flute', loud: 0.15, taiko: '6..4..6.5..4..5.' },
  clouds: { len: 16, chord: '0.1.2.1.0.1.2.1.', lead: '6.......4...3...', voice: 'flute', loud: 0.2, soft: 0.62, bell: 4 },
  night: { len: 16, bass: '0...............', chord: '....1.....2.....', lead: '1.....1...1.....', voice: 'chime', loud: 0.17, soft: 0.6, low: 0.95, bell: 2 },
  scroll: { len: 16, bass: '0.......0.......', chord: '..0.1.2...0.1.2.', lead: '3...1.2...4.....', voice: 'flute', loud: 0.15 },
  chess: { len: 16, bass: '0...............', chord: '......1.......2.', lead: '1...1.......1...', wood: '2.....1...2.1...', soft: 0.5 },
  march: { len: 16, bass: '0...0...0...0...', chord: '..1...1...1.2...', lead: '1..11...1.1.1...', taiko: '7..45...7.4.55..', loud: 0.6 },
  bamboo: { len: 12, bass: '0.....0.....', chord: '...1.....2..', lead: '3..1.12..1..', voice: 'flute', loud: 0.16, wood: '1.1..12.1.1.' },
  fire: { len: 16, bass: '0.00..0.0.00..0.', lead: '1...1..1....1.1.', taiko: '7.4.6.45.7.4.566', low: 0.62, loud: 0.5 },
  gale: { len: 16, bass: '0.2.0.2.0.2.0.2.', chord: '0.1.2.1.0.1.2.1.', lead: '4...2.1.3...1.1.', voice: 'flute', loud: 0.18, taiko: '4.......5.....4.' },
  stars: { len: 16, bass: '0.......0.......', chord: '0.1.2.1.0.1.2.1.', lead: '1...1..1....1...', voice: 'chime', loud: 0.18, soft: 0.45, bell: 2 },
  moon: { len: 16, bass: '0...0...0...0.0.', chord: '..1.2...1.2...1.', lead: '1.1..1..1.1.1...', taiko: '6...5.4.6..45.55', loud: 0.7, bell: 2 },
};

// A world may bring its own scale, chords, tempo, arrangements, instruments and sound effects. This is the peach garden's.
const TUNE = {
  scale: [0, 2, 4, 7, 9], key: 0, tempo: 118, chords: [[0, 4, 7], [-3, 2, 5], [-1, 4, 6], [-2, 3, 5]], first: 'garden', moods: MOODS, roll: {}, sounds: {},
  bass: (s, n, t, v) => s.pluck(n, t, v), pick: (s, n, t, v) => s.pluck(n, t, v), drum: (s, t, v, f) => s.taiko(t, v, f), block: (s, t, k) => s.tone(k > 1 ? 1050 : 820, t, { to: 600, d: 0.05, vol: 0.13, bus: s.music, type: 'triangle' }),
  voices: { flute: (s, n, t, d, v = 0.12) => s.flute(n, t, d, v), chime: (s, n, t, d, v = 0.1) => s.chime(n, t, v) },
};

export class Sound {
  constructor() { this.on = true; this.ready = false; this.chain = 0; this.tune(); }

  tune(t = {}) { this.T = { ...TUNE, ...t, voices: { ...TUNE.voices, ...t.voices } }; this.at = 0; this.mood = undefined; this.m = this.chord = this.lick = null; this.next = undefined; if (this.music) this.music.gain.value = 0.34 * (this.T.loud ?? 1); } // nothing is left over from the last world's band
  deg(d, S = this.m?.scale ?? this.T.scale) { const n = S.length; return S[((d % n) + n) % n] + 12 * Math.floor(d / n) + this.T.key; }

  start() {
    if (this.ready) { this.ctx.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    this.wire(new C()); this.timer = setInterval(() => this.compose(), 60);
  }

  // Build the mixer on a context. Kept apart so that the levels can be measured on an offline one.
  wire(c) {
    this.ctx = c; this.ready = true;
    this.out = c.createGain(); this.out.gain.value = this.on ? 0.8 : 0;
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 6;
    this.out.connect(lim).connect(c.destination);
    this.sfx = c.createGain(); this.sfx.connect(this.out); this.trims = {};
    this.music = c.createGain(); this.music.gain.value = 0.34 * (this.T.loud ?? 1); this.veil = c.createBiquadFilter(); this.veil.type = 'lowpass'; this.veil.Q.value = 0.3; this.veil.frequency.value = 20000; this.music.connect(this.veil).connect(this.out);
    // a small temple hall
    const len = c.sampleRate * 2.2, ir = c.createBuffer(2, len, c.sampleRate);
    for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3.2; }
    this.hall = c.createConvolver(); this.hall.buffer = ir;
    const wet = c.createGain(); wet.gain.value = 0.32; this.hall.connect(wet).connect(this.out);
    this.veil.connect(this.hall);
    this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const nd = this.noise.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    const loop = (type, f, q) => { const s = c.createBufferSource(); s.buffer = this.noise; s.loop = true; const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const g = c.createGain(); g.gain.value = 0; s.connect(b).connect(g).connect(this.sfx); s.start(); return { b, g }; };
    this.roll = loop('bandpass', 180, 1.1); this.wind = loop('bandpass', 700, 0.6);
    this.bar = c.currentTime + 0.15; this.at = 0; this.line = 7;
  }

  // Something between you and the band: 0 is nothing, 1 is as good as a wall. Water, say, or the inside of a clam.
  muffle(k) { if (!this.ready || k === this.dull) return; this.dull = k; this.veil.frequency.setTargetAtTime(20000 * 0.018 ** k, this.ctx.currentTime, 0.12); }

  toggle() { this.on = !this.on; if (this.ready) this.out.gain.setTargetAtTime(this.on ? 0.8 : 0, this.ctx.currentTime, 0.03); return this.on; }

  env(g, t, a, peak, d) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }

  tone(f, t, { type = 'sine', vol = 0.2, a = 0.004, d = 0.3, to, bus = this.sfx, hall = 0 } = {}) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
    this.env(g, t, a, vol, d); o.connect(g).connect(bus); if (hall) g.connect(this.hall);
    o.start(t); o.stop(t + a + d + 0.05);
  }
  hiss(t, f, { vol = 0.2, d = 0.2, q = 1, type = 'bandpass', to, bus = this.sfx } = {}) {
    const c = this.ctx, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + d);
    this.env(g, t, 0.003, vol, d); s.connect(b).connect(g).connect(bus); s.start(t, Math.random()); s.stop(t + d + 0.05);
  }
  // Zither string, by the Karplus-Strong method. Buffers are cached per pitch.
  pluck(n, t, vol = 0.5, bus = this.music) {
    const c = this.ctx, cache = (this.strings ??= {});
    if (!cache[n]) {
      const f = hz(n), N = Math.round(c.sampleRate / f), len = Math.floor(c.sampleRate * 1.9), b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < N; i++) d[i] = (Math.random() * 2 - 1) * (0.5 + 0.5 * Math.sin((i / N) * Math.PI));
      for (let i = N; i < len; i++) d[i] = 0.4985 * (d[i - N] + d[i - N + 1 < i ? i - N + 1 : i - N]);
      for (let i = 0; i < len; i++) d[i] *= Math.min(1, (len - i) / 4000);
      cache[n] = b;
    }
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = cache[n]; g.gain.value = vol;
    s.playbackRate.setValueAtTime(1.012, t); s.playbackRate.exponentialRampToValueAtTime(1, t + 0.07);
    s.connect(g).connect(bus); s.start(t);
  }
  // A struck note made of partials: `parts` is a list of [times the pitch, loudness, how fast it dies]. Kept per pitch, like the strings.
  struck(name, n, t, vol, parts, { len = 1.6, bus = this.music, hall = 0 } = {}) {
    const c = this.ctx, cache = (this.kept ??= {}), id = name + n;
    if (!cache[id]) { const f = hz(n), L = Math.floor(c.sampleRate * len), b = c.createBuffer(1, L, c.sampleRate), d = b.getChannelData(0); for (const [r, v, k] of parts) { if (f * r > 9000) continue; const w = (2 * Math.PI * f * r) / c.sampleRate, e = Math.exp(-k / c.sampleRate), q = 2 * Math.cos(w); let a = v, y1 = 0, y2 = -Math.sin(w); for (let i = 0; i < L; i++) { const y = q * y1 - y2; y2 = y1; y1 = y; d[i] += y * a; a *= e; } } for (let i = 0; i < 60; i++) d[i] *= i / 60; for (let i = 0; i < 2000; i++) d[L - 1 - i] *= i / 2000; cache[id] = b; }
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = cache[id]; g.gain.value = vol; s.connect(g).connect(bus); if (hall) g.connect(this.hall); s.start(t);
  }
  // A blown note: a buzzing reed or lips through a tube. `f` is where the tube rings, `scoop` how far below it starts.
  blown(n, t, d, { type = 'sawtooth', f = 1400, q = 1.2, vol = 0.1, scoop = 0.04, wah = 0, vib = 0.008, bus = this.music, low = 'bandpass' } = {}) {
    const c = this.ctx, o = c.createOscillator(), b = c.createBiquadFilter(), g = c.createGain(), v = c.createOscillator(), vg = c.createGain(), h = hz(n); o.type = type; o.frequency.setValueAtTime(h * (1 - scoop), t); o.frequency.linearRampToValueAtTime(h, t + 0.05);
    v.frequency.value = 5.4; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(h * vib, t + 0.28); v.connect(vg).connect(o.frequency); b.type = low; b.Q.value = q; b.frequency.setValueAtTime(wah ? f * 0.5 : f, t); if (wah) b.frequency.linearRampToValueAtTime(f * (1 + wah), t + Math.min(0.16, d * 0.6));
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.025); g.gain.setValueAtTime(vol * 0.85, t + Math.max(0.04, d - 0.06)); g.gain.linearRampToValueAtTime(0.0001, t + d + 0.03); o.connect(b).connect(g).connect(bus); o.start(t); v.start(t); o.stop(t + d + 0.06); v.stop(t + d + 0.06);
  }
  taiko(t, vol = 0.5, f = 92, bus = this.music) { this.tone(f * 1.7, t, { to: f * 0.6, d: 0.32, vol, bus }); this.tone(f * 3.4, t, { to: f, d: 0.07, vol: vol * 0.4, type: 'triangle', bus }); }

  // Bamboo flute: a soft reed with vibrato and a little breath.
  flute(n, t, d, vol = 0.12) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(), v = c.createOscillator(), vg = c.createGain(), f = hz(n + 12);
    o.type = 'triangle'; o.frequency.setValueAtTime(f * 0.985, t); o.frequency.linearRampToValueAtTime(f, t + 0.06); v.frequency.value = 5.3; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * 0.011, t + 0.35);
    v.connect(vg).connect(o.frequency); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.07); g.gain.setValueAtTime(vol, t + Math.max(0.08, d - 0.1)); g.gain.linearRampToValueAtTime(0.0001, t + d + 0.08);
    o.connect(g).connect(this.music); o.start(t); v.start(t); o.stop(t + d + 0.1); v.stop(t + d + 0.1); this.hiss(t, f * 2, { vol: vol * 0.1, d: 0.12, q: 2 });
  }
  chime(n, t, vol = 0.12) { for (const [r, k, d] of [[1, 1, 2.2], [2.01, 0.55, 1.5], [2.76, 0.4, 1.1], [5.4, 0.16, 0.5]]) this.tone(hz(n) * r, t, { vol: vol * k, d, bus: this.music }); }

  // Endless tune: a wandering pentatonic line over a steady pulse. Each part of the garden has its own arrangement, which takes over at a bar line.
  compose() {
    if (!this.on || this.ctx.state !== 'running') { this.bar = Math.max(this.bar, this.ctx.currentTime + 0.1); return; }
    if (this.T.score) return this.follow();
    if (this.bar < this.ctx.currentTime - 0.3) this.bar = this.ctx.currentTime + 0.05;
    this.fill(this.ctx.currentTime + 0.25);
  }
  // In a world that keeps time, the band follows the clock the moving pieces run on, so the two can never drift apart. Main tells us that clock every frame.
  clock(sim, rate = 1) {
    if (!this.ready) return; const now = this.ctx.currentTime; if (rate !== 1) { this.slow = { sim, rate, now }; this.gap = undefined; this.told = now; return; } if (this.slow) { this.slow = null; this.next = undefined; } const gap = now - sim, off = Math.abs(gap - (this.gap ?? 1e9)) > 0.07 ? (this.next = undefined, gap) : this.gap + (gap - this.gap) * 0.06;
    this.gap = off; this.told = now;
  }
  follow() {
    const { T } = this, now = this.ctx.currentTime; if (now - (this.told ?? -9) > 0.22) return; // the game is paused: so is the band
    const beat = 60 / T.tempo / 2; if (this.slow) { // time runs slow, or fast, or has stopped: the band goes along with it
      const { rate } = this.slow, at = this.slow.sim + (now - this.slow.now) * rate; if (rate < 0.05) return; this.next = Math.max(Math.ceil((at + 0.004) / beat), this.next ?? 0); if (this.next * beat > at + 1) this.next = Math.ceil(at / beat);
      for (; this.next * beat < at + 0.17 * rate; this.next++) T.score(this, this.next, Math.max(now, now + (this.next * beat - at) / rate), this.mood ?? T.first, this.heat ?? 0); return;
    }
    const lag = Math.min(0.08, this.ctx.outputLatency || 0), sim = now - this.gap + lag;
    this.next = Math.max(this.next ?? 0, Math.ceil((sim + 0.012) / beat));
    for (; this.next * beat < sim + 0.17; this.next++) T.score(this, this.next, Math.max(now, this.next * beat + this.gap - lag + (this.next % 2 ? beat * (T.swing ?? 0) : 0)), this.mood ?? T.first, this.heat ?? 0);
  }
  fill(until) {
    const { T } = this, beat = 60 / T.tempo / 2, { chords } = T, deg = (d) => this.deg(d);
    while (this.bar < until) {
      if (!(this.at > 0)) { this.at = 0; this.m = T.moods[this.mood] ?? T.moods[T.first]; this.bars = (this.bars ?? -1) + 1; }
      const m = this.m, t = this.bar, b = this.at, bar = this.bars, ch = (m.chords ?? chords)[bar % (m.chords ?? chords).length], hot = this.heat ?? 0, on = (s) => s?.[b] !== undefined && s[b] !== '.';
      if (on(m.bass)) T.bass(this, deg(ch[0] - (m.scale ?? T.scale).length + (+m.bass[b] || 0)), t, m.low ?? 0.75);
      if (on(m.chord)) T.pick(this, deg(ch[+m.chord[b] || 0]), t, m.soft ?? 0.32);
      if (on(m.lead) && bar % 8 !== 7) {
        this.line += [-2, -1, -1, 1, 1, 2][(Math.random() * 6) | 0]; if (b === 0) this.line = ch[1] + 5; this.line = Math.max(4, Math.min(13, this.line));
        const n = deg(this.line); if (m.voice) T.voices[m.voice](this, n, t, beat * (+m.lead[b] || 1) * 0.92, m.loud); else { this.pluck(n, t, m.loud ?? 0.62); if (Math.random() < 0.12) this.pluck(deg(this.line + 1), t + beat / 2, 0.35); }
      }
      if (on(m.taiko)) T.drum(this, t, (+m.taiko[b] || 1) * 0.1 * (1 + hot * 0.5), b % 4 ? 110 : 84);
      if (on(m.wood)) T.block(this, t, +m.wood[b]);
      if (hot > 0.35 && b % 2) this.hiss(t, 5200, { vol: 0.02 + hot * 0.03, d: 0.05 });
      if (m.bell && b === 0 && bar % m.bell === 0) this.chime(deg(ch[0]) - 12, t, 0.2);
      if (b === 12 && bar % 2) this.tone(hz(24), t, { d: 1.1, vol: 0.05, bus: this.music });
      this.at = (b + 1) % m.len; this.bar += beat;
    }
  }

  frame(speed, grounded, playing, feel = 'stone') {
    if (!this.ready) return;
    const t = this.ctx.currentTime, k = playing ? Math.min(1, speed / 22) : 0, S = this.T.roll[feel] ?? ROLL[feel] ?? ROLL.stone, dt = Math.min(0.1, t - (this.then ?? t)); this.then = t;
    this.heat = k;
    this.roll.g.gain.setTargetAtTime(grounded ? Math.min(0.5, k * S.vol) : 0, t, 0.04); this.roll.b.frequency.setTargetAtTime(S.f + k * S.span, t, 0.06); this.roll.b.Q.setTargetAtTime(S.q, t, 0.06);
    if (grounded && k > 0.04 && S.every) { // the knock of each plank, tile joint or scale as the ball crosses it
      this.run = (this.run ?? 0) + speed * dt;
      if (this.run > S.every && t - (this.knock ?? 0) > 0.06) { this.run = 0; this.knock = t; const v = S.loud * (0.35 + 0.65 * k), w = 0.94 + Math.random() * 0.12; this.tone(S.note * w, t, { to: S.note * w * S.fall, d: S.ring, vol: v, type: S.type }); }
    }
    const w = playing ? this.gust ?? 0 : 0;
    this.wind.g.gain.setTargetAtTime(k * k * 0.3 + w * 0.34, t, 0.12); this.wind.b.frequency.setTargetAtTime(420 + k * 1300 + w * 500, t, 0.12);
  }

  play(name, k = 1) {
    if (!this.ready) return;
    const t = this.ctx.currentTime, deg = (d) => this.deg(d); if (this.T.sounds[name]) { const trim = this.T.trim?.[name], bus = this.sfx; if (trim) { this.sfx = this.trims[trim] ??= this.ctx.createGain(); this.sfx.gain.value = trim; this.sfx.connect(bus); } this.T.sounds[name](this, t, k); this.sfx = bus; return; } // a world can say that one of its sounds should be louder or softer
    if (name === 'peach') {
      this.chain = t - (this.last ?? 0) < 1.4 ? Math.min(this.chain + 1, 10) : 0; this.last = t;
      const n = deg(5 + this.chain); this.tone(hz(n + 12), t, { type: 'triangle', vol: 0.2, d: 0.28, hall: 1 }); this.tone(hz(n + 24), t + 0.05, { vol: 0.12, d: 0.4, hall: 1 }); this.pluck(n + 12, t, 0.5, this.sfx);
    } else if (name === 'gold') [0, 2, 4, 5, 7, 9].forEach((d, i) => { this.pluck(deg(d + 7), t + i * 0.055, 0.8, this.sfx); this.tone(hz(deg(d + 7) + 12), t + i * 0.055, { vol: 0.12, d: 0.6, hall: 1 }); });
    else if (name === 'drum') { this.taiko(t, 0.95, 78, this.sfx); this.hiss(t, 1600, { vol: 0.2, d: 0.05 }); }
    else if (name === 'bell') for (const [r, v] of [[1, 0.3], [2.01, 0.2], [2.76, 0.16], [4.1, 0.1], [5.4, 0.07]]) this.tone(174 * r, t, { vol: v, d: 2.6 / Math.sqrt(r), hall: 1 });
    else if (name === 'hit') { this.tone(160, t, { to: 58, d: 0.14, vol: 0.75 * k }); this.hiss(t, 900, { vol: 0.8 * k, d: 0.08 }); }
    else if (name === 'boost') { this.hiss(t, 500, { to: 3800, d: 0.5, vol: 0.34 }); [0, 2, 4, 7].forEach((d, i) => this.pluck(deg(d + 5), t + i * 0.035, 0.7, this.sfx)); this.tone(130, t, { to: 520, d: 0.35, vol: 0.16, type: 'triangle' }); }
    else if (name === 'fall') { this.tone(720, t, { to: 90, d: 1.1, vol: 0.2, type: 'triangle', hall: 1 }); this.hiss(t, 1500, { to: 250, d: 1, vol: 0.22 }); }
    else if (name === 'checkpoint') [0, 4, 7].forEach((n, i) => { this.pluck(n + 12, t + i * 0.09, 0.8, this.sfx); this.tone(hz(n + 24), t + i * 0.09, { vol: 0.09, d: 0.9, hall: 1 }); });
    else if (name === 'toss') { this.hiss(t, 700, { to: 2600, d: 0.28, vol: 1.5 * k }); this.tone(420, t, { to: 980, d: 0.24, vol: 0.26 * k, type: 'triangle' }); this.hiss(t + 0.05, 6200, { d: 0.95, vol: 0.3 * k, q: 3 }); }
    else if (name === 'bang') { this.tone(130, t, { to: 40, d: 0.36, vol: 0.85 * k }); this.hiss(t, 2600, { to: 300, d: 0.36, vol: 2 * k, q: 0.5 }); for (let i = 1; i < 6; i++) this.hiss(t + 0.05 + i * 0.045 + Math.random() * 0.03, 3000 + Math.random() * 2500, { d: 0.03, vol: 0.55 * k }); }
    else if (name === 'struck') { this.taiko(t, 0.7, 78 + k * 7, this.sfx); this.pluck(deg(4 + k), t + 0.05, 0.8, this.sfx); this.tone(hz(deg(4 + k) + 12), t + 0.05, { vol: 0.1, d: 0.5, hall: 1 }); }
    else if (name === 'thunder') { this.hiss(t, 3200, { to: 200, d: 0.28, vol: 0.4 * k, q: 0.4 }); this.hiss(t + 0.05, 420, { to: 70, d: 1.7, vol: 0.7 * k, q: 0.5, type: 'lowpass' }); this.tone(74, t + 0.03, { to: 30, d: 1.3, vol: 0.45 * k }); }
    else if (name === 'pearl') [12, 10, 9, 7].forEach((d, i) => this.tone(hz(deg(d) + 24), t + i * 0.07, { vol: 0.09, d: 0.5, hall: 1 }));
    else if (name === 'lost') [7, 5, 4].forEach((d, i) => this.pluck(deg(d), t + i * 0.12, 0.6, this.sfx));
    else if (name === 'shave') { this.hiss(t, 900, { to: 4200, d: 0.25, vol: 0.22, q: 0.8 }); for (const [r, v] of [[1, 0.16], [2.01, 0.1], [2.76, 0.07]]) this.tone((348 + k * 60) * r, t + 0.08, { vol: v, d: 1.2, hall: 1 }); this.pluck(deg(8 + k * 2), t + 0.08, 0.8, this.sfx); }
    else if (name === 'rocket') { this.hiss(t, 300, { to: 120, d: 0.5, vol: 0.9 * k, q: 0.5 }); this.tone(95, t, { to: 40, d: 0.4, vol: 0.5 * k }); for (let i = 0; i < 7; i++) this.hiss(t + 0.25 + Math.random() * 0.5, 4500 + Math.random() * 3000, { d: 0.025, vol: 0.25 * k }); }
    else if (name === 'stamp') { this.tone(170, t, { to: 70, d: 0.1, vol: 0.5 }); this.hiss(t, 1100, { d: 0.05, vol: 0.2 }); this.pluck(deg(7 + k), t + 0.02, 0.5, this.sfx); }
    else if (name === 'splash') { this.hiss(t, 900, { to: 3200, d: 0.16, vol: 0.5 * k, q: 0.7 }); this.hiss(t + 0.07, 2600, { to: 500, d: 0.45, vol: 0.4 * k, q: 0.6 }); }
    else if (name === 'wake') { this.tone(196, t, { to: 330, d: 0.13, vol: 0.22 * k, type: 'triangle', hall: 1 }); this.tone(330, t + 0.15, { to: 494, d: 0.22, vol: 0.26 * k, type: 'triangle', hall: 1 }); this.hiss(t + 0.02, 4200, { d: 0.05, vol: 0.1 * k }); }
    else if (name === 'clack') { this.tone(520, t, { to: 240, d: 0.13, vol: 1.1 * k, type: 'triangle' }); this.hiss(t, 2400, { d: 0.05, vol: 0.9 * k }); this.tone(150, t, { to: 80, d: 0.16, vol: 0.9 * k }); }
    else if (name === 'jar') { this.tone(310, t, { to: 190, d: 0.26, vol: 0.75 * k, type: 'triangle' }); this.tone(96, t, { to: 55, d: 0.24, vol: 0.9 * k }); this.hiss(t, 1300, { d: 0.08, vol: 0.9 * k }); }
    else if (name === 'smash') { this.hiss(t, 2800, { to: 700, d: 0.2, vol: 1.5, q: 0.6 }); [1250, 1730, 2260, 1480, 1960].forEach((f, i) => this.tone(f, t + 0.02 + i * 0.045, { to: f * 0.8, d: 0.1, vol: 0.13, type: 'triangle' })); this.tone(140, t, { to: 60, d: 0.2, vol: 0.8 }); this.hiss(t + 0.06, 900, { to: 3200, d: 0.35, vol: 0.8, q: 0.7 }); }
    else if (name === 'mate') { this.tone(520, t, { to: 200, d: 0.16, vol: 0.8, type: 'triangle' }); for (const [r, v] of [[1, 0.32], [1.48, 0.2], [2.3, 0.14], [3.1, 0.08]]) this.tone(98 * r, t + 0.06, { vol: v, d: 2.4 / Math.sqrt(r), hall: 1 }); [0, 4, 7, 9].forEach((d, i) => this.pluck(deg(d + 4), t + 0.12 + i * 0.09, 0.5, this.sfx)); }
    else if (name === 'star') { const f = hz(deg(6 + k) + 12); for (const [r, v, d] of [[1, 0.2, 1.2], [2.01, 0.1, 0.8], [3.98, 0.05, 0.4]]) this.tone(f * r, t, { vol: v, d, hall: 1 }); this.tone(f * 1.5, t + 0.09, { vol: 0.1, d: 0.9, hall: 1 }); }
    else if (name === 'panda') { this.tone(170, t, { to: 300, d: 0.24, vol: 0.95 * k }); this.tone(420, t + 0.12, { to: 300, d: 0.2, vol: 0.3 * k, type: 'triangle', hall: 1 }); }
    else if (name === 'ting') for (const [r, v] of [[1, 0.2], [2.4, 0.12], [3.9, 0.08]]) this.tone(620 * r, t, { vol: v * k, d: 0.9 / r, hall: 1 });
    else if (name === 'burn') { this.hiss(t, 700, { to: 4200, d: 0.4, vol: 2, q: 0.5 }); this.hiss(t + 0.1, 5200, { to: 1800, d: 0.6, vol: 0.9, q: 1.5 }); this.tone(210, t, { to: 520, d: 0.22, vol: 0.5, type: 'triangle' }); }
    else if (name === 'fling') { this.hiss(t, 260, { to: 3400, d: 0.9, vol: 0.9, q: 0.5 }); this.tone(90, t, { to: 420, d: 0.8, vol: 0.3, type: 'triangle' }); [0, 2, 4, 5, 7, 9, 10, 12].forEach((d, i) => this.pluck(deg(d + 4), t + 0.08 + i * 0.07, 0.6, this.sfx)); this.taiko(t, 0.8, 70, this.sfx); }
    else if (name === 'land') { this.hiss(t, 900, { to: 260, d: 0.6, vol: 1.5, q: 0.5 }); this.tone(130, t, { to: 60, d: 0.32, vol: 0.95 }); }
    else if (name === 'tick') this.tone(k > 1 ? 1320 : 880, t, { vol: 0.12, d: 0.09, type: 'triangle' });
    else if (name === 'go') { this.taiko(t, 0.9, 100, this.sfx); [0, 7, 12].forEach((n) => this.pluck(n + 12, t, 0.6, this.sfx)); }
    else if (name === 'timeup') [7, 4, 2, 0].forEach((n, i) => this.pluck(n, t + i * 0.2, 0.9, this.sfx));
    else if (name === 'goal') { [0, 2, 4, 5, 7, 9, 10, 12].forEach((d, i) => { this.pluck(deg(d), t + i * 0.085, 0.55, this.sfx); this.tone(hz(deg(d) + 12), t + i * 0.085, { vol: 0.06, d: 0.7, hall: 1 }); }); for (const w of [0, 0.34, 0.68, 0.85, 1.02]) this.taiko(t + w, 0.42, 84, this.sfx); this.chime(5, t + 0.7, 0.3); }
  }
}
