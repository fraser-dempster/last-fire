import type { Rarity } from '../../../shared/api';
import { BEAR_POSES, drawBear } from './bear';
import { rect, type Surface } from './draw';
import { drawFire, fireLogs, flameTongue, stones } from './fire';
import { drawGround } from './ground';
import { drawHills } from './hills';
import { drawEyes } from './eyes';
import { BX, BY, H, W } from './layout';
import { addLight, drawGlow, LOWEST, type Low } from './light';
import { drawPile, LOGC, logRot } from './logs';
import { drawMug } from './mug';
import type { TimeOfDay } from './palette';
import { drawClouds, drawLights, drawSky } from './sky';
import { drawBreakfast, drawGuests, drawMorning } from './party';
import { drawTent, TENT } from './tent';
import { drawTrees } from './trees';

/** Everything the picture depends on. */
export interface SceneView {
  /** Seconds, for movement. */
  t: number;
  /** 0 (out) to 1 (roaring). */
  fire: number;
  /** How much of the night has passed, 0 to 1. */
  night: number;
  /** How light the sky is, from 0 (night) to 1 (morning). */
  dawn: number;
  /** How close the fire is to going out, 0 to 1. Brings out the dark and what's in it. */
  danger: number;
  /** `age` is how many seconds ago it ended. */
  ending: { kind: 'sunrise' | 'caught'; age: number } | null;
  /** How toasted the marshmallow is, 0 to 2. */
  toast: number;
  falling: { x: number; y: number; angle: number; rarity: Rarity }[];
  sparks: { x: number; y: number; color: string }[];
}

const colors = new Map<string, number>();
function toNumber(hex: string) {
  let value = colors.get(hex);
  if (value === undefined) {
    const rgb = parseInt(hex.slice(1), 16);
    value = ((255 << 24) | ((rgb & 255) << 16) | (rgb & 0xff00) | (rgb >> 16)) >>> 0;
    colors.set(hex, value);
  }
  return value;
}

export function pixels(data: Uint32Array, width: number, height: number, dx = 0, dy = 0): Surface {
  return {
    set(x, y, color) {
      x = Math.round(x) - dx;
      y = Math.round(y) - dy;
      if (x >= 0 && y >= 0 && x < width && y < height) data[y * width + x] = toNumber(color);
    },
  };
}

/** The parts that never move, drawn once per time of day. */
const still = new Map<TimeOfDay, { sky: Uint32Array; land: Uint32Array }>();
function getStill(time: TimeOfDay) {
  let layers = still.get(time);
  if (!layers) {
    layers = { sky: new Uint32Array(W * H), land: new Uint32Array(W * H) };
    drawSky(pixels(layers.sky, W, H), time);
    drawHills(pixels(layers.land, W, H), time);
    drawGround(pixels(layers.land, W, H), time);
    still.set(time, layers);
  }
  return layers;
}

function drawFireflies(d: Surface, t: number) {
  for (let i = 0; i < 7; i++) {
    if (Math.sin(t * 1.6 + i * 2.1) < 0.2) continue;
    const x = i * 29 + 12 + Math.sin(t * 0.5 + i) * 9;
    d.set(x, 104 + ((i * 17) % 80) + Math.sin(t * 0.8 + i * 2) * 5, '#e6f58a');
  }
}

function drawShootingStar(d: Surface, t: number) {
  const age = t % 17;
  if (age > 0.7) return;
  for (let i = 0; i < 9; i++)
    d.set(30 + age * 95 - i, 12 + age * 30 - i * 0.32, i < 3 ? '#ffffff' : '#7f8dc4');
}

const RUN_FROM = 0.5;
const RUN_FOR = 1.3;
/** The bear drops everything and runs for the tent. */
function drawRunningBear(d: Surface, time: TimeOfDay, t: number, age: number) {
  const k = Math.min(1, Math.max(0, (age - RUN_FROM) / RUN_FOR));
  if (k >= 1) return;
  drawBear(
    d,
    time,
    { empty: true, fl: t * 9, fire: 0 },
    {
      dx: Math.round((TENT.x + 9 - (BX + 17)) * k),
      dy: Math.round((TENT.y - (BY + 37)) * k - (k ? Math.abs(Math.sin(k * 14)) * 5 : 0)),
      scale: 1 - 0.45 * k,
      flip: k > 0,
    },
  );
}
function drawHidingBear(d: Surface, t: number) {
  if (t % 2.7 < 0.15) return;
  const x = TENT.x + 6 + (Math.floor(t * 14) % 2);
  for (const eye of [x, x + 6]) {
    rect(d, eye, TENT.y - 15, 3, 3, '#ffffff');
    d.set(eye + 1, TENT.y - 14, '#1d1120');
    d.set(eye + 1, TENT.y - 13, '#1d1120');
  }
}

/** The sky with everything in it, before the land covers it. */
const air = new Uint32Array(W * H);
/** Draws the whole scene at one time of day, back to front. */
function drawScene(data: Uint32Array, time: 'Night' | 'Dawn', view: SceneView) {
  const { t, fire, ending } = view;
  const d = pixels(data, W, H);
  const still = getStill(time);
  const caught = ending?.kind === 'caught' ? ending.age : null;
  const sunrise = ending?.kind === 'sunrise' ? ending.age : null;
  data.set(still.sky);
  drawLights(d, time, t, Math.round(lowAt(view)[time]));
  drawClouds(d, time, t);
  if (time === 'Night') drawShootingStar(d, t);
  air.set(data);
  for (let i = 0; i < data.length; i++) if (still.land[i]) data[i] = still.land[i];
  drawTrees(d, time, t, false);
  drawTent(d, time, caught !== null && caught > 2.5 && t % 1.1 < 0.4 ? Math.floor(t * 14) % 2 : 0);
  drawTrees(d, time, t, true);
  addLight(data, { air, land: still.land }, { time, t, fire, gloom: view.danger });
  if (time === 'Night') drawFireflies(d, t);
  if (sunrise === null) drawEyes(d, t, view.danger, caught);
  if (caught !== null && caught > RUN_FROM + RUN_FOR) drawHidingBear(d, t);
  stones(d, false);
  fireLogs(d, fire);
  for (const log of view.falling) {
    const step = Math.PI / 8;
    logRot(d, log.x, log.y, 18, 6, Math.round(log.angle / step) * step, LOGC[log.rarity]);
  }
  drawFire(d, fire, t);
  flameTongue(d, fire, t);
  stones(d, true);
  for (const spark of view.sparks) d.set(spark.x, spark.y, spark.color);
  drawPile(d);
  drawMug(d, t);
  if (sunrise !== null) {
    drawGuests(d, t, sunrise);
    if (sunrise > 4) drawBreakfast(d, t, 116, 170);
    const hop = Math.round(Math.abs(Math.sin(t * 5)) * 6);
    drawBear(
      d,
      time,
      { cheer: true, fl: t * 6, fire },
      { dx: 0, dy: -hop, flip: Math.floor((t * 5) / Math.PI / 2) % 2 > 0 },
    );
    drawMorning(d, t, sunrise);
  } else if (caught !== null) drawRunningBear(d, time, t, caught);
  else
    drawBear(d, time, {
      ...BEAR_POSES[view.falling.some((log) => log.y < 100) ? 'Looking up' : 'Watching'],
      br: Math.sin(t * (2.1 + view.danger * 6)) > 0,
      ear: t % 5.3 < 0.18 || (t % 5.3 > 0.34 && t % 5.3 < 0.5),
      fl: t * 2.2,
      fire,
      toast: view.toast,
    });
}

/** The moon sets through the night, then the sun rises. */
const lowAt = ({ night, dawn }: SceneView): Low => ({
  Night: LOWEST.Night * night ** 1.5,
  Dawn: LOWEST.Dawn * (1 - dawn),
});

const other = new Uint32Array(W * H);
export function renderScene(data: Uint32Array, view: SceneView) {
  const dawn = Math.round(view.dawn * 256);
  if (dawn >= 256) return drawScene(data, 'Dawn', view);
  drawScene(data, 'Night', view);
  if (!dawn) return;
  // Fade between two drawings, two color channels at a time.
  drawScene(other, 'Dawn', view);
  for (let i = 0; i < data.length; i++) {
    const a = data[i];
    const b = other[i];
    if (a === b) continue;
    const redBlue = ((a & 0xff00ff) * (256 - dawn) + (b & 0xff00ff) * dawn) >>> 8;
    const green = ((a & 0xff00) * (256 - dawn) + (b & 0xff00) * dawn) >>> 8;
    data[i] = (0xff000000 | (redBlue & 0xff00ff) | (green & 0xff00)) >>> 0;
  }
}

/** Draws the soft light that goes over the scene. */
export const renderGlow = (context: CanvasRenderingContext2D, view: SceneView) =>
  drawGlow(context, { ...view, low: lowAt(view) }, (data) => pixels(data, W, H));
