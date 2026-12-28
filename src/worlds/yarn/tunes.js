// The sound of the knitted Arctic: a music box, a squeeze-box, sleigh bells, and a sewing machine keeping time.
import { hz } from '../../audio.js';

// A dot is a rest; digits pick a chord note, a length or a loudness.
const MOODS = {
  hearth: { len: 12, bass: '0.....1.....', chord: '..1.2...1.2.', lead: '4...2.4...2.', wood: '1.....1.....' },
  skip: { len: 12, bass: '0..1..0..1..', chord: '..2..1..2..1', lead: '2.12.12.12.1', wood: '1..1..1..1..', taiko: '5.....4.....', loud: 0.5 },
  zip: { len: 16, bass: '0.0.1.0.0.0.1.0.', chord: '..1...2...1...2.', lead: '11..11..1111....', wood: '1.1.1.1.1.1.1.1.', taiko: '6.....5.6.......', loud: 0.46 },
  bounce: { len: 16, bass: '0...1...0...1...', chord: '..1...2...1...2.', lead: '2.2.1.1.2...4...', wood: '..1...1...1...1.', taiko: '5.......5.......' },
  machine: { len: 16, bass: '0.0.0.0.1.1.1.1.', chord: '0.1.2.1.0.1.2.1.', lead: '4...4...2.2.4...', voice: 'reed', loud: 0.07, wood: '2122212221222122', taiko: '4...4...4...4...' },
  bow: { len: 12, bass: '0.....0.....', chord: '0.1.2.1.0.1.', lead: '6.....3..3..', voice: 'reed', loud: 0.07, soft: 0.42, wood: '1.....1.....' },
  bowl: { len: 16, bass: '0...1...0...1.1.', chord: '..12..12..12..1.', lead: '2.2.4...2.2.4...', voice: 'reed', loud: 0.08, taiko: '6...4...6...4.4.', wood: '1.1.1.1.1.1.1.11' },
  waltz: { len: 12, bass: '0.....1.....', chord: '..1.2...1.2.', lead: '2.2.2.4...2.', voice: 'reed', loud: 0.075, taiko: '4...........' },
  lull: { len: 12, bass: '0...........', chord: '0...1...2...', lead: '8.......4...', voice: 'hum', loud: 0.1, soft: 0.5, bell: 2 },
  breeze: { len: 12, bass: '0.....1.....', chord: '0.1.2.0.1.2.', lead: '4...2.6.....', voice: 'hum', loud: 0.1, wood: '1..1..1..1..' },
  skate: { len: 12, bass: '0.....1.....', chord: '....1.2...1.', lead: '6.....2.2.2.', soft: 0.5, bell: 2, wood: '1..1..1..1..' },
  whirl: { len: 12, bass: '0..0..1..1..', chord: '0.1.2.0.1.2.', lead: '111111222.2.', taiko: '6.....5..4..', wood: '1.11.11.11.1', loud: 0.44 },
  snip: { len: 16, bass: '0...0...1...0...', chord: '..1..1..2..1....', lead: '1.1...1.1...2...', wood: '1...2...1...2.2.', taiko: '5.......4.......', loud: 0.5 },
  march: { len: 16, bass: '0...1...0...1...', chord: '..1...1...2...2.', lead: '3..12.2.3..14...', voice: 'reed', loud: 0.08, taiko: '6...3.3.6...3333', wood: '....1.......1...' },
  reel: { len: 12, bass: '0..1..0..1..', chord: '0.12.10.12.1', lead: '111111111111', wood: '1..1..1..1..', taiko: '6..3..6..3..', loud: 0.42 },
  soar: { len: 12, bass: '0.....0.....', chord: '0.1.2.0.1.2.', lead: '6.....6.....', voice: 'hum', loud: 0.13, taiko: '7..4..6..4.5' },
  home: { len: 12, bass: '0.....1.....', chord: '0.1.2.1.0.1.', lead: '4...2.2.2.2.', loud: 0.6, soft: 0.44, taiko: '6.....4.....', wood: '1..1..1..1..', bell: 2 },
};

for (const m of Object.values(MOODS)) { m.bass = m.bass.replaceAll('1', '4'); m.voice ??= 'box'; } // the bass steps between root and fifth

function box(s, n, t, vol = 0.5) { for (const [r, k, d] of [[1, 0.2, 0.9], [3.01, 0.05, 0.35], [6.2, 0.018, 0.12]]) s.tone(hz(n + 12) * r, t, { vol: vol * k, d, a: 0.002, bus: s.music }); } // the comb of a music box
function reed(s, n, t, d, vol = 0.08) { // two reeds not quite in tune, through a paper bellows
  const c = s.ctx, g = c.createGain(), b = c.createBiquadFilter(), f = hz(n); b.type = 'lowpass'; b.frequency.value = Math.min(5200, f * 5); b.Q.value = 0.4; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.05); g.gain.setValueAtTime(vol * 0.85, t + Math.max(0.06, d - 0.08)); g.gain.linearRampToValueAtTime(0.0001, t + d + 0.05);
  for (const k of [0.9965, 1.0045]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f * k; o.connect(b); o.start(t); o.stop(t + d + 0.1); } b.connect(g).connect(s.music);
}
function hum(s, n, t, d, vol = 0.1) { // somebody large, humming in his sleep
  const c = s.ctx, o = c.createOscillator(), v = c.createOscillator(), vg = c.createGain(), b = c.createBiquadFilter(), g = c.createGain(), f = hz(n); o.type = 'triangle'; o.frequency.setValueAtTime(f * 0.97, t); o.frequency.linearRampToValueAtTime(f, t + 0.12); v.frequency.value = 4.6; vg.gain.value = f * 0.007; v.connect(vg).connect(o.frequency); b.type = 'bandpass'; b.frequency.value = 640; b.Q.value = 0.6;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol * 1.9, t + 0.14); g.gain.setValueAtTime(vol * 1.7, t + Math.max(0.15, d - 0.2)); g.gain.linearRampToValueAtTime(0.0001, t + d + 0.2); o.connect(b).connect(g).connect(s.music); o.start(t); v.start(t); o.stop(t + d + 0.25); v.stop(t + d + 0.25);
}
const jingle = (s, t, vol) => { for (const f of [5200, 6700, 8100]) s.tone(f, t, { d: 0.09, vol: vol * 0.16, bus: s.music }); s.hiss(t, 7600, { vol: vol * 0.1, d: 0.05, q: 1.5 }); };
export function honk(s, t, f = 330, d = 0.16, vol = 0.12) { // a small seabird with opinions
  const c = s.ctx, o = c.createOscillator(), b = c.createBiquadFilter(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 1.12, t); o.frequency.linearRampToValueAtTime(f * 0.86, t + d); b.type = 'bandpass'; b.frequency.value = f * 3.1; b.Q.value = 3; s.env(g, t, 0.012, vol * 2.6, d); o.connect(b).connect(g).connect(s.sfx); o.start(t); o.stop(t + d + 0.08);
}
const snap = (s, t, f, vol = 0.2) => { s.hiss(t, f, { vol, d: 0.035, q: 2.5 }); s.tone(f * 0.5, t, { to: f * 0.3, d: 0.03, vol: vol * 0.5, type: 'square' }); };

export const tune = {
  scale: [0, 2, 4, 5, 7, 9, 11], key: 5, tempo: 122, chords: [[0, 2, 4], [-2, 0, 2], [-4, -2, 0], [-3, -1, 1]], first: 'hearth', moods: MOODS,
  bass: (s, n, t, v) => { s.tone(hz(n - 12), t, { d: 0.34, vol: v * 0.5, type: 'triangle', bus: s.music }); s.pluck(n - 12, t, v * 0.6); },
  pick: (s, n, t, v) => box(s, n, t, v), voices: { reed, hum, box: (s, n, t, d, v = 0.55) => box(s, n, t, v) },
  drum: (s, t, v, f) => { s.tone(f * 1.1, t, { to: f * 0.55, d: 0.16, vol: v * 0.9, bus: s.music }); s.hiss(t, 1800, { vol: v * 0.06, d: 0.07, q: 0.5 }); },
  block: (s, t, k) => (k > 1 ? s.tone(1900, t, { to: 1500, d: 0.02, vol: 0.05, type: 'square', bus: s.music }) : jingle(s, t, 0.6)),
  roll: { // how the ball sounds on each surface
    wool: { f: 80, span: 190, q: 0.7, vol: 1 }, felt: { f: 110, span: 280, q: 0.8, vol: 0.85 }, snow: { f: 900, span: 1500, q: 0.6, vol: 0.5, every: 0.7, note: 260, fall: 0.6, ring: 0.03, loud: 0.03, type: 'triangle' }, ice: { f: 420, span: 1300, q: 1.8, vol: 0.5, every: 1.7, note: 1760, fall: 0.94, ring: 0.14, loud: 0.03, type: 'sine' },
    thread: { f: 240, span: 520, q: 3, vol: 0.6, every: 0.9, note: 392, fall: 0.99, ring: 0.12, loud: 0.05, type: 'triangle' }, metal: { f: 210, span: 800, q: 1.8, vol: 0.6, every: 1.1, note: 740, fall: 0.85, ring: 0.05, loud: 0.05, type: 'triangle' }, button: { f: 170, span: 460, q: 1.4, vol: 0.8, every: 1.4, note: 300, fall: 0.7, ring: 0.05, loud: 0.08, type: 'triangle' },
  },
  sounds: {
    peach(s, t) { if (t - (s.lastT ?? 0) > 1.4) s.chain = 0; s.lastT = t; const n = s.deg(7 + Math.min(11, s.chain++)); snap(s, t, 2600, 0.09); for (const [r, k, d] of [[1, 0.15, 0.5], [3.01, 0.035, 0.2]]) s.tone(hz(n + 12) * r, t + 0.015, { vol: k, d, hall: 1 }); },
    gold(s, t) { [0, 4, 7, 11, 12, 16].forEach((n, i) => { s.tone(hz(n + 17), t + i * 0.075, { d: 0.8, vol: 0.12, hall: 1 }); s.tone(hz(n + 17) * 3, t + i * 0.075, { d: 0.25, vol: 0.025, hall: 1 }); }); },
    snag(s, t) { s.tone(180, t, { to: 520, d: 0.18, vol: 0.2, type: 'triangle' }); s.pluck(12, t + 0.1, 0.6, s.sfx); s.pluck(7, t + 0.22, 0.5, s.sfx); }, unpick(s, t, k = 1) { s.tone(520 + 60 * (((s.pick = (s.pick ?? 0) + 1)) % 4), t, { to: 300, d: 0.05, vol: 0.09 * k, type: 'triangle' }); s.hiss(t, 2100, { vol: 0.06 * k, d: 0.05, q: 1.4 }); },
    zip(s, t, k = 1) { for (let i = 0; i < 7; i++) s.hiss(t + i * 0.035, 1500 + i * 180, { vol: 0.12 * k, d: 0.02, q: 3 }); }, tick2(s, t, k = 1) { s.tone(2100, t, { to: 1300, d: 0.025, vol: 0.07 * k, type: 'square' }); s.hiss(t, 700, { vol: 0.12 * k, d: 0.04, q: 1 }); },
    prick(s, t) { s.tone(1900, t, { to: 700, d: 0.12, vol: 0.16 }); honk(s, t + 0.04, 520, 0.2, 0.16); }, pin(s, t, k = 1) { const n = s.deg(6 + k); for (const [r, v, d] of [[1, 0.16, 0.9], [2.76, 0.08, 0.5], [5.4, 0.04, 0.25]]) s.tone(hz(n + 12) * r, t, { vol: v, d, hall: 1 }); s.tone(130, t, { to: 80, d: 0.12, vol: 0.2 }); },
    boing(s, t, k = 1) { s.tone(140, t, { to: 540, d: 0.24, vol: 0.26 * k, type: 'triangle', hall: 1 }); s.hiss(t, 500, { vol: 0.16 * k, d: 0.14, q: 0.6 }); }, puffin(s, t, k = 1) { s.tone(250, t, { to: 140, d: 0.1, vol: 0.3, type: 'triangle' }); s.hiss(t, 1100, { vol: 0.2, d: 0.05, q: 0.8 }); honk(s, t + 0.03 + Math.random() * 0.05, 270 + 40 * (k % 5), 0.13, 0.1); },
    strike(s, t) { [0, 4, 7, 12, 7, 12, 16].forEach((n, i) => { s.tone(hz(n + 17), t + 0.12 + i * 0.09, { d: 0.35, vol: 0.12, type: 'triangle', hall: 1 }); }); for (let i = 0; i < 5; i++) honk(s, t + 0.2 + i * 0.13, 260 + 50 * (i % 3), 0.12, 0.08); }, reset(s, t) { for (let i = 0; i < 4; i++) s.tone(200 + i * 40, t + i * 0.07, { d: 0.05, vol: 0.1, type: 'triangle' }); honk(s, t + 0.35, 300, 0.14, 0.07); },
    boop(s, t) { honk(s, t, 180, 0.12, 0.14); s.tone(420, t, { to: 900, d: 0.1, vol: 0.16 }); s.hiss(t + 0.45, 500, { vol: 0.2, d: 0.35, q: 0.5, to: 1500 }); s.hiss(t + 0.85, 2600, { vol: 0.5, d: 0.35, q: 0.4, to: 500 }); s.tone(150, t + 0.85, { to: 70, d: 0.3, vol: 0.3, type: 'sawtooth' }); }, // and a sneeze
    fox(s, t) { s.tone(700, t, { to: 1250, d: 0.09, vol: 0.13, type: 'triangle' }); s.tone(800, t + 0.13, { to: 1400, d: 0.09, vol: 0.12, type: 'triangle' }); [0, 7, 12, 16].forEach((n, i) => s.tone(hz(n + 17), t + 0.25 + i * 0.07, { d: 0.4, vol: 0.1, hall: 1 })); }, loop(s, t, k = 1) { for (let i = 0; i < 6; i++) s.tone(hz(s.deg(k * 2 + i + 3)) * 2, t + i * 0.04, { d: 0.16, vol: 0.07, type: 'triangle', hall: 1 }); },
    hooped(s, t) { [0, 4, 7, 12, 16, 19, 24].forEach((n, i) => s.tone(hz(n + 17), t + i * 0.055, { d: 0.5, vol: 0.1, hall: 1 })); }, flap(s, t) { for (let i = 0; i < 4; i++) s.hiss(t + i * 0.09, 420 + 60 * i, { vol: 0.16, d: 0.07, q: 0.7 }); honk(s, t + 0.05, 420, 0.3, 0.1); }, leap(s, t, k = 1) { s.hiss(t, 1300, { vol: 0.34, d: 0.25, q: 0.5, to: 400 }); s.tone(110, t, { to: 60, d: 0.18, vol: 0.3 }); if (k > 1) [0, 4, 7, 12].forEach((n, i) => s.tone(hz(n + 17), t + 0.1 + i * 0.08, { d: 0.5, vol: 0.1, hall: 1 })); },
    snip(s, t, k = 1) { snap(s, t, 3600, 0.22 * k); s.tone(2900, t, { d: 0.14, vol: 0.04 * k }); snap(s, t + 0.05, 2400, 0.14 * k); }, clack(s, t, k = 1) { s.tone(900, t, { to: 620, d: 0.03, vol: 0.14 * k, type: 'triangle' }); s.tone(1300, t + 0.02, { to: 900, d: 0.02, vol: 0.06 * k, type: 'triangle' }); }, whirr(s, t, k = 1) { s.hiss(t, 900, { vol: 0.18 * k, d: 0.32, q: 2, to: 3400 }); snap(s, t + 0.3, 2000, 0.16 * k); }, soft(s, t, k = 1) { s.hiss(t, 320, { vol: 0.34 * k, d: 0.1, q: 0.6 }); s.tone(130, t, { to: 80, d: 0.1, vol: 0.2 * k }); },
    hit(s, t, k = 1) { s.tone(120, t, { to: 62, d: 0.13, vol: 0.34 * k }); s.hiss(t, 300, { vol: 0.3 * k, d: 0.09, q: 0.6 }); }, // everything here is padded
    goal(s, t) { [0, 4, 7, 11, 12, 16, 19, 24].forEach((n, i) => { s.tone(hz(n + 5), t + i * 0.11, { d: 1.4, vol: 0.12, hall: 1 }); s.tone(hz(n + 5) * 3, t + i * 0.11, { d: 0.4, vol: 0.025, hall: 1 }); }); for (let i = 0; i < 5; i++) for (const f of [5200, 6700, 8100]) s.tone(f, t + 0.9 + i * 0.12, { d: 0.09, vol: 0.02 }); honk(s, t + 1.0, 380, 0.3, 0.14); },
  },
};
