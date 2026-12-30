import { drawPose } from './bear';
import { hash, hex, noise, type Layer } from './draw';
import { BEAR } from './layout';
import { drawSinkingScarf, HEM, kneesAt, lerp, part, smooth, spring } from './opening';
import { drawCanopy, drawCords } from './parachute';
import { drawScore } from './score';
import { TITLE_HIGH, TITLE_SEAT } from './title';
import type { Finale } from './view';

/** When things happen, in seconds after he sets off. */
const LIFTS = 0.15;
const PEAKS = 0.95;
/** He's down on the score, and the words can come in. */
export const LANDS = 1.4;
/** By now everything has long been in its place. */
export const SETTLED = 10;
/** The grass comes up together with the buttons, which is `slide` in style.css. */
const GRASS_IN = LANDS + 0.8;
const GRASS_FOR = 0.35;
const GRASS_UP = 100;

/** How far from his seat he goes over the top, and the room he needs above his feet there. */
const OVER = 20;
const ROOM = 63;

/** How far the camera is on its way up, from 0 to 1. */
export const risenBy = ({ age }: Finale) => smooth(part(age, 0.1, 1));
/** Where the fire is on the screen as the camera goes up. */
export const riseAt = (finale: Finale) => lerp(finale.from, finale.to, risenBy(finale));

/** Where he sits on the score, from the middle of the screen. */
const seatOf = ({ foot }: Finale) => ({ x: -4, y: foot + TITLE_SEAT.y });
/** Where his feet are on the screen as he flies, and how far he swings to one side. */
export function flyAt(finale: Finale) {
  const { age, from } = finale;
  const seat = seatOf(finale);
  const top = seat.y - Math.max(0, Math.min(OVER, seat.y - ROOM));
  const down = part(age, PEAKS, LANDS);
  const swing =
    Math.sin((age - LIFTS) * 5.5) *
    5 *
    smooth(part(age, LIFTS, 0.5)) *
    (1 - smooth(part(age, 0.9, LANDS)));
  return {
    x: lerp(BEAR.x, seat.x, smooth(part(age, LIFTS, 1.2))) + swing,
    y: lerp(
      lerp(from + BEAR.y, top, smooth(part(age, LIFTS, PEAKS))),
      seat.y,
      down * down * (2 - down),
    ),
    swing,
  };
}

/** The score gives under him as he lands, and springs back. */
const giveAt = (age: number) => (age > 0 ? 4 * Math.exp(-age * 9) * Math.sin(age * 24) : 0);
/** How far up the numbers are, from 0 to 1. They come one after another, behind him. */
const shownAt = (age: number, n: number) => {
  const k = part(age, 0.62 + n * 0.06, 0.96 + n * 0.06) - 1;
  return 1 + 1.9 * k ** 3 + 0.9 * k ** 2;
};

const BY_DAY = { light: 'none', dawn: 1 } as const;
function drawFlying(d: Layer, finale: Finale) {
  const { x, y, swing } = flyAt(finale);
  const feet = Math.round(y) - d.oy;
  const hem = x - swing * 1.4;
  const shape = { open: spring(part(finale.age, LIFTS, 0.4)) };
  drawCanopy(d, hem, feet - HEM, shape);
  drawCords(d, [x, feet], [hem, feet - HEM], shape);
  drawPose(d, x, feet, { pose: 'hang', ...BY_DAY });
}

/** Pleased with himself. `age` counts from his landing. */
function drawSeated(d: Layer, x: number, y: number, age: number) {
  drawSinkingScarf(d, x, y, age);
  const slow = Math.max(0, age - 0.8);
  const up = Math.sin(slow * 1.8) > 0 ? 1 : 0;
  const sway = Math.sin(slow * 1.1) > 0.3 ? 1 : 0;
  drawPose(d, x, y, { pose: 'watch', up, sway, ...BY_DAY }, { tall: kneesAt(age) });
}

const TIP = hex('#275040');
const BLADES = hex('#1b3834');
/** A dark bank right in front of us, so the links have something plain behind them. */
function drawGrass(d: Layer, { age, grass }: Finale) {
  const below = GRASS_UP * (1 - part(age, GRASS_IN, GRASS_IN + GRASS_FOR)) ** 3;
  for (let x = 0; x < d.w; x++) {
    const blade = hash(x >> 1, 7) > 0.6 ? 2 : hash(x, 8) > 0.6 ? 1 : 0;
    const top = Math.round(grass + below + noise(x * 0.06, 3) * 4) - blade;
    for (let y = Math.max(0, top); y < d.h; y++) d.data[y * d.w + x] = y < top + 2 ? TIP : BLADES;
  }
}

/** Whether he's still by the fire. */
export const isAtCamp = ({ age }: Finale) => age < LIFTS;
/** After a night he survived, he flies up to the score and sits on it. */
function drawWon(d: Layer, finale: Finale) {
  const { score, foot } = finale;
  const age = finale.age - LANDS;
  const give = Math.round(giveAt(age));
  const below = d.h + TITLE_HIGH + 8;
  drawScore(
    d,
    score,
    true,
    (n) => Math.round(lerp(below, foot, shownAt(finale.age, n))) + give - d.oy,
  );
  const seat = seatOf(finale);
  if (age >= 0) drawSeated(d, seat.x, seat.y + give - d.oy, age);
  else if (!isAtCamp(finale)) drawFlying(d, finale);
  drawGrass(d, finale);
}
/** How far down each number is when he stays in his tent, as they drop in from the top. */
export const dropAt = ({ age, foot }: Finale, n: number) =>
  lerp(-8, foot, spring(part(age, 0.6 + n * 0.05, 1 + n * 0.05)));

/** The score, over everything else. */
export function drawFinale(d: Layer, finale: Finale) {
  if (finale.won) drawWon(d, finale);
  else drawScore(d, finale.score, false, (n) => Math.round(dropAt(finale, n)) - d.oy);
}
