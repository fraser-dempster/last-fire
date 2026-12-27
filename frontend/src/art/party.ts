import { ball, cached, hash, hex, Layer, limb, line, outline, ramp, stamp } from './draw';
import { EDGE } from './palette';

const IRON = ramp('#17161f', '#2a2a36', '#454654', '#74768a');
const EGG = ramp('#cbb9a6', '#f7eddb', '#ffffff');
const YOLK = ramp('#d9821f', '#ffbe32', '#fff0a0');
const BACON = ramp('#7a231f', '#b8423a', '#f0b79a');

const STEAM = hex('#d9d3dc');

/** Breakfast, in a cast-iron pan. */
const pan = cached(() => {
  const d = new Layer(48, 24, 16, 14);
  limb(d, [10, 1, 1.6], [25, 4, 1.4], { colors: IRON });
  d.set(25, 4, EDGE);
  ball(d, 0, 1.6, 13, 5.4, { colors: IRON.slice(0, 3) });
  ball(d, 0, 0, 13, 5, { colors: [IRON[3]] });
  ball(d, 0, 0.4, 11.6, 4, { colors: [IRON[0]] });
  for (const [x, y] of [
    [-5.5, -0.4],
    [1, 1.4],
  ]) {
    ball(d, x, y + 0.4, 4.4, 2.3, { colors: [EGG[0]] });
    ball(d, x, y, 4.2, 2, { colors: [EGG[1]] });
    ball(d, x, y - 0.4, 1.7, 1.3, { colors: [YOLK[1]] });
    d.set(x - 1, y - 1, YOLK[2]);
    d.set(x + 1, y + 1, YOLK[0]);
  }
  for (const [x, y] of [
    [3, -2],
    [6, 0],
  ])
    for (let i = 0; i < 6; i++) {
      const wave = Math.round(Math.sin(i * 1.5) * 0.8);
      d.set(x + i * 0.7, y + wave, BACON[2]);
      d.set(x + i * 0.7, y + 1 + wave, BACON[i % 3 ? 1 : 0]);
    }
  outline(d, EDGE);
  return d;
});
/** Thin steam. */
function drawSteam(d: Layer, x: number, y: number, t: number) {
  for (let i = 0; i < 3; i++) {
    const turn = t * (0.42 + i * 0.07) + i * 0.37;
    const age = turn % 1;
    const start = (hash(i, Math.floor(turn)) - 0.5) * 5;
    const long = 3 + Math.round(hash(Math.floor(turn), i) * 2);
    for (let k = 0; k < long; k++) {
      const up = age * 13 + k;
      const sway = Math.sin(up * 0.55 + i * 2 + t) * (0.6 + up * 0.09);
      d.blend(x + start + sway, y - 11 - up, STEAM, 0.6 * (1 - age) * Math.min(1, age * 6));
    }
  }
}
function drawBreakfast(d: Layer, x: number, y: number, t: number) {
  stamp(d, pan(''), x, y);
  // Fat spits
  for (let i = 0; i < 5; i++) {
    const turn = t * (1.5 + hash(i, 71)) + i * 0.4;
    const age = turn % 1;
    const throwX = (hash(i, Math.floor(turn)) - 0.5) * 16;
    if (age < 0.6)
      d.set(x + throwX * (0.4 + age), y - 2 - Math.sin(age * 5.2) * 7, YOLK[age < 0.3 ? 2 : 1]);
  }
  drawSteam(d, x - 5, y + 7, t);
  drawSteam(d, x + 4, y + 7, t * 1.1 + 5);
}

const LEAVES = [
  ramp('#b8563a', '#f0a04b'),
  ramp('#c86a8a', '#ffc4d0'),
  ramp('#7f8f35', '#d3d160'),
  ramp('#d8b070', '#fff0c4'),
];
function drawLeaves(d: Layer, t: number, age: number, width: number) {
  for (let i = 0; i < 16; i++) {
    const speed = 9 + hash(i, 81) * 10;
    const fall = (age + hash(i, 82) * 14 - 1.5) * speed;
    if (age < hash(i, 83) * 3) continue;
    const swing = t * (1 + hash(i, 84)) + i;
    const x = -d.ox + ((hash(i, 85) * width + fall * 0.5 + Math.sin(swing) * 7 + width) % width);
    const y = -150 + (fall % 230);
    const [dark, bright] = LEAVES[i % 4];
    const turned = Math.cos(swing);
    if (turned > 0.4) line(d, x, y, x + 2, y, bright);
    else if (turned > -0.4) line(d, x, y, x + 1, y + 1, dark);
    else line(d, x, y, x, y + 1, i % 3 ? dark : hex('#fff6df'));
  }
}

/** Nothing came out of the dark. Time for breakfast. */
export function drawParty(d: Layer, { t, age, width }: { t: number; age: number; width: number }) {
  if (age > 0.8) drawBreakfast(d, 5, 13, t);
  drawLeaves(d, t, age, width);
}
