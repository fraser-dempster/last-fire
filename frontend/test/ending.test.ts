import { expect, test } from 'vitest';
import { dropAt, flyAt, LANDS, riseAt } from '../src/art/ending';
import { BEAR } from '../src/art/layout';
import { TITLE_SEAT } from '../src/art/title';

/** Where the fire is before and after, and where the score stands. */
const screens = {
  'small phone': { from: 210, to: 303, foot: 103 },
  'tall phone': { from: 312, to: 440, foot: 166 },
  'phone on its side': { from: 140, to: 273, foot: 115 },
  computer: { from: 191, to: 317, foot: 104 },
};

for (const [name, place] of Object.entries(screens)) {
  const at = (age: number, won = true) => ({ ...place, won, score: '12,480', grass: 400, age });

  test(`he goes from the fire to the top of the score on a ${name}`, () => {
    expect(riseAt(at(0))).toBe(place.from);
    expect(flyAt(at(0))).toMatchObject({ x: BEAR.x, y: place.from + BEAR.y });
    expect(riseAt(at(LANDS))).toBe(place.to);
    const landed = flyAt(at(LANDS));
    expect(landed.y).toBeCloseTo(place.foot + TITLE_SEAT.y);
    expect(landed.swing).toBeCloseTo(0);
  });

  test(`he never jerks or leaves the screen on a ${name}`, () => {
    let before = flyAt(at(0));
    for (let age = 0; age < LANDS; age += 1 / 30) {
      const now = flyAt(at(age));
      expect(Math.hypot(now.x - before.x, now.y - before.y)).toBeLessThan(13);
      // His scarf reaches this far above his feet.
      expect(now.y).toBeGreaterThan(44);
      before = now;
    }
  });

  test(`the score drops in from above once the fire is out on a ${name}`, () => {
    for (let n = 0; n < '12,480'.length; n++) {
      expect(dropAt(at(0, false), n)).toBeLessThan(0);
      expect(dropAt(at(LANDS, false), n)).toBe(place.foot);
    }
  });
}
