import { coat } from './bear';
import { line, mix, type Layer } from './draw';

const CLOTH = coat(0);
const LIT = mix(CLOTH.scarf, CLOTH.stripe, 0.35);
/** His paws, from the spot he stands on. */
const PAWS = { out: 11.5, up: 25 };

/** His scarf with air in it. (x, y) is the middle of its hem, and `open` goes from 0 to 1. */
export function drawCanopy(d: Layer, x: number, y: number, open: number, slant = 0) {
  const wide = 5 + 14 * open;
  const high = 3 + 8 * open;
  for (let i = -Math.round(wide); i <= wide; i++) {
    const k = i / (wide + 0.5);
    const top = Math.round(high * Math.sqrt(1 - k * k));
    // Scallops along the hem, one for each panel of cloth.
    const hem = Math.round(Math.abs(Math.cos(k * Math.PI * 2.5)) * 1.4 * open);
    const stripe = Math.abs(Math.abs(k) - 0.6) < 0.1;
    const crest = k > -0.5 && k < 0.75;
    for (let up = hem - 1; up <= top; up++) {
      const shaded = k < -0.7 || up <= hem;
      const color = stripe
        ? CLOTH.stripe
        : shaded
          ? CLOTH.fold
          : crest && up >= top - 1
            ? LIT
            : CLOTH.scarf;
      d.set(Math.round(x) + i, Math.round(y) - up + Math.round(k * slant), color);
    }
  }
}

/** From his paws, where he hangs at (x, y), up to the hem. */
export function drawCords(
  d: Layer,
  [x, y]: [number, number],
  [hemX, hemY]: [number, number],
  open: number,
) {
  for (const side of [-1, 1])
    line(d, x + side * PAWS.out, y - PAWS.up, hemX + side * (5 + 12 * open), hemY, CLOTH.stripe);
}
