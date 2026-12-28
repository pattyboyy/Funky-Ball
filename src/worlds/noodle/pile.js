// What holds the course up: towers of crockery, tins and cookery books, from the kitchen floor to the underside of whatever is lying on them. They are put only where nothing
// else is in the way on the way up. Pure numbers, so it can be tried out without drawing anything.
export const FLOOR = -112, KINDS = { tin: 3.5, bowls: 3.3, jar: 4.2, books: 3.1, box: 4.6, cup: 4, milk: 5.4, cooker: 3.7, pot: 3.4, sack: 2.7 };
const NAMES = Object.keys(KINDS), flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);

export function towers(level, basin) {
  const L = level.line, near = {}, cell = (x, z) => `${Math.floor(x / 14)},${Math.floor(z / 14)}`, list = []; L.forEach((q) => (near[cell(q.p[0], q.p[2])] ??= []).push(q)); let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const lands = Object.values(level.zones), zone = (s) => lands.find((z) => s >= z.a && s <= z.b)?.id, sound = { door: 1, wok: 1, steam: 1, grill: 1, sticks: 1, tray: 1, susan: 1, sink: 1, stir: 1, soup: 1 };
  const clear = (p, top, s, room = 7) => { if (basin && flat(p, basin.c) < basin.r + 4 && top > basin.c[1] - 40) return false; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const q of near[cell(p[0] + i * 14, p[2] + j * 14)] ?? []) if (Math.abs(q.s - s) > 9 && q.p[1] < top + 1 && flat(q.p, p) < room) return false; return true; };
  const try_ = (p, thick, s, gap) => { const top = p[1] - thick; if (list.some((o) => flat(o.p, p) < gap) || !clear(p, top, s)) return; list.push({ p: [p[0], top, p[2]], s }); };
  for (const c of level.checkpoints) { const i = L.findIndex((q) => q.s >= c.s); if (i > 0) try_(L[i].p, zone(c.s) === 'soup' ? 0.9 : 1.7, c.s, 7); } // under every flag, if there is room
  for (const q of L) if (!q.open && !sound[zone(q.s)] && Math.round(q.s) % 3 === 0) try_(q.p, 1.45, q.s, 13);
  // and a whole city of others that hold up nothing at all, wherever there is room to stand
  const held = list.length; for (let i = 0; i < 900 && list.length < held + 24; i++) { const p = [-178 + 256 * rnd(), 0, -158 + 246 * rnd()], top = -84 + 78 * rnd() ** 0.8; if ((p[0] < -88 && p[2] < 0) || list.some((o) => flat(o.p, p) < 17) || !clear(p, top + 9, -99, 11)) continue; list.push({ p: [p[0], top, p[2]], s: -1 }); }
  // fill each from the top down, so that it always ends exactly under the road
  const out = Object.fromEntries(NAMES.map((n) => [n, []])); for (const T of list) { let y = T.p[1], n = 0, last = ''; while (y > FLOOR) { let k = NAMES[Math.floor(rnd() * NAMES.length)]; if (k === last || (n === 0 && ['milk', 'cooker', 'sack'].includes(k))) k = 'tin'; const s = 0.9 + 0.35 * rnd(), wob = n ? 0.35 : 0; last = k; y -= KINDS[k] * s; out[k].push({ p: [T.p[0] + (rnd() - 0.5) * wob, y, T.p[2] + (rnd() - 0.5) * wob], s, a: rnd() * 6.283, i: Math.floor(rnd() * 97) }); n++; } }
  return { list, out };
}
