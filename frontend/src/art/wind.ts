import { clamp, hash, hex, line, mix, noise, ramp, rect, smooth, type Layer } from './draw';
import { DARK } from './palette';
import { isTent } from './tent';
import type { SceneView } from './view';

/** How cold it has got, 0 to 1. It starts a little after the fire begins to die. */
const coldness = (danger: number) => smooth(clamp((danger - 0.15) / 0.7));
/** How hard it blows on the flames, 0 to 1. It comes in gusts. */
export const gust = (t: number, danger: number) =>
  coldness(danger) * (0.45 + 0.55 * smooth(clamp(noise(t * 0.55, 3) * 1.9 - 0.35)));

const LEAVES = [ramp('#a8562f', '#e59a4c'), ramp('#85702f', '#c9ad55'), ramp('#96443a', '#cf6c44')];
export const AIR = hex('#a9bfdc');

/** A dry leaf, turning over as it goes. */
function drawLeaf(d: Layer, x: number, y: number, n: number, turn: number, dim: number) {
  const [dark, bright] = LEAVES[n % 3].map((color) => mix(color, DARK, dim));
  const side = Math.floor(turn) % 3;
  if (side === 0) {
    rect(d, x, y, 3, 1, bright);
    d.set(x + 1, y - 1, dark);
  } else line(d, x, y, x + 1, side === 1 ? y + 1 : y - 1, side === 1 ? dark : bright);
}

/** A thin line that shows where the air moves. It passes behind the tent. */
function drawAir(d: Layer, x: number, y: number, long: number, strength: number) {
  for (let j = 0; j < long; j++) {
    const up = Math.round(y + Math.sin((x + j) * 0.07) * 1.5);
    const end = j < long * 0.25 || j > long * 0.85;
    if (!isTent(x + j, up)) d.blend(x + j, up, AIR, strength * (end ? 0.12 : 0.24));
  }
}

type Wind = Pick<SceneView, 't' | 'danger' | 'fire'> & { width: number };
/** It brings leaves along the ground from the left, more of them as the fire dies. */
export function drawWind(d: Layer, { t, danger, fire, width }: Wind) {
  const cold = coldness(danger);
  if (!cold) return;
  const left = -30 - d.ox;
  const span = width + 60;
  for (let i = 0; i < 14; i++) {
    if (hash(i, 31) > cold * 1.1) continue;
    // Each one waits off the screen for a while before it comes past again.
    const gone = t * (46 + hash(i, 32) * 34) + hash(i, 33) * span * 3;
    const x = Math.round((gone % (span * 2)) + left);
    const y = Math.round(-34 + hash(i, 34) * 78 - Math.abs(Math.sin(gone * 0.06 + i)) * 9);
    const lit = clamp((1 - Math.hypot(x, y * 2) / 90) * fire * 1.6 + 0.15);
    drawLeaf(d, x, y, i, gone * 0.11, 0.3 * (1 - lit));
  }
  for (let i = 0; i < 5; i++) {
    const gone = t * 105 + hash(i, 41) * span * 4;
    const lap = Math.floor(gone / (span * 4));
    const y = -50 + hash(i + lap * 7, 42) * 88;
    drawAir(d, (gone % (span * 4)) + left, y, 16 + hash(i, 43) * 14, cold);
  }
}
