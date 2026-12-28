import { expect, test } from 'vitest';
import { MAX_SECONDS, NIGHT_SECONDS } from '../../shared/rules';
import { Campfire } from '../src/game/campfire';

const FRAME = 1 / 24;
/** A fire that has burned for `seconds` without an answer. */
function burnFor(seconds: number) {
  const fire = new Campfire();
  fire.start(0);
  for (let now = 0; now < seconds; now += FRAME) fire.step(FRAME, now);
  return fire;
}
const answers = (fire: Campfire) => fire.labels().filter((label) => label.kind === 'answer');

test('everything an answer does happens at the same moment', () => {
  const fire = burnFor(14);
  const before = fire.view(14);
  expect(fire.labels()).toEqual([]);
  expect(fire.shake).toBe(0);
  fire.addLog('Hedgehog', 'rare', 14);
  const after = fire.view(14);
  expect(fire.labels().map((label) => label.text)).toEqual(['Hedgehog +110', '+8s']);
  expect(fire.shake).not.toBe(0);
  expect(after.fire).toBeGreaterThan(before.fire + 0.1);
  expect(after.flare?.left).toBe(1);
  expect(after.sparks.length).toBeGreaterThan(0);
  // The dark is on its way back out by the next frame, and all the way out soon after.
  fire.step(FRAME, 14);
  expect(fire.view(14).danger).toBeLessThan(before.danger);
  for (let i = 1; i < 10; i++) fire.step(FRAME, 14 + i * FRAME);
  expect(fire.view(14).danger).toBeLessThan(before.danger - 0.2);
});

test('the score adds up as answers land', () => {
  const fire = burnFor(5);
  expect(fire.points).toBe(0);
  fire.addLog('Cactus', 'common', 5);
  fire.addLog('Hedgehog', 'legendary', 5);
  expect(fire.points).toBe(230);
});

test('the shake goes from side to side and dies down', () => {
  const fire = burnFor(5);
  fire.addLog('Hedgehog', 'legendary', 5);
  const shakes = [fire.shake];
  for (let i = 0; i < 12; i++) {
    fire.step(FRAME, 5 + i * FRAME);
    shakes.push(fire.shake);
  }
  expect(Math.min(...shakes)).toBeLessThan(0);
  expect(Math.max(...shakes)).toBe(4);
  expect(shakes.at(-1)).toBe(0);
});

test('sparks only ever rise, so nothing falls on the fire', () => {
  const fire = burnFor(5);
  fire.addLog('Hedgehog', 'legendary', 5);
  const height = () => Math.max(...fire.view(5).sparks.map((spark) => spark.y));
  let lowest = height();
  for (let i = 0; i < 8; i++) {
    fire.step(FRAME, 5);
    expect(height()).toBeLessThanOrEqual(lowest);
    lowest = height();
  }
});

test('an answer stays for a couple of seconds, or until the next one', () => {
  const fire = burnFor(5);
  fire.addLog('Hedgehog', 'rare', 5);
  for (let i = 0; i < 48; i++) fire.step(FRAME, 5 + i * FRAME);
  expect(answers(fire)).toHaveLength(1);
  fire.addLog('Cactus', 'common', 7);
  expect(answers(fire).map((label) => label.text)).toEqual(['Cactus +30']);
  expect(answers(fire)[0].leaving).toBe(false);
  for (let i = 0; i < 62; i++) fire.step(FRAME, 7 + i * FRAME);
  expect(answers(fire)[0].leaving).toBe(true);
  for (let i = 0; i < 10; i++) fire.step(FRAME, 10 + i * FRAME);
  expect(answers(fire)).toEqual([]);
});

test('the rest of the night is skipped once the fire will last until sunrise', () => {
  const fire = burnFor(15);
  for (let i = 0; i < 3; i++) fire.addLog('Hedgehog', 'legendary', 15);
  // The fire can't hold a whole night, so it can only be won once some of it has passed.
  let now = NIGHT_SECONDS - MAX_SECONDS + 5;
  for (let i = 0; i < 6; i++) fire.addLog('Hedgehog', 'legendary', now);
  expect(fire.survived).toBe(true);
  const from = fire.untilSunrise(now);
  expect(from).toBeGreaterThan(50);
  let last = from;
  let dawn = fire.view(now).dawn;
  while (!fire.isDone(now)) {
    now += FRAME;
    fire.step(FRAME, now);
    // The clock runs down quickly, but never jumps, and the sky gets lighter with it.
    expect(last - fire.untilSunrise(now)).toBeLessThan(from / 40);
    expect(fire.view(now).dawn).toBeGreaterThanOrEqual(dawn);
    last = fire.untilSunrise(now);
    dawn = fire.view(now).dawn;
    expect(now).toBeLessThan(38);
  }
  fire.end(now);
  expect(fire.elapsed(now)).toBeCloseTo(NIGHT_SECONDS);
  expect(fire.view(now).ending?.kind).toBe('sunrise');
});

test('the night is not skipped while the fire could still go out', () => {
  const fire = burnFor(5);
  fire.addLog('Hedgehog', 'legendary', 5);
  for (let i = 1; i <= 24; i++) fire.step(FRAME, 5 + i * FRAME);
  expect(fire.survived).toBe(false);
  expect(fire.elapsed(6)).toBe(6);
});

test('coming back later shows how the night ended', () => {
  for (const [seconds, kind] of [
    [NIGHT_SECONDS, 'sunrise'],
    [23, 'caught'],
  ] as const) {
    const fire = new Campfire();
    fire.showEnding(seconds, 100);
    for (let i = 0; i < 48; i++) fire.step(FRAME, 100 + i * FRAME);
    expect(fire.survived).toBe(kind === 'sunrise');
    expect(fire.elapsed(102)).toBeCloseTo(seconds);
    const { ending, fire: size, dawn } = fire.view(102);
    expect(ending?.kind).toBe(kind);
    expect(size > 0.1).toBe(kind === 'sunrise');
    expect(dawn > 0.5).toBe(kind === 'sunrise');
  }
});
