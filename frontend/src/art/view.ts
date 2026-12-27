import type { Rarity } from '../../../shared/api';
import type { Color } from './draw';

export interface Spark {
  x: number;
  y: number;
  /** Speed in art pixels a second. Fast ones leave a streak. */
  vx: number;
  vy: number;
  /** What's left of its life, from 1 to 0. */
  left: number;
  /** Hottest first. */
  colors: Color[];
}

/** Everything the picture depends on. Places are measured from the foot of the fire. */
export interface SceneView {
  /** Seconds, for movement. */
  t: number;
  /** 0 (out) to 1 (roaring). */
  fire: number;
  /** The last log to land, and how much of its burst is left, from 1 to 0. */
  flare: { rarity: Rarity; left: number } | null;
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
  sparks: Spark[];
}
