// A glass-and-steel shopping mall in the manner of the big Aeon hubs: a long panel-clad box with a ribbon window, a tall
// glass atrium in the middle, a steel entrance canopy on posts with a light strip, a plain magenta brand panel (the game
// writes on it) and roof plant. 50 m along z, 30 m deep (x), 20.6 m high at the atrium. The front looks to +X, origin at
// the bottom centre. `node art/mall.mjs` writes assets/mall.glb.
import { Model } from '../engine/art/sculpt.mjs';
import { slab, post, concrete, steel, glass, within, line, ease, blend, hex, noise, billows } from './blocks.mjs';
const { abs, floor, max } = Math;

const m = new Model('mall'), skin = m.skin('mall_panels_and_glass', 512, 1024);
const steelS = m.stuff('mall_canopy_steel', { color: 0xffffff, rough: 0.35, metal: 0.85 });
const plant = m.stuff('mall_roof_plant_grey', { color: 0xffffff, rough: 0.6, metal: 0.4 });
const magenta = m.stuff('mall_brand_panel_magenta', { color: 0xffffff, rough: 0.35, metal: 0.1 });
const canopyGlow = m.stuff('mall_canopy_light_glow', { color: 0xfff3dc, glow: 1.8 });

const H = 16, FX = 15, AZ = 9, AH = 20.6;
/** Aluminium composite cladding: large pale panels with dark seams, one ribbon window of glass across the front. */
const cladding = (p, n) => {
  const hp = abs(n[0]) > 0.5 ? p[2] : p[0], y = p[1], big = billows(hp * 0.08, y * 0.1, 1, 2);
  const sw = n[0] > 0.5 ? 0.03 : 0.07, seam = max(line(((hp + 100) % 3.0) - 1.5, sw), line(((y + 100) % 2.0) - 1.0, sw));
  if (abs(n[1]) < 0.5 && within(y, 6.2, 9.6, 0.01) > 0.5) {
    const mull = max(line(((hp + 100) % 1.5) - 0.75, sw), line(y - 7.9, sw));
    return mull > 0.4 ? { c: hex(0x3b3e43), r: 0.35, m: 0.8, h: 0.01 } : { ...glass(p, n, { tint: 0x22363f }), h: -0.03 };
  }
  if (within(y, 0, 4.8, 0.01) > 0.5 && n[0] > 0.5) {
    // shop fronts along the ground floor, behind the colonnade
    const mull = max(line(((hp + 100) % 2.5) - 1.25, 0.04), line(y - 3.6, 0.04));
    if (mull > 0.4) return { c: hex(0x8a8f95), r: 0.3, m: 0.9, h: 0.01 };
    const g = glass(p, n, { tint: 0x2b3a3f }), warm = 0.25 * ease(3.6, 3.4, y);
    return { ...g, c: blend(g.c, hex(0xd9c9a4), warm), g: warm * 0.7, h: -0.02 };
  }
  const c = blend(hex(0xe6e5e1), hex(0xcfd0cf), big).map((v) => v * (1 - 0.05 * noise(hp * 0.5, y * 0.5, 2)));
  return { c: blend(c, hex(0x5d6064), seam * 0.8), r: 0.45, m: 0.3, h: -seam * 0.01, o: 1 - 0.3 * seam };
};
/** The atrium's curtain wall: big glass panes on a steel grid, with floors and a lit interior seen through it. */
const curtain = (p, n) => {
  const hp = abs(n[0]) > 0.5 ? p[2] : p[0], y = p[1];
  const mull = max(line(((hp + 100) % 1.8) - 0.9, 0.035), line(((y + 100) % 2.5) - 1.25, 0.03)), slabLine = line(((y + 100) % 5.0) - 2.5, 0.12) * (y > 1 ? 1 : 0);
  if (mull > 0.4) return { c: hex(0x2f3236), r: 0.35, m: 0.85, h: 0.02 };
  const g = glass(p, n, { tint: 0x1d3a47, rough: 0.03 }), sky = ease(0, AH, y) * 0.35, warm = 0.18 * ease(0.35, 0.6, noise(hp * 0.3, floor(y / 5), 4));
  let c = blend(g.c, hex(0x8fb4c8), sky); c = blend(c, hex(0xe0d2b0), warm); c = blend(c, hex(0x161a1d), slabLine * 0.6);
  return { c, r: 0.05, m: 0.6, h: 0, g: warm * 0.6 };
};
const roof = (p, n) => ({ ...concrete(p, n, { base: 0x9a9892, grain: 0.2, dirt: 0.3 }) });
const under = (p, n) => ({ c: hex(0xd8d8d4), r: 0.6, m: 0.2, h: 0 });

// main box and the atrium
slab(skin, [0, H / 2, 0], [2 * FX, H, 50], cladding, { dens: 8, looks: { py: roof, ny: under }, denses: { px: 9, nx: 4, py: 2, ny: 1, pz: 6, nz: 6 } });
slab(skin, [FX + 1.0, AH / 2, 0], [2.0, AH, 2 * AZ], curtain, { dens: 9, looks: { py: (p, n) => steel(p, n, { base: 0x70757b }), ny: under }, denses: { py: 6, ny: 2 } });
// parapet lip round the atrium top
slab(skin, [FX + 1.0, AH + 0.2, 0], [2.3, 0.4, 2 * AZ + 0.3], (p, n) => steel(p, n, { base: 0x4a4e54 }), { dens: 8 });
// canopy over the entrance, two posts, a light strip under its front edge
const canopy = (y0, y1, x0, x1, z0, z1, col) => {
  const q = (a, b, c, d, nn) => steelS.quad(a, b, c, d, col, nn);
  q([x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [0, 1, 0]); q([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0]);
  q([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], [1, 0, 0]); q([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0]);
  q([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1]); q([x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [x1, y0, z0], [0, 0, -1]);
};
canopy(5.0, 5.35, FX + 2.0, FX + 6.5, -8, 8, hex(0xb9bec4));
canopyGlow.quad([FX + 6.1, 4.995, -7.6], [FX + 6.3, 4.995, -7.6], [FX + 6.3, 4.995, 7.6], [FX + 6.1, 4.995, 7.6], hex(0xffffff), [0, -1, 0]);
for (const z of [-6.5, 6.5]) steelS.sheet(post([FX + 5.6, 0, z], [FX + 5.6, 5.0, z], 0.16), 12, 2, () => hex(0xa9aeb4));
// brand panel on the facade and on the atrium top
const mb = (y0, y1, x0, x1, z0, z1) => { const q = (a, b, c, d, nn) => magenta.quad(a, b, c, d, hex(0xc8007d), nn);
  q([x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [0, 1, 0]); q([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0]);
  q([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], [1, 0, 0]);
  q([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1]); q([x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [x1, y0, z0], [0, 0, -1]); };
mb(11.5, 14.5, FX, FX + 0.4, 12, 22);
// roof plant: boxes and fans
const boxAt = (s, cx, cy, cz, hx, hy, hz, col) => { const q = (a, b, c, d, nn) => s.quad(a, b, c, d, col, nn), x0 = cx - hx, x1 = cx + hx, y0 = cy - hy, y1 = cy + hy, z0 = cz - hz, z1 = cz + hz;
  q([x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [0, 1, 0]); q([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], [1, 0, 0]); q([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0]);
  q([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1]); q([x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [x1, y0, z0], [0, 0, -1]); };
for (const [x, z, w, d] of [[-6, -15, 3, 5], [-6, 14, 3, 4], [2, -19, 2, 2], [-12, 0, 2.5, 6]]) {
  boxAt(plant, x, H + 0.9, z, w, 0.9, d, hex(0x9ea3a8));
  for (let k = -1; k <= 1; k += 2) plant.sheet(post([x, H + 1.8, z + k * d * 0.5], [x, H + 2.0, z + k * d * 0.5], 0.7), 14, 1, () => hex(0x55595e));
}
m.save(process.cwd(), { far: 1.0, dark: 0.5, ground: 0 });
