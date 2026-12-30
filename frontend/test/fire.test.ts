import { expect, test } from 'vitest';
import { RARITIES, START_SECONDS } from '../../shared/rules';
import { Layer } from '../src/art/draw';
import { drawFire, leapAt } from '../src/art/fire';
import { FIRE, GOLD } from '../src/art/palette';
import { Campfire } from '../src/game/campfire';

/** How many pixels are alight, on average over a second or so. */
function alight(fire: number) {
  let count = 0;
  for (let t = 0; t < 10; t++) {
    const layer = new Layer(60, 84, 30, 74);
    drawFire(layer, { t: t / 8, fire });
    count += layer.data.filter((color) => FIRE.includes(color)).length;
  }
  return count / 10;
}

test('the fire dies down in stages instead of vanishing', () => {
  const stages = [0.3, 0.16, 0.08, 0.015, 0].map(alight);
  for (let i = 1; i < stages.length; i++) expect(stages[i]).toBeLessThan(stages[i - 1]);
  // Hot coals are still glowing in the wood after the last flame.
  expect(stages[3]).toBeGreaterThan(stages[4] * 2);
});

test('the flames are almost gone by the time the fire goes out', () => {
  const campfire = new Campfire();
  campfire.start(0);
  for (let now = 0; now < START_SECONDS; now += 1 / 24) campfire.step(1 / 24, now);
  expect(campfire.view(START_SECONDS).fire).toBeLessThan(0.05);
});

const draw = (state: Partial<Parameters<typeof drawFire>[1]>) => {
  const layer = new Layer(80, 120, 40, 110);
  drawFire(layer, { t: 1, fire: 0.5, ...state });
  return layer;
};
/** How far up the flames reach. */
const height = (layer: Layer) =>
  layer.oy - Math.floor(layer.data.findIndex((color) => [...FIRE, ...GOLD].includes(color)) / 80);

test('the rarer the answer, the higher and longer the flames leap', () => {
  const highest = RARITIES.map((rarity) => leapAt(rarity, 0.2));
  const later = RARITIES.map((rarity) => leapAt(rarity, 0.9));
  for (let i = 1; i < RARITIES.length; i++) {
    expect(highest[i]).toBeGreaterThan(highest[i - 1]);
    expect(later[i]).toBeGreaterThanOrEqual(later[i - 1]);
  }
  for (const rarity of RARITIES) {
    expect(leapAt(rarity, 0)).toBe(0);
    expect(leapAt(rarity, 3)).toBe(0);
  }
  expect(height(draw({ leap: 1 }))).toBeGreaterThan(height(draw({})) * 1.5);
});

test('the flames stay out of the words when there is little room', () => {
  const room = 25;
  expect(height(draw({ leap: 1.35 }))).toBeGreaterThan(room);
  expect(height(draw({ leap: 1.35, room }))).toBeLessThanOrEqual(room);
});

test('honey turns the flames gold, and the gold drains away again', () => {
  const golden = [0.5, 1.7, 1.9, 2.5].map(
    (age) => draw({ honeys: [age] }).data.filter((color) => GOLD.includes(color)).length,
  );
  for (let i = 1; i < golden.length; i++) expect(golden[i]).toBeLessThan(golden[i - 1]);
  expect(golden.at(-1)).toBe(0);
});
