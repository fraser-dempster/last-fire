/**
 * Where things stand, in art pixels. Everything is measured from the foot of the fire, which is
 * (0, 0), so the scene can be any size and shape. Up is negative.
 */
export const HORIZON = -58;
/** Across the fire from the tent. */
export const BEAR = { x: -35, y: -7 };
export const TENT = { x: 46, y: -14 };
export const PILE = { x: 34, y: 12 };
/** The sun, once it's up. */
export const SUN = { x: -14, y: HORIZON - 62 };

/** How far down the screen the words at the top reach while playing. */
export const WORDS_END = 58;

/** What part of the world is on screen: its size in art pixels, and where the fire is in it. */
export interface Frame {
  w: number;
  h: number;
  x: number;
  y: number;
}
