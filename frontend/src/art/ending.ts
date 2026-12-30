import { drawPose } from './bear';
import { hash, hex, noise, type Layer } from './draw';
import { BEAR, TENT } from './layout';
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
/** He leaves the tent as small as he was in it. */
const TENT_SCALE = 0.62;
/** If the fire went out, he lies down and dozes from here on. */
const DOZES = 0.6;

/** How far the camera is on its way up, from 0 to 1. */
export const risenBy = ({ age }: Finale) => smooth(part(age, 0.1, 1));
/** Where the fire is on the screen as the camera goes up. */
export const riseAt = (finale: Finale) => lerp(finale.from, finale.to, risenBy(finale));

/** Where he sits on the score, from the middle of the screen. Lying down he's longer. */
const seatOf = ({ won, foot }: Finale) => ({ x: won ? -4 : 2, y: foot + TITLE_SEAT.y });
/** Where his feet are on the screen as he flies, and how far he swings to one side. */
export function flyAt(finale: Finale) {
  const { won, age, from } = finale;
  const seat = seatOf(finale);
  const start = won ? BEAR : TENT;
  const top = seat.y - Math.max(0, Math.min(OVER, seat.y - ROOM));
  const down = part(age, PEAKS, LANDS);
  const swing =
    Math.sin((age - LIFTS) * 5.5) *
    5 *
    smooth(part(age, LIFTS, 0.5)) *
    (1 - smooth(part(age, 0.9, LANDS)));
  return {
    x: lerp(start.x, seat.x, smooth(part(age, LIFTS, 1.2))) + swing,
    y: lerp(
      lerp(from + start.y, top, smooth(part(age, LIFTS, PEAKS))),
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

function drawFlying(d: Layer, finale: Finale) {
  const { won, age } = finale;
  const { x, y, swing } = flyAt(finale);
  const feet = Math.round(y) - d.oy;
  const scale = won ? 1 : lerp(TENT_SCALE, 1, part(age, LIFTS, 0.36));
  const hem = x - swing * 1.4;
  const over = feet - Math.round(HEM * scale);
  const shape = { open: spring(part(age, LIFTS, 0.4)) };
  drawCanopy(d, hem, over, shape);
  if (scale === 1) drawCords(d, [x, feet], [hem, over], shape);
  drawPose(d, x, feet, { pose: 'hang', ...lightOn(won) }, { scale });
}
const lightOn = (won: boolean) =>
  won ? ({ light: 'none', dawn: 1 } as const) : ({ light: 'moon', dawn: 0 } as const);

/** Pleased with himself, or curled up for the rest of the night. `age` counts from his landing. */
function drawSeated(d: Layer, x: number, y: number, won: boolean, age: number) {
  drawSinkingScarf(d, x, y, age);
  const slow = Math.max(0, age - 0.8);
  const moment = {
    up: Math.sin(slow * 1.8) > 0 ? 1 : 0,
    sway: Math.sin(slow * 1.1) > 0.3 ? 1 : 0,
    ...lightOn(won),
  };
  if (won) return drawPose(d, x, y, { pose: 'watch', ...moment }, { tall: kneesAt(age) });
  // He sinks down, and is on his belly before he's back up.
  const dozing = age > DOZES;
  const low = dozing ? 1 - part(age, DOZES, DOZES + 0.15) : part(age, DOZES - 0.12, DOZES);
  drawPose(
    d,
    x,
    y,
    { pose: dozing ? 'rest' : 'watch', eyes: dozing ? 'shut' : 'happy', ...moment },
    { tall: kneesAt(age) - 0.14 * low },
  );
}

const DAY_GRASS = [hex('#275040'), hex('#1b3834')];
const NIGHT_GRASS = [hex('#0e202c'), hex('#070f19')];
/** A dark bank right in front of us, so the links have something plain behind them. */
function drawGrass(d: Layer, { won, age, grass }: Finale) {
  const below = GRASS_UP * (1 - part(age, GRASS_IN, GRASS_IN + GRASS_FOR)) ** 3;
  const [tip, blades] = won ? DAY_GRASS : NIGHT_GRASS;
  for (let x = 0; x < d.w; x++) {
    const blade = hash(x >> 1, 7) > 0.6 ? 2 : hash(x, 8) > 0.6 ? 1 : 0;
    const top = Math.round(grass + below + noise(x * 0.06, 3) * 4) - blade;
    for (let y = Math.max(0, top); y < d.h; y++) d.data[y * d.w + x] = y < top + 2 ? tip : blades;
  }
}

/** Whether he's still where the ending left him, by the fire or in the tent. */
export const isAtCamp = ({ age }: Finale) => age < LIFTS;
/** The score with him on it. Drawn over everything. */
export function drawFinale(d: Layer, finale: Finale) {
  const { won, score, foot } = finale;
  const age = finale.age - LANDS;
  const give = Math.round(giveAt(age));
  const below = d.h + TITLE_HIGH + 8;
  drawScore(
    d,
    score,
    won,
    (n) => Math.round(lerp(below, foot, shownAt(finale.age, n))) + give - d.oy,
  );
  const seat = seatOf(finale);
  if (age >= 0) drawSeated(d, seat.x, seat.y + give - d.oy, won, age);
  else if (!isAtCamp(finale)) drawFlying(d, finale);
  drawGrass(d, finale);
}
