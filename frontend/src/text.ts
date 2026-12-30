import type { FinishResponse, Rarity, Score } from '../../shared/api';
import { NIGHT_SECONDS, RARITIES } from '../../shared/rules';

type TimeOfDay = 'Dawn' | 'Midday' | 'Dusk' | 'Night';

export function timeOfDay(hour = new Date().getHours()): TimeOfDay {
  if (hour < 5 || hour >= 20) return 'Night';
  if (hour < 10) return 'Dawn';
  return hour < 16 ? 'Midday' : 'Dusk';
}

export const hasSurvived = ({ seconds }: FinishResponse) => seconds >= NIGHT_SECONDS;

export function outlastedText({ outlasted }: FinishResponse) {
  if (outlasted === null) return 'You’re the first camper here!';
  return `You did better than ${outlasted}% of campers`;
}
/** The same words, cut around the percentage so it can stand out. 0% is nothing to shout about. */
export function outlastedParts(result: FinishResponse) {
  const percent = result.outlasted ? `${result.outlasted}%` : '';
  const [before, after = ''] = percent
    ? outlastedText(result).split(percent)
    : [outlastedText(result)];
  return { before, percent, after };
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

export const withCommas = (points: number) => points.toLocaleString('en');

/** How much of each food there is, leaving out the ones with none. */
export const foodRows = (rarities: Rarity[]) =>
  RARITIES.map((rarity) => ({
    rarity,
    count: rarities.filter((r) => r === rarity).length,
  })).filter(({ count }) => count > 0);

export const bonusRows = ({ survived, early }: Score) =>
  [
    { text: 'Survived the night', points: survived },
    { text: 'Finished early', points: early },
  ].filter(({ points }) => points > 0);

/** Under the headline when the fire went out. */
export const WARM = 'Your bear is warm in the tent.';
export const goodbyeText = (result: FinishResponse) =>
  hasSurvived(result) ? 'See you at tomorrow’s fire.' : 'Rekindle it tomorrow.';

/** The last page for screen readers, under its headline. */
export const spokenResult = (result: FinishResponse) => [
  ...(hasSurvived(result) ? [] : [WARM]),
  `${withCommas(result.score.total)} points`,
  ...foodRows(result.rarities).map(({ rarity, count }) => countFood(rarity, count)),
  ...bonusRows(result.score).map(
    ({ text, points }) => `Bonus: ${text}, ${withCommas(points)} points`,
  ),
  outlastedText(result),
  goodbyeText(result),
];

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
  const percent =
    result.outlasted === null ? '' : ` and did better than ${result.outlasted}% of campers`;
  const ending = hasSurvived(result)
    ? 'My bear survived the night 🌅'
    : 'My fire went out before sunrise';
  return [`Cubby ${date}`, `${ending}${percent}.`, ...rows, link].join('\n');
}

/** '2026-12-31' as '31 Dec'. */
export function nightText(date: string) {
  const [year, month, day] = date.split('-').map(Number);
  // In UTC on both sides, or it could be the day before somewhere.
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(Date.UTC(year, month - 1, day));
}
