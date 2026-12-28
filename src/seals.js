import { JARS } from './game.js';

// Collector's seals, stamped on the scroll for feats in a finished run. Kept between runs.
export const SEALS = [
  { id: 'steady', mark: '穩', name: 'No falls', won: (g) => g.falls === 0 },
  { id: 'unburnt', mark: '避', name: 'Not scorched', won: (g) => g.singed === 0 },
  { id: 'cloud', mark: '雲', name: 'Nimbus peach', won: (g) => g.level.peaches.some(({ p, gold }, i) => gold && g.got[i] && Math.hypot(p[0] - g.level.lotus.c[0], p[2] - g.level.lotus.c[2]) < 1) },
  { id: 'gale', mark: '風', name: 'Under 4½ min', won: (g) => g.elapsed < 270 },
  { id: 'harvest', mark: '滿', name: '140 peaches', won: (g) => g.count >= 140 },
  { id: 'golds', mark: '金', name: 'All 7 golden', won: (g) => g.gold === g.level.peaches.filter((p) => p.gold).length },
  { id: 'thunder', mark: '雷', name: 'All 7 drums', won: (g) => g.thunder },
  { id: 'pearl', mark: '珠', name: 'Dragon pearl', won: (g) => g.pearled },
  { id: 'bells', mark: '鐘', name: '3 close shaves', won: (g) => g.shaves.every(Boolean) },
  { id: 'mate', mark: '帥', name: 'General taken', won: (g) => !!g.mated },
  { id: 'jars', mark: '酒', name: `${JARS} jars smashed`, won: (g) => g.jars >= JARS },
  { id: 'dipper', mark: '斗', name: 'All 7 stars', won: (g) => g.stars.every(Boolean) },
];
export const earned = (game, list = SEALS) => (game.state === 'goal' && !game.practice ? list.filter((s) => s.won(game)).map((s) => s.id) : []);
// Markup for a set of seals; `fresh` ones play the stamping animation.
export const sealRow = (have, fresh = [], labels = true, list = SEALS) => list.map(({ id, mark, name }) => {
  const got = have.has(id), k = fresh.indexOf(id);
  return `<li class="${got ? 'got' : ''}${k >= 0 ? ' new' : ''}" style="--k:${Math.max(0, k)}" aria-label="${name}: ${got ? 'earned' : 'not yet'}"><b aria-hidden="true">${mark}</b>${labels ? `<span aria-hidden="true">${name}</span>` : ''}</li>`;
}).join('');

// Score needed, name, and what heaven says about it.
export const RANKS = [[22000, 'Monkey King', 'Heaven has filed a complaint.'], [16000, 'Great Sage', 'Not one guard saw you leave.'], [10000, 'Peach Thief', 'A good haul. The best ones are still up there.'], [-1, 'Stable Boy', 'Even the Monkey King started in the stables.']];
