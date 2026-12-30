/** The time in seconds, for everything that moves. */
export const clock = () => performance.now() / 1000;

/** 30 drawings a second. Unlike 24, it fits evenly into screens that refresh 30, 60 or 120 times. */
const FRAME_TIME = 1000 / 30;
/** Screens aren't exactly on time. Skipping a refresh for being a hair early would show. */
const EARLY = 4;

/** Whether to draw again, given when the screen refreshed now and when we last drew, in ms. */
export const isDue = (now: number, last: number) => now - last >= FRAME_TIME - EARLY;

/** Tells whether each thing it's given is any different from the one before. */
export function spotChanges() {
  let last: string | undefined;
  return (next: unknown) => {
    const before = last;
    last = JSON.stringify(next);
    return last !== before;
  };
}
