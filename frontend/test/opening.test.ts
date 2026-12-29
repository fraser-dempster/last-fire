import { expect, test } from 'vitest';
import { BEAR } from '../src/art/layout';
import { cameraAt, floatAt, LANDED } from '../src/art/opening';

/** Where the fire is with the title showing and once he's down, and where the letters stand. */
const screens = {
  'small phone': { up: 327, down: 178, y: -209 },
  'tall phone': { up: 469, down: 230, y: -309 },
  'phone on its side': { up: 242, down: 118, y: -180 },
  computer: { up: 497, down: 324, y: -337 },
};

for (const [name, { up, down, y }] of Object.entries(screens)) {
  const opening = { up, down, y, age: 0 };

  test(`he lands in his place by the fire on a ${name}`, () => {
    const { x, y: feet, swing } = floatAt(1.8, opening);
    expect(Math.round(x)).toBe(BEAR.x);
    expect(Math.abs(feet - (down + BEAR.y))).toBeLessThan(1);
    expect(Math.abs(swing)).toBeLessThan(0.5);
    expect(cameraAt(LANDED, up, down)).toBe(down);
  });

  test(`he never jerks once the scarf is open on a ${name}`, () => {
    let before = floatAt(0.7, opening).y;
    for (let age = 0.7 + 1 / 30; age < 1.8; age += 1 / 30) {
      const { y: now } = floatAt(age, opening);
      expect(Math.abs(now - before)).toBeLessThan(9);
      before = now;
    }
  });
}
