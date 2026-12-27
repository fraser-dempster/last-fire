import { expect, test } from 'vitest';
import { Layer } from '../src/art/draw';
import { Land } from '../src/art/land';
import { cloud, drawClouds, paintSky } from '../src/art/sky';

test('no cloud is cut off in a straight line', () => {
  for (let c = 0; c < 40; c++) {
    const { data, w, h } = cloud(String(c));
    expect(data.some((step) => step > 0)).toBe(true);
    data.forEach((step, i) => {
      const x = i % w;
      const y = Math.floor(i / w);
      if (!x || !y || x === w - 1 || y === h - 1) expect(step).toBe(0);
    });
  }
});

test('clouds drift in from outside the screen, however wide it is', () => {
  for (const w of [180, 300, 480]) {
    const land = new Land(w, 250, w / 2, 220);
    paintSky(land);
    const cloudy = (t: number) => {
      const d = new Layer(w, 250, w / 2, 220);
      drawClouds(d, land, { t, fire: 1, dawn: 0 });
      return d.data;
    };
    let before = cloudy(0);
    for (let t = 0.25; t < 150; t += 0.25) {
      const now = cloudy(t);
      // Away from the sides, a cloud can only be where it was a moment ago, or right next to it.
      let appeared = 0;
      for (let i = 0; i < now.length; i++) {
        const x = i % w;
        if (now[i] && x > 1 && x < w - 2 && !before[i] && !before[i - 1]) appeared++;
      }
      expect(appeared).toBe(0);
      before = now;
    }
  }
});
