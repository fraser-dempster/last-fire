import { drawBear, drawPose, type BearState } from './bear';
import { clamp, ell, hash, hex, type Layer } from './draw';
import { BEAR } from './layout';
import { drawCanopy, drawCords } from './parachute';
import { drawTitle, TITLE_SEAT } from './title';
import type { Opening } from './view';

/** When things happen, in seconds after Start. */
const JUMPS = 0.3;
/** Just past the top of his jump. */
const OPENS = 0.55;
const TOUCHES = 1.8;
/** He's down and his scarf is back on, so the night can begin. */
export const LANDED = TOUCHES + 0.24;
/** He looks pleased with himself for a moment, then he's as he always is. */
export const OPENING_FOR = TOUCHES + 0.8;

/** How hard he jumps, and how hard he's pulled back down, in art pixels a second. */
const LEAP = 225;
const PULL = 900;
/** How high the hem of the scarf is above his feet. */
const HEM = 30;

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const smooth = (k: number) => k * k * (3 - 2 * k);
/** How far `t` is from one time to another, from 0 to 1. */
const part = (t: number, from: number, to: number) => clamp((t - from) / (to - from));
/** Slow at both ends, and even in the middle. */
const glide = (k: number) => 0.5 - Math.cos(k * Math.PI) / 2;
/** Goes a little too far, then comes back. */
const spring = (k: number) => 1 + 3 * (k - 1) ** 3 + 2 * (k - 1) ** 2;

/** Where the fire is on the screen as the camera follows him down. */
export const cameraAt = (age: number, up: number, down: number) =>
  lerp(up, down, glide(part(age, 0.4, 1.3)));

const STEP = 1 / 240;
/** How far down the screen he is at every step, if he sinks this fast under the scarf. */
function fallAt(sink: number, far: number) {
  const path = new Float32Array(Math.round(TOUCHES / STEP) + 1);
  let y = 0;
  let speed = -LEAP;
  for (let i = 1; i < path.length; i++) {
    const t = i * STEP;
    if (t >= JUMPS) {
      if (t < OPENS) speed += PULL * STEP;
      // The air lifts him for a moment as it fills the scarf.
      else if (t < OPENS + 0.09) speed += (-42 - speed) * 16 * STEP;
      // He slows down just over the ground.
      else speed += (sink * (0.45 + 0.55 * clamp((far - y) / 26)) - speed) * 4.5 * STEP;
      y += speed * STEP;
    }
    path[i] = y;
  }
  return path;
}
let fall = { far: NaN, path: new Float32Array() };
/** The fall that has him touch the ground on time, however tall the screen is. */
function getFall(far: number) {
  if (far === fall.far) return fall.path;
  let low = -300;
  let high = 1500;
  for (let i = 0; i < 24; i++) {
    const sink = (low + high) / 2;
    if (fallAt(sink, far).at(-1)! < far) low = sink;
    else high = sink;
  }
  fall = { far, path: fallAt(high, far) };
  return fall.path;
}

/** Where his feet are on the screen, and how far he hangs to one side of the scarf. */
export function floatAt(age: number, { y, up, down }: Opening) {
  const top = up + y + TITLE_SEAT.y;
  const path = getFall(down + BEAR.y - top);
  const since = Math.max(0, age - OPENS);
  // Like a weight on a string: less each time, and straight down by the time he lands.
  const swing =
    10 *
    Math.sin((since * 2 * Math.PI) / 0.95) *
    Math.exp(-since * 0.75) *
    (1 - smooth(part(age, TOUCHES - 0.45, TOUCHES - 0.05)));
  return {
    x: lerp(TITLE_SEAT.x, BEAR.x, glide(part(age, JUMPS, TOUCHES - 0.2))) + swing,
    y: top + path[Math.min(path.length - 1, Math.round(age / STEP))],
    swing,
  };
}

type Bear = Omit<BearState, 'pose'>;
/** Napping, crouching, jumping, then floating. Drawn over everything. */
function drawFlight(d: Layer, bear: Bear, age: number, opening: Opening) {
  const crouch = smooth(part(age, 0.1, JUMPS - 0.03));
  // The letters give under him, and spring back when he's off.
  const since = age - JUMPS;
  const give = since < 0 ? 2 * crouch : -5 * Math.exp(-since * 8) * Math.cos(since * 24 + 1.1);
  // It drifts up as well, or its foot would still show on a phone on its side.
  drawTitle(d, opening.y - 14 * glide(part(age, 0.4, 1.3)), give);
  const seat = opening.y + TITLE_SEAT.y;
  if (!age) return drawBear(d, TITLE_SEAT.x, seat, { ...bear, pose: 'rest' });
  if (since < 0)
    return drawPose(d, TITLE_SEAT.x, seat + give, { pose: 'rest' }, { tall: 1 - 0.28 * crouch });

  const { x, y, swing } = floatAt(age, opening);
  const feet = y - d.oy;
  const step = Math.floor(age * 14) % 2 ? 1 : -1;
  if (age < OPENS - 0.07) return drawPose(d, x, feet, { pose: 'leap', step });
  const open = Math.max(0, spring(part(age, OPENS - 0.07, OPENS + 0.13)));
  const hem = x - swing;
  // It stretches while it takes his weight.
  const over = feet - HEM - 3 * Math.sin(Math.PI * part(age, OPENS, OPENS + 0.24));
  const lean = clamp(swing / 3, -2, 2);
  drawCanopy(d, hem, over, open, lean);
  drawCords(d, [x, feet], [hem, over], open);
  drawPose(d, x, feet, {
    pose: 'hang',
    eyes: age < 0.8 ? 'wide' : 'happy',
    light: age > 1.2 ? 'fire' : 'moon',
    step: Math.round(lean),
  });
}

/** How tall he is as his knees bend and straighten: [seconds since he touched down, height]. */
const KNEES = [
  [0.05, 0.84],
  [0.1, 0.84],
  [0.2, 1.05],
  [0.3, 0.98],
  [0.38, 1],
];
function kneesAt(age: number) {
  const next = KNEES.findIndex(([at]) => age < at);
  if (next < 1) return next ? 1 : KNEES[0][1];
  const [[from, was], [to, will]] = [KNEES[next - 1], KNEES[next]];
  return lerp(was, will, part(age, from, to));
}
/** His knees bend, and the scarf sinks and settles around his neck. Drawn behind the flames. */
function drawTouchdown(d: Layer, age: number) {
  const { x, y } = BEAR;
  const air = 1 - smooth(part(age, 0, 0.26));
  if (age < 0.05) {
    const hem = y - 13 - 17 * air;
    drawCanopy(d, x, hem, 1);
    drawCords(d, [x, y], [x, hem], 1);
    drawPose(d, x, y, { pose: 'hang', eyes: 'happy', light: 'fire' }, { tall: 0.94 });
    return;
  }
  if (age < 0.19)
    drawCanopy(d, x + 5 * (1 - air), y - 12 - 18 * air, air * 0.95, -8 * air * (1 - air));
  drawPose(
    d,
    x,
    y,
    {
      pose: age < 0.15 ? 'bare' : 'watch',
      eyes: age < 0.65 ? 'happy' : 'open',
      light: 'fire',
      sway: age < 0.4 ? 1 : 0,
    },
    { tall: kneesAt(age) },
  );
}

const DUST = [hex('#9e6d3e'), hex('#c89655')];
const DUST_FOR = 0.42;
/** Kicked up on both sides of him. */
function drawDust(d: Layer, age: number) {
  if (age > DUST_FOR) return;
  const k = age / DUST_FOR;
  for (let i = 0; i < 8; i++) {
    const out = (4 + (5 + hash(i, 5) * 8) * (1 - (1 - k) ** 2)) * (i % 2 ? 1 : -1);
    const r = (1 - k) * (1 + hash(i, 6));
    ell(d, BEAR.x + out, BEAR.y - hash(i, 7) * 6 * k, r, r, DUST[i % 2]);
  }
}

/** Whether he's still in the air, or on the title. */
export const isAloft = ({ age }: Opening) => age < TOUCHES;
/** What goes behind the flames, once he's down. */
export function drawLanding(d: Layer, { age }: Opening) {
  if (age >= TOUCHES) drawTouchdown(d, age - TOUCHES);
}
/** What goes in front of everything. */
export function drawOpening(d: Layer, bear: Bear, opening: Opening) {
  if (isAloft(opening)) drawFlight(d, bear, opening.age, opening);
  else drawDust(d, opening.age - TOUCHES);
}
