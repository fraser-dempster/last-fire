import { expect, test } from 'vitest';
import { MAX_SECONDS, NIGHT_SECONDS, SECONDS_ADDED } from '../../shared/rules';
import { Campfire } from '../src/game/campfire';

const FRAME = 1 / 24;
/** A fire that has burned for `seconds` without an answer. */
function burnFor(seconds: number) {
  const fire = new Campfire();
  fire.catchUp({ elapsed: 0, logs: [] }, 0);
  for (let now = 0; now < seconds; now += FRAME) fire.step(FRAME, now);
  return fire;
}

/** Lets the fire burn on from `now`, and gives back what it looks like after every frame. */
function watch(fire: Campfire, now: number, seconds: number) {
  const frames = [];
  for (let t = FRAME; t <= seconds; t += FRAME) {
    fire.step(FRAME, now + t);
    frames.push({ ...fire.view(now + t), reward: fire.reward });
  }
  return frames;
}

test('an answer counts at once, and shows when its word has flown into the fire', () => {
  const fire = burnFor(14);
  const before = fire.view(14);
  const fuel = fire.fuel(14);
  fire.addLog('Hedgehog', 'rare', 14);
  expect(fire.fuel(14)).toBe(fuel + SECONDS_ADDED.rare);
  expect(fire.flying.map(({ name }) => name)).toEqual(['Hedgehog']);
  const inAir = watch(fire, 14, 0.3).at(-1)!;
  expect(inAir.fire).toBeLessThanOrEqual(before.fire);
  expect(inAir.leap).toBe(0);
  expect(inAir.reward).toBe(null);
  expect(fire.said).not.toContain('Hedgehog');
  const landed = watch(fire, 14.3, 0.3).at(-1)!;
  expect(fire.flying).toEqual([]);
  expect(landed.fire).toBeGreaterThan(before.fire + 0.1);
  expect(landed.leap).toBeGreaterThan(0.3);
  expect(landed.sparks.length).toBeGreaterThan(0);
  expect(landed.reward?.rarity).toBe('rare');
  expect(landed.happy).toBe(true);
  expect(landed.danger).toBeLessThan(before.danger - 0.2);
  expect(fire.said).toBe('Hedgehog +110');
});

test('honey hushes the fire before it roars, and it never grows in one jump', () => {
  const fire = burnFor(10);
  const before = fire.view(10).fire;
  fire.addLog('Hedgehog', 'legendary', 10);
  const frames = watch(fire, 10, 6);
  expect(Math.min(...frames.slice(0, 15).map((frame) => frame.fire))).toBeLessThan(before * 0.6);
  expect(frames.at(-1)!.fire).toBeGreaterThan(before);
  frames.reduce((last, frame) => {
    expect(frame.fire - last.fire).toBeLessThan(0.25);
    return frame;
  });
  expect(Math.max(...frames.map((frame) => frame.leap))).toBeGreaterThan(1);
  expect(frames.at(-1)).toMatchObject({ leap: 0, honeys: [], bees: null, reward: null });
});

test('sparks only ever rise, so nothing falls on the fire', () => {
  const fire = burnFor(5);
  fire.addLog('Hedgehog', 'legendary', 5);
  watch(fire, 5, 0.7);
  const height = () => Math.max(...fire.view(5).sparks.map((spark) => spark.y));
  let lowest = height();
  for (let i = 0; i < 8; i++) {
    fire.step(FRAME, 5);
    expect(height()).toBeLessThanOrEqual(lowest);
    lowest = height();
  }
});

test('the points of the next answer take the place of the last', () => {
  const fire = burnFor(5);
  fire.addLog('Hedgehog', 'rare', 5);
  watch(fire, 5, 0.5);
  fire.addLog('Cactus', 'common', 5.5);
  expect(watch(fire, 5.5, 0.5).at(-1)!.reward).toMatchObject({ rarity: 'common', leaving: false });
  expect(watch(fire, 6, 1).at(-1)!.reward).toMatchObject({ rarity: 'common', leaving: true });
  expect(watch(fire, 7, 0.5).at(-1)!.reward).toBe(null);
});

test('points for honey still show when another answer lands while the fire is hushed', () => {
  const fire = burnFor(5);
  fire.addLog('Hedgehog', 'legendary', 5);
  watch(fire, 5, 0.35);
  fire.addLog('Cactus', 'common', 5.35);
  const rarities = watch(fire, 5.35, 3).map((frame) => frame.reward?.rarity);
  expect(rarities).toContain('common');
  expect(rarities).toContain('legendary');
});

test('bees that are up finish their round when more honey goes in', () => {
  const fire = burnFor(5);
  fire.addLog('Hedgehog', 'legendary', 5);
  watch(fire, 5, 2);
  fire.addLog('Cactus', 'legendary', 7);
  const ages = watch(fire, 7, 1).map((frame) => frame.bees!);
  for (let i = 1; i < ages.length; i++) expect(ages[i] - ages[i - 1]).toBeCloseTo(FRAME);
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
    expect(fire.isOld).toBe(false);
    fire.showEnding(seconds, 100);
    expect(fire.isOld).toBe(true);
    for (let i = 0; i < 48; i++) fire.step(FRAME, 100 + i * FRAME);
    expect(fire.survived).toBe(kind === 'sunrise');
    expect(fire.elapsed(102)).toBeCloseTo(seconds);
    const { ending, fire: size, dawn } = fire.view(102);
    expect(ending?.kind).toBe(kind);
    expect(size > 0.1).toBe(kind === 'sunrise');
    expect(dawn > 0.5).toBe(kind === 'sunrise');
  }
});

test('coming back picks the night up where the backend has it', () => {
  const fire = new Campfire();
  const logs = [{ at: 2, rarity: 'legendary' as const }];
  expect(fire.catchUp({ elapsed: 10, logs }, 100)).toBeUndefined();
  expect([fire.elapsed(100), fire.logs]).toEqual([10, logs]);
  // A log it hasn't heard of is handed back, so it can fly in like any other.
  const more = [...logs, { at: 12, rarity: 'rare' as const }];
  expect(fire.catchUp({ elapsed: 13, logs: more }, 103)).toBe('rare');
  expect(fire.logs).toEqual(logs);
});

test('screen readers hear that the fire is low, once each time', () => {
  const fire = new Campfire();
  fire.catchUp({ elapsed: 0, logs: [] }, 0);
  const heard: string[] = [];
  for (let now = 0; now < 21; now += 0.05) {
    if (Math.abs(now - 14) < 0.01) fire.addLog('mace', 'legendary', now);
    fire.step(0.05, now);
    if (fire.said && fire.said !== heard.at(-1)) heard.push(fire.said);
  }
  expect(heard).toEqual(['The fire is low.', 'mace +200']);
});

test('an answer in the air looks the same to the page in every frame', () => {
  const fire = burnFor(1);
  fire.addLog('cactus', 'common', 1);
  fire.step(0.03, 1.03);
  const before = fire.flying;
  fire.step(0.03, 1.06);
  expect(before).toHaveLength(1);
  expect(fire.flying).toEqual(before);
});
