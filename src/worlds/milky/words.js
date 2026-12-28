// Everything the Milky Way says, and the cattle brands it says it with. No drawing here, so the tests can read it too.
import { LAPS, DUNKS } from './rules.js';

// Cattle brands, one to a land: drawn on a 24 by 24 square.
const brand = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const B = {
  ranch: 'M3 11 12 4l9 7M6 10v10h12V10M12 20v-6', chute: 'M5 3v18M19 3v18M5 8h9M10 16h9', dish: 'M3 6c1 8 5 11 9 11s8-3 9-11M12 17v4M8 21h8', star: 'M12 3l2.6 6 6.4.5-4.9 4.2 1.5 6.3L12 16.6 6.4 20l1.5-6.3L3 9.5 9.4 9z', ring: 'M12 7a5 5 0 100 10 5 5 0 000-10M2.5 15.5c3 2 16-3.5 19-7.5',
  cheese: 'M3 16 20 7v11H3zM9 15h.01M15 13h.01', moon: 'M17 15.5A8 8 0 118.5 5 6.5 6.5 0 0017 15.5zM18 4v4M16 6h4', beam: 'M4 8c2-5 14-5 16 0zM9 9 5 21M15 9l4 12M12 12v2M12 18v2', spin: 'M12 12a2 2 0 112 2 4 4 0 11-4-4 6 6 0 116 6 8 8 0 01-10-2', noon: 'M12 3v3M12 18v3M3 12h3M18 12h3M12 7a5 5 0 100 10 5 5 0 000-10M12 11v2h2', hole: 'M12 9a3 3 0 100 6 3 3 0 000-6M3 12c0-6 5-9 9-9M21 12c0 6-5 9-9 9', comet: 'M16 12a4 4 0 100 8 4 4 0 000-8M12.5 13 3 3M16 12 9 3M12 17 3 10',
  milk: 'M9 3h6M10 3v4l-3 4v10h10V11l-3-4V3M7 14c3 2 6-2 10 0', bull: 'M3 5c0 5 3 6 5 6l1 6 3 3 3-3 1-6c2 0 5-1 5-6M10 13h.01M14 13h.01', rodeo: 'M4 20c0-7 3-11 8-11s6-6 2-6-2 7 2 7 5 5 5 10', launch: 'M12 3c4 4 4 9 3 13H9C8 12 8 7 12 3zM9 13l-4 5 4-1M15 13l4 5-4-1M12 19v2', ship: 'M2 14c3-4 17-4 20 0-3 4-17 4-20 0zM7 11c1-6 9-6 10 0', heart: 'M12 20C5 15 3 11 4 7.5 5 4 10 4 12 8c2-4 7-4 8-.5 1 3.5-1 7.5-8 12.5z', bolt: 'M14 2 5 13h6l-1 9 9-12h-6z', clock: 'M12 3a9 9 0 100 18 9 9 0 000-18M12 7v5l4 2', cow: 'M4 6c1 3 3 3 4 3M20 6c-1 3-3 3-4 3M8 9h8l1 5-2 5H9l-2-5zM10 16h.01M14 16h.01', cup: 'M4 8h12v7a5 5 0 01-5 5H9a5 5 0 01-5-5zM16 10h3a2 2 0 010 5h-3M8 2v3M12 2v3',
};
export const BRAND = Object.fromEntries(Object.entries(B).map(([k, d]) => [k, brand(d)]));
// Name, brand and tune of each land.
export const LANDS = [['Last Chance Ranch', 'ranch', 'ranch'], ['The Cattle Chute', 'chute', 'trot'], ['Dish Dance', 'dish', 'waltz'], ['Asteroid Pinball', 'star', 'arcade'], ['Ringside', 'ring', 'rings'], ['The Cheese Moon', 'cheese', 'cheese'], ['One Small Step', 'moon', 'low'], ['Beam Me Up', 'beam', 'low'], ['Spin Cycle', 'spin', 'waltz'], ['High Noon', 'noon', 'noon'], ['Event Horizon', 'hole', 'hole'], ['Comet Express', 'comet', 'comet'], ['The Milky Way', 'milk', 'river'], ['The Bull', 'bull', 'stars'], ['Rodeo', 'rodeo', 'rodeo'], ['Lift-Off', 'launch', 'river'], ['The Mothership', 'ship', 'ship']];

export const SEALS = [
  { id: 'steady', mark: BRAND.star, name: 'No falls', won: (g) => g.falls === 0 }, { id: 'quick', mark: BRAND.noon, name: 'Quickest draw', won: (g) => g.zapped === 0 },
  { id: 'jackpot', mark: BRAND.ring, name: 'Jackpot', won: (g) => g.jackpot }, { id: 'swept', mark: BRAND.beam, name: 'Clean sweep', won: (g) => g.swept }, { id: 'posse', mark: BRAND.bolt, name: 'All 6 outlaws', won: (g) => g.shot.every(Boolean) },
  { id: 'orbit', mark: BRAND.hole, name: `${LAPS} times round`, won: (g) => g.lapped }, { id: 'dunk', mark: BRAND.cup, name: `${DUNKS} biscuits`, won: (g) => g.dunked >= DUNKS }, { id: 'bull', mark: BRAND.bull, name: 'All 9 stars', won: (g) => g.nodes.every(Boolean) },
  { id: 'herd', mark: BRAND.cow, name: '140 cows', won: (g) => g.count >= 140 }, { id: 'prize', mark: BRAND.heart, name: 'All prize cows', won: (g) => g.gold === g.level.peaches.filter((p) => p.gold).length },
  { id: 'fast', mark: BRAND.clock, name: 'Under 5 min', won: (g) => g.elapsed < 300 }, { id: 'moons', mark: BRAND.moon, name: 'All 8 moons', won: (g) => g.moons.every(Boolean) },
];
export const RANKS = [[24000, 'Trail Boss', 'The herd salutes you. It takes them a while; they have hooves.'], [17000, 'Cowhand, First Class', 'They would follow you into a black hole. They did.'], [10000, 'Star Wrangler', 'Tidy work, partner. Some of the prize cows are still at large.'], [-1, 'Greenhorn', 'You are green all over, but that is not what we mean.']];

export const TEXT = {
  title: 'Milky <br>Way', many: 'Cows', golds: 'Prize cows', gold: 'Prize cow!', win: 'Herd delivered!', drill: 'Now ride it all the way from the ranch.', paused: 'The cows have started a card game.', fall: 'Lost in space!',
  blurb: 'Somebody left the gate open, and now the herd is all over the galaxy. Roll Zib the cowhand through pinball asteroids, a black hole and a river of milk, and round up every cow on the way to the mothership. Every flag you reach adds time to the clock.',
  symbol: '<path d="M3.5 4.5C4 8 6 8.5 7.5 8.5M20.5 4.5C20 8 18 8.5 16.5 8.5" fill="none" stroke="#ffd18a" stroke-width="2.6" stroke-linecap="round"/><path d="M7 7h10l1.5 6-2.5 7H8l-2.5-7z" fill="#fff6e6"/><path d="M13.5 7H17l1.3 5.2c-3 1.4-5.3-1.8-4.8-5.2z" fill="#3a2150"/><ellipse cx="12" cy="17.5" rx="5" ry="3.6" fill="#ff9aaa"/><circle cx="9.2" cy="12.2" r="1.3" fill="#1e0f33"/><circle cx="14.8" cy="12.2" r="1.3" fill="#fff"/><circle cx="10.2" cy="17.5" r=".9" fill="#c94a78"/><circle cx="13.8" cy="17.5" r=".9" fill="#c94a78"/><path d="M6 9.5 2.5 11 5.5 12.5zM18 9.5l3.5 1.5-3 1.5z" fill="#fff6e6"/>',
};
