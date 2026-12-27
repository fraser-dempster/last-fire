/**
 * The rules of the fire. The game uses them to draw the fire and the backend uses them to work
 * out the official time, so tune the numbers here and nowhere else.
 */
import type { Rarity } from './api.ts';

export const START_SECONDS = 10;
export const MAX_SECONDS = 15;
export const SECONDS_ADDED: Record<Rarity, number> = { common: 3, uncommon: 5, rare: 8 };
/** The fire burns this much faster... */
export const SPEED_UP_BY = 0.25;
/** ...every time this many seconds pass. */
export const SPEED_UP_EVERY = 15;
/** Shortest gap between two logs, in seconds. */
export const LOG_GAP = 1.5;

export interface Log {
  /** Seconds since the run started. */
  at: number;
  rarity: Rarity;
}

const speedAt = (time: number) => 1 + SPEED_UP_BY * Math.floor(time / SPEED_UP_EVERY);
const nextSpeedUp = (time: number) => (Math.floor(time / SPEED_UP_EVERY) + 1) * SPEED_UP_EVERY;

function burned(from: number, to: number): number {
  let total = 0;
  for (let time = from; time < to;) {
    const end = Math.min(to, nextSpeedUp(time));
    total += (end - time) * speedAt(time);
    time = end;
  }
  return total;
}

function emptyAt(from: number, fuel: number): number {
  for (let time = from; ;) {
    const end = nextSpeedUp(time);
    const cost = (end - time) * speedAt(time);
    if (cost >= fuel) return time + fuel / speedAt(time);
    fuel -= cost;
    time = end;
  }
}

/** Fuel left at `time`, from 0 to MAX_SECONDS, and when the fire goes out if no more logs land. */
export function fireAt(logs: Log[], time: number): { fuel: number; outAt: number } {
  let fuel = START_SECONDS;
  let now = 0;
  for (const log of logs) {
    if (log.at > time) break;
    const outAt = emptyAt(now, fuel);
    if (outAt <= log.at) return { fuel: 0, outAt };
    fuel = Math.min(MAX_SECONDS, fuel - burned(now, log.at) + SECONDS_ADDED[log.rarity]);
    now = log.at;
  }
  const outAt = emptyAt(now, fuel);
  return { fuel: outAt <= time ? 0 : fuel - burned(now, time), outAt };
}

/** How long the fire lasts with these logs. */
export const burnTime = (logs: Log[]) => fireAt(logs, logs.at(-1)?.at ?? 0).outAt;
