import type { FinishResponse, Rarity } from '../../shared/api';
import { NIGHT_SECONDS } from '../../shared/rules';

type TimeOfDay = 'Dawn' | 'Midday' | 'Dusk' | 'Night';

export const formatTime = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

export function timeOfDay(hour = new Date().getHours()): TimeOfDay {
  if (hour < 5 || hour >= 20) return 'Night';
  if (hour < 10) return 'Dawn';
  return hour < 16 ? 'Midday' : 'Dusk';
}

export function outlastedText({ outlasted, basis }: FinishResponse) {
  if (outlasted === null) return 'You’re the first camper here!';
  return `You outlasted ${outlasted}% of campers${basis === 'all' ? ' so far' : ' today'}`;
}

const SQUARES: Record<Rarity, string> = {
  common: '🟫',
  uncommon: '🟧',
  rare: '🟨',
  epic: '🟪',
  legendary: '🟦',
};

/** Shows how you did without giving away any answers. */
export function shareText(date: string, result: FinishResponse, rarities: Rarity[]) {
  const squares = rarities.map((rarity) => SQUARES[rarity]);
  const rows = [];
  while (squares.length) rows.push(squares.splice(0, 10).join(''));
  const percent = result.outlasted === null ? '' : ` and outlasted ${result.outlasted}% of campers`;
  const lasted =
    result.seconds >= NIGHT_SECONDS
      ? 'survived the night 🌅'
      : `lasted ${formatTime(result.seconds)}`;
  return [`Last Fire ${date}`, `My bear ${lasted}${percent}.`, ...rows].join('\n');
}
