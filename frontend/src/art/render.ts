import type { Rarity } from '../../../shared/api';
import { BEAR_POSES, drawBear } from './bear';
import { rect, type Surface } from './draw';
import { drawFire, fireLogs, flameTongue, lightAt, stones } from './fire';
import { drawGround } from './ground';
import { drawCamps, drawHills } from './hills';
import { H, HZ, W } from './layout';
import { drawPile, LOGC, logRot } from './logs';
import { drawMug } from './mug';
import { T, type TimeOfDay } from './palette';
import { drawClouds, drawLights, drawSky } from './sky';
import { drawTent } from './tent';
import { drawTrees } from './trees';

/** Everything the picture depends on. */
export interface SceneView {
  time: TimeOfDay;
  /** Seconds, for movement. */
  t: number;
  /** 0 (out) to 1 (roaring). */
  fire: number;
  /** How many of the 20 campfires on the hills have gone out. */
  campsOut: number;
  asleep: boolean;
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

function addLight(data: Uint32Array, view: SceneView) {
  const flicker = 1 + 0.035 * Math.sin(view.t * 9) + 0.03 * Math.sin(view.t * 5.3);
  const reach = (30 + view.fire * 84) * flicker;
  for (let y = HZ + 14; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const level = lightAt(x, y, reach);
      if (!level) continue;
      const amount = 1 - (1 - T[view.time].glow) ** level;
      const color = data[y * W + x];
      const mix = (shift: number, target: number) => {
        const from = (color >> shift) & 255;
        return Math.round(from + (target - from) * amount) << shift;
      };
      data[y * W + x] = ((255 << 24) | mix(16, 64) | mix(8, 148) | mix(0, 255)) >>> 0;
    }
  }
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

function drawSnores(d: Surface, t: number) {
  for (let i = 0; i < 2; i++) {
    const p = (t * 0.45 + i * 0.5) % 1;
    if (p > 0.92) continue;
    const x = Math.round(82 + p * 10 + Math.sin(p * 7) * 2);
    const y = Math.round(142 - p * 28);
    const size = 3 + Math.round(p * 2);
    rect(d, x, y, size, 1, '#ffffff');
    rect(d, x, y + size - 1, size, 1, '#ffffff');
    for (let j = 1; j < size - 1; j++) d.set(x + size - 1 - j, y + j, '#ffffff');
  }
}

/** Draws the whole scene, back to front. */
export function renderScene(data: Uint32Array, view: SceneView) {
  const { time, t, fire } = view;
  const d = pixels(data, W, H);
  const { sky, land } = getStill(time);
  data.set(sky);
  drawLights(d, time, t);
  drawClouds(d, time, t);
  if (time === 'Night') drawShootingStar(d, t);
  for (let i = 0; i < data.length; i++) if (land[i]) data[i] = land[i];
  drawTrees(d, time, t);
  drawTent(d, time);
  if (fire > 0.04) addLight(data, view);
  drawCamps(d, time, t, view.campsOut);
  if (T[time].night) drawFireflies(d, t);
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
  drawBear(d, time, {
    ...(view.asleep
      ? BEAR_POSES.Asleep
      : view.falling.some((log) => log.y < 100)
        ? BEAR_POSES['Looking up']
        : BEAR_POSES.Watching),
    br: Math.sin(t * (view.asleep ? 1.3 : 2.1)) > 0,
    ear: t % 5.3 < 0.18 || (t % 5.3 > 0.34 && t % 5.3 < 0.5),
    fl: t * 2.2,
    fire,
    toast: view.toast,
  });
  if (view.asleep) drawSnores(d, t);
}
