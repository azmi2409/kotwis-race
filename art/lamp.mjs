// A tall highway lamppost: a concrete foot, a tapered galvanised steel pole, a curved arm reaching 3.2 m out and a flat
// LED lamp head with a glowing underside. 10.3 m high. Origin at the bottom centre of the pole; the arm reaches toward +X
// (over the road when the post stands on the road's left edge; turn it 180 degrees for the right edge).
// `node art/lamp.mjs` writes assets/lamp.glb.
import { Model, through, unit, mix, noise, blend, hex } from '../engine/art/sculpt.mjs';
import { bar, post } from './blocks.mjs';
const { sin, cos, PI } = Math;

const m = new Model('lamp');
const concreteS = m.stuff('lamp_foot_concrete', { color: 0xffffff, rough: 0.9 });
const galv = m.stuff('lamp_pole_galvanised_steel', { color: 0xffffff, rough: 0.45, metal: 0.8 });
const housing = m.stuff('lamp_head_housing_grey', { color: 0xffffff, rough: 0.5, metal: 0.5 });
const led = m.stuff('lamp_led_glow', { color: 0xfff4e0, glow: 2.2 });
const bolt = m.stuff('lamp_bolt_steel', { color: 0x6d7075, rough: 0.5, metal: 0.9 });

const speck = (k) => (p) => blend(hex(0x9da1a5), hex(0xc3c6c9), noise(p[0] * k, p[1] * k * 0.2, p[2] * k));
concreteS.sheet(bar([0, 0, 0], [0, 0.6, 0], 0.32, 0.32, 10), 16, 2, (p) => blend(hex(0x9b978e), hex(0xb9b5ab), noise(p[0] * 30, p[1] * 30, p[2] * 30)));
concreteS.quad([-0.32, 0.6, -0.32], [-0.32, 0.6, 0.32], [0.32, 0.6, 0.32], [0.32, 0.6, -0.32], hex(0xaaa69d), [0, 1, 0]);
concreteS.quad([-0.32, 0, -0.32], [0.32, 0, -0.32], [0.32, 0, 0.32], [-0.32, 0, 0.32], hex(0x77746d), [0, -1, 0]);
galv.quad([-0.22, 0.6, -0.22], [0.22, 0.6, -0.22], [0.22, 0.6, 0.22], [-0.22, 0.6, 0.22], hex(0x9da1a5), [0, -1, 0]);
// base plate with bolts, then the pole
galv.sheet(bar([0, 0.6, 0], [0, 0.64, 0], 0.22, 0.22, 10), 16, 1, speck(40));
for (const [x, z] of [[0.16, 0.16], [-0.16, 0.16], [0.16, -0.16], [-0.16, -0.16]]) bolt.sheet(post([x, 0.64, z], [x, 0.7, z], 0.018), 8, 1);
galv.sheet(post([0, 0.62, 0], [0, 9.2, 0], 0.115, 0.06), 16, 8, speck(30));
galv.sheet(post([0, 0.62, 0], [0, 1.25, 0], 0.13, 0.12), 16, 1, speck(30));                   // the thicker door section
// the curved arm: a quarter circle from the pole top, then straight out to the lamp head
const rows = [];
for (let i = 0; i <= 10; i++) { const a = (i / 10) * PI * 0.5, R = 1.2; rows.push([R - R * cos(a), 9.0 + R * sin(a), 0, 0.055, 0.055, 0.055]); }
for (let x = 1.4; x <= 3.01; x += 0.2) rows.push([x, 10.2, 0, mix(0.05, 0.042, (x - 1.4) / 1.6), mix(0.05, 0.042, (x - 1.4) / 1.6), mix(0.05, 0.042, (x - 1.4) / 1.6)]);
// a tube along the rows with a fixed side (z): the arm lies in the x-y plane, so loft's own frame would fold where it runs along x
const arm = (u, v) => {
  const r = through(rows, v), q = through(rows, Math.min(v + 0.01, 1)), o = through(rows, Math.max(v - 0.01, 0)), way = unit([q[0] - o[0], q[1] - o[1], 0]), n = [-way[1], way[0], 0], a = u * PI * 2;
  return [r[0] + n[0] * r[3] * cos(a), r[1] + n[1] * r[3] * cos(a), r[3] * sin(a)];
};
arm.middle = (v) => through(rows, v).slice(0, 3);
galv.sheet(arm, 12, 36, speck(30));
// lamp head: a flat, rounded housing sloping a little up, with the LED panel under it
const head = (u, v) => { const a = u * PI * 2, b = mix(0.02, PI - 0.02, v), s = sin(b); return [3.35 + 0.55 * Math.sign(cos(b)) * Math.abs(cos(b)) ** 0.5, 10.2 + 0.08 * s * Math.sign(sin(a)) * Math.abs(sin(a)) ** 0.5, 0.24 * s ** 0.5 * Math.sign(cos(a)) * Math.abs(cos(a)) ** 0.5]; };
head.middle = () => [3.35, 10.2, 0];
housing.sheet(head, 24, 16, (p) => blend(hex(0x6a6e73), hex(0x8b8f94), noise(p[0] * 20, 0, p[2] * 20)));
led.sheet((u, v) => [mix(2.95, 3.7, u), 10.115, mix(-0.15, 0.15, v)], 1, 1, () => [1, 1, 1], () => [3.3, 10.3, 0]);
m.save(process.cwd(), { far: 0.6, dark: 0.5, ground: 0 });
