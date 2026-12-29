/**
 * Where things stand, in art pixels. Everything is measured from the foot of the fire, which is
 * (0, 0), so the scene can be any size and shape. Up is negative.
 */
export const HORIZON = -58;
/** Across the fire from the tent. */
export const BEAR = { x: -47, y: -13 };
export const TENT = { x: 46, y: -14 };
export const PILE = { x: 56, y: 22 };

/** The furthest down the screen the fire ever is, as a share of its height. */
export const FIRE_LOWEST = 0.74;

/** What part of the world is on screen: its size in art pixels, and where the fire is in it. */
export interface Frame {
  w: number;
  h: number;
  x: number;
  y: number;
}
