import { clamp, hash, hex, mix, noise, type Layer } from './draw';
import type { Land } from './land';
import { HORIZON } from './layout';
import { HAZE, LAKE } from './palette';

/** Where the water starts, under the far trees. */
const FAR_SHORE = HORIZON + 5;
/** Where our own shore starts. It curls up at both sides, so the lake sits in a bay. */
export const shoreAt = (x: number) =>
  Math.round(-28 + noise(x * 0.045, 12) * 5 - clamp((Math.abs(x) - 84) / 90) * 13);

/** Still water in long flat strokes, darkest under the far trees, with haze along the far shore. */
export function paintLake(land: Land) {
  for (let x = land.left; x < land.right; x++) {
    const shore = shoreAt(x);
    for (let y = FAR_SHORE; y < shore; y++) {
      const deep = y - FAR_SHORE;
      const stroke = noise(x * 0.045 + hash(y, 5) * 60, y * 1.7);
      const shade = deep < 5 + noise(x * 0.09, 40) * 6 ? 0 : 1;
      land.water(x, y, LAKE, shade + (stroke > 0.86 ? 2 : stroke > 0.68 ? 1 : 0));
    }
    const thick = noise(x * 0.035, 71) * 7 - 1;
    for (let k = 0; k < thick; k++)
      land.set(x, FAR_SHORE - 1 - k, HAZE, k > thick - 2 || noise(x * 0.1, k) > 0.6 ? 1 : 0);
  }
}

const MOONLIGHT = hex('#eef0dc');
const SUNLIGHT = hex('#fff2b8');
const FIRELIGHT = [hex('#e0803c'), hex('#a8523a')];
/** How often the light on the water moves, each second. */
const RIPPLES = 5;

/** Broken strokes of light under the moon or the sun at `x`, if one is out, and behind the fire. */
export function drawLakeLight(
  d: Layer,
  land: Land,
  { t, x, dawn, fire }: { t: number; x: number | null; dawn: number; fire: number },
) {
  const beat = Math.floor(t * RIPPLES);
  const glint = (from: number, to: number, y: number, light: number, amount: number) => {
    for (let i = Math.round(from); i <= to; i++)
      if (land.isWater(i, y)) d.set(i, y, mix(d.get(i, y), light, amount));
  };
  const bright = dawn < 0.5 ? 1 - dawn * 1.8 : (dawn - 0.5) * 1.8;
  for (let y = FAR_SHORE; y < -20; y++) {
    const near = (y - FAR_SHORE) / 32;
    if (x !== null && y % 2) {
      // Wide under the far shore, then thinner strokes that wander as they come closer.
      const wobble = noise(y * 1.9, beat * 0.45);
      const middle = x + (noise(y * 1.3 + 50, beat * 0.3) - 0.5) * (2 + near * 9);
      const half = (1 - near * 0.6) * (4 + wobble * 6);
      const light = dawn < 0.5 ? MOONLIGHT : SUNLIGHT;
      if (wobble > near * 0.45) glint(middle - half, middle + half, y, light, bright * 0.85);
    }
    // The fire is on our side of the water, so only the shallows catch it.
    const warm = noise(y * 2.3 + 9, beat * 0.6);
    if (y > -46 && warm > 0.45) {
      const wide = warm * 30 * fire * (0.4 + near);
      const lean = (noise(y * 1.7, beat * 0.4 + 30) - 0.5) * 22;
      glint(lean - wide, lean + wide, y, FIRELIGHT[near > 0.7 ? 0 : 1], 0.6 * (1 - dawn));
    }
  }
}
