import { drawBear, type BearState } from './bear';
import { clamp, Layer } from './draw';
import { BEAR, TENT } from './layout';
import { AIR } from './wind';

type Bear = Omit<BearState, 'pose'>;
/** How much danger it takes for his scarf to blow, for him to hunch down, and to start shivering. */
const BLOWS = 0.28;
const SINKS = 0.44;
const HUNCHES = 0.55;
/** How far down he goes, in pixels. */
const LOW = 5;
/** From here on he can see his breath. */
const FREEZES = 0.68;

/** The colder it gets, the closer he shuffles to the fire. */
export const seatIn = (danger: number) =>
  BEAR.x + 2 * Math.round(4 * clamp((danger - HUNCHES - 0.04) / 0.32));
/** A pixel from side to side, in fits that get longer until he can't stop. */
function shiver(t: number, danger: number) {
  const fit = 0.25 + 0.75 * clamp((danger - HUNCHES) / 0.35);
  return (t % 1.5) / 1.5 < fit ? Math.floor(t * 15) % 2 : 0;
}

/** A puff that the wind carries off. */
function drawBreath(d: Layer, x: number, y: number, t: number) {
  const k = t % 1.7;
  if (k > 1) return;
  const r = 1.2 + k * 2;
  const cx = Math.round(x + 17 + k * 16);
  const cy = Math.round(y - 13 - k * 5);
  const thick = k < 0.15 ? 0.16 : k < 0.45 ? 0.36 : k < 0.75 ? 0.24 : 0.12;
  for (let j = -3; j <= 3; j++)
    for (let i = -4; i <= 4; i++)
      if (Math.hypot(i, j * 1.3) <= r || Math.hypot(i + 2.4, j - 0.8) <= r * 0.65)
        d.blend(cx + i, cy + j, AIR, thick);
}

/** By the fire. First only his scarf blows, then he hunches up, shuffles closer and shivers. */
export function drawColdBear(d: Layer, bear: Bear) {
  const { t, danger } = bear;
  if (danger < HUNCHES) {
    const low = Math.round(LOW * clamp((danger - SINKS) / (HUNCHES - SINKS)));
    return drawBear(d, BEAR.x, BEAR.y, { ...bear, pose: danger > BLOWS ? 'windy' : 'watch', low });
  }
  const x = seatIn(danger);
  drawBear(d, x + shiver(t, danger), BEAR.y, { ...bear, pose: 'windy', low: LOW });
  if (danger > FREEZES) drawBreath(d, x, BEAR.y, t);
}

/** When he gives up on the fire, and how long he takes to be out of sight in the tent. */
const RUNS = 0.6;
const RUN_FOR = 1.4;
/** By now he has found the lamp. */
export const LAMP_ON = RUNS + RUN_FOR + 0.3;
/** How small he is over by the tent. */
const FAR = 0.62;
/** Once his middle is this far past the door's, the flap hides all of him. */
const INSIDE = 15;

/** Where he is on his way to the tent, and how big. `k` goes from 0 to 1. */
export function runAt(k: number) {
  const far = k ** 1.15;
  // He's behind the ashes before he's across.
  const back = clamp(far * 1.25);
  const from = seatIn(1);
  return {
    x: from + (TENT.x + INSIDE - from) * far,
    y: BEAR.y + (TENT.y - BEAR.y) * back - Math.abs(Math.sin(k * 17)) * 3,
    scale: 1 - (1 - FAR) * back,
  };
}
/** The wind takes his scarf off him this far into the run. */
const TAKEN = 0.68;
export const SCARF_OFF = RUNS + RUN_FOR * TAKEN;
/** Where his neck is just then. */
const { x: NECK, y: FEET } = runAt(TAKEN);
export const SCARF_AT: [number, number] = [NECK - 2, FEET - 6];
/** Leaves out what's behind the flap, so he goes in through the door. */
function drawAtDoor(d: Layer, paint: (own: Layer) => void) {
  const own = new Layer(64, 44, 48, 38);
  paint(own);
  for (let y = -38; y < 6; y++)
    for (let x = -48; x <= 4; x++) {
      const color = own.get(x, y);
      if (color) d.set(TENT.x + x, TENT.y + y, color);
    }
}
/** A last look at the ashes, then he runs behind them and into the tent. */
export function drawFleeingBear(d: Layer, bear: Bear, age: number) {
  if (age < RUNS) {
    // He gets up just before he goes.
    const low = Math.round(LOW * clamp((RUNS - age) / 0.16));
    const x = seatIn(1) + (low < LOW ? 0 : shiver(bear.t, 1));
    return drawBear(d, x, BEAR.y, { ...bear, pose: 'windy', low });
  }
  const k = (age - RUNS) / RUN_FOR;
  if (k >= 1) return;
  const { x, y, scale } = runAt(k);
  const run = { ...bear, pose: k < TAKEN ? 'run' : 'bareRun' } as const;
  if (x < TENT.x - 12) drawBear(d, x, y, run, { scale });
  else drawAtDoor(d, (own) => drawBear(own, x - TENT.x, y - TENT.y, run, { scale }));
}
