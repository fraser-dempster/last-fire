import { memo } from 'react';
import type { Rarity } from '../../../shared/api';
import { POINTS } from '../../../shared/rules';
import { foodPicture } from '../art/food';
import { Picture } from './Picture';

interface Props {
  rarity: Rarity;
  /** It's fading out. */
  leaving: boolean;
  left: number;
  top: number;
}

/** What an answer gave, over the fire. Honey has bees instead of a picture. */
export const Reward = memo(function Reward({ rarity, leaving, left, top }: Props) {
  return (
    <div
      className={`reward ${rarity} ${leaving ? 'leaving' : ''}`}
      style={{ left, top }}
      aria-hidden="true"
    >
      {rarity !== 'legendary' && <Picture of={foodPicture(rarity)} />}+{POINTS[rarity]}
    </div>
  );
});
