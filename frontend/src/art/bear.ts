import {
  cached,
  ell,
  hex,
  Layer,
  limb,
  mix,
  rect,
  stamp,
  type Color,
  type StampOptions,
} from './draw';
import { TENT } from './layout';
import { DARK } from './palette';

/** `leap` and `hang` are for the opening, and `bare` is how he sits while his scarf is in the air. */
export type Pose = 'watch' | 'run' | 'cheer' | 'rest' | 'leap' | 'hang' | 'bare';
export interface BearState {
  pose: Pose;
  t: number;
  /** firelight on him, 0 to 1 */
  fire: number;
  /** 0 to 1 */
  dawn: number;
  /** 0 to 1. He breathes faster when it gets dark. */
  danger: number;
}

/** At night, and in the morning. */
const COLORS = {
  fur: ['#6b412e', '#865436'],
  dark: ['#4a2c24', '#5f3a28'],
  light: ['#855339', '#a26c44'],
  muzzle: ['#b58658', '#cfa273'],
  scarf: ['#cf3f45', '#df4640'],
  fold: ['#93283a', '#a82f38'],
  stripe: ['#f3dcae', '#fbe9c4'],
};
type Coat = Record<keyof typeof COLORS, Color>;
/** How many steps the morning light on him comes up in. */
const DAWN_STEPS = 4;
export const coat = (dawn: number) =>
  Object.fromEntries(
    Object.entries(COLORS).map(([name, [night, day]]) => [name, mix(hex(night), hex(day), dawn)]),
  ) as Coat;

const NOSE = hex('#22130f');
const FIRELIGHT = hex('#ffb35c');
const MOONLIGHT = hex('#9fc0cc');
const EYE_WHITE = hex('#fff3d6');
const HONEY = hex('#ffc53d');
const POT = [hex('#8c4a1e'), hex('#c9752c'), hex('#e59a4c')];

/** f and d are fur, m his muzzle, n his nose and e an eye. */
const HEAD = `
..fff...........
.fddff..dd......
.fddfffddd......
.ffffffffff.....
dfffffffffff....
dfffffffefffm...
dfffffffefmmmnnn
dffffffffmmmmmnn
dfffffffmmmmmmmm
.dffffffmdmmmmm.
.ddffffffmdddm..
..ddfffffffm....`;
/** Wound once around his neck. r is wool, R a fold in it. */
const SCARF = `
rrrrrrrrr.
RrrrrrrrrR
.RRrrrrrr.
...RRRR...`;

function place(d: Layer, x: number, y: number, picture: string, colors: Record<string, Color>) {
  const rows = picture.trim().split('\n');
  rows.forEach((row, j) =>
    [...row].forEach((dot, i) => {
      if (colors[dot]) d.set(x + i, y + j, colors[dot]);
    }),
  );
}

type Eyes = 'open' | 'shut' | 'happy' | 'wide';
function drawHead(d: Layer, x: number, y: number, c: Coat, eyes: Eyes) {
  place(d, x, y, HEAD, { f: c.fur, d: c.dark, m: c.muzzle, n: NOSE, e: NOSE });
  if (eyes === 'open') return;
  if (eyes === 'wide') {
    rect(d, x + 7, y + 4, 3, 3, EYE_WHITE);
    return d.set(x + 9, y + 5, NOSE);
  }
  d.set(x + 8, y + 5, eyes === 'happy' ? NOSE : c.fur);
  if (eyes === 'shut') return d.set(x + 7, y + 6, NOSE);
  d.set(x + 8, y + 6, c.fur);
  d.set(x + 7, y + 6, NOSE);
  d.set(x + 9, y + 6, NOSE);
}
/** The loose end hangs from the knot, and its tip sways. */
function drawScarf(d: Layer, x: number, y: number, c: Coat, long: number, sway: number) {
  for (let j = 0; j < long; j++) {
    const left = x + 3 + (j > long / 2 ? sway : 0);
    rect(d, left, y + 3 + j, 4, 1, j === long - 3 ? c.stripe : c.scarf);
    d.set(left, y + 3 + j, c.fold);
  }
  d.set(x + 4 + sway, y + 3 + long, c.scarf);
  d.set(x + 6 + sway, y + 3 + long, c.scarf);
  place(d, x, y, SCARF, { r: c.scarf, R: c.fold });
}
function drawPot(d: Layer, x: number, y: number) {
  ell(d, x, y - 3, 3.6, 3, POT[1]);
  rect(d, x - 3, y - 1, 6, 1, POT[0]);
  rect(d, x + 1, y - 5, 1, 3, POT[2]);
  rect(d, x - 3, y - 7, 7, 1, POT[0]);
  rect(d, x - 2, y - 8, 5, 1, HONEY);
  rect(d, x - 2, y - 6, 1, 3, HONEY);
}
/** Everything left of a wobbly line is turned away from the fire. */
function shadeBack(d: Layer, edge: number, c: Coat) {
  for (let y = -22; y < 0; y++)
    for (let x = -30; x < edge + Math.sin(y * 0.7) * 1.2; x++)
      if (d.get(x, y) === c.fur) d.set(x, y, c.dark);
}

/** `up` is 1 while he breathes in. */
interface Moment {
  up: number;
  sway: number;
  eyes: Eyes;
}
/** From the side, with a hump at his shoulders and a long nose. */
function paintSitting(d: Layer, c: Coat, { up, sway, eyes }: Moment, scarf = true) {
  ell(d, -5, -7.6, 8.6, 7.6, c.fur);
  ell(d, -1, -12.4 - up, 7.4, 6.4, c.fur);
  shadeBack(d, -9, c);
  limb(d, [1, -9, 2.6], [2, -1.6, 2], { colors: [c.dark] });
  limb(d, [4, -10, 3.2], [6, -1.8, 2.2], { colors: [c.light] });
  ell(d, 7.4, -1, 2.4, 1.1, c.light);
  ell(d, -5, -1.6, 5, 1.8, c.dark);
  ell(d, 5, -11 - up, 4, 3.6, c.fur);
  if (scarf) drawScarf(d, 0, -14 - up, c, 6, sway);
  drawHead(d, 0, -24 - up, c, eyes);
}
/** On his belly with his chin on his paw, and his scarf hanging over the edge. */
function paintLying(d: Layer, c: Coat, { up, sway, eyes }: Moment) {
  ell(d, -10, -6, 8, 6, c.fur);
  ell(d, -2, -7 - up, 8, 6, c.fur);
  ell(d, -14, -4, 4.4, 4, c.fur);
  shadeBack(d, -13, c);
  ell(d, -10, -1.4, 5, 1.6, c.dark);
  ell(d, 5, -4, 5, 3.6, c.fur);
  limb(d, [6, -1.6, 1.4], [15, -1.4, 1.6], { colors: [c.light] });
  drawScarf(d, 0, -7, c, 8, sway);
  drawHead(d, 0, -16, c, eyes);
}
function paintRunning(d: Layer, c: Coat, step: number) {
  const leg = (x: number, way: number, color: Color) =>
    limb(d, [x, -6.5, 2.4], [x + way * 4, -1.4, 1.8], { colors: [color] });
  leg(-9, step, c.dark);
  leg(5, -step, c.dark);
  ell(d, -6, -9.6, 7.6, 5.6, c.fur);
  ell(d, 1, -11.4, 7.4, 6, c.fur);
  leg(-7, -step, c.fur);
  leg(3, step, c.fur);
  // The loose end streams out behind him.
  for (let i = 0; i < 9; i++) {
    const y = -11 + (i > 4 ? step : 0);
    rect(d, 4 - i, y, 1, 3, i === 6 ? c.stripe : c.scarf);
    d.set(4 - i, y + 2, c.fold);
  }
  place(d, 4, -11, SCARF, { r: c.scarf, R: c.fold });
  drawHead(d, 4, -21, c, 'open');
}

/** Stretched out in mid-air, with his scarf streaming behind him. */
function paintLeaping(d: Layer, c: Coat, step: number) {
  limb(d, [-10, -7, 2.8], [-20, -2, 1.7], { colors: [c.dark] });
  limb(d, [5, -10, 2.6], [15, -9, 1.6], { colors: [c.dark] });
  ell(d, -7, -9, 8, 5.2, c.fur);
  ell(d, 2, -11.6, 7.4, 6, c.fur);
  limb(d, [-8, -7, 2.6], [-17, -0.5, 1.8], { colors: [c.fur] });
  limb(d, [5, -10, 2.8], [14, -13.5, 1.8], { colors: [c.light] });
  for (let i = 0; i < 11; i++)
    rect(d, 3 - i, -12 + (i > 5 ? step : 0) + (i >> 2), 1, 3, i === 8 ? c.stripe : c.scarf);
  place(d, 4, -12, SCARF, { r: c.scarf, R: c.fold });
  drawHead(d, 5, -23, c, 'open');
}
/** By his paws, with his face clear of his arms. His legs trail behind as he swings. */
function paintHanging(d: Layer, c: Coat, eyes: Eyes, lean: number) {
  limb(d, [-6, -12, 2.4], [-11, -23, 1.7], { colors: [c.dark] });
  limb(d, [6, -12, 2.4], [12, -23, 1.7], { colors: [c.fur] });
  ell(d, -11, -24, 1.9, 1.7, c.dark);
  ell(d, 12, -24, 1.9, 1.7, c.light);
  limb(d, [-4, -4, 3], [-5 - lean, -0.6, 2.3], { colors: [c.dark] });
  ell(d, 0, -8.4, 7.6, 7, c.fur);
  shadeBack(d, -4, c);
  ell(d, 2.4, -7, 3.8, 4.6, c.light);
  limb(d, [4, -4, 3], [5 - lean, -0.6, 2.3], { colors: [c.fur] });
  ell(d, 6 - lean, 0.2, 2.6, 1.2, c.light);
  ell(d, -5 - lean, 0.2, 2.6, 1.2, c.dark);
  drawHead(d, -7, -24, c, eyes);
}

/** Lights the side of him that faces `light`. */
function drawRim(d: Layer, light: Color) {
  const was = d.data.slice();
  // Not along his feet, where the ground is.
  const end = (d.oy - 2) * d.w;
  for (let i = 0; i < end; i++)
    if (was[i] && was[i] !== NOSE && !was[i + 1]) d.data[i] = mix(was[i], light, 0.75);
}

const picture = cached((key) => {
  const [pose, dawn, light, up, sway, look, step] = key.split(' ');
  const c = coat(Number(dawn) / DAWN_STEPS);
  const d = new Layer(60, 52, 30, 40);
  const eyes = look as Eyes;
  const moment = { up: Number(up), sway: Number(sway), eyes };
  if (pose === 'run') paintRunning(d, c, Number(step));
  else if (pose === 'rest') paintLying(d, c, moment);
  else if (pose === 'leap') paintLeaping(d, c, Number(step));
  else if (pose === 'hang') paintHanging(d, c, eyes, Number(step));
  else paintSitting(d, c, moment, pose !== 'bare');
  if (light !== 'none') drawRim(d, light === 'fire' ? FIRELIGHT : MOONLIGHT);
  if (pose === 'cheer') {
    drawPot(d, 13, 0);
    ell(d, 9, -5, 2, 1.8, c.light);
  }
  return d;
});

export function drawBear(
  d: Layer,
  x: number,
  y: number,
  { pose, t, fire, dawn, danger }: BearState,
  options: StampOptions = {},
) {
  const resting = pose === 'rest';
  // He dozes up there, and looks around now and then.
  const blink = resting ? t % 6 < 4.4 : t % 3.7 < 0.15;
  const s = picture(
    [
      pose,
      Math.round(dawn * DAWN_STEPS),
      resting ? 'moon' : fire > 0.12 && dawn < 0.8 ? 'fire' : 'none',
      Math.sin(t * (1.8 + danger * 4)) > 0 ? 1 : 0,
      Math.sin(t * 1.1) > 0.3 ? 1 : 0,
      pose === 'cheer' ? 'happy' : blink ? 'shut' : 'open',
      Math.floor(t * 9) % 2 ? 1 : -1,
    ].join(' '),
  );
  const dark = resting ? 0 : Math.round(Math.max(0, 1 - fire * 1.8 - dawn) * 3) / 3;
  stamp(d, s, x, y, { tint: DARK, amount: dark * 0.42, ...options });
}

/** Him at one exact moment, for scenes that say what he does. `step` is his legs, or his lean. */
export function drawPose(
  d: Layer,
  x: number,
  y: number,
  o: { pose: Pose; eyes?: Eyes; light?: 'fire' | 'moon'; sway?: number; step?: number },
  options?: StampOptions,
) {
  const { pose, eyes = 'open', light = 'moon', sway = 0, step = 0 } = o;
  stamp(d, picture([pose, 0, light, 0, sway, eyes, step].join(' ')), x, y, options);
}

/** All that can be seen of him once he's in the tent. */
export function drawHidingBear(d: Layer, t: number) {
  if (t % 2.7 < 0.15) return;
  const x = TENT.x - 2 + (Math.floor(t * 12) % 2);
  for (const eye of [x, x + 4]) rect(d, eye, TENT.y - 7, 2, 2, EYE_WHITE);
}
