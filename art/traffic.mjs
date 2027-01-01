// Everyday traffic for the boulevard: a saloon (sedan), an SUV and a delivery van, all built with art/car_parts.mjs.
// Origin at the bottom centre, front toward -Z, wheels on y = 0. Tail-lights matter most: the player sees them from behind.
// `node art/traffic.mjs` writes assets/sedan.glb, assets/suv.glb and assets/van.glb; `node art/traffic.mjs sedan` only one.
import { loft } from '../engine/art/sculpt.mjs';
import { buildCar, blob, slats } from './car_parts.mjs';
const { abs } = Math;
const only = process.argv[2];
const mirror = (s, x, y, z) => ({ at: blob([s * x, y, z], [0.1, 0.05, 0.09], 0.6, 0.7), grid: [12, 8], px: [40, 32] });
/** A rectangle of the body's surface: U round the section (0 right side middle, 0.25 top), V along z (0 front, 1 back). */
const rect = (u0, u1, v0, v1) => (u, v) => [u0 + (u1 - u0) * u, v0 + (v1 - v0) * v];

/** Lamps on a flat rear face at z: two tail-light clusters in smoked lenses, a thin light bar between them, a black plate. */
const rear = (z, y, x, w, h, plateY, bar = true) => [
  ...[-1, 1].flatMap((s) => [
    { kind: 'lens', at: blob([s * x, y, z + 0.004], [w + 0.02, h + 0.02, 0.01], 0.3, 0.3), grid: [16, 8] },
    { kind: 'tail', at: blob([s * x, y, z + 0.012], [w, h, 0.008], 0.3, 0.3), grid: [16, 8] }]),
  ...(bar ? [{ kind: 'tail', at: blob([0, y + h * 0.4, z + 0.006], [x - w, 0.012, 0.006], 0.3, 0.3), grid: [12, 4] }] : []),
  { kind: 'plate', at: blob([0, plateY, z + 0.01], [0.26, 0.065, 0.008], 0.2, 0.2), grid: [12, 6] },
];
/** Headlamps on a flat front face at z: a smoked lens with an LED strip along its top. */
const front = (z, y, x, w, h) => [-1, 1].flatMap((s) => [
  { kind: 'lens', at: blob([s * x, y, z - 0.004], [w, h, 0.01], 0.3, 0.3), grid: [16, 8] },
  { kind: 'led', at: blob([s * x, y + h * 0.55, z - 0.012], [w * 0.9, 0.014, 0.006], 0.3, 0.3), grid: [12, 4] },
  { kind: 'led', at: blob([s * (x + w * 0.35), y - h * 0.1, z - 0.012], [w * 0.3, h * 0.35, 0.006], 0.5, 0.5), grid: [10, 6] }]);
/** A roof rail along z. */
const railAt = (s, y, z0, z1) => ({ at: loft([[s * 0.6, y - 0.02, z0, 0.025, 0.02, 0.02], [s * 0.6, y + 0.04, z0 + 0.12, 0.025, 0.02, 0.02], [s * 0.6, y + 0.04, z1 - 0.12, 0.025, 0.02, 0.02], [s * 0.6, y - 0.02, z1, 0.025, 0.02, 0.02]], { square: 4 }), grid: [8, 10], px: [24, 160] });
/** Flat end panels: the body shell closes its ends in a few millimetres of its picture, so a flat face gets its own patch. */
const panel = (c, h, px = [128, 48]) => ({ at: blob(c, h, 0.25, 0.25), grid: [20, 8], px });
const grille = (c, h) => ({ at: blob(c, h, 0.25, 0.25), grid: [16, 6], px: [96, 32], look: slats });
const black = (c, h) => ({ at: blob(c, h, 0.25, 0.25), grid: [16, 6], px: [96, 24] });
const cars = {
  // 4.7 x 1.8 x 1.45, pearl silver metallic
  sedan: {
    name: 'sedan', paint: 0xb9bec4, caliper: 0x3a3c40, alloy: 0x8c9298, spokes: 5, sidewall: 0.11, trim: 'plastic', skinName: 'paint_and_trim',
    tub: [
      [-2.35, 0.40, 0.44, 0.004, 2.4], [-2.33, 0.30, 0.62, 0.55, 2.6], [-2.2, 0.22, 0.74, 0.8, 3], [-1.9, 0.2, 0.8, 0.88, 3.4],
      [-1.4, 0.19, 0.84, 0.9, 3.6], [-0.8, 0.19, 0.92, 0.9, 3.6], [0, 0.19, 0.95, 0.9, 3.6], [0.8, 0.19, 0.97, 0.9, 3.6],
      [1.5, 0.2, 0.99, 0.89, 3.6], [2.0, 0.22, 0.99, 0.87, 3.6], [2.25, 0.25, 0.97, 0.85, 3.8], [2.33, 0.28, 0.94, 0.83, 4], [2.35, 0.32, 0.9, 0.004, 4]],
    cabin: [
      [-0.85, 0.86, 0.86, 0.001, 2.2], [-0.78, 0.82, 0.92, 0.4, 2.2], [-0.5, 0.82, 1.18, 0.7, 2.2], [-0.15, 0.82, 1.41, 0.74, 2.2],
      [0.3, 0.82, 1.45, 0.75, 2.2], [0.8, 0.82, 1.42, 0.74, 2.2], [1.25, 0.85, 1.25, 0.7, 2.2], [1.6, 0.9, 1.04, 0.58, 2.2],
      [1.75, 0.94, 0.97, 0.35, 2.2], [1.8, 0.96, 0.96, 0.001, 2.2]],
    wheels: [{ z: -1.4, r: 0.33, x: 0.78, w: 0.215 }, { z: 1.4, r: 0.33, x: 0.78, w: 0.215 }],
    zones: [{ kind: 'slats', ax: [0, 0.55], y: [0.3, 0.5], z: [-2.45, -2.2] }, { kind: 'carbon', ax: [0, 0.95], y: [0, 0.38], z: [-2.45, -2.15] },
      { kind: 'carbon', ax: [0, 0.95], y: [0, 0.4], z: [2.15, 2.45] }, { kind: 'chrome', ax: [0, 0.55], y: [0.5, 0.53], z: [-2.45, -2.25] }],
    sill: 0.25, door: { z: [-0.75, 1.15], y: [0.27, 0.95] }, hood: { x: 0.62, z: [-2.15, -0.85] },
    glass: (p, n) => (p[1] > 0.98 && p[1] < 1.39 && !(abs(n[0]) > 0.5 && abs(p[2] - 0.3) < 0.06) && !(n[1] > 0.93) ? 1 : 0),
    paintParts: [mirror(-1, 0.82, 0.97, -0.6), mirror(1, 0.82, 0.97, -0.6), panel([0, 0.61, 2.342], [0.81, 0.3, 0.012])],
    carbonParts: [grille([0, 0.43, -2.338], [0.42, 0.075, 0.012]), black([0, 0.36, 2.352], [0.75, 0.07, 0.008])],
    lights: [
      { kind: 'lens', map: rect(0.07, 0.19, 0.022, 0.05), grid: [10, 2] },
      { kind: 'led', map: rect(0.09, 0.18, 0.05, 0.056), grid: [10, 1] },
      ...rear(2.356, 0.8, 0.62, 0.2, 0.065, 0.52),
    ],
  },
  // 4.8 x 1.95 x 1.75, dark red metallic, black cladding, roof rails
  suv: {
    name: 'suv', paint: 0x8a1a1c, caliper: 0x3a3c40, alloy: 0x6f757c, spokes: 6, sidewall: 0.13, trim: 'plastic', skinName: 'paint_and_trim',
    tub: [
      [-2.4, 0.55, 0.75, 0.004, 4], [-2.38, 0.36, 0.92, 0.86, 4], [-2.2, 0.32, 1.02, 0.93, 3.8], [-1.8, 0.31, 1.06, 0.95, 3.8], [-1, 0.31, 1.1, 0.96, 3.8],
      [0, 0.31, 1.12, 0.96, 3.8], [1, 0.31, 1.14, 0.96, 3.8], [1.9, 0.32, 1.15, 0.95, 3.8], [2.3, 0.36, 1.14, 0.92, 4], [2.38, 0.4, 1.1, 0.9, 4], [2.4, 0.45, 1.05, 0.004, 4]],
    cabin: [
      [-1.0, 1.04, 1.04, 0.001, 2.6], [-0.95, 1.0, 1.1, 0.5, 2.6], [-0.6, 1.0, 1.5, 0.82, 2.6], [-0.2, 1.0, 1.71, 0.86, 2.6], [0.6, 1.0, 1.75, 0.86, 2.6],
      [1.6, 1.0, 1.74, 0.85, 2.6], [2.15, 1.02, 1.7, 0.83, 2.6], [2.3, 1.05, 1.6, 0.8, 2.6], [2.35, 1.08, 1.3, 0.001, 2.6]],
    wheels: [{ z: -1.42, r: 0.375, x: 0.83, w: 0.235 }, { z: 1.43, r: 0.375, x: 0.83, w: 0.235 }],
    zones: [{ kind: 'slats', ax: [0, 0.5], y: [0.58, 0.86], z: [-2.5, -2.3] }, { kind: 'carbon', ax: [0, 1.1], y: [0, 0.52], z: [-2.5, 2.5] }],
    sill: 0.52, door: { z: [-0.9, 1.3], y: [0.55, 1.1] }, hood: { x: 0.7, z: [-2.3, -1.0] },
    glass: (p, n) => (p[1] > 1.16 && p[1] < 1.66 && !(abs(n[0]) > 0.5 && (abs(p[2] - 0.45) < 0.07 || p[2] > 1.75)) && !(n[1] > 0.9) ? 1 : 0),
    paintParts: [mirror(-1, 0.88, 1.18, -0.75), mirror(1, 0.88, 1.18, -0.75), panel([0, 0.64, -2.39], [0.84, 0.26, 0.012]), panel([0, 0.75, 2.392], [0.86, 0.32, 0.012])],
    carbonParts: [railAt(-1, 1.7, -0.2, 1.8), railAt(1, 1.7, -0.2, 1.8), grille([0, 0.71, -2.402], [0.42, 0.12, 0.006]), black([0, 0.45, -2.402], [0.62, 0.07, 0.006]), black([0, 0.47, 2.404], [0.8, 0.07, 0.006])],
    lights: [...front(-2.404, 0.88, 0.64, 0.19, 0.055), ...rear(2.406, 0.96, 0.7, 0.16, 0.07, 0.66), { kind: 'lens', at: blob([0, 1.36, 2.335], [0.72, 0.2, 0.015], 0.3, 0.3), grid: [16, 8] }],
  },
  // 5.2 x 2.0 x 2.3 delivery van, solid white, tall box, glass only in the cab
  van: {
    name: 'van', paint: 0xeeeeea, finish: 'solid', caliper: 0x3a3c40, alloy: 0x9a9fa5, spokes: 5, sidewall: 0.13, trim: 'plastic', skinName: 'paint_and_trim',
    tub: [
      [-2.6, 0.55, 0.8, 0.004, 4], [-2.58, 0.35, 1.0, 0.85, 4], [-2.4, 0.3, 1.1, 0.95, 3.8], [-2.0, 0.3, 1.15, 0.98, 4], [-1, 0.3, 1.15, 0.99, 4.5],
      [0.5, 0.3, 1.15, 0.99, 4.5], [2.0, 0.3, 1.15, 0.99, 4.5], [2.5, 0.32, 1.15, 0.98, 4.5], [2.58, 0.35, 1.15, 0.96, 4.5], [2.6, 0.4, 1.1, 0.004, 4.5]],
    cabin: [
      [-2.2, 1.08, 1.08, 0.001, 5], [-2.15, 1.05, 1.2, 0.8, 5], [-1.8, 1.05, 1.6, 0.93, 5], [-1.3, 1.05, 2.1, 0.97, 5], [-0.9, 1.05, 2.27, 0.98, 5],
      [0, 1.05, 2.3, 0.98, 5], [1.5, 1.05, 2.3, 0.98, 5], [2.5, 1.05, 2.3, 0.98, 5], [2.58, 1.08, 2.28, 0.96, 5], [2.6, 1.1, 2.25, 0.001, 5]],
    wheels: [{ z: -1.75, r: 0.36, x: 0.86, w: 0.225 }, { z: 1.6, r: 0.36, x: 0.86, w: 0.225 }],
    zones: [{ kind: 'slats', ax: [0, 0.55], y: [0.5, 0.85], z: [-2.7, -2.5] }, { kind: 'carbon', ax: [0, 1.1], y: [0, 0.45], z: [-2.7, 2.7] }],
    sill: 0.45, door: { z: [-2.0, -0.95], y: [0.5, 1.15] }, hood: { x: 0.75, z: [-2.5, -2.1] },
    glass: (p, n) => (p[1] > 1.2 && p[1] < 2.05 && p[2] < -0.98 && !(n[1] > 0.9) && !(abs(n[0]) > 0.5 && p[2] < -1.75 && p[1] < 1.5) ? 1 : 0),
    paintParts: [mirror(-1, 1.02, 1.45, -1.7), mirror(1, 1.02, 1.45, -1.7), panel([0, 0.68, -2.592], [0.84, 0.3, 0.012]), panel([0, 1.3, 2.594], [0.95, 0.93, 0.012], [160, 160])],
    carbonParts: [grille([0, 0.72, -2.606], [0.45, 0.13, 0.006]), black([0, 0.45, -2.606], [0.7, 0.07, 0.006]), black([0, 1.35, 2.608], [0.008, 0.85, 0.004]), black([0, 0.45, 2.608], [0.9, 0.08, 0.006])],
    lights: [...front(-2.606, 0.92, 0.68, 0.18, 0.07), ...rear(2.608, 0.95, 0.86, 0.06, 0.2, 0.62, false)],
  },
};
for (const [name, spec] of Object.entries(cars)) if (!only || only === name) buildCar(spec).save(process.cwd(), { far: 0.4, dark: 0.7, ground: 0 });
