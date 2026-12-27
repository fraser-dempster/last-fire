import { expect, test } from 'vitest';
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
  const fire = burnFor(20);
  const before = fire.view(20);
  expect(fire.labels()).toEqual([]);
  expect(fire.shake).toBe(0);
  fire.addLog('Hedgehog', 'rare', 20);
  const after = fire.view(20);
  expect(fire.labels().map((label) => label.text)).toEqual(['Hedgehog', '+5s']);
  expect(fire.shake).not.toBe(0);
  expect(after.fire).toBeGreaterThan(before.fire + 0.1);
  expect(after.flare?.left).toBe(1);
  expect(after.sparks.length).toBeGreaterThan(0);
  // The dark is on its way back out by the next frame, and all the way out soon after.
  fire.step(FRAME, 20);
  expect(fire.view(20).danger).toBeLessThan(before.danger);
  for (let i = 1; i < 10; i++) fire.step(FRAME, 20 + i * FRAME);
  expect(fire.view(20).danger).toBeLessThan(before.danger - 0.2);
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
  expect(answers(fire).map((label) => label.text)).toEqual(['Cactus']);
  expect(answers(fire)[0].leaving).toBe(false);
  for (let i = 0; i < 62; i++) fire.step(FRAME, 7 + i * FRAME);
  expect(answers(fire)[0].leaving).toBe(true);
  for (let i = 0; i < 10; i++) fire.step(FRAME, 10 + i * FRAME);
  expect(answers(fire)).toEqual([]);
});
