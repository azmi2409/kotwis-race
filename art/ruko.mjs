// A Kota Wisata ruko (rumah toko): a block of four shophouses, 20 m along z, 12 m deep (x), 12.3 m high, three floors.
// Ground floor: recessed glass shop fronts between concrete columns; a projecting signage band with a recessed panel and a
// light strip per shop; painted upper floors with recessed windows, a balcony with glass balustrade, AC units, a parapet.
// The front looks to +X (x = +6.6 at the sign band), origin at the bottom centre. `node art/ruko.mjs` writes assets/ruko.glb.
import { Model } from '../engine/art/sculpt.mjs';
import { slab, bar, post, concrete, paint, steel, glass, within, line, hash, ease, blend, hex, noise, billows, clamp, mix } from './blocks.mjs';
const { abs, floor, max, min } = Math;

const m = new Model('ruko'), skin = m.skin('ruko_concrete_paint_glass', 1024);
const rail = m.stuff('ruko_rail_steel', { color: 0x9aa0a6, rough: 0.35, metal: 0.9 });
const acBody = m.stuff('ruko_ac_unit_plastic', { color: 0xe4e4df, rough: 0.55 });
const acFan = m.stuff('ruko_ac_grille_dark', { color: 0x303236, rough: 0.6, metal: 0.3 });
const signGlow = m.stuff('ruko_sign_light_glow', { color: 0xfff1d8, glow: 1.6 });

const BAYS = 4, BW = 5, Z0 = -10, GF = 4.0, SB = 5.1, TOP = 11.6;
const COLS = [0xf2e2bf, 0xf0c9a4, 0xd3dde0, 0xf4e6c4];                 // cream, peach, pale grey, sand
const SIGNS = [0x1d4f8c, 0xb3201c, 0x1f7a4a, 0x2a2a2e];               // each shop's sign colour
const bayOf = (z) => clamp(floor((z - Z0) / BW), 0, BAYS - 1), inBay = (z) => z - Z0 - bayOf(z) * BW;

// ---- upper floors: painted, recessed windows, floor band, pilasters at the bay edges
const upperFront = (p, n) => {
  const z = p[2], y = p[1], b = bayOf(z), t = inBay(z), l = paint(p, n, COLS[b], 0.5);
  const pil = within(t, 0, 0.35, 0.01) + within(t, BW - 0.35, BW, 0.01);
  if (pil > 0.5) return { ...concrete(p, n, { base: 0xcfccc4 }), h: 0.03 };
  if (within(y, 8.05, 8.35, 0.01) > 0.5) return { ...concrete(p, n, { base: 0xbdb9b0 }), h: 0.02 };
  for (const [y0, y1] of [[5.6, 7.7], [8.9, 10.9]]) for (const c of [1.3, 3.7]) {
    const dx = abs(t - c), dy = y - y0;
    if (dx < 0.95 && dy > -0.12 && dy < y1 - y0 + 0.1) {
      if (dy < 0 && dx < 1.05) return { ...concrete(p, n, { base: 0xd7d4cc }), h: 0.025 };         // sill
      const frame = max(line(dx - 0.9, 0.04), line(dy - 0.02, 0.04), line(dy - (y1 - y0) + 0.02, 0.04), line(dx, 0.025) * 1, line(dy - (y1 - y0) * 0.7, 0.025));
      if (frame > 0.4) return { c: hex(0x2b2d30), r: 0.4, m: 0.6, h: -0.06, o: 0.8 };
      const g = glass(p, n), curtain = hash(b, floor(c), floor(y0)) > 0.45 ? ease(0.55, 0.5, abs(t - c) / 0.9 - 0.2) * (dy < (y1 - y0) * 0.7 ? 1 : 0) : 0;
      return { ...g, c: blend(g.c, hex([0xd8ccb0, 0x9aa8b0, 0xc8a890][b % 3]), curtain * 0.45), h: -0.12, o: 0.7 };
    }
  }
  const stain = ease(0.55, 0.9, noise(z * 0.9, y * 0.25, 1)) * ease(TOP, TOP - 2.5, y) * 0.25;
  return { ...l, c: blend(l.c, hex(0x6b655c), stain) };
};
// ---- shop fronts: aluminium framed glass with a door in the middle, shelves and a warm light inside
const shopFront = (p, n) => {
  const z = p[2], y = p[1], b = bayOf(z), t = inBay(z);
  if (y < 0.18) return { ...concrete(p, n, { base: 0x77777a }), h: 0.01 };
  const mull = max(line(((t + 100) % 1.1) - 0.55, 0.035) * (abs(t - 2.5) > 0.9 ? 1 : 0), line(abs(t - 2.5) - 0.9, 0.04), line(y - 3.1, 0.04), line(y - 0.2, 0.04), line(y - 3.9, 0.04));
  if (mull > 0.4) return { c: hex(0xb6bbc0), r: 0.3, m: 0.9, h: 0.02 };
  const g = glass(p, n, { tint: 0x2a3b40 }), shelf = y < 3.0 && abs(t - 2.5) > 0.9 ? max(line(((y + 10) % 0.55) - 0.27, 0.03), 0) : 0;
  const goods = y < 2.6 && abs(t - 2.5) > 1 ? ease(0.35, 0.65, noise(z * 7, floor(y / 0.55) * 3.1, b)) : 0;
  const warm = y < 3.1 ? 0.18 + 0.12 * hash(b, 7) : 0.05;
  let c = blend(g.c, hex(0xd7c6a0), warm * 1.6);
  c = blend(c, hex([0xc24a3a, 0x3a72b8, 0xe0b040, 0x55a060][(b + floor(z * 2)) & 3]), goods * 0.5);
  c = blend(c, hex(0x2a2520), shelf * 0.7);
  return { c, r: 0.08, m: 0.35, h: -0.02, g: warm * 0.9 * (1 - shelf) };
};
// ---- the signage band: a recessed coloured panel per shop with pale lettering blocks and a frame
const signFront = (p, n) => {
  const z = p[2], y = p[1], b = bayOf(z), t = inBay(z);
  const inside = within(t, 0.35, BW - 0.35, 0.01) * within(y, GF + 0.2, SB - 0.2, 0.01);
  if (inside > 0.5) {
    const bg = hex(SIGNS[b]), f = noise(z * 40, y * 40, b), lx = t - 1.0, ly = y - (GF + 0.55);
    const letter = within(lx, 0, 3.0, 0.005) * within(ly, -0.02, 0.36, 0.005) * (((lx * 3.2) % 1) < 0.78 ? 1 : 0) * ease(0.25, 0.35, noise(floor(lx * 3.2), b * 5, 1));
    return { c: blend(bg, hex(0xf6f2e8), letter).map((v) => v * (0.95 + 0.08 * f)), r: 0.35, m: 0.1, h: -0.05 + letter * 0.012, g: letter * 0.6, o: 0.85 };
  }
  return { ...paint(p, n, 0xf0ece4, 0.3), h: 0.0 };
};
const sideWall = (p, n) => {
  // a large plain rendered wall, lit from far: only soft, large variation (fine noise would only flicker at this size)
  const hp = abs(n[0]) > 0.5 ? p[2] : p[0], big = billows(hp * 0.35, p[1] * 0.35, 2, 3), rain = ease(0.55, 0.8, noise(hp * 1.3, 0.2, 5)) * ease(8, TOP, p[1]) * 0.3;
  return { c: blend(hex(0xe3ddd0).map((v) => v * (0.93 + 0.1 * big)), hex(0x7d776c), rain), r: 0.85, m: 0, h: 0 };
}, plain = (p, n) => concrete(p, n, { base: 0xa8a59e, grain: 0.2 });
const roof = (p, n) => { const l = concrete(p, n, { base: 0x8d8a84, dirt: 0.5, grain: 0.3 }); const tile = max(line(((p[0] + 50) % 2) - 1, 0.02), line(((p[2] + 50) % 2) - 1, 0.02)); return { ...l, c: blend(l.c, hex(0x4a4843), tile * 0.5) }; };
const soffit = (p, n) => ({ ...concrete(p, n, { base: 0xe4e1da, grain: 0.2 }), h: 0, o: 0.85 });

// body: ground floor box (front glass at x = 5.2), upper floors (front at x = 6.0)
slab(skin, [-0.4, GF / 2, 0], [11.2, GF, 20], sideWall, { dens: 8, skip: ['py'], looks: { px: shopFront, ny: plain }, denses: { px: 40 } });
slab(skin, [0, (GF + TOP) / 2, 0], [12, TOP - GF, 20], sideWall, { dens: 8, looks: { px: upperFront, py: roof, ny: soffit }, denses: { px: 40, ny: 4, py: 5 } });
// columns between the shops
for (let i = 0; i <= BAYS; i++) {
  const z = Z0 + i * BW + (i === 0 ? 0.3 : i === BAYS ? -0.3 : 0);
  slab(skin, [5.6, GF / 2, z], [0.8, GF, 0.6], (p, n) => concrete(p, n, { base: 0xcac6bd }), { dens: 16, skip: ['py', 'ny', 'nx'] });
}
// signage band, projecting 0.6 m, with a light strip under it
slab(skin, [6.3, (GF + SB) / 2, 0], [0.6, SB - GF, 20.2], signFront, { dens: 44, looks: { ny: soffit, py: roof }, skip: ['nx'] });
signGlow.sheet(bar([6.45, GF - 0.005, Z0 + 0.4], [6.45, GF - 0.005, -Z0 - 0.4], 0.06, 0.004), 4, 1);
// balcony on the third floor: slab, glass balustrade, steel posts and hand rail
slab(skin, [6.35, 8.2, 0], [0.7, 0.2, 20], (p, n) => concrete(p, n, { base: 0xc9c5bc }), { dens: 20, skip: ['nx'] });
for (const y of [9.3, 8.95, 8.65]) rail.sheet(bar([6.62, y, Z0 + 0.05], [6.62, y, -Z0 - 0.05], y > 9 ? 0.03 : 0.012, y > 9 ? 0.02 : 0.012), 8, 1);
for (let i = 0; i <= 16; i++) { const z = mix(Z0 + 0.1, -Z0 - 0.1, i / 16); rail.sheet(bar([6.62, 8.3, z], [6.62, 9.3, z], 0.022), 6, 1); }
// AC units: on the balcony, and hung on brackets under the second-floor windows
const ac = (x, y, z, face) => {
  acBody.sheet(bar([x, y, z - 0.4], [x, y, z + 0.4], 0.14, 0.28, 10), 12, 1);
  const f = x + face * 0.145;
  acFan.sheet((u, v) => { const a = u * Math.PI * 2, r = 0.2 * v + 0.001; return [f, y + 0.02 + r * Math.cos(a), z + 0.15 + r * Math.sin(a)]; }, 12, 1, () => [1, 1, 1], () => [f - face, y, z + 0.15]);
};
for (let b = 0; b < BAYS; b++) {
  const zc = Z0 + b * BW;
  ac(6.15, 8.6, zc + 1.2 + (b & 1) * 2.4, 1);
  ac(6.18, 5.4, zc + 3.7 - (b & 1) * 2.4, 1);
  rail.sheet(bar([6.0, 5.1, zc + 3.4 - (b & 1) * 2.4], [6.33, 5.1, zc + 3.4 - (b & 1) * 2.4], 0.02), 5, 1);
  rail.sheet(bar([6.0, 5.1, zc + 4.0 - (b & 1) * 2.4], [6.33, 5.1, zc + 4.0 - (b & 1) * 2.4], 0.02), 5, 1);
}
// parapet with a coping, and a water tank on the roof
slab(skin, [5.85, TOP + 0.35, 0], [0.3, 0.7, 20], (p, n) => paint(p, n, 0xefeae0, 0.7), { dens: 16, skip: ['ny'] });
slab(skin, [5.9, TOP + 0.74, 0], [0.5, 0.08, 20.2], (p, n) => concrete(p, n, { base: 0xbab6ad }), { dens: 16 });
for (const z of [-6, 4]) {
  const tank = post([-2.5, TOP, z], [-2.5, TOP + 1.6, z], 0.7);
  rail.sheet(tank, 16, 1); acBody.sheet((u, v) => [-2.5 + 0.7 * mix(0.06, 1, v) * Math.cos(u * Math.PI * 2), TOP + 1.6, z + 0.7 * mix(0.06, 1, v) * Math.sin(u * Math.PI * 2)], 16, 1, () => [1, 1, 1], () => [-2.5, TOP, z]);
}
m.save(process.cwd(), { far: 0.8, dark: 0.6, ground: 0 });
