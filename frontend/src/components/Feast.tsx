import { useEffect, useRef, useState } from 'react';
import type { FinishResponse } from '../../../shared/api';
import { POINTS } from '../../../shared/rules';
import { foodPicture } from '../art/food';
import { bonusRows, countFood, foodRows, formatPoints, landings, withCommas } from '../text';
import { Picture } from './Picture';

/** Seconds between two foods, and before each bonus. */
const FOOD_GAP = 0.1;
const BONUS_GAP = 0.45;
/** However much food there is, it's all on the table within this many seconds. */
const ALL_FOOD_IN = 2;

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The score, and where it came from. Everything lands one at a time, and the score climbs with it. */
export function Feast({ result }: { result: FinishResponse }) {
  const foods = foodRows(result.rarities);
  const bonuses = bonusRows(result.score);
  const adds = landings(result);
  const foodCount = result.rarities.length;
  const bonusList = useRef<HTMLUListElement>(null);
  const [landed, setLanded] = useState(() => (still() ? adds.length : 0));
  useEffect(() => {
    if (landed >= adds.length) return;
    const gap = landed < foodCount ? Math.min(FOOD_GAP, ALL_FOOD_IN / foodCount) : BONUS_GAP;
    const timer = setTimeout(() => {
      setLanded(landed + 1);
      // On small screens the bonuses are out of sight, and the score would jump for no reason.
      bonusList.current?.children[landed - foodCount]?.scrollIntoView({ block: 'nearest' });
    }, gap * 1000);
    return () => clearTimeout(timer);
  }, [landed, adds.length, foodCount]);

  const score = adds.slice(0, landed).reduce((sum, points) => sum + points, 0);
  const shown = (order: number) => (order < landed ? 'landed' : 'waiting');
  let order = 0;
  return (
    <>
      {/* Screen readers hear the final score once, instead of every step on the way. */}
      <p className="total" role="img" aria-label={formatPoints(result.score.total)}>
        <b>{withCommas(score)}</b> points
      </p>
      {foods.length > 0 && (
        <ul className="table">
          {foods.map(({ rarity, count }) => {
            const first = order;
            order += count;
            return (
              <li key={rarity} aria-label={countFood(rarity, count)}>
                <span className="foods">
                  {Array.from({ length: count }, (_, i) => (
                    <i key={i} className={shown(first + i)}>
                      <Picture of={foodPicture(rarity)} />
                    </i>
                  ))}
                </span>
                <b className={shown(order - 1)}>{withCommas(count * POINTS[rarity])}</b>
              </li>
            );
          })}
        </ul>
      )}
      {bonuses.length > 0 && (
        <ul className="bonuses" ref={bonusList}>
          {bonuses.map(({ text, points }) => (
            <li key={text} className={shown(order++)}>
              {text} <b>+{withCommas(points)}</b>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
