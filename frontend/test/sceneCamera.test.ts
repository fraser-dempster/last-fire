import { expect, test } from 'vitest';
import { OPENING_FOR } from '../src/art/opening';
import { fitScene, measureSpace } from '../src/components/place';
import { SceneCamera, type Shot } from '../src/components/sceneCamera';

const PHONE = measureSpace(
  { left: 0, top: 0, width: 390, height: 844 } as DOMRect,
  { left: 45, top: 660, width: 300, height: 170, bottom: 830 } as DOMRect,
  160,
  null,
);
const base = {
  room: PHONE,
  fit: fitScene(PHONE, 3),
  calm: false,
  aloft: false,
  reading: false,
  jumping: false,
  result: null,
  isOld: false,
};
const lost = {
  seconds: 20,
  outlasted: null,
  basis: 'none' as const,
  rarities: [],
  score: { total: 0, survived: 0, early: 0 },
};

/** Films for some seconds, 30 times each. */
function film(camera: SceneCamera, from: number, seconds: number, shot: Partial<Shot>) {
  const dt = 1 / 30;
  return Array.from({ length: Math.round(seconds / dt) }, (_, i) =>
    camera.step({ ...base, ...shot, now: from + i * dt, dt }),
  );
}
const landings = (shots: ReturnType<typeof film>) => shots.filter((shot) => shot.justLanded).length;

test('Cubby lands once, down by the fire', () => {
  const camera = new SceneCamera();
  film(camera, 0, 1, { aloft: true });
  const down = [
    ...film(camera, 1, OPENING_FOR, { jumping: true }),
    ...film(camera, 1 + OPENING_FOR, 2, {}),
  ];
  expect(landings(down)).toBe(1);
  expect(down[0].y).toBeGreaterThan(base.fit.h);
  expect(down.at(-1)!.y).toBeCloseTo(base.fit.target, 0);
});

test('with less motion he is there at once', () => {
  const camera = new SceneCamera();
  film(camera, 0, 1, { aloft: true, calm: true });
  const [first] = film(camera, 1, 0.1, { jumping: true, calm: true });
  expect([first.justLanded, first.title, first.y]).toEqual([true, null, base.fit.target]);
});

test('a night that is still going starts down by the fire, without landing', () => {
  const camera = new SceneCamera();
  film(camera, 0, 1, { aloft: true });
  const shots = film(camera, 1, 3, {});
  expect(landings(shots)).toBe(0);
  expect(shots.at(-1)!.y).toBeCloseTo(base.fit.target, 0);
});

test('it goes up to the score once, or is already there', () => {
  const camera = new SceneCamera();
  film(camera, 0, 1, {});
  const ages = film(camera, 1, 1, { result: lost }).map(({ finale }) => finale!.age);
  expect(ages[0]).toBe(0);
  expect(ages.at(-1)).toBeGreaterThan(0.9);
  const [old] = film(new SceneCamera(), 0, 0.1, { result: lost, isOld: true });
  expect(old.finale!.age).toBeGreaterThan(ages.at(-1)!);
});
