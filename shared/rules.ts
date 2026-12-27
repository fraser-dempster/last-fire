/**
 * The rules of the fire. The game uses them to draw the fire and the backend uses them to work
 * out the official time, so tune the numbers here and nowhere else.
 */
import type { Rarity } from './api.ts';

/** Keep the fire going this long and the sun comes up. */
export const NIGHT_SECONDS = 150;
export const START_SECONDS = 30;
/** The most the fire can hold, so nobody can stockpile early and coast to sunrise. */
export const MAX_SECONDS = 60;
export const SECONDS_ADDED: Record<Rarity, number> = {
  common: 1,
  uncommon: 3,
  rare: 5,
  epic: 10,
  legendary: 15,
};
/** Most common first. */
export const RARITIES = Object.keys(SECONDS_ADDED) as Rarity[];
/** Shortest gap between two logs, in seconds. Just enough to see each one land. */
export const LOG_GAP = 0.3;

export interface Log {
  /** Seconds since the run started. */
  at: number;
  rarity: Rarity;
}

/** Fuel left at `time`, from 0 to MAX_SECONDS, and when the fire goes out if no more logs land. */
export function fireAt(logs: Log[], time: number): { fuel: number; outAt: number } {
  let outAt = START_SECONDS;
  for (const log of logs) {
    if (log.at > time || outAt <= log.at) break;
    outAt = Math.min(log.at + MAX_SECONDS, outAt + SECONDS_ADDED[log.rarity]);
  }
  return { fuel: Math.max(0, outAt - time), outAt };
}

/** How long the bear lasts with these logs. The night is over at NIGHT_SECONDS. */
export const burnTime = (logs: Log[]) =>
  Math.min(NIGHT_SECONDS, fireAt(logs, logs.at(-1)?.at ?? 0).outAt);
