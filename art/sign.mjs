// An overhead gantry sign: two round steel columns on concrete feet, a four-chord box truss across the road and one big
// blank green panel with a white border (the game writes on it). 20.4 m wide overall, 18.6 m between the column centres,
// 5.9 m clear under the panel, 8.5 m high. Origin at the bottom centre; the panel faces +Z, toward the cars that drive
// along -Z. `node art/sign.mjs` writes assets/sign.glb.
import { Model, mix, noise, blend, hex, cross, sub, dot } from '../engine/art/sculpt.mjs';
import { bar, post } from './blocks.mjs';

const m = new Model('sign');
const steel = m.stuff('gantry_galvanised_steel', { color: 0xffffff, rough: 0.45, metal: 0.8 });
const footS = m.stuff('gantry_foot_concrete', { color: 0xffffff, rough: 0.9 });
const green = m.stuff('sign_panel_green', { color: 0xffffff, rough: 0.45, metal: 0.05 });
const white = m.stuff('sign_border_white', { color: 0xffffff, rough: 0.4 });
const back = m.stuff('sign_back_aluminium', { color: 0xffffff, rough: 0.5, metal: 0.6 });

/** A closed box of quads, each face counter-clockwise from outside. */
function box(s, [cx, cy, cz], [hx, hy, hz], col) {
  const P = (x, y, z) => [cx + x * hx, cy + y * hy, cz + z * hz];
  const faces = [
    [[1, 0, 0], [P(1, -1, -1), P(1, 1, -1), P(1, 1, 1), P(1, -1, 1)]], [[-1, 0, 0], [P(-1, -1, -1), P(-1, -1, 1), P(-1, 1, 1), P(-1, 1, -1)]],
    [[0, 1, 0], [P(-1, 1, -1), P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1)]], [[0, -1, 0], [P(-1, -1, -1), P(1, -1, -1), P(1, -1, 1), P(-1, -1, 1)]],
    [[0, 0, 1], [P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1)]], [[0, 0, -1], [P(-1, -1, -1), P(-1, 1, -1), P(1, 1, -1), P(1, -1, -1)]],
  ];
  for (const [n, q] of faces) {
    const [a, b, c, d] = dot(cross(sub(q[1], q[0]), sub(q[2], q[0])), n) > 0 ? q : [q[0], q[3], q[2], q[1]];
    s.tri(a, b, c, col(a), col(b), col(c), n); s.tri(a, c, d, col(a), col(c), col(d), n);
  }
}
const galv = (p) => blend(hex(0x9aa0a6), hex(0xc0c4c8), noise(p[0] * 3, p[1] * 8, p[2] * 3));
const X = 9.3, Y0 = 6.9, Y1 = 8.1, Z = 0.45;
for (const s of [-1, 1]) {
  box(footS, [s * X, 0.3, 0], [0.55, 0.3, 0.55], (p) => blend(hex(0x99958c), hex(0xb5b1a7), noise(p[0] * 4, p[1] * 4, p[2] * 4)));
  steel.sheet(post([s * X, 0.6, 0], [s * X, Y1 + 0.25, 0], 0.24, 0.2), 16, 6, galv);
  box(steel, [s * X, 0.62, 0], [0.34, 0.02, 0.34], galv);
  box(steel, [s * X, Y1 + 0.26, 0], [0.26, 0.02, 0.26], galv);
  // the truss sits on a bracket on each column
  box(steel, [s * (X - 0.2), (Y0 + Y1) / 2, 0], [0.08, (Y1 - Y0) / 2 + 0.08, Z + 0.08], galv);
}
// truss: four chords, verticals and diagonals on the front and back faces, ties on top and bottom
const xs = X - 0.28, bays = 14, put = (a, b, r) => steel.sheet(bar(a, b, r, r, 4), 8, 1, galv);
for (const y of [Y0, Y1]) for (const z of [-Z, Z]) put([-xs, y, z], [xs, y, z], 0.065);
for (let i = 0; i <= bays; i++) {
  const x0 = mix(-xs, xs, i / bays), x1 = mix(-xs, xs, (i + 1) / bays);
  for (const z of [-Z, Z]) { put([x0, Y0, z], [x0, Y1, z], 0.04); if (i < bays) put(i & 1 ? [x0, Y1, z] : [x0, Y0, z], i & 1 ? [x1, Y0, z] : [x1, Y1, z], 0.035); }
  for (const y of [Y0, Y1]) put([x0, y, -Z], [x0, y, Z], 0.035);
}
// the panel: 8 m by 2.6 m, hung in front of the truss, blank green with a white border and an aluminium back with ribs
const PC = [0, 7.2, Z + 0.22], PW = 4.0, PH = 1.3;
box(back, [PC[0], PC[1], PC[2] - 0.03], [PW, PH, 0.03], (p) => blend(hex(0x9ea3a8), hex(0xb9bdc1), noise(p[0] * 2, p[1] * 6, 1)));
box(green, [PC[0], PC[1], PC[2] + 0.002], [PW - 0.004, PH - 0.004, 0.001], (p) => blend(hex(0x0c7a44), hex(0x10884d), noise(p[0] * 1.5, p[1] * 1.5, 2)));
const bw = 0.09, bz = PC[2] + 0.012;
for (const [c, h] of [[[0, PC[1] + PH - 0.12, bz], [PW - 0.12, bw / 2, 0.008]], [[0, PC[1] - PH + 0.12, bz], [PW - 0.12, bw / 2, 0.008]], [[PW - 0.12, PC[1], bz], [bw / 2, PH - 0.12, 0.008]], [[-PW + 0.12, PC[1], bz], [bw / 2, PH - 0.12, 0.008]]])
  box(white, c, h, () => hex(0xf2f2ee));
for (let i = -3; i <= 3; i++) box(steel, [i * 1.2, PC[1], PC[2] - 0.08], [0.05, PH - 0.05, 0.03], galv);   // stiffeners, tie it to the truss
for (const y of [Y0, Y1]) box(steel, [0, y, (PC[2] - 0.1 + Z) / 2], [PW - 0.3, 0.03, (PC[2] - 0.1 - Z) / 2 + 0.03], galv);
m.save(process.cwd(), { far: 0.8, dark: 0.5, ground: 0 });
