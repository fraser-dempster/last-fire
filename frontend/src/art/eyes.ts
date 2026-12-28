import { clamp, dither, hash, ramp, type Color, type Layer } from './draw';

const GLOW = [
  ramp('#58c7e8', '#e9ffff'),
  ramp('#b9de35', '#ecff87'),
  ramp('#ff9d2e', '#ffe88a'),
  ramp('#ff4b2b', '#ffd0a0'),
];
/** Barely there, then dim, then staring. */
const BRIGHT = [0.3, 0.6, 1];

type Spot = [x: number, y: number];
/**
 * In the order they open, so there's always a new pair as the fire dies. They keep to the trees and
 * the edges, clear of the bear, the tent and the logs.
 */
const WATCHERS: Spot[] = [
  [-9, -53],
  [-72, -58],
  [82, -56],
  [-86, -34],
  [13, -47],
  [88, 10],
  [-31, -56],
  [-87, 34],
  [27, -58],
  [-18, -43],
  [90, -20],
  [-85, 4],
  [66, -66],
  [-52, -60],
  [86, 42],
  [3, -60],
  [-88, -14],
  [-80, 56],
  [72, 58],
  [-88, -48],
  [16, -36],
  [89, 27],
  [-1, -38],
  [-86, 19],
];
/** Once the fire is out, more of them come up from behind us. */
const FRONT: Spot[] = [
  [-62, 50],
  [-31, 58],
  [2, 63],
  [34, 58],
  [64, 51],
  [-46, 36],
  [-14, 42],
  [20, 40],
];
/** These two are out even beside a big fire. */
const BOLD = 2;
const fromFor = (i: number) => (i < BOLD ? -0.1 : ((i - BOLD) / (WATCHERS.length - BOLD)) * 0.94);

/** How strong the light around staring eyes is, right beside them. */
const HALO = 0.24;
/** How many flat steps it fades out in. */
const HALO_STEPS = 4;
/** A little of the eyes' own color on whatever is around them. */
function drawHalo(d: Layer, x: number, y: number, big: boolean, color: Color, bright: number) {
  const eye = big ? 3.5 : 2.5;
  const r = big ? 8 : 5.5;
  for (let j = -Math.floor(r); j <= r; j++)
    for (let i = -Math.floor(eye + r); i <= eye + r; i++) {
      const near = 1 - Math.hypot(Math.abs(i) - eye, j) / r;
      const step = Math.floor(near * HALO_STEPS + dither(x + i, y + j));
      if (step > 0) d.blend(x + i, y + j, color, (step / HALO_STEPS) * HALO * bright);
    }
}

/** Slanted, so that even the smallest ones look like eyes and not like fireflies. */
function drawPair(d: Layer, x: number, y: number, big: boolean, glow: Color[], bright: number) {
  drawHalo(d, x, y, big, glow[0], bright);
  const dot = (i: number, j: number, color: Color) => d.blend(x + i, y + j, color, bright);
  for (const side of [-1, 1]) {
    if (big) {
      for (const i of [2, 3, 4]) dot(side * i, 1, glow[0]);
      dot(side * 4, 0, glow[0]);
      dot(side * 5, 0, glow[0]);
      dot(side * 3, 0, glow[1]);
      dot(side * 5, -1, glow[0]);
    } else {
      dot(side * 2, 0, glow[1]);
      dot(side * 3, 0, glow[0]);
      dot(side * 3, -1, glow[0]);
    }
  }
}

/** All anyone sees of what's in the forest. The darker it gets, the more there are, and bolder. */
export function drawEyes(
  d: Layer,
  { t, danger, caught, width }: { t: number; danger: number; caught: number | null; width: number },
) {
  const left = 7 - d.ox;
  const right = width - 7 - d.ox;
  const watch = (i: number, x: number, y: number, from: number) => {
    const open = danger - from;
    if (open <= 0) return;
    // They keep still for a long time, then shut for a moment.
    const turn = t / (3 + hash(i, 61) * 3) + hash(i, 62);
    if (turn % 1 < (danger > 0 ? 0.05 : 0.3)) return;
    const bright = BRIGHT[Math.min(2, Math.floor(open / 0.12))];
    drawPair(d, clamp(x, left, right), y, open > 0.4, GLOW[i % 4], bright);
  };
  WATCHERS.forEach(([x, y], i) => watch(i, x, y, fromFor(i)));
  // Wide screens have more forest to hide in.
  for (let i = 0; i < 24; i++) {
    const x = Math.round((i % 2 ? 1 : -1) * (108 + i * 11 + hash(i, 63) * 8));
    if (x > left && x < right) watch(i + 40, x, Math.round(-62 + hash(i, 67) * 60), hash(i, 64));
  }
  if (caught === null) return;
  // One pair after another, all around the camp.
  FRONT.forEach(([x, y], i) => {
    const age = caught - 0.6 - i * 0.25;
    if (age < 0 || (t + i * 1.3) % 4 < 0.15) return;
    drawPair(d, x, y, age > 0.4, GLOW[(i * 3 + 1) % 4], BRIGHT[Math.min(2, Math.floor(age / 0.2))]);
  });
}
