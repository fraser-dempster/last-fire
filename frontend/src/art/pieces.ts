import { RARITIES } from '../../../shared/rules';
import { drawBear, type Pose } from './bear';
import { stamp, type Layer } from './draw';
import { drawFire } from './fire';
import { flamePicture, foodPicture } from './food';
import { PILE } from './layout';
import { drawPile } from './logs';
import { drawCanopy, drawCords } from './parachute';
import { drawTitle } from './title';

export interface Piece {
  name: string;
  file: string;
  /** Its size, and where its foot goes: width, height, x, y. */
  area: [w: number, h: number, x: number, y: number];
  draw(d: Layer, view: { t: number; fire: number; dawn: number; danger: number }): void;
}

/** Every piece on the art page. Add new art here. The landscape shows up in the whole scene. */
export const PIECES: Piece[] = [
  ...(['watch', 'run', 'cheer', 'rest', 'leap', 'hang', 'bare'] as Pose[]).map((pose): Piece => ({
    name: `Bear, ${pose}`,
    file: 'bear.ts',
    area: [70, 56, 28, 48],
    draw: (d, view) => drawBear(d, 0, 0, { pose, ...view }),
  })),
  {
    name: 'Scarf parachute',
    file: 'parachute.ts',
    area: [70, 56, 35, 48],
    draw: (d) => {
      drawCanopy(d, 0, -30, 1);
      drawCords(d, [0, 0], [0, -30], 1);
    },
  },
  {
    name: 'Campfire',
    file: 'fire.ts',
    area: [84, 110, 42, 96],
    draw: (d, { t, fire }) => drawFire(d, { t, fire, flare: null }),
  },
  ...RARITIES.map((rarity): Piece => ({
    name: `Fire fed a ${rarity} answer`,
    file: 'fire.ts',
    area: [84, 110, 42, 96],
    draw: (d, { t, fire }) => {
      const left = 1 - (t % 1.6) / 0.6;
      drawFire(d, { t, fire, flare: left > 0 ? { rarity, left } : null });
    },
  })),
  {
    name: 'Title',
    file: 'title.ts',
    area: [150, 48, 75, 40],
    draw: (d) => drawTitle(d, 0),
  },
  {
    name: 'Log pile',
    file: 'logs.ts',
    area: [60, 44, 30 - PILE.x, 34 - PILE.y],
    draw: (d) => drawPile(d),
  },
  ...RARITIES.map((rarity): Piece => ({
    name: `Food and flame for a ${rarity} answer`,
    file: 'food.ts',
    area: [40, 22, 1, 20],
    draw: (d) => {
      stamp(d, foodPicture(rarity), 0, -16);
      stamp(d, flamePicture(rarity), 28, 0);
    },
  })),
];
