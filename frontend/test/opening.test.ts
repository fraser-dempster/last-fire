import { expect, test } from 'vitest';
import { BEAR } from '../src/art/layout';
import { cameraAt, floatAt, GUIDE_FOR, hangAt, LANDED, SKIPS } from '../src/art/opening';
import { TITLE_SEAT } from '../src/art/title';

/** Where the fire is with the title showing and once he's down, and where the letters stand. */
const screens = {
  'small phone': { up: 327, down: 178, y: -209 },
  'tall phone': { up: 469, down: 230, y: -309 },
  'phone on its side': { up: 242, down: 118, y: -180 },
  computer: { up: 497, down: 324, y: -337 },
};

for (const [name, { up, down, y }] of Object.entries(screens)) {
  const opening = { up, down, y, age: 0, guide: 0, rest: 70, words: 200 };
  const guide = { ...opening, guide: GUIDE_FOR };

  test(`he lands in his place by the fire on a ${name}`, () => {
    const { x, y: feet, swing } = floatAt(1.8, opening);
    expect(Math.round(x)).toBe(BEAR.x);
    expect(Math.abs(feet - (down + BEAR.y))).toBeLessThan(1);
    expect(Math.abs(swing)).toBeLessThan(0.5);
    expect(cameraAt({ ...opening, age: LANDED })).toBe(down);
  });

  test(`he never jerks once the scarf is open on a ${name}`, () => {
    let before = floatAt(0.7, opening).y;
    for (let age = 0.7 + 1 / 30; age < 1.8; age += 1 / 30) {
      const { y: now } = floatAt(age, opening);
      expect(Math.abs(now - before)).toBeLessThan(9);
      before = now;
    }
  });

  test(`How to play starts on the title and carries on down to the camp on a ${name}`, () => {
    const seat = hangAt(5, opening);
    expect([seat.x, seat.y]).toEqual([TITLE_SEAT.x, up + y + TITLE_SEAT.y]);
    expect(Math.abs(hangAt(5, guide).y - guide.rest)).toBeLessThan(2);
    const landed = hangAt(5, { ...guide, age: 1.8 });
    expect(landed.x).toBeCloseTo(BEAR.x);
    expect(landed.y).toBeCloseTo(down + BEAR.y);
    expect(cameraAt({ ...guide, age: LANDED })).toBe(down);
  });

  test(`he never jerks on the way down from How to play on a ${name}`, () => {
    let before = hangAt(5, guide).y;
    for (let age = SKIPS; age < 1.8; age += 1 / 30) {
      const { y: now } = hangAt(5 + age, { ...guide, age });
      expect(Math.abs(now - before)).toBeLessThan(11);
      before = now;
    }
  });
}
