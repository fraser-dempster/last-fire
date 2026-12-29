import { expect, test } from 'vitest';
import { Layer } from '../src/art/draw';
import { paintGround } from '../src/art/ground';
import { drawLakeLight, paintLake, shoreAt } from '../src/art/lake';
import { Land } from '../src/art/land';
import { TENT } from '../src/art/layout';
import { paintTrees } from '../src/art/trees';

function bay() {
  const land = new Land(240, 260, 120, 160);
  paintLake(land);
  paintGround(land);
  paintTrees(land);
  return land;
}

test('the lake ends where the ground starts', () => {
  const land = bay();
  expect(land.isWater(0, shoreAt(0) - 1)).toBe(true);
  expect(land.isWater(0, shoreAt(0))).toBe(false);
});

test('light on the lake stays on the water, and never on the tent', () => {
  const land = bay();
  expect(land.isWater(TENT.x, TENT.y - 20)).toBe(false);
  const d = new Layer(240, 260, 120, 160);
  for (let t = 0; t < 10; t += 0.5) drawLakeLight(d, land, { t, x: TENT.x, dawn: 0, fire: 1 });
  let lit = 0;
  for (let y = -160; y < 100; y++)
    for (let x = -120; x < 120; x++) {
      if (!d.get(x, y)) continue;
      lit++;
      expect(land.isWater(x, y)).toBe(true);
    }
  expect(lit).toBeGreaterThan(0);
});
