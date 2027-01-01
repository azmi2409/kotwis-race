// A boulevard royal palm in a round concrete planter: ringed grey trunk with a slight lean, a smooth green crown shaft, a full
// crown of arching fronds made of single leaflets, and dark soil with mulch in the planter. About 9 m high, 2.5 m planter.
// Origin at the bottom centre of the planter. `node art/palm.mjs` writes assets/palm.glb; `node art/palm.mjs median` also
// writes assets/median_planter.glb (an 8 m long median bed with clipped shrubs and an open middle for a palm.glb
// without its planter: the game puts palm.glb there, or plants the palm function's trunk itself).
import { Model, loft, lathe, dice, mix, clamp, ease, noise, billows, blend, hex, tau, unit, cross, sub, add, mul } from '../engine/art/sculpt.mjs';
import { concrete, slab, line } from './blocks.mjs';
const { sin, cos, abs, floor, max, min, PI, hypot } = Math;

const soil = (p) => {
  const f = noise(p[0] * 40, p[2] * 40, 1), g = noise(p[0] * 160, p[2] * 160, 3), chip = ease(0.6, 0.7, noise(p[0] * 18 + 4, p[2] * 18, 7));
  return { c: blend(hex(0x2e2218).map((v) => v * (0.75 + 0.5 * f)), hex(0x8a6a44), chip * 0.6), r: 0.95, m: 0, h: f * 0.02 + g * 0.004 + chip * 0.006 };
};
const planterLook = (p, n) => {
  const l = concrete(p, n, { base: 0xbfbab0, dirt: 0.7, grain: 0.6 });
  const band = line(p[1] - 0.12, 0.012) + line(p[1] - 0.5, 0.01), moss = ease(0.2, 0.0, p[1]) * ease(0.4, 0.7, billows(p[0] * 4, p[1] * 4, p[2] * 4, 3));
  return { ...l, c: blend(blend(l.c, hex(0x5b574e), band * 0.6), hex(0x4a4a2c), moss * 0.6), h: l.h - band * 0.006 };
};

export function palm(m, skin, at = [0, 0, 0], seed = 7, { planter = true, height = 6.9 } = {}) {
  const rnd = dice(seed), [ox, oy, oz] = at, top = oy + height;
  const frondStuff = m.stuff('palm_frond_leaf', { color: 0xffffff, rough: 0.6 });
  const stalkStuff = m.stuff('palm_frond_stalk', { color: 0xffffff, rough: 0.7 });
  if (planter) {
    const pot = lathe([[0.0, 0.0], [1.25, 0.0], [1.27, 0.05], [1.27, 0.5], [1.32, 0.52], [1.32, 0.6], [1.12, 0.6], [1.1, 0.5], [0.0, 0.5]]);
    const shifted = (u, v) => add(pot(u, v), at); shifted.middle = () => [ox, oy + 0.25, oz];
    skin.sheet(shifted, [36, 10], [480, 64], (u, v, p, n) => (n[1] > 0.6 && p[1] < oy + 0.55 && hypot(p[0] - ox, p[2] - oz) < 1.1 ? soil(p) : planterLook(p, n)));
  }
  // trunk: rows of x, y, z, half sizes; a soft lean to +x, a flared foot
  const lean = (y) => 0.35 * ((y - oy) / height) ** 2, rows = [];
  for (let i = 0; i <= 10; i++) { const y = mix(oy + 0.35, top, i / 10), r = mix(0.21, 0.17, i / 10) + 0.09 * ease(0.25, 0, (i / 10)) ; rows.push([ox + lean(y), y, oz, r, r, r]); }
  const trunk = loft(rows, { square: 2 });
  skin.sheet(trunk, [16, 40], [128, 820], (u, v, p, n) => {
    const y = p[1], ring = 0.5 + 0.5 * cos(((y + 0.03 * noise(u * 20, y * 3, 1)) / 0.11) * tau), crackle = noise(u * 60, y * 9, 2), big = billows(u * 6, y * 0.8, 3, 3);
    const low = ease(oy + 1.8, oy + 0.4, y);
    let c = blend(hex(0x8e8679), hex(0x6a5f52), ease(0.75, 0.98, ring) * 0.8 + crackle * 0.15);
    c = blend(c, hex(0xa59e92), big * 0.35); c = blend(c, hex(0x5a5448), low * 0.35);
    return { c, r: 0.88, m: 0, h: -ease(0.8, 1, ring) * 0.006 + crackle * 0.0015 + big * 0.003, o: 1 - 0.3 * ease(0.85, 1, ring) };
  });
  // crown shaft: smooth, green, a little wider than the trunk top
  const cx = ox + lean(top);
  const shaft = loft([[cx, top - 0.1, oz, 0.17, 0.17, 0.17], [cx, top + 0.2, oz, 0.205, 0.205, 0.205], [cx, top + 0.6, oz, 0.19, 0.19, 0.19], [cx, top + 0.85, oz, 0.13, 0.13, 0.13], [cx, top + 0.95, oz, 0.03, 0.03, 0.03]]);
  skin.sheet(shaft, [16, 10], [128, 96], (u, v, p) => { const f = noise(u * 30, p[1] * 30, 4); return { c: blend(hex(0x5f7434), hex(0x7f8f48), f * 0.5 + 0.3 * ease(top + 0.6, top, p[1])), r: 0.55, m: 0, h: f * 0.001 }; });
  // fronds
  const C = [cx, top + 0.8, oz], N = 26;
  for (let i = 0; i < N; i++) {
    const az = i * 2.39996 + rnd() * 0.3, tier = i / N, el = mix(1.15, 0.05, tier) + (rnd() - 0.5) * 0.2, L = mix(3.1, 3.9, rnd()) * (tier < 0.12 ? 0.7 : 1);
    const dirH = [cos(az), 0, sin(az)], side = [-sin(az), 0, cos(az)], droop = mix(0.1, 0.19, tier) + rnd() * 0.03;
    const along = (s) => { const h = s * cos(el), y = s * sin(el) - droop * s * s; return [C[0] + dirH[0] * h, C[1] + y, C[2] + dirH[2] * h]; };
    const tangent = (s) => unit(sub(along(s + 0.01), along(s - 0.01)));
    // the stalk
    const st = []; for (let k = 0; k <= 6; k++) { const s = (k / 6) * L, r = mix(0.035, 0.008, k / 6); st.push([...along(s), r, r * 0.8, r * 0.8]); }
    stalkStuff.sheet(loft(st), 6, 6, (p, u, v) => blend(hex(0x7a8a3c), hex(0x9aa25a), v));
    // leaflets: pairs along the stalk, longest in the middle, folded up into a V, tips hanging
    const pairs = 27, green = blend(hex(0x3f6a1e), hex(0x587f2a), rnd()), dry = tier > 0.9 ? 0.5 : 0;
    for (let k = 0; k < pairs; k++) {
      const f = (k + 0.5) / pairs, s = mix(0.35, 0.98, f) * L, base = along(s), t = tangent(s), up = unit(cross(t, side));
      const len = (0.35 + 0.75 * sin(PI * mix(0.15, 1, f))) * (1 - 0.35 * f * f), w = 0.028 + 0.02 * sin(PI * f);
      for (const sd of [-1, 1]) {
        const out = unit(add(add(mul(side, sd * 0.86), mul(t, 0.45)), mul(up, 0.3)));
        const tip = add(add(base, mul(out, len)), [0, -len * (0.25 + 0.35 * f), 0]), mid = add(add(base, mul(out, len * 0.45)), [0, -len * 0.04, 0]);
        const wv = unit(cross(out, up)), a = add(mid, mul(wv, w)), b = add(mid, mul(wv, -w));
        const shade = 0.82 + 0.3 * rnd(), c0 = blend(green, hex(0x8a8a40), dry).map((q) => q * shade * 0.75), c1 = blend(green, hex(0xa09a50), 0.25 + dry).map((q) => q * shade);
        // both sides: a leaflet is a thin blade seen from above and below, folded along its middle (base to tip)
        frondStuff.tri(base, a, tip, c0, c1, c1); frondStuff.tri(base, tip, b, c0, c1, c1);
        frondStuff.tri(base, tip, a, c0, c1, c1); frondStuff.tri(base, b, tip, c0, c1, c1);
      }
    }
  }
}

const which = process.argv[2];
{
  const m = new Model('palm'), skin = m.skin('palm_trunk_and_planter', 512, 1024);
  palm(m, skin);
  m.save(process.cwd(), { far: 0.9, dark: 0.55, ground: 0 });
}
if (which === 'median') {
  // a median bed: a kerbed concrete box with soil and clipped shrubs, 8 m long along z, 1.6 m wide, origin bottom centre
  const m = new Model('median_planter'), skin = m.skin('median_kerb_soil_and_shrub', 1024);
  const kerb = (p, n) => { const l = concrete(p, n, { base: 0xc9c5bb, grain: 0.6 }); const stripe = (floor((p[2] + 100) / 1.0) & 1) && n[1] < 0.5 ? 1 : 0; return { ...l, c: blend(l.c, hex(0x1d1d1f), stripe * 0.85) }; };
  for (const s of [-1, 1]) slab(skin, [s * 0.72, 0.2, 0], [0.16, 0.4, 8], kerb, { dens: 24, skip: ['ny'] });
  for (const s of [-1, 1]) slab(skin, [0, 0.2, s * 3.92], [1.28, 0.4, 0.16], kerb, { dens: 24, skip: ['ny'] });
  slab(skin, [0, 0.17, 0], [1.28, 0.34, 7.68], soil, { dens: 28, skip: ['px', 'nx', 'pz', 'nz'], denses: { ny: 2 } });
  const rnd = dice(3);
  const leaf = (p, n) => {
    const f = noise(p[0] * 30, p[1] * 30, p[2] * 30), g = noise(p[0] * 90, p[1] * 90, p[2] * 90), hole = ease(0.66, 0.78, g);
    return { c: blend(hex(0x2d5a1e), hex(0x6b9a3a), f * 0.7 + 0.2 * n[1]).map((v) => v * (1 - 0.55 * hole)), r: 0.7, m: 0, h: f * 0.03 + g * 0.01, o: 1 - 0.5 * hole };
  };
  for (let i = 0; i < 9; i++) {
    if (i === 4) continue;   // the middle is left open for a palm.glb planted at (0, 0.34, 0)
    const z = -3.4 + i * 0.85, r = 0.38 + rnd() * 0.08, c = [(rnd() - 0.5) * 0.15, 0.34 + r * 0.7, z];
    const bush = (u, v) => { const a = u * tau, b = mix(0.02, PI - 0.02, v), k = 1 + 0.25 * (billows(cos(a) * sin(b) * 2 + i * 3, cos(b) * 2, sin(a) * sin(b) * 2, 3) - 0.5); return [c[0] + r * k * cos(a) * sin(b), c[1] + r * 0.7 * k * cos(b), c[2] + r * k * sin(a) * sin(b)]; };
    bush.middle = () => c;
    skin.sheet(bush, [20, 12], [120, 60], (u, v, p, n) => leaf(p, n));
  }
  m.save(process.cwd(), { far: 0.9, dark: 0.55, ground: 0 });
}
