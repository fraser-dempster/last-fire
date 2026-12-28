import type { Rarity } from '../../../shared/api';
import { POINTS } from '../../../shared/rules';
import { flamePicture } from '../art/food';
import { Picture } from './Picture';

/** From backend/examples, so it's never the theme of the day. */
const THEME = 'Things with spikes';
const ANSWERS: [name: string, rarity: Rarity][] = [
  ['cactus', 'common'],
  ['pineapple', 'uncommon'],
  ['lionfish', 'rare'],
];

/** Shows how to play: rarer answers score more and make a bigger fire. */
export function Example() {
  return (
    <div className="example">
      <p>{THEME}</p>
      <ul>
        {ANSWERS.map(([name, rarity]) => (
          <li key={name}>
            <span className={`chip ${rarity}`}>
              {name} +{POINTS[rarity]}
            </span>
            <Picture of={flamePicture(rarity)} />
          </li>
        ))}
      </ul>
    </div>
  );
}
