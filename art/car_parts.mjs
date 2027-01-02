// Shared pieces for the hero cars (art/supercar.mjs, art/coupe.mjs): a lofted body shell with real wheel arches, a cabin with
// tinted glass, carbon parts, multi-spoke wheels with brake discs and calipers, a GT wing and LED lights.
// Metres, +Y up, front toward -Z, origin at the bottom centre. Wheels are part of the same file.
import { Model, loft, through, clamp, mix, ease, noise, billows, blend, hex, tau, unit, cross, sub, add, mul, dot } from '../engine/art/sculpt.mjs';
const { sin, cos, abs, hypot, min, max, floor, PI } = Math;
const sg = (v, e) => (v < 0 ? -1 : 1) * abs(v) ** e;
export const line = (away, half = 0.0022) => 1 - ease(half * 0.5, half * 1.3, abs(away));
const box = (v, a, b, soft) => ease(a - soft, a, v) * ease(b + soft, b, v);

/** A body along z. Rows: z, bottom y, top y, half width, squareness (2 round, 4 nearly a box). `arches` push a round well into
 *  the side wall, `cuts` push a rectangular scoop in. The ends close to a point. */
export function shell(rows, { arches = [], cuts = [], crests = [] } = {}) {
  const N = 400, zs = Array.from({ length: N + 1 }, (_, i) => through(rows, i / N)[0]), z0 = zs[0], z1 = zs[N];
  const tOf = (z) => { let a = 0, b = N; while (b - a > 1) { const c = a + b >> 1; if (zs[c] < z) a = c; else b = c; } return (a + (z - zs[a]) / ((zs[b] - zs[a]) || 1)) / N; };
  const at = (u, v) => {
    const z = mix(z0, z1, v), r = through(rows, tOf(z)), a = u * tau, e = 2 / max(r[4], 2), mid = (r[1] + r[2]) / 2, half = max((r[2] - r[1]) / 2, 0.004);
    let x = max(r[3], 0.004) * sg(cos(a), e), y = mid + half * sg(sin(a), e); const s = x < 0 ? -1 : 1;
    let ax = abs(x);
    if (sin(a) > 0) for (const c of crests) y += c.amount * box(z, c.z[0], c.z[1], c.soft ?? 0.25) * ease(0.35 * r[3], 0.85 * r[3], ax);
    for (const w of arches) if (ax > w.inner) ax = mix(ax, w.inner, 1 - ease(w.ra - 0.012, w.ra + 0.045, hypot(z - w.z, y - w.y)));
    for (const c of cuts) if (ax > c.depth + 0.3) ax -= c.depth * box(z, c.z[0], c.z[1], c.soft ?? 0.07) * box(y, c.y[0], c.y[1], c.soft ?? 0.07);
    return [ax * s, y, z];
  };
  at.middle = (v) => { const r = through(rows, tOf(mix(z0, z1, v))); return [0, (r[1] + r[2]) / 2, r[0]]; };
  at.z0 = z0; at.z1 = z1; at.at = (z) => through(rows, tOf(z));
  return at;
}
/** A patch lying on another surface a hair above it: lights, lenses. `map(u, v)` gives the place on the base. */
export function over(base, map, lift = 0.003) {
  const at = (u, v) => {
    const [U, V] = map(u, v), p = base(U, V), e = 0.002, w = cross(sub(base(U + e, V), base(U - e, V)), sub(base(U, min(V + e, 1)), base(U, max(V - e, 0))));
    let n = unit(w); if (dot(n, sub(p, base.middle(V))) < 0) n = mul(n, -1);
    return add(p, mul(n, lift));
  };
  at.middle = (v) => base.middle(map(0.5, v)[1]);
  return at;
}
/** A squarish ball or plate: half sizes `h`, edge exponents e1 (along x) and e2 (round the x axis). */
export function blob(c, h, e1 = 0.5, e2 = 0.8, rot = (p) => p) {
  const f = (u, v) => { const a = u * tau, b = mix(0.01, PI - 0.01, v), s = sg(sin(b), e1); return add(c, rot([h[0] * sg(cos(b), e1), h[1] * s * sg(cos(a), e2), h[2] * s * sg(sin(a), e2)])); };
  f.middle = () => c; return f;
}
/** Something turned round the x axis at `c`. `prof(v)` gives radius and distance along `side` (+1 right, -1 left wheel).
 *  `core`: [ring radius, x] of the middle of a closed profile; `face` +1 or -1 for an open disc that looks out or in. */
function spin(prof, c, side, { core, face = 1 } = {}) {
  const f = (u, v) => { const [r, x] = prof(v), a = u * tau; const q = max(r, 0.001); return [c[0] + side * x, c[1] + q * cos(a), c[2] + q * sin(a)]; };
  f.middle = core ? (v, u) => [c[0] + side * core[1], c[1] + core[0] * cos(u * tau), c[2] + core[0] * sin(u * tau)] : (v) => [c[0] + side * (prof(v)[1] - face), c[1], c[2]];
  return f;
}
const loop = (rc, hr, xc, hx, e = 0.6) => (v) => { const b = v * tau; return [rc + hr * sg(cos(b), e), xc + hx * sg(sin(b), e)]; };
/** A wing profile along x, tilted so the back edge is higher. */
function foil(x0, x1, y, z, chord, thick, pitch) {
  const f = (u, v) => {
    const a = u * tau, c = cos(a), s = sin(a), t = thick / 2 * (1 - 0.7 * ease(-0.3, 1, c)) * (s < 0 ? 0.55 : 1), zz = c * chord / 2, yy = s * t;
    return [mix(x0, x1, v), y + yy * cos(pitch) + zz * sin(pitch), z + zz * cos(pitch) - yy * sin(pitch)];
  };
  f.middle = (v) => [mix(x0, x1, v), y, z]; return f;
}

// ---------- surfaces ----------
const twill = (p, cell = 0.02) => ((floor(p[0] / cell + p[2] / cell) + floor(p[1] / cell)) & 1);
export const carbon = (p) => { const t = twill(p), f = noise(p[0] * 300, p[1] * 300, p[2] * 300); return { c: blend(hex(0x0b0c0e), hex(0x2d3036), t * 0.65 + f * 0.1), r: 0.3 + 0.12 * t, m: 0.35, h: t * 0.0005 }; };
const mesh = (p, k, cell = 0.018) => { const i = floor(p[1] / cell), a = (p[0] / cell + (i & 1) * 0.5) % 1, b = (p[1] / cell) % 1, d = hypot((a + 1) % 1 - 0.5, (b + 1) % 1 - 0.5); const hole = ease(0.3, 0.2, d); return { c: blend(hex(0x2a2d32), hex(0x040405), hole).map((v) => v), r: 0.55, m: 0.5, h: -0.012 * k - 0.004 * hole * k, o: 1 - 0.7 * k * hole }; };
/** Metallic clearcoat: flake in the colour, a very smooth, glossy metallic surface that mirrors the sky and streetlamps. */
export const coat = (col, p) => { const f = noise(p[0] * 260, p[1] * 260, p[2] * 260), g = noise(p[0] * 900 + 5, p[1] * 900, p[2] * 900), peel = billows(p[0] * 70, p[1] * 70, p[2] * 70, 2); return { c: col.map((v) => clamp(v * (0.90 + 0.13 * f + 0.06 * g))), r: 0.09 + 0.04 * f, m: 0.74 + 0.16 * g, h: (peel - 0.5) * 0.0002 }; };
export const black = (p) => ({ c: hex(0x0c0d0f), r: 0.85, m: 0, h: 0 });
/** Textured black plastic for bumpers and sills of everyday cars. */
export const plastic = (p) => { const f = noise(p[0] * 500, p[1] * 500, p[2] * 500); return { c: hex(0x141517).map((v) => v * (0.9 + 0.2 * f)), r: 0.75, m: 0, h: f * 0.0002 }; };
/** A grille of horizontal black slats with deep gaps between them. */
export const slats = (p) => { const s = 0.5 + 0.5 * sin(p[1] * 110); return { c: blend(hex(0x020203), hex(0x1c1e21), s), r: 0.6, m: 0.1, h: -0.004 * (1 - s), o: 0.5 + 0.5 * s }; };
/** Plain solid (non metallic) paint, for vans and fleet cars. */
export const solid = (col, p) => { const f = noise(p[0] * 200, p[1] * 200, p[2] * 200); return { c: col.map((v) => clamp(v * (0.94 + 0.06 * f))), r: 0.34 + 0.05 * f, m: 0.08, h: 0 }; };
const glassLook = (p) => { const f = noise(p[0] * 6, p[1] * 6, p[2] * 6); return { c: blend(hex(0x060b12), hex(0x12202c), f * 0.45), r: 0.02, m: 0.78, h: 0 }; };

/** Everything that is the same on every car. `spec` (see supercar.mjs) says what makes this one. */
export function buildCar(spec) {
  const m = new Model(spec.name), skin = m.skin(`${spec.name}_${spec.skinName ?? 'paint_and_carbon'}`, 1024), paint = hex(spec.paint);
  const coat_ = spec.finish === 'solid' ? solid : coat, trim = spec.trim === 'plastic' ? plastic : carbon;
  const tyre = m.stuff('tyre_rubber', { color: 0x1a1a1c, rough: 0.92 });
  const alloy = m.stuff('alloy_wheel', { color: spec.alloy ?? 0x5a5f68, rough: 0.28, metal: 1 });
  const disc = m.stuff('brake_disc_steel', { color: 0x8a8d92, rough: 0.5, metal: 0.9 });
  const caliper = m.stuff('brake_caliper_paint', { color: spec.caliper ?? 0xd01414, rough: 0.35, metal: 0.2 });
  const dark = m.stuff('wheel_well_black', { color: 0x0a0a0b, rough: 0.9 });
  const lens = m.stuff('headlamp_lens_smoked', { color: 0x14181d, rough: 0.05, metal: 0.4 });
  const headLed = m.stuff('headlamp_led_glow', { color: 0xfff4e0, glow: 2.6 });
  const tailLed = m.stuff('taillight_led_glow', { color: 0xff1c10, glow: 2.4 });
  const steel = m.stuff('exhaust_steel', { color: 0xb8c4d2, rough: 0.22, metal: 1 });

  // ---- body and cabin
  const arches = spec.wheels.map((w) => ({ z: w.z, y: w.r, ra: w.r + 0.055, inner: w.x - w.w / 2 - 0.02 }));
  const tub = shell(spec.tub, { arches, cuts: spec.cuts ?? [], crests: spec.crests ?? [] });
  const cab = shell(spec.cabin);
  const zones = spec.zones ?? [];
  const bodyLook = (u, v, p, n) => {
    const [x, y, z] = p, ax = abs(x);
    for (const w of arches) if (n[1] < 0.5 && hypot(z - w.z, y - w.y) < w.ra + 0.004 && ax < w.inner + 0.16) return { c: hex(0x0b0b0c), r: 0.92, m: 0, h: -0.004 };
    if (y < spec.sill) { const k = ease(spec.sill, spec.sill - 0.015, y); return trim(p, k); }
    if (n[1] < -0.5) return black(p);
    for (const q of zones) {
      const k = box(ax, q.ax[0], q.ax[1], 0.03) * box(y, q.y[0], q.y[1], 0.03) * box(z, q.z[0], q.z[1], 0.04);
      if (k > 0.5) return q.kind === 'carbon' ? trim(p) : q.kind === 'paint' ? coat_(paint, p) : q.kind === 'slats' ? slats(p) : q.kind === 'chrome' ? { c: hex(0xc8ccd2), r: 0.12, m: 1, h: 0.001 } : mesh(p, k);
    }
    let l = coat_(paint, p);
    // panel gaps
    let seam = 0;
    const d = spec.door;
    if (d && ax > 0.8) { const inY = box(y, d.y[0], d.y[1], 0.01), inZ = box(z, d.z[0], d.z[1], 0.01); seam = max(line(z - d.z[0]) * inY, line(z - d.z[1]) * inY, line(y - d.y[1]) * inZ, line(y - d.y[0]) * inZ); }
    if (spec.hood && n[1] > 0.5) seam = max(seam, line(ax - spec.hood.x) * box(z, spec.hood.z[0], spec.hood.z[1], 0.02), line(z - spec.hood.z[1]) * ease(spec.hood.x + 0.01, spec.hood.x - 0.01, ax));
    if (seam > 0.02) { l.c = blend(l.c, hex(0x050506), seam); l.h = -0.003 * seam; l.r = mix(l.r, 0.7, seam); }
    return l;
  };
  const uv = spec.res ?? [512, 512];
  skin.sheet(tub, spec.tubGrid ?? [30, 76], uv, bodyLook);
  const glassAt = spec.glass;
  skin.sheet(cab, spec.cabGrid ?? [24, 36], spec.cabRes ?? [256, 352], (u, v, p, n) => {
    const g = glassAt(p, n);
    if (g > 0.5) return glassLook(p);
    if (spec.louver && p[2] > spec.louver.z && n[1] > 0.4) { const k = ease(0.55, 0.5, abs(p[0])); const s = 0.5 + 0.5 * sin(p[2] * 230); if (k > 0.3) return { c: blend(paint, hex(0x050506), 0.85 * (s > 0.5 ? 1 : 0.3)), r: 0.6, m: 0.3, h: -0.004 * s }; }
    if (spec.roofCarbon && n[1] > 0.92 && abs(p[0]) < (spec.roofStrip ?? 9) && p[2] > spec.roofCarbon[0] && p[2] < spec.roofCarbon[1]) return trim(p);
    const l = coat_(paint, p);
    return l;
  });
  // carbon splitter, diffuser, side skirts, mirrors, and optional diffuser strakes
  for (const s of spec.carbonParts ?? []) skin.sheet(s.at, s.grid, s.px, (u, v, p) => (s.look ?? trim)(p));
  if (spec.diffuserFins) {
    const finMat = m.stuff('diffuser_carbon', { color: 0x16181c, rough: 0.34, metal: 0.35 });
    for (const f of spec.diffuserFins) finMat.sheet(blob([f.x, f.y, f.z], [0.011, f.h ?? 0.07, f.l ?? 0.14], 0.35, 0.45), 10, 6);
  }
  for (const s of spec.paintParts ?? []) skin.sheet(s.at, s.grid, s.px, (u, v, p) => coat_(paint, p));
  // ---- wing
  if (spec.wing) {
    const w = spec.wing, half = w.span / 2;
    skin.sheet(foil(-half, half, w.y, w.z, w.chord, w.thick, w.pitch), [20, 6], [160, 40], (u, v, p) => carbon(p));
    if (w.flap) skin.sheet(foil(-half * 0.98, half * 0.98, w.y + w.flap.dy, w.z + w.flap.dz, w.flap.chord, w.thick * 0.7, w.pitch + 0.3), [16, 5], [128, 32], (u, v, p) => carbon(p));
    for (const s of [-1, 1]) {
      skin.sheet(blob([s * (half + 0.01), w.y + 0.01, w.z], [0.012, w.plate[0], w.plate[1]], 0.35, 0.55, (q) => [q[0], q[1] * cos(w.pitch) + q[2] * sin(w.pitch), q[2] * cos(w.pitch) - q[1] * sin(w.pitch)]), [20, 14], [48, 48], (u, v, p) => carbon(p));
      for (const st of w.stays) skin.sheet(loft(st.map(([x, y, z, a, b]) => [s * x, y, z, a, b, b]), { square: 3 }), [10, 5], [40, 40], (u, v, p) => carbon(p));
    }
  }
  // ---- lights
  const plate = (spec.lights.some((l) => l.kind === 'plate')) ? m.stuff('number_plate_black', { color: 0x101114, rough: 0.5, metal: 0.2 }) : null;
  for (const l of spec.lights) {
    // a lamp given as its own shape (a flat blob on a flat face), not as a patch over the body
    if (l.at) { ({ lens, led: headLed, tail: tailLed, plate })[l.kind].sheet(l.at, ...(l.grid ?? [12, 6])); continue; }
    const base = l.on === 'cab' ? cab : tub, [gu, gv] = l.grid ?? [10, 2];
    const mirrored = (sd) => (u, v) => { const [U, V] = l.map(u, v); return [sd < 0 ? 0.5 - U : U, V]; };
    if (l.kind === 'lens') for (const sd of [-1, 1]) lens.sheet(over(base, mirrored(sd), 0.002), gu, gv);
    if (l.kind === 'led') for (const sd of [-1, 1]) headLed.sheet(over(base, mirrored(sd), 0.004), gu, gv);
    if (l.kind === 'tail') tailLed.sheet(over(base, l.map, 0.0035), gu, gv);
  }
  for (const e of spec.exhausts ?? []) steel.sheet(loft([[e[0], e[1], e[2], e[3], e[3], e[3]], [e[0], e[1], e[2] + 0.1, e[3], e[3], e[3]]], { square: 2 }), 14, 2);

  // ---- wheels
  for (const w of spec.wheels) for (const side of [-1, 1]) wheel(m, { tyre, alloy, disc, caliper, dark }, w, side, spec);
  return m;
}

function wheel(m, mat, w, side, spec) {
  const c = [side * w.x, w.r, w.z], R = w.r, hw = w.w / 2, ri = R - (spec.sidewall ?? 0.115), out = hw;  // `out`: x of the outer face along `side`
  const rc = (R + ri) / 2, hr = (R - ri) / 2;
  mat.tyre.sheet(spin(loop(rc, hr, 0, hw, 0.42), c, side, { core: [rc, 0] }), 28, 8);
  // rim lip, a dark backing, the hub, brakes
  const lipR = ri - 0.006;
  mat.alloy.sheet(spin(loop(lipR - 0.012, 0.02, out - 0.035, 0.022, 0.5), c, side, { core: [lipR - 0.012, out - 0.035] }), 30, 4);
  mat.dark.sheet(spin((v) => [0.02 + v * (lipR - 0.04), out - 0.2], c, side, { face: 1 }), 16, 1);
  mat.alloy.sheet(spin(loop(0.03, 0.03, out - 0.085, 0.03, 0.5), c, side, { core: [0, out - 0.085] }), 12, 4);
  const dx = out - 0.14, dr = lipR - 0.05;
  mat.disc.sheet(spin(loop((0.1 + dr) / 2, (dr - 0.1) / 2, dx, 0.014, 0.4), c, side, { core: [(0.1 + dr) / 2, dx] }), 24, 4);
  const hat = (spec.spokes ?? 5) * 2;
  for (let i = 0; i < hat; i++) {
    const pair = floor(i / 2), a = pair * tau / (hat / 2) + (i & 1 ? 0.085 : -0.085) + 0.3;
    const sweep = i & 1 ? -0.012 : 0.012, axial = [0.085, 0.07, 0.05, 0.04], radii = [0.05, 0.1, 0.15, lipR - 0.005], halfAx = [0.02, 0.017, 0.015, 0.014], halfT = [0.02, 0.016, 0.012, 0.014];
    const bar = (u, v) => {
      const t = u * tau, k = v * 3, j = min(floor(k), 2), f = k - j, r = mix(radii[j], radii[j + 1], f), an = a + sweep * k;
      const ax = side * mix(halfAx[j], halfAx[j + 1], f) * sg(cos(t), 0.55), tg = mix(halfT[j], halfT[j + 1], f) * sg(sin(t), 0.55), off = out - mix(axial[j], axial[j + 1], f);
      return [c[0] + side * off + ax, c[1] + r * cos(an) - tg * sin(an), c[2] + r * sin(an) + tg * cos(an)];
    };
    bar.middle = (v) => { const k = v * 3, j = min(floor(k), 2), f = k - j, r = mix(radii[j], radii[j + 1], f), an = a + sweep * k; return [c[0] + side * (out - mix(axial[j], axial[j + 1], f)), c[1] + r * cos(an), c[2] + r * sin(an)]; };
    mat.alloy.sheet(bar, 6, 3);
  }
  // caliper: a block on the disc, behind the spokes, high up at the front of the wheel
  const ca = -2.0 + (side < 0 ? 0 : 0), rr = (0.1 + dr) / 2 + 0.05, crow = [-0.3, 0, 0.3].map((d) => [c[0] + side * dx, c[1] + rr * cos(ca + d), c[2] + rr * sin(ca + d), 0.042, 0.058, 0.058]);
  mat.caliper.sheet(loft(crow, { square: 3 }), 8, 4);
}
