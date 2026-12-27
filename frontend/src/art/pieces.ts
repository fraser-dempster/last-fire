import type { Rarity } from '../../../shared/api';
import { drawBear, drawSeat, type Pose } from './bear';
import type { Layer } from './draw';
import { drawFire } from './fire';
import { PILE } from './layout';
import { drawLog, drawPile, LOG_COLORS } from './logs';
import { MONSTERS, stampMonster } from './monsters';
import { drawMug } from './mug';

export interface Piece {
  name: string;
  file: string;
  /** Its size, and where its foot goes: width, height, x, y. */
  area: [w: number, h: number, x: number, y: number];
  draw(d: Layer, view: { t: number; fire: number; dawn: number; danger: number }): void;
}

/** Every piece on the art page. Add new art here. The landscape shows up in the whole scene. */
export const PIECES: Piece[] = [
  ...(['watch', 'look up', 'run', 'cheer'] as Pose[]).map((pose): Piece => ({
    name: `Bear, ${pose}`,
    file: 'bear.ts',
    area: [70, 56, 28, 48],
    draw: (d, view) => {
      if (pose !== 'run') drawSeat(d, 0, 0);
      drawBear(d, 0, 0, { pose, toast: 0, ...view });
    },
  })),
  {
    name: 'Mug',
    file: 'mug.ts',
    area: [32, 36, 12, 32],
    draw: (d, { t }) => drawMug(d, 0, 0, t),
  },
  {
    name: 'Campfire',
    file: 'fire.ts',
    area: [84, 110, 42, 96],
    draw: (d, { t, fire }) => drawFire(d, { t, fire, flare: null }),
  },
  ...(Object.keys(LOG_COLORS) as Rarity[]).flatMap((rarity): Piece[] => [
    {
      name: `Log, ${rarity}`,
      file: 'logs.ts',
      area: [30, 30, 15, 15],
      draw: (d, { t }) => drawLog(d, 0, 0, t * 4, rarity),
    },
    {
      name: `Fire fed a ${rarity} log`,
      file: 'fire.ts',
      area: [84, 110, 42, 96],
      draw: (d, { t, fire }) => {
        const left = 1 - (t % 1.6) / 0.6;
        drawFire(d, { t, fire, flare: left > 0 ? { rarity, left } : null });
      },
    },
  ]),
  {
    name: 'Log pile',
    file: 'logs.ts',
    area: [60, 44, 30 - PILE.x, 34 - PILE.y],
    draw: (d) => drawPile(d),
  },
  ...MONSTERS.flatMap((name) =>
    [false, true].map((morning): Piece => ({
      name: `${name}, ${morning ? 'morning' : 'night'}`,
      file: 'monsters.ts',
      area: [60, 64, 30, 60],
      draw: (d, { t }) => stampMonster(d, name, 0, 0, { morning, t, mug: morning }),
    })),
  ),
];
