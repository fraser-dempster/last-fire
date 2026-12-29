import type { Rarity } from '../../../shared/api';

export interface Spark {
  x: number;
  y: number;
  /** What's left of its life, from 1 to 0. */
  left: number;
}

/** Everything the picture depends on. Places are measured from the foot of the fire. */
export interface SceneView {
  /** Seconds, for movement. */
  t: number;
  /** 0 (out) to 1 (roaring). */
  fire: number;
  /** The last answer, and how much of its burst is left, from 1 to 0. */
  flare: { rarity: Rarity; left: number } | null;
  /** How much of the night has passed, 0 to 1. */
  night: number;
  /** How light the sky is, from 0 (night) to 1 (morning). */
  dawn: number;
  /** How close the fire is to going out, 0 to 1. Brings out the dark and what's in it. */
  danger: number;
  /** `age` is how many seconds ago it ended. */
  ending: { kind: 'sunrise' | 'caught'; age: number } | null;
  sparks: Spark[];
}

/** The title over the lake, before the camera comes down to the camp. */
export interface Opening {
  /** Where the letters stand. */
  y: number;
  /** Seconds since Start was pressed. 0 while he's still napping up there. */
  age: number;
  /** How far down the screen the fire is while the title shows, and once he's landed. */
  up: number;
  down: number;
  /** Seconds into How to play, where he hangs under his scarf. It runs backwards on the way out. */
  guide: number;
  /** How far down the screen his feet are while he hangs there, and how far down the words reach. */
  rest: number;
  words: number;
}
