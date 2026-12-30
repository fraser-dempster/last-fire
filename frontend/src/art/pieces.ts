import { RARITIES } from '../../../shared/rules';
import { BEES_FOR, drawBees } from './bees';
import { drawBear, type Pose } from './bear';
import { cameraPicture } from './camera';
import { stamp, type Layer } from './draw';
import { drawFire, leapAt } from './fire';
import { foodPicture } from './food';
import { PILE } from './layout';
import { drawPile } from './logs';
import { drawCanopy, drawCords } from './parachute';
import { drawScore } from './score';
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
  ...(['watch', 'run', 'cheer', 'rest', 'leap', 'hang', 'bare', 'windy', 'bareRun'] as Pose[]).map(
    (pose): Piece => ({
      name: `Bear, ${pose}`,
      file: 'bear.ts',
      area: [70, 56, 28, 48],
      draw: (d, view) => drawBear(d, 0, 0, { pose, ...view }),
    }),
  ),
  {
    name: 'Scarf parachute',
    file: 'parachute.ts',
    area: [70, 56, 35, 48],
    draw: (d) => {
      drawCanopy(d, 0, -30, { open: 1 });
      drawCords(d, [0, 0], [0, -30], { open: 1 });
    },
  },
  {
    name: 'Scarf parachute for How to play',
    file: 'parachute.ts',
    area: [106, 64, 53, 60],
    draw: (d) => {
      drawCanopy(d, 0, -36, { open: 1, spread: 1 });
      drawCords(d, [0, 0], [0, -36], { open: 1, spread: 1 });
    },
  },
  {
    name: 'Campfire',
    file: 'fire.ts',
    area: [84, 110, 42, 96],
    draw: (d, { t, fire }) => drawFire(d, { t, fire }),
  },
  ...RARITIES.map((rarity): Piece => ({
    name: `Fire fed a ${rarity} answer`,
    file: 'fire.ts',
    area: [84, 110, 42, 96],
    draw: (d, { t, fire }) => {
      const age = t % 3;
      const honeys = rarity === 'legendary' ? [age] : [];
      drawFire(d, { t, fire, leap: leapAt(rarity, age), honeys });
    },
  })),
  {
    name: 'Bees for honey',
    file: 'bees.ts',
    area: [150, 150, 75, 146],
    draw: (d, { t }) => drawBees(d, t % BEES_FOR),
  },
  {
    name: 'Title',
    file: 'title.ts',
    area: [150, 48, 75, 40],
    draw: (d) => drawTitle(d, 0),
  },
  ...[true, false].map((won): Piece => ({
    name: `Score, ${won ? 'survived' : 'fire out'}`,
    file: 'score.ts',
    area: [300, 48, 150, 40],
    draw: (d) => drawScore(d, '1,234,567,890', won, () => 0),
  })),
  {
    name: 'Log pile',
    file: 'logs.ts',
    area: [60, 44, 30 - PILE.x, 34 - PILE.y],
    draw: (d) => drawPile(d),
  },
  ...RARITIES.map((rarity): Piece => ({
    name: `Food for a ${rarity} answer`,
    file: 'food.ts',
    area: [17, 22, 1, 20],
    draw: (d) => stamp(d, foodPicture(rarity), 0, -16),
  })),
  {
    name: 'Camera for our photos',
    file: 'camera.ts',
    area: [13, 13, 1, 1],
    draw: (d) => stamp(d, cameraPicture, 0, 0),
  },
];
