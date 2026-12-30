import { expect, test } from 'vitest';
import { drawColdBear, drawFleeingBear, runAt, seatIn } from '../src/art/cold';
import { Layer } from '../src/art/draw';
import { BEAR, TENT } from '../src/art/layout';
import { drawLamp, isTent } from '../src/art/tent';
import { drawWind, gust } from '../src/art/wind';

const WIDTH = 180;
const BLACK = 0xff000000;
function drawn(paint: (d: Layer) => void) {
  const layer = new Layer(WIDTH, 250, 90, 150);
  layer.data.fill(BLACK);
  paint(layer);
  return layer;
}
const count = ({ data }: Layer) => data.filter((color) => color !== BLACK).length;
const bear = { fire: 0.1, dawn: 0 };

test('it only gets windy as the fire dies', () => {
  const blown = (danger: number) => {
    let sum = 0;
    for (let t = 0; t < 40; t++)
      sum += count(drawn((d) => drawWind(d, { t, danger, fire: 0.3, width: WIDTH })));
    return sum / 40;
  };
  expect(gust(5, 0.1)).toBe(0);
  expect(blown(0.1)).toBe(0);
  expect(blown(0.5)).toBeGreaterThan(0);
  expect(blown(1)).toBeGreaterThan(blown(0.5));
  // Even then it's a few leaves and thin lines, never something that covers the camp.
  expect(blown(1)).toBeLessThan(WIDTH * 250 * 0.01);
});

test('he shuffles closer to the fire, but never into it', () => {
  let before = seatIn(0);
  expect(before).toBe(BEAR.x);
  for (let danger = 0; danger <= 1; danger += 0.05) {
    expect(seatIn(danger)).toBeGreaterThanOrEqual(before);
    before = seatIn(danger);
  }
  expect(before).toBeLessThan(-20);
});

test('he hunches down a little at a time as it gets colder', () => {
  const top = (danger: number) =>
    drawn((d) => drawColdBear(d, { ...bear, t: 3, danger })).data.findIndex((c) => c !== BLACK) /
    WIDTH;
  for (let danger = 0; danger < 0.6; danger += 0.02) {
    expect(top(danger + 0.02) - top(danger)).toBeGreaterThan(-2);
    expect(top(danger + 0.02) - top(danger)).toBeLessThan(3);
  }
  expect(top(0.6)).toBeGreaterThan(top(0.2) + 3);
});

test('he shivers without a break once the fire is nearly out', () => {
  const at = (t: number, danger: number) =>
    drawn((d) => drawColdBear(d, { ...bear, t, danger })).data.join();
  // One frame of the shiver to the next, while nothing else about him moves.
  expect(at(0.02, 0.6)).not.toBe(at(0.08, 0.6));
  expect(at(1.42, 0.95)).not.toBe(at(1.35, 0.95));
});

test('he runs from the ashes into the tent without a jump, and is gone', () => {
  let before = runAt(0);
  expect(before).toMatchObject({ x: seatIn(1), y: BEAR.y, scale: 1 });
  for (let k = 0; k <= 1; k += 1 / 42) {
    const now = runAt(k);
    expect(Math.hypot(now.x - before.x, now.y - before.y)).toBeLessThan(5);
    before = now;
  }
  const flee = (age: number) =>
    count(drawn((d) => drawFleeingBear(d, { ...bear, t: 3, danger: 1 }, age)));
  expect(flee(0.3)).toBeGreaterThan(300);
  // Less and less of him, as he goes in through the door.
  expect(flee(1.9)).toBeLessThan(flee(1.6));
  expect(flee(2)).toBe(0);
});

test('the lamp lights the doorway and the ground in front, but not the canvas', () => {
  expect(count(drawn((d) => drawLamp(d, -0.1)))).toBe(0);
  const lit = drawn((d) => drawLamp(d, 2));
  expect(lit.get(TENT.x, TENT.y)).not.toBe(BLACK);
  for (let y = -150; y < 100; y++)
    for (let x = -90; x < 90; x++) {
      const out = Math.abs(x - TENT.x);
      const canvas = isTent(x, y) && out > 7;
      const outside = !isTent(x, y) && !(y > TENT.y && y < TENT.y + 6 && out < 12);
      if (canvas || outside) expect(lit.get(x, y) >>> 0).toBe(BLACK);
    }
});
