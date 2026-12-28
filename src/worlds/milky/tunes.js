// The sound of the Milky Way: a twanging guitar, a theremin, hooves in 4/4, and cows.
import { hz } from '../../audio.js';

// A dot is a rest; digits pick a chord note, a length or a loudness.
const MOODS = {
  ranch: { len: 16, bass: '0...1...0...1...', chord: '..1...2...1...2.', lead: '1..1.1..2...1...', wood: '2.112.112.112.11' },
  trot: { len: 16, bass: '0...1...0...1.0.', chord: '..12..12..12..1.', lead: '1.1.1.1.1..11...', wood: '2.112.112.112.12', taiko: '4...3...4...3...' },
  waltz: { len: 12, bass: '0.....0.....', chord: '..1.2...1.2.', lead: '3.....2.1...', voice: 'theremin', loud: 0.1, soft: 0.4 },
  arcade: { len: 16, bass: '0.0.1.0.0.1.0.1.', chord: '..1..2..1..2..1.', lead: '1.111.1.1.111.1.', taiko: '5...5...5...5.4.', wood: '..1...1...1..11.', loud: 0.5 },
  rings: { len: 16, bass: '0.......1.......', chord: '0.1.2.1.0.1.2.1.', lead: '6.....2.4...4...', voice: 'theremin', loud: 0.12, soft: 0.36, taiko: '4.......3.......' },
  cheese: { len: 16, bass: '0..0..0.1..1..1.', chord: '...1.....2...1..', lead: '1.1..1.1..1.1...', wood: '1..1..1.1..1..1.', loud: 0.5 },
  low: { len: 16, bass: '0...............', chord: '0..1..2...1..2..', lead: '8.......4...4...', voice: 'theremin', loud: 0.12, soft: 0.5, bell: 2 },
  noon: { len: 16, bass: '0.......0.....1.', chord: '....1.......2...', lead: '3...1.1.6.......', voice: 'whistle', loud: 0.12, taiko: '7.......3.4.....', wood: '........1.......', soft: 0.5 },
  hole: { len: 16, bass: '0.1.0.1.0.1.0.1.', chord: '0.2.1.2.0.2.1.2.', lead: '4...4...8.......', voice: 'theremin', loud: 0.12, taiko: '6..4..6..4..6.4.' },
  comet: { len: 16, bass: '0..1..0.0..1..0.', chord: '1.2.1.2.1.2.1.2.', lead: '4...2.2.4...4...', voice: 'whistle', loud: 0.1, wood: '1.111.111.111.11' },
  river: { len: 16, bass: '0...1...0...1...', chord: '0.1.2.1.0.1.2.1.', lead: '1.1.1.1.1.1.2...', taiko: '6..4..6.6..4..6.', wood: '2.112.112.112.11', loud: 0.6 },
  stars: { len: 16, bass: '0...............', chord: '0...1...2...1...', lead: '2...1.1.4.......', voice: 'chime', loud: 0.16, soft: 0.5, bell: 2 },
  rodeo: { len: 16, bass: '0.1.0.1.0.1.0.1.', chord: '.1.2.1.2.1.2.1.2', lead: '1111.1.11111.1..', taiko: '6...5...6...5.5.', wood: '2111211121112111', loud: 0.55 },
  ship: { len: 16, bass: '0.0.1.1.0.0.1.1.', chord: '..1...2...1...2.', lead: '4...2.2.6.......', voice: 'theremin', loud: 0.13, taiko: '7.4.5.4.7.4.5.45', wood: '..1...1...1...1.' },
};

function theremin(s, n, t, d, vol = 0.11) { // slides into each note from the one before
  const c = s.ctx, o = c.createOscillator(), g = c.createGain(), v = c.createOscillator(), vg = c.createGain(), f = hz(n + 12), from = s.slid ?? f; s.slid = f; o.type = 'sine'; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(f, t + Math.min(0.16, d * 0.4)); v.frequency.value = 6.2; vg.gain.setValueAtTime(f * 0.004, t); vg.gain.linearRampToValueAtTime(f * 0.02, t + 0.4); v.connect(vg).connect(o.frequency);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.09); g.gain.setValueAtTime(vol, t + Math.max(0.1, d - 0.12)); g.gain.linearRampToValueAtTime(0.0001, t + d + 0.14); o.connect(g).connect(s.music); o.start(t); v.start(t); o.stop(t + d + 0.18); v.stop(t + d + 0.18);
}
function whistle(s, n, t, d, vol = 0.1) { s.flute(n + 12, t, d, vol * 0.5); s.tone(hz(n + 24), t, { d: d + 0.1, a: 0.05, vol: vol * 0.6, bus: s.music }); s.hiss(t, hz(n + 24), { vol: vol * 0.12, d: 0.14, q: 6 }); }
function twang(s, n, t, vol) { s.pluck(n, t, vol); s.pluck(n, t + 0.21, vol * 0.3); s.pluck(n, t + 0.42, vol * 0.12); } // an echo like an empty valley
export function moo(s, t, f = 150, d = 0.55, vol = 0.16) { // a sawtooth through a mouth that opens and closes
  const c = s.ctx, o = c.createOscillator(), b = c.createBiquadFilter(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 0.86, t); o.frequency.linearRampToValueAtTime(f, t + d * 0.3); o.frequency.linearRampToValueAtTime(f * 0.7, t + d); b.type = 'bandpass'; b.Q.value = 2.4; b.frequency.setValueAtTime(300, t); b.frequency.linearRampToValueAtTime(880, t + d * 0.35); b.frequency.linearRampToValueAtTime(420, t + d);
  s.env(g, t, 0.05, vol * 2.4, d); o.connect(b).connect(g).connect(s.sfx); o.start(t); o.stop(t + d + 0.1);
}

export const tune = {
  scale: [0, 3, 5, 7, 10], key: -3, tempo: 126, chords: [[0, 3, 7], [0, 4, 7], [-2, 2, 5], [-1, 3, 5]], first: 'ranch', moods: MOODS,
  bass: (s, n, t, v) => { s.pluck(n, t, v); s.tone(hz(n - 12), t, { d: 0.22, vol: v * 0.22, type: 'triangle', bus: s.music }); },
  pick: (s, n, t, v) => twang(s, n, t, v), voices: { theremin, whistle },
  drum: (s, t, v, f) => { s.tone(f * 1.3, t, { to: f * 0.5, d: 0.2, vol: v * 1.1, bus: s.music }); if (f > 100) s.hiss(t, 2600, { vol: v * 0.22, d: 0.09, q: 0.7 }); },
  block: (s, t, k) => s.tone(k > 1 ? 720 : 1080, t, { to: k > 1 ? 520 : 860, d: 0.035, vol: k > 1 ? 0.12 : 0.075, bus: s.music, type: 'triangle' }), // clip, clop
  roll: { // how the ball sounds on each surface
    metal: { f: 170, span: 700, q: 1.6, vol: 0.75, every: 1.5, note: 620, fall: 0.8, ring: 0.09, loud: 0.07, type: 'triangle' }, dirt: { f: 95, span: 330, q: 0.8, vol: 0.95 }, ice: { f: 420, span: 1300, q: 1.8, vol: 0.5, every: 1.6, note: 1900, fall: 0.9, ring: 0.12, loud: 0.035, type: 'sine' },
    soft: { f: 85, span: 210, q: 0.9, vol: 0.9, every: 3.5, note: 170, fall: 0.6, ring: 0.09, loud: 0.12, type: 'sine' }, milk: { f: 520, span: 700, q: 0.7, vol: 0.5, every: 1.1, note: 420, fall: 1.7, ring: 0.05, loud: 0.05, type: 'sine' }, glass: { f: 330, span: 900, q: 2.6, vol: 0.45, every: 1.2, note: 1250, fall: 0.97, ring: 0.2, loud: 0.05, type: 'sine' },
  },
  sounds: {
    peach(s, t) { if (t - (s.lastT ?? 0) > 1.4) s.chain = 0; s.lastT = t; const n = s.deg(7 + Math.min(9, s.chain++)); s.tone(hz(n + 12), t, { d: 0.22, vol: 0.13, type: 'triangle', hall: 1 }); s.tone(hz(n + 24), t + 0.05, { d: 0.3, vol: 0.05, hall: 1 }); s.tone(1480, t, { d: 0.5, vol: 0.03, type: 'square' }); if (s.chain % 6 === 1) moo(s, t + 0.04, 190 + Math.random() * 60, 0.34, 0.1); }, // a cowbell, and now and then a remark from the cow
    gold(s, t) { moo(s, t, 165, 0.8, 0.18); [0, 4, 7, 12, 16].forEach((n, i) => s.tone(hz(n + 9), t + 0.1 + i * 0.07, { d: 0.6, vol: 0.11, type: 'triangle', hall: 1 })); },
    boing(s, t, k = 1) { s.tone(150, t, { to: 620, d: 0.26, vol: 0.24 * k, type: 'triangle', hall: 1 }); s.tone(95, t, { to: 210, d: 0.2, vol: 0.2 * k }); },
    bumped(s, t, k = 1) { const n = s.deg(5 + (k % 10)); s.tone(hz(n + 12), t, { d: 0.35, vol: 0.16, type: 'square', hall: 1 }); s.tone(hz(n + 19), t + 0.03, { d: 0.3, vol: 0.08, type: 'triangle', hall: 1 }); s.hiss(t, 3200, { vol: 0.12, d: 0.05 }); },
    jackpot(s, t) { for (let i = 0; i < 14; i++) s.tone(hz([0, 4, 7, 12][i % 4] + 12 + 12 * ((i / 7) | 0)), t + i * 0.06, { d: 0.22, vol: 0.1, type: 'square', hall: 1 }); },
    pew(s, t, k = 1) { s.tone(1900, t, { to: 210, d: 0.22, vol: 0.11 * k, type: 'sawtooth' }); }, zap(s, t) { s.tone(950, t, { to: 70, d: 0.4, vol: 0.2, type: 'sawtooth' }); s.hiss(t, 2400, { vol: 0.3, d: 0.3, to: 300 }); },
    outlaw(s, t, k = 1) { s.hiss(t, 900, { vol: 0.36, d: 0.12, q: 0.6 }); s.tone(210, t, { to: 90, d: 0.16, vol: 0.3 }); s.tone(hz(s.deg(6 + k)) * 2, t + 0.08, { d: 0.4, vol: 0.12, type: 'triangle', hall: 1 }); },
    crunch(s, t) { for (let i = 0; i < 5; i++) s.hiss(t + i * 0.025, 700 + Math.random() * 2400, { vol: 0.26, d: 0.06, q: 0.9 }); s.tone(130, t, { to: 60, d: 0.14, vol: 0.24 }); s.tone(500, t + 0.1, { to: 900, d: 0.12, vol: 0.06 }); }, clunk(s, t, k = 1) { s.tone(240, t, { to: 130, d: 0.12, vol: 0.26 * k, type: 'triangle' }); s.hiss(t, 1400, { vol: 0.12 * k, d: 0.05 }); },
    squeak(s, t) { s.tone(1250, t, { to: 2300, d: 0.09, vol: 0.14 }); s.tone(1500, t + 0.11, { to: 2500, d: 0.08, vol: 0.1 }); }, beam(s, t) { for (let i = 0; i < 9; i++) s.tone(hz(s.deg(i)) * 2, t + i * 0.09, { to: hz(s.deg(i + 2)) * 2, d: 0.3, vol: 0.06, hall: 1 }); }, warp(s, t) { s.tone(520, t, { to: 38, d: 0.7, vol: 0.3, hall: 1 }); s.tone(60, t + 0.65, { to: 1300, d: 0.5, vol: 0.2, hall: 1 }); s.hiss(t, 500, { vol: 0.3, d: 1.1, to: 5000 }); },
    lap(s, t, k = 1) { [0, 7].forEach((n, i) => s.tone(hz(s.deg(4 + k * 2) + n), t + i * 0.08, { d: 0.4, vol: 0.13, type: 'triangle', hall: 1 })); }, node(s, t, k = 1) { const f = hz(s.deg(4 + k) + 12); for (const [r, v, d] of [[1, 0.18, 1.3], [2.01, 0.09, 0.8], [3.98, 0.05, 0.4], [1.5, 0.07, 1]]) s.tone(f * r, t, { vol: v, d, hall: 1 }); s.pluck(s.deg(4 + k), t + 0.06, 0.4, s.sfx); }, fling(s, t) { s.tone(70, t, { to: 900, d: 0.9, vol: 0.28, type: 'triangle', hall: 1 }); s.hiss(t, 400, { vol: 0.5, d: 1, to: 4200 }); moo(s, t + 0.35, 240, 0.9, 0.1); },
    goal(s, t) { [0, 4, 7, 12, 16, 19, 24].forEach((n, i) => { s.tone(hz(n), t + i * 0.1, { d: 1.2, vol: 0.12, type: 'triangle', hall: 1 }); s.pluck(n + 12, t + i * 0.1, 0.4, s.sfx); }); moo(s, t + 0.9, 150, 0.9, 0.2); moo(s, t + 1.05, 190, 0.8, 0.13); },
  },
};
