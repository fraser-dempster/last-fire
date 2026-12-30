import { expect, test } from 'vitest';
import { SCARF_AT } from '../src/art/cold';
import { Layer } from '../src/art/draw';
import { dropAt } from '../src/art/ending';
import { blownTo, DRAPED, drawBlownScarf } from '../src/art/scarf';
import type { Finale } from '../src/art/view';

const BLACK = 0xff000000;
const STEP = 1 / 30;
const finale = (age: number): Finale => ({
  won: false,
  score: '410',
  age,
  foot: 130,
  grass: 400,
  from: 200,
  to: 260,
});
/** Where the scarf is `age` seconds after the wind took it, if the camera set off at `set`. */
function scarfAt(age: number, set: number, t = age) {
  const d = new Layer(160, 284, 80, age < set ? 200 : 0);
  d.data.fill(BLACK);
  const flight = age < set ? null : finale(age - set);
  drawBlownScarf(d, { t, age, from: SCARF_AT, finale: flight });
  let [x, y, count] = [0, 0, 0];
  let [left, right] = [Infinity, -Infinity];
  let [top, bottom] = [Infinity, -Infinity];
  d.data.forEach((color, i) => {
    if (color === BLACK) return;
    const u = (i % d.w) - d.ox;
    x += u;
    y += Math.floor(i / d.w);
    count++;
    left = Math.min(left, u);
    top = Math.min(top, Math.floor(i / d.w));
    bottom = Math.max(bottom, Math.floor(i / d.w));
    right = Math.max(right, u);
  });
  return {
    x: x / count,
    y: y / count,
    count,
    left,
    right,
    long: Math.hypot(right - left, bottom - top),
  };
}

test('it goes round in one wide circle while the camera waits', () => {
  expect(blownTo(SCARF_AT, 0)[1]).toBeCloseTo(SCARF_AT[1]);
  const steps = Array.from({ length: 60 }, (_, i) => blownTo(SCARF_AT, i * STEP)[0]);
  const ways = steps.slice(1).map((x, i) => Math.sign(x - steps[i]));
  // Right, back to the left, and right again.
  expect(ways.filter((way, i) => i > 0 && way !== ways[i - 1])).toEqual([-1, 1]);
  expect(Math.max(...steps) - Math.min(...steps)).toBeGreaterThan(25);
});

// The camera waits for the server, so it can be any time.
test.each([1.3, 1.5, 1.9, 2.6, 4])('it lands in one go if the camera sets off at %s', (set) => {
  let before = scarfAt(0, set);
  for (let age = STEP; age < set + DRAPED + 0.5; age += STEP) {
    const now = scarfAt(age, set);
    expect(now.count).toBeGreaterThan(40);
    expect(Math.hypot(now.x - before.x, now.y - before.y)).toBeLessThan(9);
    // It bends, but it doesn't stretch.
    expect(now.long).toBeLessThan(30);
    // Never cut off, even on the narrowest phone.
    expect(now.left).toBeGreaterThan(-80);
    expect(now.right).toBeLessThan(79);
    before = now;
  }
  const rest = scarfAt(set + DRAPED + 10, set, 0);
  expect(rest).toEqual(scarfAt(set + DRAPED + 20, set, 0));
  expect(rest.y).toBeGreaterThan(130 - 32);
  expect(rest.y).toBeLessThan(130 - 16);
});

test('the numbers are down before it lands', () => {
  for (let n = 0; n < 5; n++) expect(dropAt(finale(DRAPED - 0.45), n)).toBeCloseTo(130);
});
