import type { FinishResponse, Rarity } from '../../shared/api';
import { NIGHT_SECONDS, POINTS, RARITIES } from '../../shared/rules';

type TimeOfDay = 'Dawn' | 'Midday' | 'Dusk' | 'Night';

export function timeOfDay(hour = new Date().getHours()): TimeOfDay {
  if (hour < 5 || hour >= 20) return 'Night';
  if (hour < 10) return 'Dawn';
  return hour < 16 ? 'Midday' : 'Dusk';
}

export function outlastedText({ outlasted, basis }: FinishResponse) {
  if (outlasted === null) return 'You’re the first camper here!';
  return `You outlasted ${outlasted}% of campers${basis === 'all' ? ' so far' : ' today'}`;
}

/** What players see instead of the rarity: one of them, then several. */
const FOODS: Record<Rarity, [one: string, many: string]> = {
  common: ['berry', 'berries'],
  uncommon: ['acorn', 'acorns'],
  rare: ['salmon', 'salmon'],
  legendary: ['honey', 'honey'],
};
export const countFood = (rarity: Rarity, count: number) =>
  `${count} ${FOODS[rarity][count === 1 ? 0 : 1]}`;

const withCommas = (points: number) => points.toLocaleString('en');
export const formatPoints = (points: number) => `${withCommas(points)} points`;

interface PointsRow {
  kind: Rarity | 'bonus';
  text: string;
  points: string;
}
/** Where a score came from: a row for each rarity, then the bonuses. */
export function pointsRows({ rarities, score }: FinishResponse): PointsRow[] {
  const rows: PointsRow[] = [];
  const add = (kind: PointsRow['kind'], text: string, points: number) => {
    if (points) rows.push({ kind, text, points: withCommas(points) });
  };
  for (const rarity of RARITIES) {
    const count = rarities.filter((r) => r === rarity).length;
    add(rarity, countFood(rarity, count), count * POINTS[rarity]);
  }
  add('bonus', 'Survived', score.survived);
  add('bonus', `Won ${score.secondsLeft}s early`, score.early);
  return rows;
}

const PICTURES: Record<Rarity, string> = {
  common: '🫐',
  uncommon: '🌰',
  rare: '🐟',
  legendary: '🍯',
};

/** Shows how you did without giving away any answers, and where to play. */
export function shareText(date: string, result: FinishResponse, link: string) {
  const pictures = result.rarities.map((rarity) => PICTURES[rarity]);
  const rows = [];
  while (pictures.length) rows.push(pictures.splice(0, 10).join(''));
  const percent = result.outlasted === null ? '' : ` and outlasted ${result.outlasted}% of campers`;
  const ending =
    result.seconds >= NIGHT_SECONDS
      ? 'My bear survived the night 🌅'
      : 'My fire went out before sunrise';
  return [`Last Fire ${date}`, `${ending}${percent}.`, ...rows, link].join('\n');
}
