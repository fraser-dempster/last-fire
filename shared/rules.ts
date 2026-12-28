/**
 * The rules of the fire. The game uses them to draw the fire and the backend uses them to work
 * out the official time, so tune the numbers here and nowhere else.
 */
import type { Rarity, Score } from './api.ts';

/** Keep the fire going this long and the sun comes up. */
export const NIGHT_SECONDS = 90;
export const START_SECONDS = 20;
/** The most the fire can hold, so nobody can stockpile early and coast to sunrise. */
export const MAX_SECONDS = 60;
export const SECONDS_ADDED: Record<Rarity, number> = {
  common: 3,
  uncommon: 5,
  rare: 8,
  legendary: 12,
};
/** What each answer scores. */
export const POINTS: Record<Rarity, number> = {
  common: 30,
  uncommon: 60,
  rare: 110,
  legendary: 200,
};
export const SURVIVED_POINTS = 300;
/** For each second left until sunrise when the night is won. */
export const EARLY_POINTS = 10;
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

/** Points for the answers alone, without the bonuses for how the night ends. */
export const answerPoints = (logs: Log[]) =>
  logs.reduce((sum, { rarity }) => sum + POINTS[rarity], 0);

export function scoreOf(logs: Log[]): Score {
  const won = burnTime(logs) >= NIGHT_SECONDS;
  const survived = won ? SURVIVED_POINTS : 0;
  // No more logs are taken once the night is won, so the last one is what won it.
  const secondsLeft = won ? Math.floor(NIGHT_SECONDS - logs.at(-1)!.at) : 0;
  const early = secondsLeft * EARLY_POINTS;
  return { total: answerPoints(logs) + survived + early, survived, early, secondsLeft };
}
