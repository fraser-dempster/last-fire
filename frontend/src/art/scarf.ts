import { coat } from './bear';
import { mix, type Layer } from './draw';
import { lerp, part, smooth } from './opening';
import { DARK } from './palette';
import { scoreEnd } from './score';
import { TITLE_HIGH, type Point } from './title';
import type { Finale } from './view';

const WOOL = coat(0);
/** How much of it hangs behind a number, goes over the top, and hangs in front. */
const BEHIND = 7;
const OVER = 3;
const LONG = BEHIND + OVER + 14;
/** How far down the hole in a 0 starts, and how much of the far end shows in it. */
const HOLE = 10;
const PEEKS = 8;
/** When it's on the score, in seconds after the camera sets off. The numbers are down by then. */
export const DRAPED = 2;
const SETTLES = 0.45;

const ROUND = 18;
/** How fast it goes round while it waits for the camera, in turns a second. */
const TURNS = 0.5;
/** Its last turn, and when it's done: coming down on the left, onto the front of a number. */
const SMALL = 8;
const TURNED = 1.55;

/** Going round, from the bottom and to the right, the way the wind blows. */
const circle = (turns: number, round: number): Point => [
  Math.sin(turns * Math.PI * 2) * round,
  Math.cos(turns * Math.PI * 2) * round,
];
/** The middle of its circles before the camera sets off, from the foot of the fire. */
const middleAt = ([x, y]: Point, age: number): Point => [
  x + 10 * smooth(part(age, 0, 1.6)),
  y - ROUND - 10 * smooth(part(age, 0, 1.6)),
];
/** Where the wind has the front of it by then. */
export function blownTo(from: Point, age: number): Point {
  const [x, y] = middleAt(from, age);
  const [right, down] = circle(age * TURNS, ROUND);
  return [x + right, y + down];
}
/** And after that, on the screen. `turns` is how many it had done, around `middle`. */
function landingAt(middle: Point, turns: number, [end, top]: Point, age: number): Point {
  const last = Math.ceil(turns + 0.1) + 0.75;
  const now = lerp(turns, last, part(age, 0, TURNED));
  // It shoots up as it comes round the right, or it would scrunch up on its way down the left.
  const k = smooth(part(now, last - 0.85, last - 0.15));
  const [right, down] = circle(now, lerp(ROUND, SMALL, k));
  const falls = part(age, TURNED, DRAPED);
  return [
    lerp(middle[0], end - 1 + SMALL, k) + right,
    lerp(middle[1], top - SMALL - 1, k) + down + falls * (SMALL + LONG - BEHIND - OVER),
  ];
}

const BLINK = 1 / 120;
/** Each bit of it follows the one in front along the way it came. `at` says where it was. */
function trail(at: (ago: number) => Point, taken: number): Point[] {
  const bits: Point[] = [];
  let [x, y] = at(0);
  let ago = 0;
  for (let j = 0; j < LONG; j++) {
    bits.unshift([x, y]);
    for (let left = 0.92; left > 0;) {
      // Before the wind took it, it streamed out behind him.
      const [u, v] = ago < taken ? at(ago + BLINK) : [x - left, y - left * 0.3];
      const far = Math.hypot(u - x, v - y);
      // Only as far as it's long, or it would stretch when it's quick.
      const share = Math.min(1, left / far);
      [x, y] = [lerp(x, u, share), lerp(y, v, share)];
      ago += BLINK * share;
      left -= far;
    }
  }
  return bits;
}
/** Where each bit is while it hangs over a number, from the middle of the number's top. */
function hanging(j: number, t: number): Point {
  if (j < BEHIND) return [3, BEHIND - 1 - j];
  if (j < BEHIND + OVER) return [2 - (j - BEHIND), -1];
  const down = j - BEHIND - OVER;
  return [down > 8 && Math.sin(t * 1.6 - down * 0.2) > 0.3 ? 0 : -1, down];
}

const wool = (j: number) => (j === 2 || j === LONG - 3 ? WOOL.stripe : WOOL.scarf);
/** Tassels at both ends. */
const isGap = (j: number, i: number) => (j === 0 || j === LONG - 1) && i % 2 === 1;

/** In the air, bending with the way it goes. `dark` is how little light it gets. Its back end goes
 * out of sight below `top`, behind the number. */
function drawFlying(d: Layer, bits: Point[], dark: number, top = Infinity) {
  for (let step = 0; step < (LONG - 1) * 2; step++) {
    const j = step >> 1;
    const [x, y] = bits[j];
    if (j < BEHIND && y >= top) continue;
    const [u, v] = bits[j + 1];
    const far = Math.hypot(u - x, v - y) || 1;
    const half = (step % 2) / 2;
    for (let i = 0; i < 4; i += 0.5) {
      if (isGap(j, Math.floor(i))) continue;
      const side = i - 1.75;
      const px = lerp(x, u, half) - ((v - y) / far) * side;
      const py = lerp(y, v, half) + ((u - x) / far) * side;
      d.set(Math.round(px), Math.round(py), mix(i >= 3 ? WOOL.fold : wool(j), DARK, dark));
    }
  }
}
function drawHanging(d: Layer, bits: Point[]) {
  bits.forEach(([x, y], j) => {
    if (j < BEHIND) return; // The number is in front of it.
    for (let i = 0; i < 4; i++)
      if (!isGap(j, i))
        d.set(Math.round(x) + 1 - i, Math.round(y), j === BEHIND || i === 3 ? WOOL.fold : wool(j));
  });
}

const topOf = ({ score, foot }: Finale): Point => [scoreEnd(score), foot - TITLE_HIGH + 1];

/** The far end, drawn before the number so it only shows through the hole. Every score ends in 0.
 * It hangs lower than the scarf is long in the air, or it would never reach the hole. */
export function drawScarfBehind(d: Layer, finale: Finale) {
  const [x, top] = topOf(finale);
  // Not before the end above has gone behind the number.
  const drops = smooth(part(finale.age, DRAPED - 0.1, DRAPED + 0.15));
  const long = Math.round(HOLE + PEEKS * drops);
  if (long === HOLE) return;
  for (let y = 0; y < long; y++)
    for (let i = 0; i < 4; i++)
      if (y < long - 1 || i % 2 === 0)
        d.set(
          Math.round(x) + 1 + i,
          Math.round(top + y - d.oy),
          y === long - 3 ? mix(WOOL.stripe, DARK, 0.35) : WOOL.fold,
        );
}

/** The wind takes it as he runs in, and it comes down on the score. `age` counts from then, and
 * `from` is where his neck was. */
export function drawBlownScarf(
  d: Layer,
  { t, age, from, finale }: { t: number; age: number; from: Point; finale: Finale | null },
) {
  if (age < 0) return;
  const blown = (when: number, ground: number): Point => {
    const [x, y] = blownTo(from, when);
    return [x, y + ground];
  };
  if (!finale) {
    const bits = trail((ago) => blown(age - ago, 0), age);
    return drawFlying(d, bits, 0.42 * Math.exp(-age * 2));
  }
  const over = topOf(finale);
  const hung = smooth(part(finale.age, DRAPED - SETTLES, DRAPED));
  const rest = (j: number): Point => {
    const [x, y] = hanging(j, t);
    return [over[0] + x, over[1] + y - d.oy];
  };
  if (hung === 1)
    return drawHanging(
      d,
      Array.from({ length: LONG }, (_, j) => rest(j)),
    );
  // The camera leaves it where it is on the screen.
  const set = age - finale.age;
  const [x, y] = middleAt(from, set);
  const bits = trail((ago) => {
    const when = finale.age - ago;
    const [u, v] =
      when < 0
        ? blown(age - ago, finale.from)
        : landingAt([x, y + finale.from], set * TURNS, over, when);
    return [u, v - d.oy];
  }, age);
  const now = bits.map(([x, y], j): Point => {
    const [u, v] = rest(j);
    return [lerp(x, u, hung), lerp(y, v, hung)];
  });
  drawFlying(d, now, 0, hung > 0.5 ? over[1] - d.oy : undefined);
}
