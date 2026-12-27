// The moon and the banded clouds are adapted from Patch's pixelfx (weather/clouds), MIT License,
// Copyright (c) 2026 Patch, which follows Sprite Fusion's open-source fog
// (https://www.spritefusion.com/pixel-art-vfx/fog), MIT License, Copyright (c) 2026 Hugo Duprez.
import { hash, hex, mix, noise, ramp, type Layer } from './draw';
import type { Land } from './land';
import { HORIZON } from './layout';
import { SKY, WHITE } from './palette';

/** Bands of color that get closer together towards the horizon. */
export function paintSky(land: Land) {
  const bands = SKY.night.length;
  for (let y = land.top; y < HORIZON + 12; y++)
    for (let x = land.left; x < land.right; x++) {
      const up = HORIZON - 18 - y + (noise(x * 0.045, y * 0.12) - 0.5) * 9;
      land.set(x, y, SKY, bands - 1 - Math.sqrt(Math.max(0, up) / 220) * bands, true);
    }
}

const FAINT = hex('#5f74a8');
const PALE = hex('#c3d3f2');
export function drawStars(d: Layer, land: Land, t: number, dawn: number) {
  if (dawn > 0.7) return;
  for (let i = 0; i < 150; i++) {
    const x = Math.floor((hash(i, 1) - 0.5) * 520);
    const y = HORIZON - 14 - Math.floor(hash(i, 2) ** 0.8 * 300);
    if (!land.isSky(x, y) || hash(i, 3) < dawn * 1.4) continue;
    const bright = hash(i, 4);
    const shine = Math.sin(t * (0.8 + bright * 2) + i * 2.4);
    if (shine < -0.86) continue;
    d.set(x, y, bright > 0.72 ? (shine > 0.7 ? WHITE : PALE) : FAINT);
    if (bright < 0.955) continue;
    for (const [a, b] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ])
      d.blend(x + a, y + b, PALE, shine > 0.5 ? 0.6 : 0.25);
  }
}

const MOON = ramp('#a9b4d6', '#ccd5ec', '#edf1fb', '#ffffff');
export function drawMoon(d: Layer, land: Land, x: number, y: number) {
  const r = 13;
  for (let j = -r; j <= r; j++)
    for (let i = -r; i <= r; i++) {
      const far = Math.hypot(i, j) / r;
      if (far > 1 || !land.isSky(x + i, y + j)) continue;
      const crater =
        (i + 4) ** 2 + (j + 3) ** 2 < 12 ||
        (i - 4) ** 2 + (j - 4) ** 2 < 16 ||
        (i - 5) ** 2 + (j + 5) ** 2 < 5 ||
        (i + 5) ** 2 + (j - 6) ** 2 < 4;
      const step = i * 0.8 - j * 0.6 < -r * 0.62 ? 0 : crater ? 1 : far > 0.84 ? 3 : 2;
      d.set(x + i, y + j, MOON[step]);
    }
}

const SUN = ramp('#ffb25e', '#ffd76a', '#fff0a8', '#ffffff');
export function drawSun(d: Layer, land: Land, x: number, y: number) {
  for (let j = -19; j <= 19; j++)
    for (let i = -19; i <= 19; i++) {
      const r = Math.hypot(i, j);
      if (r > 19 || !land.isSky(x + i, y + j)) continue;
      d.set(x + i, y + j, SUN[r > 17 ? 0 : r > 14.5 ? 1 : r > 10 ? 2 : 3]);
    }
}

const NIGHT_CLOUD = ramp('#141d40', '#1d2a55', '#2b3d6e', '#5b74a4');
const DAWN_CLOUD = ramp('#a8729e', '#d18c9f', '#f6b69c', '#ffe9c0');
/** The clouds are drawn over the vignette, so they get darker with the fire by themselves. */
export function drawClouds(
  d: Layer,
  land: Land,
  { t, fire, dawn }: { t: number; fire: number; dawn: number },
) {
  const dim = (0.75 - 0.35 * fire) * (1 - dawn);
  const colors = NIGHT_CLOUD.map((color, i) =>
    mix(mix(color, DAWN_CLOUD[i], dawn), SKY.night[0], dim),
  );
  const wide = land.w + 160;
  for (let c = 0; c < 7; c++) {
    const w = 34 + hash(c, 11) * 46;
    const h = 5 + hash(c, 12) * 7;
    const x = land.left - 80 + ((hash(c, 13) * wide + t * (1 + hash(c, 14) * 2)) % wide);
    const y = HORIZON - 36 - c * 27 - hash(c, 15) * 12;
    for (let i = Math.floor(-w / 2); i <= w / 2; i++) {
      const end = 1 - (i / (w / 2)) ** 2;
      const top = -h * end * (0.45 + 0.8 * noise(i * 0.17 + c * 30 + t * 0.03, c));
      const low = 2 * end;
      for (let j = Math.floor(top); j < low; j++) {
        if (!land.isSky(x + i, y + j)) continue;
        const down = (j - top) / (low - top + 0.01);
        d.set(x + i, y + j, colors[j - top < 1 ? 3 : down < 0.34 ? 2 : down < 0.7 ? 1 : 0]);
      }
    }
  }
}

export function drawShootingStar(d: Layer, land: Land, t: number) {
  const age = t % 13;
  if (age > 0.6) return;
  const turn = Math.floor(t / 13);
  const x = -70 + hash(turn, 5) * 80 + age * 130;
  const y = HORIZON - 120 + hash(turn, 6) * 40 + age * 46;
  for (let i = 0; i < 16; i++)
    if (land.isSky(x - i, y - i * 0.35))
      d.blend(x - i, y - i * 0.35, i < 3 ? WHITE : PALE, 1 - i / 17);
}

const BIRD = hex('#4a3a5c');
export function drawBirds(d: Layer, t: number, age: number) {
  for (let i = 0; i < 6; i++) {
    const x = -130 + age * 15 + i * 13 - (i % 2) * 7;
    const y = HORIZON - 58 - Math.abs(i - 2) * 7 + Math.sin(t * 1.4 + i) * 2;
    const wing = Math.floor(t * 7 + i * 1.7) % 3;
    d.set(x, y, BIRD);
    for (const side of [-1, 1])
      for (let k = 1; k < 5; k++) d.set(x + side * k, y + [-0.7, 0, 0.5][wing] * k, BIRD);
  }
}
