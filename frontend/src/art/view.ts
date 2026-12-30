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
  /** How much higher than that the flames leap for an answer. */
  leap: number;
  /** Seconds since each honey that went in lately. */
  honeys: number[];
  /** Seconds since the honey the bees came for. */
  bees: number | null;
  /** Whether Cubby is pleased with what the fire gave him. */
  happy: boolean;
  /** Whether to leave out what flies about, for people who asked for less movement. */
  calm?: boolean;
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

/** The score in the sky. Cubby flies up to it on his scarf, or stays in his tent if the fire is out. */
export interface Finale {
  won: boolean;
  /** With its commas. */
  score: string;
  /** Seconds since the camera set off. */
  age: number;
  /** How far down the screen the score stands, and where the grass under the links starts
   * if he survived. */
  foot: number;
  grass: number;
  /** How far down the screen the fire is when the camera sets off, and once it's there. */
  from: number;
  to: number;
}
