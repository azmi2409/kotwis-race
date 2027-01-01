// Pintu Masuk Utama / Finish Arch: two stone-clad piers, a steel box girder with a big plain sign panel and a recessed
// light strip, and a steel truss on top. 24.8 m wide, 18 m clear span, about 9 m high, 4.6 m deep. The road passes along -Z.
// `node art/archway.mjs` from the game folder writes assets/archway.glb.
import { Model, mix, clamp, ease, noise, billows, blend, hex } from '../engine/art/sculpt.mjs';
import { slab, bar, ashlar, concrete, steel, within, line } from './blocks.mjs';
const { abs, floor, max } = Math;

const m = new Model('archway'), skin = m.skin('archway_stone_and_steel', 1024);
const truss = m.stuff('archway_truss_steel', { color: 0xc9ccd0, rough: 0.4, metal: 0.85 });
const CLEAR = 9, OUT = 12.6, SH = 7.2, PLINTH = 1.0;

// granite plinth and stone shaft of each pier
const graniteLook = (p, n) => { const l = ashlar(p, n, { base: 0x58595c, dark: 0x2a2b2d, course: 0.45, wide: 1.3, tint: 0.2 }); return { ...l, r: 0.55 + 0.2 * noise(p[0] * 50, p[1] * 50, p[2] * 50), m: 0.05 }; };
const shaftLook = (p, n) => {
  const ax = abs(p[0]) - (CLEAR + OUT) / 2, l = ashlar(p, n, { base: 0xc2b8a2, dark: 0x7a7060, course: 0.42, wide: 0.95 });
  if (abs(n[2]) > 0.5) {
    // a tall recessed panel with a steel trim on the front and back of the pier
    const inside = within(ax, -0.85, 0.85, 0.012) * within(p[1], 1.7, 7.3, 0.012), edge = max(line(abs(ax) - 0.85, 0.02) * within(p[1], 1.7, 7.3, 0.02), line(p[1] - 1.7, 0.02) * within(ax, -0.85, 0.85, 0.02));
    if (edge > 0.3) return { ...steel(p, n, { base: 0x9fa3a8 }), h: 0.025, o: 1 };
    if (inside > 0.5) { const k = ashlar(p, n, { base: 0x8f8572, dark: 0x5e564a, course: 0.7, wide: 1.6 }); return { ...k, h: k.h - 0.045, o: 0.65 }; }
  }
  if (abs(n[0]) > 0.5 && abs(p[0]) < CLEAR + 0.05 && within(p[2], -0.06, 0.06, 0.01) * within(p[1], 1.4, 6.2, 0.02) > 0.5) return { c: hex(0xfff0cc).map((v) => v * 1.0), r: 0.3, m: 0, h: -0.02, g: 2.2 };
  return l;
};
const capLook = (p, n) => { const l = ashlar(p, n, { base: 0xd2c9b6, dark: 0x837a69, course: 0.35, wide: 1.4 }); return l; };
const crownLook = (p, n) => { const l = ashlar(p, n, { base: 0xd4cbb8, dark: 0x837a69, course: 0.3, wide: 1.2 }); const band = line(p[1] - (PLINTH + SH + 0.62), 0.03); return { ...l, c: blend(l.c, hex(0x6e675a), band * 0.6), h: l.h - band * 0.012 }; };
const lantern = (p, n) => {
  // the attic: a steel frame round a glowing frosted panel on each side
  const hp = abs(n[0]) > 0.5 ? p[2] : abs(p[0]) - (CLEAR + OUT) / 2, y = p[1] - (PLINTH + SH + 0.5), half = abs(n[0]) > 0.5 ? 1.6 : 1.4;
  const inside = within(abs(hp), 0, half - 0.25, 0.01) * within(y, 0.22, 0.78, 0.01);
  if (inside > 0.5) { const mull = line(((hp + 50) % 0.55) - 0.275, 0.04); return mull > 0.3 ? { ...steel(p, n, { base: 0x3a3d42 }), h: 0.004 } : { c: hex(0xfff2d8), r: 0.35, m: 0, h: -0.02, g: 0.95 }; }
  return { ...steel(p, n, { base: 0x50555c, rough: 0.5 }), o: 0.9 };
};
for (const s of [-1, 1]) {
  const cx = s * (CLEAR + OUT) / 2, w = OUT - CLEAR;
  slab(skin, [cx, PLINTH / 2, 0], [w + 0.6, PLINTH, 4.8], graniteLook, { dens: 22, looks: { ny: (p) => ({ c: [0.2, 0.2, 0.2], r: 1, m: 0 }) } });
  slab(skin, [cx, PLINTH + SH / 2, 0], [w, SH, 4.2], shaftLook, { dens: 26, skip: ['ny', 'py'] });
  slab(skin, [cx, PLINTH + SH + 0.25, 0], [w + 0.5, 0.5, 4.7], capLook, { dens: 22 });
  slab(skin, [cx, PLINTH + SH + 0.5 + 0.5, 0], [w - 0.4, 1.0, 3.4], lantern, { dens: 30, skip: ['ny'] });
  slab(skin, [cx, PLINTH + SH + 1.5 + 0.11, 0], [w, 0.22, 4.0], capLook, { dens: 20 });
}
// the girder between the piers: a plain sign panel on both faces, a light strip recess under it
const girder = { y0: 5.9, y1: 7.7, z: 1.25 };
const girderFace = (p, n) => {
  const x = p[0], y = p[1], inPanel = within(x, -8.3, 8.3, 0.01) * within(y, 6.2, 7.5, 0.01);
  const frame = max(line(abs(x) - 8.3, 0.035) * within(y, 6.17, 7.53, 0.03), line(y - 6.17, 0.035) * within(x, -8.33, 8.33, 0.03), line(y - 7.53, 0.035) * within(x, -8.33, 8.33, 0.03));
  if (frame > 0.4) return { ...steel(p, n, { base: 0x7f858c }), h: 0.02 };
  if (inPanel > 0.5) {
    const f = noise(p[0] * 150, p[1] * 150, p[2] * 150), seam = max(line((x + 8.3) % 2.075, 0.01), 0) * 0.6;
    return { c: blend(hex(0xdedad0), hex(0x4f4d48), seam).map((v) => v * (0.94 + 0.08 * f)), r: 0.55, m: 0.15, h: -0.012 - seam * 0.004, o: 1 };
  }
  const c = concrete(p, n, { base: 0x8f9398, dirt: 0.2 });
  const band = line(y - 6.02, 0.03) * 0.5; return { ...c, c: blend(c.c, hex(0x2a2c2f), band), h: c.h - band * 0.01 };
};
const soffit = (p, n) => {
  const x = p[0], strip = within(x, -8.5, 8.5, 0.02) * within(p[2], -0.35, 0.35, 0.02);
  const rim = max(line(abs(p[2]) - 0.42, 0.025) * within(x, -8.6, 8.6, 0.02), line(abs(x) - 8.55, 0.025) * within(p[2], -0.42, 0.42, 0.02));
  if (strip > 0.5) { const ripple = 0.85 + 0.15 * noise(x * 3, 0, 0); return { c: hex(0xfff3d6).map((v) => v * ripple), r: 0.3, m: 0, h: -0.05, g: 2.4 }; }
  if (rim > 0.4) return { ...steel(p, n, { base: 0xb6bac0 }), h: 0.01 };
  const rib = line(((x + 100) % 1.5) - 0.75, 0.03);
  return { ...steel(p, n, { base: 0x3e4247, rough: 0.55 }), h: -rib * 0.02, o: 1 - rib * 0.4 };
};
slab(skin, [0, (girder.y0 + girder.y1) / 2, 0], [CLEAR * 2, girder.y1 - girder.y0, girder.z * 2], (p, n) => steel(p, n), { dens: 22, skip: ['px', 'nx'], looks: { pz: girderFace, nz: girderFace, ny: soffit } });

// the truss on top: two planes of chords and diagonals, with cross ties
const zs = [-1.0, 1.0], yb = 7.75, yt = 8.75, xs = CLEAR, bays = 18;
const put = (a, b, w, d = w) => truss.sheet(bar(a, b, w, d, 5), 14, 1, (p) => [0.78, 0.8, 0.82]);
for (const z of zs) {
  put([-xs, yb, z], [xs, yb, z], 0.09); put([-xs, yt, z], [xs, yt, z], 0.09);
  for (let i = 0; i <= bays; i++) {
    const x0 = mix(-xs, xs, i / bays), x1 = mix(-xs, xs, (i + 1) / bays);
    put([x0, yb, z], [x0, yt, z], 0.055);
    if (i < bays) put(i & 1 ? [x0, yt, z] : [x0, yb, z], i & 1 ? [x1, yb, z] : [x1, yt, z], 0.045);
  }
}
for (let i = 0; i <= bays; i += 2) { const x = mix(-xs, xs, i / bays); put([x, yb, zs[0]], [x, yb, zs[1]], 0.04); put([x, yt, zs[0]], [x, yt, zs[1]], 0.04); }
m.save(process.cwd(), { far: 0.6, dark: 0.6, ground: 0 });
