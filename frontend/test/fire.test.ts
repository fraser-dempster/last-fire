import { expect, test } from 'vitest';
import { START_SECONDS } from '../../shared/rules';
import { Layer } from '../src/art/draw';
import { drawFire } from '../src/art/fire';
import { FIRE } from '../src/art/palette';
import { Campfire } from '../src/game/campfire';

/** How many pixels are alight, on average over a second or so. */
function alight(fire: number) {
  let count = 0;
  for (let t = 0; t < 10; t++) {
    const layer = new Layer(60, 84, 30, 74);
    drawFire(layer, { t: t / 8, fire, flare: null });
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

test('an answer makes the flames leap without changing their color', () => {
  const draw = (flare: { rarity: 'rare'; left: number } | null) => {
    const layer = new Layer(60, 84, 30, 74);
    drawFire(layer, { t: 1, fire: 0.5, flare });
    return layer.data;
  };
  const colors = new Set(draw(null));
  const fed = draw({ rarity: 'rare', left: 1 });
  expect(fed.filter((color) => FIRE.includes(color)).length).toBeGreaterThan(
    draw(null).filter((color) => FIRE.includes(color)).length,
  );
  // Smoke is see-through, so it mixes. Everything solid is a color the fire already had.
  const count = (color: number) => fed.filter((other) => other === color).length;
  for (const color of new Set(fed)) if (count(color) > 40) expect(colors.has(color)).toBe(true);
});
