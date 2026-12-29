import { coat } from './bear';
import { line, mix, type Layer } from './draw';

const CLOTH = coat(0);
const LIT = mix(CLOTH.scarf, CLOTH.stripe, 0.35);
/** His paws, from the spot he stands on. */
const PAWS = { out: 11.5, up: 25 };

/** How full of air it is, and how far it's spread to hold the words, both from 0 to 1. */
interface Shape {
  open: number;
  spread?: number;
  slant?: number;
}
const halfWidth = ({ open, spread = 0 }: Shape) => 5 + 14 * open + 30 * spread;

/** His scarf with air in it. (x, y) is the middle of its hem. */
export function drawCanopy(d: Layer, x: number, y: number, shape: Shape) {
  const { open, spread = 0, slant = 0 } = shape;
  const wide = halfWidth(shape);
  const high = 3 + 8 * open + 9 * spread;
  // The stripes move out to its ends, to leave room for the words.
  const stripeAt = 0.6 + 0.26 * spread;
  const stripeWide = 0.1 - 0.055 * spread;
  for (let i = -Math.round(wide); i <= wide; i++) {
    const k = i / (wide + 0.5);
    const top = Math.round(high * Math.sqrt(1 - k * k));
    // Scallops along the hem, one for each panel of cloth.
    const hem = Math.round(Math.abs(Math.cos(k * Math.PI * 2.5)) * 1.4 * open);
    const stripe = Math.abs(Math.abs(k) - stripeAt) < stripeWide;
    const crest = k > -0.5 && k < 0.75;
    for (let up = hem - 1; up <= top; up++) {
      const shaded = k < -0.7 - 0.2 * spread || up <= hem;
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
  shape: Shape,
) {
  const out = halfWidth(shape) - 2;
  for (const side of [-1, 1])
    line(d, x + side * PAWS.out, y - PAWS.up, hemX + side * out, hemY, CLOTH.stripe);
}
