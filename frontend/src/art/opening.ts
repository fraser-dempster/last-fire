import { drawBear, drawPose, type BearState } from './bear';
import { clamp, ell, hash, hex, type Layer } from './draw';
import { BEAR } from './layout';
import { drawCanopy, drawCords } from './parachute';
import { drawTitle, TITLE_SEAT } from './title';
import type { Opening } from './view';

/** When things happen, in seconds after Start. */
export const JUMPS = 0.3;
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
/** How high the hem of the scarf is above his feet, and when it's spread to hold the words. */
export const HEM = 30;
const WIDE_HEM = 36;
/** How long he takes to get to where he hangs for How to play. */
export const GUIDE_FOR = 1.5;
/** From up there he's already in the air, so the opening starts this far in. */
export const SKIPS = TOUCHES - 1.2;
/** How much room he and the scarf need above his feet up there. */
export const HANGS = WIDE_HEM + 20;

export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const smooth = (k: number) => k * k * (3 - 2 * k);
/** How far `t` is from one time to another, from 0 to 1. */
export const part = (t: number, from: number, to: number) => clamp((t - from) / (to - from));
/** Slow at both ends, and even in the middle. */
const glide = (k: number) => 0.5 - Math.cos(k * Math.PI) / 2;
/** Goes a little too far, then comes back. */
export const spring = (k: number) => 1 + 3 * (k - 1) ** 3 + 2 * (k - 1) ** 2;

/** Where the fire is on the screen as the camera follows him down. */
export const cameraAt = ({ age, up, down, guide }: Opening) =>
  lerp(up, down, glide(guide ? part(age, SKIPS, TOUCHES - 0.12) : part(age, 0.4, 1.3)));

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

/** Gathers speed, keeps it, then slows down just over the ground. */
function sinkBy(k: number) {
  const early = 0.28;
  const late = 0.22;
  const speed = 1 / (1 - early / 2 - 0.275 * late);
  if (k < early) return (speed * k * k) / (2 * early);
  const slowing = Math.max(0, k - (1 - late));
  return speed * (k - early / 2 - (0.275 * slowing * slowing) / late);
}
/** The same for How to play: up off the title to where he hangs, and down from there on Start. */
export function hangAt(t: number, { y, age, up, down, guide, rest }: Opening) {
  const jump = clamp(guide - JUMPS, 0, OPENS - JUMPS);
  const seat = up + y + TITLE_SEAT.y;
  // A smaller jump on a small phone, so his scarf opens on the screen and not above it.
  const room = clamp((seat - HANGS + 12) / 28, 0.4, 1);
  const top = seat - room * (LEAP * jump - (PULL / 2) * jump * jump);
  const bob = Math.sin(t * 1.9) * 1.6 * part(guide, 1, GUIDE_FOR);
  const swing =
    Math.sin(t * 3.1) *
    lerp(6, 2.5, part(guide, 0.9, GUIDE_FOR)) *
    smooth(part(guide, OPENS, 0.9)) *
    (1 - part(age, TOUCHES - 0.6, TOUCHES - 0.1));
  const x = lerp(TITLE_SEAT.x, 0, smooth(part(guide, JUMPS, 1.3)));
  return {
    x: lerp(x, BEAR.x, smooth(part(age, SKIPS, TOUCHES - 0.05))) + swing,
    y: lerp(
      lerp(top, rest, smooth(part(guide, OPENS, GUIDE_FOR))) + bob,
      down + BEAR.y,
      sinkBy(part(age, SKIPS, TOUCHES)),
    ),
    swing,
  };
}
/** The middle of the scarf while it's spread wide enough for words, or null. */
export function signAt(t: number, opening: Opening) {
  if (opening.age || opening.guide < 1) return null;
  const { x, y, swing } = hangAt(t, opening);
  return { x: Math.round(x - swing), y: Math.round(y) - WIDE_HEM - 9 };
}

type Bear = Omit<BearState, 'pose'>;
/** The letters give under him, and spring back when he's off. Then they get out of the way. */
function drawLeavingTitle(d: Layer, awake: number, { y, up, age, guide }: Opening) {
  const since = awake - JUMPS;
  const give =
    since < 0 ? 2 * crouchAt(awake) : -5 * Math.exp(-since * 8) * Math.cos(since * 24 + 1.1);
  // On Start the camera leaves them behind, all but their foot on a phone on its side.
  const rise = guide
    ? (up + y + 20) * smooth(part(guide, 0.5, 1.1))
    : 14 * glide(part(age, 0.4, 1.3));
  drawTitle(d, y - rise, give);
  return give;
}
const crouchAt = (awake: number) => smooth(part(awake, 0.1, JUMPS - 0.03));

/** Napping, crouching, jumping, then floating. Drawn over everything. */
function drawFlight(d: Layer, bear: Bear, opening: Opening) {
  const { age, guide } = opening;
  // Start and How to play both begin with the same jump.
  const awake = guide || age;
  const give = drawLeavingTitle(d, awake, opening);
  const seat = opening.y + TITLE_SEAT.y;
  if (!awake) return drawBear(d, TITLE_SEAT.x, seat, { ...bear, pose: 'rest' });
  if (awake < JUMPS) {
    const tall = 1 - 0.28 * crouchAt(awake);
    return drawPose(d, TITLE_SEAT.x, seat + give, { pose: 'rest', eyes: 'shut' }, { tall });
  }

  const { x, y, swing } = guide ? hangAt(bear.t, opening) : floatAt(age, opening);
  const feet = Math.round(y) - d.oy;
  if (awake < OPENS - 0.07)
    return drawPose(d, x, feet, { pose: 'leap', step: Math.floor(awake * 14) % 2 ? 1 : -1 });
  const wide = part(guide, OPENS, 1) * (1 - part(age, SKIPS, SKIPS + 0.35));
  const slant = clamp(swing / 3, -2, 2);
  const shape = {
    open: Math.max(0, spring(part(awake, OPENS - 0.07, OPENS + 0.13))),
    spread: wide && spring(wide),
    slant,
  };
  const hem = x - swing;
  // It stretches while it takes his weight.
  const stretch = 3 * Math.sin(Math.PI * part(awake, OPENS, OPENS + 0.24));
  const over = Math.round(feet - lerp(HEM, WIDE_HEM, wide) - stretch);
  drawCanopy(d, hem, over, shape);
  drawCords(d, [x, feet], [hem, over], shape);
  drawPose(d, x, feet, {
    pose: 'hang',
    light: age > 1.2 ? 'fire' : 'moon',
    step: Math.round(slant),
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
export function kneesAt(age: number) {
  const next = KNEES.findIndex(([at]) => age < at);
  if (next < 1) return next ? 1 : KNEES[0][1];
  const [[from, was], [to, will]] = [KNEES[next - 1], KNEES[next]];
  return lerp(was, will, part(age, from, to));
}
/** The scarf sinks after he lands at (x, y), until it's around his neck again. */
export function drawSinkingScarf(d: Layer, x: number, y: number, age: number) {
  if (age >= 0.19) return;
  const air = 1 - smooth(part(age, 0, 0.26));
  drawCanopy(d, x + 5 * (1 - air), y - 12 - 18 * air, {
    open: air * 0.95,
    slant: -8 * air * (1 - air),
  });
}
/** His knees bend, and the scarf settles. Drawn behind the flames. */
function drawTouchdown(d: Layer, age: number) {
  const { x, y } = BEAR;
  if (age < 0.05) {
    const hem = y - 13 - 17 * (1 - smooth(part(age, 0, 0.26)));
    drawCanopy(d, x, hem, { open: 1 });
    drawCords(d, [x, y], [x, hem], { open: 1 });
    drawPose(d, x, y, { pose: 'hang', light: 'fire' }, { tall: 0.94 });
    return;
  }
  drawSinkingScarf(d, x, y, age);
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

/** How far down the screen the words reach, so the moon can keep below them. */
export const wordsReach = ({ age, guide, words }: Opening) =>
  words * smooth(part(guide, OPENS, 1.2)) * (1 - smooth(part(age, SKIPS, TOUCHES)));

/** Whether he's still in the air, or on the title. */
export const isAloft = ({ age }: Opening) => age < TOUCHES;
/** What goes behind the flames, once he's down. */
export function drawLanding(d: Layer, { age }: Opening) {
  if (age >= TOUCHES) drawTouchdown(d, age - TOUCHES);
}
/** What goes in front of everything. */
export function drawOpening(d: Layer, bear: Bear, opening: Opening) {
  if (isAloft(opening)) drawFlight(d, bear, opening);
  else drawDust(d, opening.age - TOUCHES);
}
