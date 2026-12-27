import type { Rarity } from '../../../shared/api';
import { BEAR_POSES, drawBear } from './bear';
import type { Surface } from './draw';
import { drawFire, fireLogs, flameTongue, stones } from './fire';
import { drawGround } from './ground';
import { drawCamps, drawHills } from './hills';
import { FX, FY, H, W } from './layout';
import { drawPile, LOGC, logRot } from './logs';
import { drawMug } from './mug';
import type { TimeOfDay } from './palette';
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
  {
    name: 'Tent',
    file: 'tent.ts',
    area: [16, 88, 60, 38],
    draw: (d, { time }) => drawTent(d, time),
  },
  {
    name: 'Trees and bushes',
    file: 'trees.ts',
    area: [0, 36, W, 140],
    draw: (d, { time, t }) => drawTrees(d, time, t),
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
    name: 'Hills and campfires',
    file: 'hills.ts',
    area: [0, 36, W, 50],
    draw: (d, { time, t }) => {
      drawHills(d, time);
      drawCamps(d, time, t, 8);
    },
  },
  {
    name: 'Ground',
    file: 'ground.ts',
    area: [0, 70, W, H - 70],
    draw: (d, { time }) => drawGround(d, time),
  },
];
