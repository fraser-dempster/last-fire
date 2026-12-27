import type { Rarity } from '../../../shared/api';
import { BEAR_POSES, drawBear } from './bear';
import type { Surface } from './draw';
import { drawFire, fireLogs, flameTongue, stones } from './fire';
import { eyes } from './eyes';
import { drawGround } from './ground';
import { drawHills } from './hills';
import { FX, FY, H, W } from './layout';
import { drawPile, LOGC, logRot } from './logs';
import { drawMug } from './mug';
import type { TimeOfDay } from './palette';
import { ANIMAL_NAMES, drawAnimal, drawBreakfast } from './party';
import { drawClouds, drawLights, drawSky } from './sky';
import { drawTent } from './tent';
import { drawTrees } from './trees';

export interface Piece {
  name: string;
  file: string;
  /** The part of the scene this piece covers: x, y, width, height. */
  area: [number, number, number, number];
  draw(d: Surface, options: { time: TimeOfDay; t: number; fire: number }): void;
}

/** Every piece on the art preview page. Add new art here. */
export const PIECES: Piece[] = [
  ...Object.entries(BEAR_POSES).map(([pose, state]): Piece => ({
    name: `Bear, ${pose.toLowerCase()}`,
    file: 'bear.ts',
    area: [44, 138, 56, 46],
    draw: (d, { time, t, fire }) =>
      drawBear(d, time, {
        ...state,
        br: Math.sin(t * 2.1) > 0,
        ear: t % 3 < 0.2,
        fl: t * 2.2,
        fire,
      }),
  })),
  {
    name: 'Campfire',
    file: 'fire.ts',
    area: [FX - 28, FY - 54, 56, 70],
    draw: (d, { t, fire }) => {
      stones(d, false);
      fireLogs(d, fire);
      drawFire(d, fire, t);
      flameTongue(d, fire, t);
      stones(d, true);
    },
  },
  ...(Object.keys(LOGC) as Rarity[]).map((rarity): Piece => ({
    name: `Log, ${rarity}`,
    file: 'logs.ts',
    area: [0, 0, 28, 28],
    draw: (d, { t }) => logRot(d, 14, 14, 18, 6, (Math.floor(t * 5) * Math.PI) / 8, LOGC[rarity]),
  })),
  { name: 'Log pile', file: 'logs.ts', area: [142, 160, 36, 26], draw: (d) => drawPile(d) },
  {
    name: 'Mug on a stump',
    file: 'mug.ts',
    area: [24, 162, 28, 32],
    draw: (d, { t }) => drawMug(d, t),
  },
  ...ANIMAL_NAMES.map((name): Piece => ({
    name,
    file: 'party.ts',
    area: [0, 0, 20, 22],
    draw: (d, { t }) => drawAnimal(d, name, 9, 19 - Math.abs(Math.sin(t * 6)) * 4),
  })),
  {
    name: 'Pancakes',
    file: 'party.ts',
    area: [0, 0, 28, 36],
    draw: (d, { t }) => drawBreakfast(d, t, 14, 31),
  },
  ...[1, 2, 3].map((size): Piece => ({
    name: `Eyes, size ${size}`,
    file: 'eyes.ts',
    area: [0, 0, 22, 20],
    draw: (d, { t }) => eyes(d, 10, 9, size, t % 2 < 0.2 ? 0 : 1),
  })),
  {
    name: 'Tent',
    file: 'tent.ts',
    area: [4, 80, 76, 60],
    draw: (d, { time }) => drawTent(d, time),
  },
  {
    name: 'Trees and bushes',
    file: 'trees.ts',
    area: [0, 36, W, 140],
    draw: (d, { time, t }) => {
      drawTrees(d, time, t, false);
      drawTrees(d, time, t, true);
    },
  },
  {
    name: 'Sky',
    file: 'sky.ts',
    area: [0, 0, W, 64],
    draw: (d, { time, t }) => {
      drawSky(d, time);
      drawLights(d, time, t);
      drawClouds(d, time, t);
    },
  },
  {
    name: 'Hills',
    file: 'hills.ts',
    area: [0, 36, W, 50],
    draw: (d, { time }) => drawHills(d, time),
  },
  {
    name: 'Ground',
    file: 'ground.ts',
    area: [0, 70, W, H - 70],
    draw: (d, { time }) => drawGround(d, time),
  },
];
