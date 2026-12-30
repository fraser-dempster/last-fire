/**
 * The agreement between the game and the backend.
 * Change it together: both sides import these types, so a mismatch fails `npm run typecheck`.
 */
/** From the answers everyone thinks of to the ones hardly anyone does. */
export type Rarity = 'common' | 'uncommon' | 'rare' | 'legendary';

/** GET /api/today */
export interface Today {
  date: string;
  prompt: string;
  campers: Campers;
}

/** Real finishing times, for showing how many players you've outlasted so far. */
export interface Campers {
  /** Which players these are. `none` means nobody has finished a run yet. */
  basis: 'today' | 'all' | 'none';
  /** 20 times in seconds. Passing the first means you outlasted 5% of campers, and so on. */
  times: number[];
}

/** POST /api/runs */
export interface StartRunRequest {
  deviceId: string;
}
export interface StartRunResponse {
  runId: string;
  /** This player's night is over. Finishing the run again gives its result. */
  played: boolean;
  /** Only while the fire is still burning, for someone who left and came back. */
  night?: Night;
}

/**
 * POST /api/runs/:id/start starts the clock. Asking again doesn't restart it, so it's also how the
 * game catches up after losing its connection.
 */
export interface Night {
  /** Seconds since the clock started. It never stops, whether or not the player is there. */
  elapsed: number;
  /** Every log that landed, in order, and how many seconds in. */
  logs: { at: number; rarity: Rarity }[];
}

/** POST /api/runs/:id/answers */
export interface AnswerRequest {
  text: string;
}
export type AnswerResponse =
  | { result: 'accepted'; name: string; rarity: Rarity }
  | { result: 'repeat'; name: string }
  /** The suggestion is a listed spelling a letter or two away. It only counts if the player sends it. */
  | { result: 'unknown'; suggestion?: string }
  | { result: 'too_fast' | 'finished' };

/** POST /api/runs/:id/finish */
export interface FinishResponse {
  /** NIGHT_SECONDS means the bear survived. */
  seconds: number;
  /** Whole percent, or null when there is nobody to compare with. Never made up. */
  outlasted: number | null;
  basis: Campers['basis'];
  /** Every log that landed, in order. */
  rarities: Rarity[];
  score: Score;
}

export interface Score {
  /** The points for every answer, plus the two bonuses below. */
  total: number;
  /** The bonus for surviving the night, or 0. */
  survived: number;
  /** The bonus for winning early, or 0. */
  early: number;
}

/** One day's answers. This is what the answer maker produces and `npm run answers import` reads. */
export interface PromptFile {
  /** YYYY-MM-DD */
  date: string;
  prompt: string;
  answers: {
    name: string;
    aliases?: string[];
    rarity: Rarity;
    /** How well known it is, if we measured it. Higher is more familiar. */
    familiarity?: number;
  }[];
}
