import { expect, test } from 'vitest';
import { BEES_FOR, drawBees, ringIn } from '../src/art/bees';
import { Layer } from '../src/art/draw';
import { WORDS_END } from '../src/art/layout';

const screens = {
  'small phone with its keyboard open': new Layer(160, 150, 80, 91),
  phone: new Layer(195, 422, 97, 285),
  'phone on its side': new Layer(422, 195, 119, 140),
  computer: new Layer(427, 267, 213, 175),
};

for (const [screen, d] of Object.entries(screens)) {
  /** Where the bees are `age` seconds after the honey: how many pixels, and the highest one. */
  const beesAt = (age: number) => {
    d.data.fill(0);
    drawBees(d, age);
    const drawn = [...d.data.keys()].filter((i) => d.data[i]);
    return { count: drawn.length, top: Math.floor(drawn[0] / d.w) };
  };

  test(`the bees come from off screen and leave it again on a ${screen}`, () => {
    expect(beesAt(0).count).toBe(0);
    expect(beesAt(2).count).toBeGreaterThan(300);
    expect(beesAt(BEES_FOR).count).toBe(0);
  });

  test(`the bees never cover the points on a ${screen}`, () => {
    const { y } = ringIn(d.oy);
    const half = d.h > 175 ? { w: 32, h: 8 } : { w: 16, h: 4 };
    for (let age = 0; age < BEES_FOR; age += 0.05) {
      beesAt(age);
      let covered = 0;
      for (let j = -half.h; j < half.h; j++)
        for (let i = -half.w; i < half.w; i++) if (d.get(i, Math.round(y) + j)) covered++;
      expect(covered).toBe(0);
    }
  });

  test(`the bees circle below the words at the top of a ${screen}`, () => {
    for (let age = 1.5; age < 2.5; age += 0.05)
      expect(beesAt(age).top).toBeGreaterThanOrEqual(WORDS_END - 2);
  });
}
