// The sound of the sea: a sailor's squeeze-box on the pier, and then, going under, glass, harps and somebody very large singing.
import { hz } from '../../audio.js';

// A dot is a rest; digits pick a chord note, a length or a loudness.
const MOODS = {
  pier: { len: 12, bass: '0..1..0..1..', chord: '..2..1..2..1', lead: '2.12.12.12.1', wood: '1..1..1..1..', taiko: '5.....4.....', loud: 0.075 },
  shallows: { len: 12, bass: '0.....1.....', chord: '0.1.2.1.0.1.', lead: '2.1.1.2...1.', voice: 'glass', loud: 0.4, wood: '..1..1..1..1' },
  maze: { len: 16, bass: '0...1...0...1...', chord: '..1...2...1...2.', lead: '1...1.1.2...2...', voice: 'bassoon', loud: 0.12, wood: '2...1...2...1.1.' },
  clams: { len: 12, bass: '0.....1.....', chord: '....1.2...1.', lead: '4...2.4...2.', voice: 'glass', loud: 0.42, wood: '3.....2.....' },
  poke: { len: 16, bass: '0.1.0.1.0.1.0.1.', lead: '1..1..1.2...2...', voice: 'bassoon', loud: 0.12, chord: '......1.......2.', wood: '1.1.1.1.1.1.1.11' },
  kelp: { len: 12, bass: '0.....1.....', chord: '0.1.2.1.0.1.', lead: '6.....4...2.', voice: 'whale', loud: 0.1, soft: 0.5 },
  jelly: { len: 12, bass: '0...........', chord: '0.1.2.0.1.2.', lead: '2...2...2...', voice: 'glass', loud: 0.36, soft: 0.5, bell: 2 },
  wreck: { len: 12, bass: '0..1..0..1..', chord: '......2.....', lead: '4...2.4...2.', voice: 'reed', loud: 0.055, taiko: '6.....4.....', wood: '1.....1.....' },
  drop: { len: 16, bass: '0...............', chord: '0.1.2.1.0.1.2.1.', lead: '8.......8.......', voice: 'whale', loud: 0.12, soft: 0.5, bell: 4 },
  stream: { len: 16, bass: '0.0.1.0.0.0.1.0.', chord: '0.1.2.1.0.1.2.1.', lead: '2.112...2.1.1...', voice: 'glass', loud: 0.42, taiko: '6..4..5.6..4..5.' },
  whale: { len: 12, bass: '0.....1.....', chord: '....1.....2.', lead: '4...2.6.....', voice: 'bassoon', loud: 0.13, taiko: '7.4...7.4...' },
  octo: { len: 16, bass: '0..1..0.0..1..0.', chord: '..2...2...2...2.', lead: '2.1.1.1.2.1.1...', voice: 'bassoon', loud: 0.12, wood: '1..1..1.1..1..1.' },
  vents: { len: 16, bass: '0.00..0.0.00..0.', lead: '3..1....2...2...', voice: 'whale', loud: 0.11, taiko: '7.4.6.45.7.4.566', low: 0.62 },
  dark: { len: 12, bass: '0...........', chord: '......1.....', lead: '6.....6.....', voice: 'glass', loud: 0.3, soft: 0.6, low: 0.95, bell: 2 },
  eels: { len: 16, bass: '0...0.....0.0...', chord: '......2.......1.', lead: '1.1.....1.1.....', voice: 'bassoon', loud: 0.13, taiko: '6.....3.6...3.3.', low: 0.7 },
  nautilus: { len: 12, bass: '0.....1.....', chord: '0.1.2.1.0.1.', lead: '2.2.2.2.2.2.', voice: 'glass', loud: 0.4, bell: 2 },
  trench: { len: 16, bass: '0.......0.0.....', chord: '....1.......2...', lead: '8.......4...4...', voice: 'whale', loud: 0.14, taiko: '7.......6..4....', low: 0.9 },
  castle: { len: 12, bass: '0.....1.....', chord: '0.1.2.1.0.1.', lead: '4...2.2.2.2.', voice: 'glass', loud: 0.55, soft: 0.45, taiko: '6.....4.....', wood: '1..1..1..1..', bell: 2 },
};
for (const m of Object.values(MOODS)) { if (m.bass) m.bass = m.bass.replaceAll('1', '4'); m.voice ??= 'reed'; } // the bass steps between root and fifth

const GLASS = [[1, 0.5, 2.4], [2.0, 0.09, 4], [2.76, 0.1, 6], [5.4, 0.03, 14]], HARP = [[1, 0.5, 4.4], [2, 0.2, 6.5], [3, 0.08, 9], [4, 0.03, 14]];
const glass = (s, n, t, v = 0.4, bus = s.music, hall = 0) => s.struck('glass', n + 12, t, v, GLASS, { len: 2.2, bus, hall }), harp = (s, n, t, v = 0.4, bus = s.music, hall = 0) => s.struck('harp', n, t, v, HARP, { len: 1.5, bus, hall });
function reed(s, n, t, d, vol = 0.07) { for (const k of [0, 0.09]) s.blown(n + k, t, d, { f: 2300, q: 0.5, vol: vol * 0.8, scoop: 0.004, vib: 0.002 }); } // a concertina that has been at sea
const bassoon = (s, n, t, d, vol = 0.12) => s.blown(n - 12, t, Math.min(d, 0.34), { type: 'sawtooth', f: 520, q: 1.6, vol: vol * 1.5, scoop: 0.03, vib: 0.003 });
export function whale(s, n, t, d, vol = 0.12, bus = s.music) { // a long way off, and in no hurry
  const c = s.ctx, o = c.createOscillator(), g = c.createGain(), v = c.createOscillator(), vg = c.createGain(), f = hz(n); o.type = 'sine'; o.frequency.setValueAtTime(f * 0.84, t); o.frequency.exponentialRampToValueAtTime(f, t + Math.min(0.5, d * 0.4)); o.frequency.setValueAtTime(f, t + d * 0.7); o.frequency.exponentialRampToValueAtTime(f * 0.94, t + d + 0.25); v.frequency.value = 5; vg.gain.value = f * 0.012; v.connect(vg).connect(o.frequency);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.18); g.gain.setValueAtTime(vol * 0.9, t + Math.max(0.2, d - 0.2)); g.gain.linearRampToValueAtTime(0.0001, t + d + 0.35); o.connect(g).connect(bus); g.connect(s.hall); o.start(t); v.start(t); o.stop(t + d + 0.4); v.stop(t + d + 0.4); s.tone(f * 2.01, t + 0.06, { d: d * 0.8, a: 0.2, vol: vol * 0.22, bus });
}
const blub = (s, t, f = 300, vol = 0.2, d = 0.07) => s.tone(f, t, { to: f * 2.3, d, vol, hall: 1 }), bubbles = (s, t, n, vol = 0.1, gap = 0.05) => { for (let i = 0; i < n; i++) blub(s, t + i * gap * (0.6 + Math.random() * 0.8), 260 + Math.random() * 620, vol * (0.5 + Math.random() * 0.5), 0.05); };
const thump = (s, t, vol = 0.4, f = 62) => { s.tone(f * 1.6, t, { to: f * 0.7, d: 0.2, vol }); s.hiss(t, 180, { vol: vol * 0.4, d: 0.1, q: 0.7 }); };

export const tune = {
  scale: [0, 2, 4, 5, 7, 9, 10], key: 2, tempo: 112, chords: [[0, 2, 4], [-1, 1, 3], [-3, -1, 1], [0, 2, 4]], first: 'pier', moods: MOODS, // Mixolydian, like most songs about boats
  bass: (s, n, t, v) => { s.tone(hz(n - 12), t, { d: 0.42, vol: v * 0.52, type: 'triangle', bus: s.music }); harp(s, n - 12, t, v * 0.5); }, pick: (s, n, t, v) => harp(s, n, t, v * 0.8),
  drum: (s, t, v, f) => { s.tone(f * 1.2, t, { to: f * 0.5, d: 0.24, vol: v * 0.8, bus: s.music }); s.hiss(t, 420, { vol: v * 0.08, d: 0.12, q: 0.5, bus: s.music }); }, block: (s, t, k) => (k > 2 ? s.tone(240, t, { to: 520, d: 0.06, vol: 0.12, bus: s.music }) : k > 1 ? s.tone(520, t, { to: 980, d: 0.035, vol: 0.09, bus: s.music }) : s.hiss(t, 5200, { vol: 0.045, d: 0.05, q: 1, bus: s.music })),
  voices: { reed, bassoon, whale, glass: (s, n, t, d, v = 0.4) => glass(s, n, t, v) },
  roll: { // how the ball sounds on each surface
    sand: { f: 620, span: 900, q: 0.5, vol: 0.55 }, shell: { f: 260, span: 900, q: 2, vol: 0.5, every: 1.3, note: 1320, fall: 0.95, ring: 0.14, loud: 0.035, type: 'sine' }, jelly: { f: 90, span: 220, q: 1.4, vol: 0.8, every: 2.6, note: 190, fall: 1.7, ring: 0.08, loud: 0.1, type: 'sine' }, water: { f: 420, span: 900, q: 0.6, vol: 0.7, every: 0.9, note: 420, fall: 1.9, ring: 0.05, loud: 0.05, type: 'sine' },
    gravel: { f: 900, span: 1100, q: 0.8, vol: 0.55, every: 0.34, note: 1500, fall: 0.8, ring: 0.02, loud: 0.045, type: 'triangle' },
  },
  sounds: {
    peach(s, t) { if (t - (s.lastT ?? 0) > 1.4) s.chain = 0; s.lastT = t; const n = s.deg(7 + Math.min(11, s.chain++)); glass(s, n, t, 0.34, s.sfx, 1); blub(s, t, 620, 0.05, 0.04); },
    gold(s, t) { [0, 4, 7, 10, 12, 16, 19].forEach((n, i) => glass(s, n + 2, t + i * 0.07, 0.3, s.sfx, 1)); },
    go(s, t) { for (const [n, d, k] of [[2, 0, 0.14], [9, 0.15, 0.5]]) reed(s, n + 12, t + d, k, 0.12); }, checkpoint(s, t) { [2, 6, 9, 14].forEach((n, i) => glass(s, n, t + i * 0.09, 0.36, s.sfx, 1)); s.tone(880, t, { d: 0.9, vol: 0.08, hall: 1 }); }, // eight bells, more or less
    fall(s, t) { s.tone(520, t, { to: 90, d: 0.9, vol: 0.16 }); bubbles(s, t + 0.1, 16, 0.14, 0.07); }, goal(s, t) { [[2, 0], [6, 0.14], [9, 0.28], [14, 0.42], [11, 0.63], [14, 0.77], [18, 0.98]].forEach(([n, d]) => { glass(s, n + 12, t + d, 0.4, s.sfx, 1); reed(s, n, t + d, 0.2, 0.1); }); bubbles(s, t + 1.1, 18, 0.1, 0.06); },
    boost(s, t) { s.hiss(t, 300, { vol: 0.4, d: 0.6, q: 0.6, to: 2200 }); bubbles(s, t, 7, 0.1); },
    splash(s, t) { s.hiss(t, 900, { vol: 0.6, d: 0.7, q: 0.4, to: 240 }); thump(s, t, 0.4, 80); bubbles(s, t + 0.15, 20, 0.16, 0.05); }, bubble(s, t) { blub(s, t, 180, 0.34, 0.24); blub(s, t + 0.12, 260, 0.2, 0.16); }, pop(s, t) { s.tone(700, t, { to: 1800, d: 0.04, vol: 0.2 }); s.hiss(t, 3000, { vol: 0.2, d: 0.05, q: 0.6 }); bubbles(s, t + 0.03, 6, 0.09); },
    dive(s, t) { s.hiss(t, 1400, { vol: 0.22, d: 1.5, q: 0.7, to: 260 }); whale(s, -10, t + 0.2, 1.6, 0.16, s.sfx); }, ring(s, t, n = 1) { const k = s.deg(6 + 2 * n); glass(s, k, t, 0.42, s.sfx, 1); glass(s, k + 7, t + 0.06, 0.24, s.sfx, 1); s.hiss(t, 1800, { vol: 0.1, d: 0.3, q: 0.8, to: 700 }); }, fanfare(s, t) { [2, 6, 9, 14, 18, 21, 26].forEach((n, i) => { glass(s, n, t + i * 0.085, 0.34, s.sfx, 1); harp(s, n - 12, t + i * 0.085, 0.3, s.sfx, 1); }); },
    snapshut(s, t, k = 1) { thump(s, t, 0.42 * k, 70); s.hiss(t, 1300, { vol: 0.24 * k, d: 0.05, q: 2 }); s.tone(420, t, { to: 210, d: 0.05, vol: 0.14 * k, type: 'square' }); }, open(s, t, k = 1) { s.tone(120, t, { to: 210, d: 0.34, vol: 0.1 * k, type: 'triangle' }); bubbles(s, t + 0.1, 4, 0.08 * k); }, guest(s, t) { [14, 9, 6, 9, 14].forEach((n, i) => bassoon(s, n + 12, t + i * 0.13, 0.12, 0.13)); },
    clack(s, t, k = 1) { for (const d of [0, 0.07, 0.17, 0.24]) s.tone(1500, t + d, { to: 900, d: 0.03, vol: 0.13 * k, type: 'square' }); }, prick(s, t) { s.tone(1700, t, { to: 600, d: 0.12, vol: 0.16 }); blub(s, t + 0.05, 340, 0.14); }, cask(s, t) { thump(s, t, 0.42, 96); s.tone(260, t, { to: 170, d: 0.12, vol: 0.22, type: 'triangle' }); }, turtle(s, t) { s.tone(190, t, { to: 120, d: 0.2, vol: 0.28, type: 'triangle', hall: 1 }); bassoon(s, -3, t + 0.09, 0.26, 0.16); }, eel(s, t) { for (let i = 0; i < 9; i++) { s.hiss(t + i * 0.028, 3600 - i * 200, { vol: 0.16, d: 0.018, q: 1 }); } s.tone(95, t, { d: 0.26, vol: 0.18, type: 'sawtooth' }); },
    snap(s, t) { s.hiss(t, 2000, { vol: 0.34, d: 0.05, q: 1.4 }); thump(s, t, 0.5, 58); s.tone(900, t, { to: 300, d: 0.04, vol: 0.16, type: 'square' }); }, bug(s, t) { for (let i = 0; i < 6; i++) s.tone(1200 + 200 * (i % 2), t + i * 0.035, { to: 700, d: 0.02, vol: 0.09, type: 'square' }); s.tone(210, t, { to: 140, d: 0.1, vol: 0.2, type: 'triangle' }); }, anchor(s, t, k = 1) { for (const [r, v, d] of [[1, 0.24, 1.6], [2.41, 0.14, 1.1], [3.9, 0.09, 0.6], [6.1, 0.05, 0.3]]) s.tone(146 * r, t, { vol: v * k, d, hall: 1 }); }, marble(s, t) { for (const [r, v] of [[1, 0.2], [2.7, 0.1], [4.6, 0.05]]) s.tone(980 * r, t, { vol: v, d: 0.24, hall: 1 }); },
    beat(s, t, k = 1) { thump(s, t, 0.4 * k, 46); thump(s, t + 0.2, 0.28 * k, 54); }, poke(s, t) { s.tone(150, t, { to: 420, d: 0.22, vol: 0.28, type: 'triangle' }); s.hiss(t + 0.05, 800, { vol: 0.16, d: 0.3, q: 0.5, to: 2400 }); bassoon(s, 14, t + 0.16, 0.16, 0.14); }, puff(s, t, k = 1) { s.hiss(t, 500, { vol: 0.1 * k, d: 0.32, q: 0.7, to: 1300 }); s.tone(110, t, { to: 200, d: 0.28, vol: 0.09 * k, type: 'triangle' }); }, slap(s, t, k = 1) { s.hiss(t, 700, { vol: 0.34 * k, d: 0.08, q: 0.6 }); thump(s, t, 0.4 * k, 74); },
    boing(s, t, k = 1) { s.tone(130, t, { to: 460, d: 0.26, vol: 0.24 * k, type: 'triangle', hall: 1 }); glass(s, s.deg(4 + ((s.hop = (s.hop ?? 0) + 1) % 6)), t, 0.2 * k, s.sfx, 1); }, creak(s, t) { s.tone(96, t, { to: 132, d: 0.2, vol: 0.1, type: 'sawtooth' }); }, hiccup(s, t) { s.tone(170, t, { to: 620, d: 0.12, vol: 0.34, hall: 1 }); thump(s, t + 0.14, 0.5, 40); s.tone(300, t + 0.55, { to: 760, d: 0.09, vol: 0.2, hall: 1 }); },
    lamp(s, t, n = 1) { glass(s, s.deg(6 + n), t, 0.42, s.sfx, 1); glass(s, s.deg(8 + n), t + 0.07, 0.28, s.sfx, 1); }, gulp(s, t) { s.tone(420, t, { to: 110, d: 0.24, vol: 0.34, hall: 1 }); s.hiss(t + 0.1, 400, { vol: 0.3, d: 0.6, q: 0.5, to: 150 }); }, hush(s, t, k = 1) { s.hiss(t, 380, { vol: 0.3 * k, d: 0.7, q: 0.6, to: 1100 }); }, call(s, t, k = 1) { whale(s, -5 + 5 * Math.floor(Math.random() * 3), t, 1.8, 0.13 * k, s.sfx); }, gull(s, t, k = 1) { for (let i = 0; i < 3; i++) s.tone(1250 - i * 60, t + i * 0.2, { to: 820, d: 0.13, vol: 0.05 * k, type: 'triangle' }); },
  },
};
