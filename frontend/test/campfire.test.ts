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

test('an answer shows up and pushes back the dark at the same moment', () => {
  const fire = burnFor(20);
  const before = fire.view(20);
  expect(fire.labels()).toEqual([]);
  fire.addLog('Hedgehog', 'rare', 20);
  expect(fire.labels().map((label) => label.text)).toEqual(['Hedgehog', '+5s']);
  expect(fire.view(20).flare?.left).toBe(1);
  expect(fire.view(20).sparks.length).toBeGreaterThan(0);
  fire.step(FRAME, 20);
  expect(fire.view(20).danger).toBeLessThan(before.danger);
  expect(fire.view(20).fire).toBeGreaterThan(before.fire);
});

test('an answer stays for a couple of seconds, or until the next one', () => {
  const fire = burnFor(5);
  fire.addLog('Hedgehog', 'rare', 5);
  for (let i = 0; i < 48; i++) fire.step(FRAME, 5 + i * FRAME);
  expect(answers(fire)).toHaveLength(1);
  fire.addLog('Cactus', 'common', 7);
  expect(answers(fire).map((label) => label.text)).toEqual(['Cactus']);
  for (let i = 0; i < 72; i++) fire.step(FRAME, 7 + i * FRAME);
  expect(answers(fire)).toEqual([]);
});
