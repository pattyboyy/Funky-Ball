// Everything the knitted Arctic says, and the cross-stitch badges it says it with. No drawing here, so the tests can read it too.
import { FAR, HURRY } from './rules.js';

export const TIN = 150; // buttons for the button tin

// Badges, counted out in stitches on nine holes by nine, like the corner of a sampler.
const stitch = (...rows) => { let d = ''; rows.forEach((r, y) => [...r].forEach((c, x) => { if (c === '#') d += `M${(1.35 + x * 2.4).toFixed(2)} ${(1.35 + y * 2.4).toFixed(2)}h2.05v2.05h-2.05z`; })); return `<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width=".5" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`; };
export const BADGE = {
  igloo: stitch('.........', '...###...', '.##.#.##.', '.#..#..#.', '#########', '#..#.#..#', '####.####', '#.##.##.#', '#########'),
  scarf: stitch('.#######.', '#########', '.#######.', '...###...', '...###...', '...#.#...', '...###...', '...#.#...', '..#.#.#..'),
  zip: stitch('##.....##', '.##...##.', '##.....##', '.##...##.', '..#####..', '...###...', '...#.#...', '...#.#...', '...###...'),
  pin: stitch('......##.', '.....####', '.....####', '....#.##.', '...#.....', '..#......', '.#.......', '#........', '.........'),
  needle: stitch('.......##', '......#.#', '.....#.##', '....####.', '...###...', '..###....', '.##......', '##.......', '#........'),
  bow: stitch('.........', '##.....##', '#.#...#.#', '#..###..#', '#.#####.#', '##.###.##', '..#...#..', '.#.....#.', '#.......#'),
  puffin: stitch('...###...', '..#####..', '..#.#.##.', '..#####.#', '..##...##', '.##...##.', '.##...##.', '..#####..', '..##.##..'),
  button: stitch('..#####..', '.#######.', '###.#.###', '#########', '#########', '#########', '###.#.###', '.#######.', '..#####..'),
  bear: stitch('##.....##', '#########', '.#######.', '##.###.##', '#########', '###...###', '##.###.##', '.##...##.', '..#####..'),
  line: stitch('#########', '.#.....#.', '.#######.', '#########', '#.#####.#', '..#####..', '..#####..', '..#####..', '..#####..'),
  skate: stitch('..####...', '..####...', '..####...', '..#######', '..#######', '...#...#.', '#########', '.........', '.........'),
  loop: stitch('..#####..', '.##...##.', '.#.....#.', '.#.....#.', '.##...##.', '..##.##..', '...###...', '.###.###.', '##.....##'),
  scissors: stitch('#.......#', '##.....##', '.##...##.', '..##.##..', '...###...', '..##.##..', '###...###', '#.#...#.#', '###...###'),
  tape: stitch('.........', '#####....', '#...#....', '#.#.#....', '#...#....', '#########', '...#.#.##', '#########', '.........'),
  reel: stitch('#########', '.#######.', '..#...#..', '..#####..', '..#...#..', '..#####..', '..#...#..', '.#######.', '#########'),
  ski: stitch('.....##..', '.....##..', '...###...', '..####...', '#...##..#', '.##..#.#.', '...##.#..', '.....##..', '.......##'),
  heart: stitch('.........', '.##...##.', '####.####', '#########', '#########', '.#######.', '..#####..', '...###...', '....#....'),
  fox: stitch('#.......#', '##.....##', '###...###', '#########', '#.#####.#', '#########', '.##.#.##.', '..#####..', '....#....'),
  thimble: stitch('...###...', '..#####..', '..#.#.#..', '.##.#.##.', '.#.#.#.#.', '.#######.', '.#.#.#.#.', '#########', '#########'),
  clock: stitch('..#####..', '.#..#..#.', '#...#...#', '#...#...#', '#...###.#', '#.......#', '#.......#', '.#.....#.', '..#####..'),
};
// Name, badge and tune of each land.
export const LANDS = [['Cast On', 'igloo', 'hearth'], ['Hanging by a Thread', 'scarf', 'skip'], ['Zip Along', 'zip', 'zip'], ['Pincushion Hill', 'pin', 'bounce'], ['A Stitch in Time', 'needle', 'machine'], ['The Granny Knot', 'bow', 'bow'], ['Ten-Puffin Bowling', 'puffin', 'bowl'], ['Button Up', 'button', 'waltz'], ['Let Sleeping Bears Lie', 'bear', 'lull'], ['Hung Out to Dry', 'line', 'breeze'], ["The Skaters' Waltz", 'skate', 'skate'], ['Loop Stitch', 'loop', 'whirl'], ['Cutting Corners', 'scissors', 'snip'], ['Inch by Inch', 'tape', 'march'], ['Round the Reel', 'reel', 'reel'], ['Ski Jumper', 'ski', 'soar'], ['The Last Button', 'heart', 'home']];

export const SEALS = [
  { id: 'steady', mark: BADGE.heart, name: 'No falls', won: (g) => g.falls === 0 }, { id: 'unpricked', mark: BADGE.needle, name: 'Not one prick', won: (g) => g.pricked === 0 },
  { id: 'pins', mark: BADGE.pin, name: 'All 12 pins', won: (g) => g.pins.every(Boolean) }, { id: 'strike', mark: BADGE.puffin, name: 'Strike!', won: (g) => g.strike }, { id: 'boop', mark: BADGE.bear, name: 'Booped the bear', won: (g) => g.booped },
  { id: 'fox', mark: BADGE.fox, name: 'Caught the fox', won: (g) => g.caught }, { id: 'hoops', mark: BADGE.loop, name: `3 loops in ${HURRY} s`, won: (g) => g.hooped }, { id: 'leap', mark: BADGE.ski, name: `${FAR} m ski jump`, won: (g) => g.leap >= FAR },
  { id: 'tin', mark: BADGE.button, name: `${TIN} buttons`, won: (g) => g.count >= TIN }, { id: 'thimbles', mark: BADGE.thimble, name: 'All thimbles', won: (g) => g.gold === g.level.peaches.filter((p) => p.gold).length },
  { id: 'fast', mark: BADGE.clock, name: 'Under 5½ min', won: (g) => g.elapsed < 330 }, { id: 'waltz', mark: BADGE.skate, name: 'A clean waltz', won: (g) => g.poised },
];
export const RANKS = [[23000, 'Master Knitter', 'Not a stitch out of place, and warm right down to the flippers.'], [16500, 'Smooth Operator', 'You could thread a needle at forty miles an hour. You nearly did.'], [10000, 'Keen Crafter', 'Lovely tension. A few loose ends, but then so is the scarf.'], [-1, 'Bit of a Tangle', 'Everybody starts with a knot.']];

export const TEXT = {
  title: 'Loose <br>Thread', many: 'Buttons', golds: 'Thimbles', gold: 'Golden thimble!', win: 'All buttoned up!', drill: 'Now roll it all the way from the igloo.', paused: 'The puffins have put the kettle on.', fall: 'Dropped a stitch!',
  blurb: 'Purl the penguin has caught his scarf on something, and it is coming undone behind him, row by row. Roll with him across an Arctic made of wool, felt and thread, past needles, scissors and one very sleepy bear, to the cardigan that is missing its last button. Every flag you reach adds time to the clock.',
  symbol: '<circle cx="12" cy="12" r="9.6" fill="#e8455f"/><circle cx="12" cy="12" r="7" fill="none" stroke="#b62845" stroke-width="1.3"/><path d="M4.6 8.2A8.4 8.4 0 0 1 12 3.6" fill="none" stroke="#ff9aa6" stroke-width="1.6" stroke-linecap="round"/><path d="M9.4 9.4l5.2 5.2M14.6 9.4l-5.2 5.2" stroke="#fff6e4" stroke-width="1.5" stroke-linecap="round"/><g fill="#7d1730"><circle cx="9.4" cy="9.4" r="1.35"/><circle cx="14.6" cy="9.4" r="1.35"/><circle cx="9.4" cy="14.6" r="1.35"/><circle cx="14.6" cy="14.6" r="1.35"/></g>',
};
