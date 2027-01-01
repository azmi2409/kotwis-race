// Shared pieces for buildings and street furniture (archway, ruko, mall, lamp, sign, palm planter): flat faced slabs with
// a baked picture, square steel bars, and surface looks for stone, concrete, paint, glass and steel.
// Metres, +Y up, origin at the bottom centre of each model.
import { mix, clamp, ease, noise, billows, blend, hex, tau, unit, cross, sub, add, mul } from '../engine/art/sculpt.mjs';
const { abs, floor, sin, cos, min, max, ceil, round, hypot } = Math;
export const fract = (v) => v - floor(v);
export const hash = (a, b = 0, c = 0) => fract(sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453);
/** 1 on a line, 0 beside it; `away` is the distance to the line in metres. */
export const line = (away, half = 0.006) => 1 - ease(half * 0.5, half * 1.3, abs(away));
/** 1 inside [a, b] with a soft edge. */
export const within = (v, a, b, soft = 0.01) => ease(a - soft, a, v) * ease(b + soft, b, v);

const faceDefs = (c, s) => {
  const [x, y, z] = c, [hx, hy, hz] = [s[0] / 2, s[1] / 2, s[2] / 2];
  return {
    px: { o: [x + hx, y - hy, z - hz], a: [0, 0, s[2]], b: [0, s[1], 0] }, nx: { o: [x - hx, y - hy, z - hz], a: [0, 0, s[2]], b: [0, s[1], 0] },
    py: { o: [x - hx, y + hy, z - hz], a: [s[0], 0, 0], b: [0, 0, s[2]] }, ny: { o: [x - hx, y - hy, z - hz], a: [s[0], 0, 0], b: [0, 0, s[2]] },
    pz: { o: [x - hx, y - hy, z + hz], a: [s[0], 0, 0], b: [0, s[1], 0] }, nz: { o: [x - hx, y - hy, z - hz], a: [s[0], 0, 0], b: [0, s[1], 0] },
  };
};
const len = (v) => hypot(v[0], v[1], v[2]);
/** A flat patch from origin `o` along `a` and `b`. */
export function flat(o, a, b, middle) {
  const f = (u, v) => [o[0] + a[0] * u + b[0] * v, o[1] + a[1] * u + b[1] * v, o[2] + a[2] * u + b[2] * v];
  f.middle = () => middle; return f;
}
/** A box with a baked picture on each face. `look` or `looks[face]`; faces px nx py ny pz nz; `skip` leaves some out.
 *  `px`: texels per metre. */
export function slab(skin, c, s, look, { dens = 40, skip = [], looks = {}, grid = 1.2, denses = {} } = {}) {
  const d = faceDefs(c, s);
  for (const k of Object.keys(d)) {
    if (skip.includes(k)) continue;
    let { o, a, b } = d[k]; if (len(b) > len(a)) [a, b] = [b, a];   // long side across the picture: patches pack in rows
    const la = len(a), lb = len(b);
    const D = denses[k] ?? dens, w = clamp(round(la * D), 4, 1010), h = clamp(round(lb * D), 4, 1010);
    skin.sheet(flat(o, a, b, c), [clamp(ceil(la / grid), 1, 24), clamp(ceil(lb / grid), 1, 24)], [w, h], (() => { const L = looks[k] ?? look; return (u, v, p, n) => L(p, n); })());
  }
}
/** A bar between two points with a rounded square section, half sizes `w` and `d`. */
export function bar(a, b, w, d = w, sq = 6) {
  const way = unit(sub(b, a)), ref = abs(way[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], e1 = unit(cross(way, ref)), e2 = cross(way, e1);
  const pw = (v) => (v < 0 ? -1 : 1) * abs(v) ** (2 / sq);
  const f = (u, v) => { const t = u * tau, p = [mix(a[0], b[0], v), mix(a[1], b[1], v), mix(a[2], b[2], v)]; return add(add(p, mul(e1, w * pw(cos(t)))), mul(e2, d * pw(sin(t)))); };
  f.middle = (v) => [mix(a[0], b[0], v), mix(a[1], b[1], v), mix(a[2], b[2], v)];
  return f;
}
/** A round post, vertical or slanted: radius r0 at a, r1 at b. */
export function post(a, b, r0, r1 = r0) {
  const way = unit(sub(b, a)), ref = abs(way[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], e1 = unit(cross(way, ref)), e2 = cross(way, e1);
  const f = (u, v) => { const t = u * tau, r = mix(r0, r1, v), p = [mix(a[0], b[0], v), mix(a[1], b[1], v), mix(a[2], b[2], v)]; return add(add(p, mul(e1, r * cos(t))), mul(e2, r * sin(t))); };
  f.middle = (v) => [mix(a[0], b[0], v), mix(a[1], b[1], v), mix(a[2], b[2], v)];
  return f;
}

// ---------- looks: {c colour, r rough, m metal, h relief m, o occlusion, g glow} ----------
/** Ashlar cladding: courses of cut stone with dark joints, each block a little different. `h` is the horizontal position. */
export function ashlar(p, n, { base = 0xb9b2a4, course = 0.42, wide = 0.9, dark = 0x6d665b, tint = 0.16 } = {}) {
  const hp = abs(n[0]) > 0.5 ? p[2] : p[0], ci = floor(p[1] / course), off = hash(ci, 3.3) * wide, bi = floor((hp + off) / wide), ch = hash(ci, bi, 1.7);
  const fy = p[1] / course - ci, fx = (hp + off) / wide - bi;
  const joint = max(1 - ease(0.012, 0.03, fy * course), 1 - ease(0.012, 0.03, (1 - fy) * course), 1 - ease(0.008, 0.02, fx * wide), 1 - ease(0.008, 0.02, (1 - fx) * wide));
  const fine = noise(p[0] * 90, p[1] * 90, p[2] * 90), big = billows(p[0] * 3, p[1] * 3, p[2] * 3, 3), grit = noise(p[0] * 330, p[1] * 330, p[2] * 330);
  const stain = ease(0.45, 0.75, billows(p[0] * 2 + 4, p[1] * 0.5, p[2] * 2, 3)) * 0.35 * (1 - ease(0, 7, p[1]) * 0.3);
  const top = hex(base);
  let col = blend(top, mix3(top, 0.9), (ch - 0.5) * tint * 2 + 0.5 * tint);
  col = col.map((v) => v * (0.9 + 0.2 * fine + (ch - 0.5) * tint));
  col = blend(col, hex(dark), joint * 0.85);
  col = blend(col, hex(0x4a453d), stain * ease(0.3, 0.7, fine));
  col = blend(col, [col[0] * 0.8, col[1] * 0.85, col[2] * 0.7], ease(0.55, 0.7, big) * 0.3);
  return { c: col, r: 0.8 + 0.15 * fine, m: 0, h: -joint * 0.02 + (big - 0.5) * 0.006 + (ch - 0.5) * 0.006 + grit * 0.0012, o: 1 - 0.55 * joint };
}
const mix3 = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
/** Plain concrete or render: pale, with pores, streaks below edges and fine noise. */
export function concrete(p, n, { base = 0xb5b3ac, dirt = 0.5, streak = 1, grain = 1 } = {}) {
  const fine = noise(p[0] * 120, p[1] * 120, p[2] * 120), grit = noise(p[0] * 400, p[1] * 400, p[2] * 400), big = billows(p[0] * 1.6, p[1] * 0.7, p[2] * 1.6, 4);
  const pore = ease(0.78, 0.86, noise(p[0] * 80 + 3, p[1] * 80, p[2] * 80)), run = ease(0.5, 0.85, billows(p[0] * 9 + p[2] * 9, p[1] * 0.8, 3, 3)) * streak;
  let col = hex(base).map((v) => v * (0.88 + 0.17 * grain * (fine - 0.5) + 0.085 + 0.08 * (big - 0.5)));
  col = blend(col, hex(0x5e5a52), clamp(run * dirt * 0.5 + pore * 0.35 * grain));
  return { c: col, r: 0.88 + 0.1 * fine, m: 0, h: fine * 0.0012 + grit * 0.0007 - pore * 0.0015, o: 1 - 0.3 * pore };
}
/** Painted render in one colour with light dirt. */
export function paint(p, n, col, dirt = 0.35) {
  const l = concrete(p, n, { base: 0xffffff, dirt }), k = hex(col);
  return { ...l, c: l.c.map((v, i) => v * k[i] * 1.05), r: 0.78 + 0.1 * noise(p[0] * 60, p[1] * 60, p[2] * 60) };
}
/** Brushed or painted steel with a fine grain. */
export function steel(p, n, { base = 0x8b9098, rough = 0.42, metal = 0.85 } = {}) {
  const grain = noise(p[0] * 20 + p[2] * 20, p[1] * 300, 2), f = noise(p[0] * 150, p[1] * 150, p[2] * 150), rust = ease(0.62, 0.8, billows(p[0] * 2, p[1] * 2, p[2] * 2, 3)) * 0.2;
  return { c: blend(hex(base).map((v) => v * (0.85 + 0.25 * grain)), hex(0x6b4a33), rust), r: rough + 0.2 * f + rust * 0.3, m: metal * (1 - rust), h: f * 0.0006 };
}
/** Glass with a dark tint that mirrors the sky; streaky. */
export function glass(p, n, { tint = 0x1c3038, rough = 0.05 } = {}) {
  const f = noise(p[0] * 5, p[1] * 5, p[2] * 5), streak = noise(p[0] * 30 + p[2] * 30, p[1] * 2, 1);
  return { c: blend(hex(tint), hex(0x4d6a76), f * 0.4 + streak * 0.15), r: rough + 0.06 * streak, m: 0.5, h: 0 };
}
export { mix, clamp, ease, noise, billows, blend, hex, tau, unit, cross, sub, add, mul };
