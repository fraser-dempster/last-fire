import { useMemo, type CSSProperties, type RefObject } from 'react';
import type { Campfire } from '../game/campfire';
import { nightText, RULES } from '../text';
import { Reward } from './Reward';

/** Everything over the picture, and where it goes in CSS pixels. */
export interface Shown {
  /** Where the words under the title go, while it's in sight. */
  tagline: number | null;
  /** Where How to play goes: its name on the scarf, and the words below him. */
  sign: { left: number; top: number } | null;
  rules: number;
  /** Where the word under the score goes. */
  points: number | null;
  /** How much of it has passed, from 0 to 1. */
  night: number;
  /** The foot of the fire, and where the answer box is from there. */
  fire: { left: number; top: number; boxX: number; boxY: number; boxWidth: number };
  words: Campfire['flying'];
  reward: (NonNullable<Campfire['reward']> & { top: number }) | null;
  said: string;
}
export const NOTHING: Shown = {
  tagline: null,
  sign: null,
  rules: 0,
  points: null,
  night: 0,
  fire: { left: 0, top: 0, boxX: 0, boxY: 0, boxWidth: 0 },
  words: [],
  reward: null,
  said: '',
};

interface Props {
  shown: Shown;
  opening: boolean;
  learning: boolean;
  landing: boolean;
  date?: string;
  /** The words of How to play, for measuring. */
  rules: RefObject<HTMLOListElement | null>;
}

export function SceneOverlay({ shown, opening, learning, landing, date, rules }: Props) {
  // Slow the first time, so it's done before he jumps instead of as he lands.
  const night = useMemo(() => date && nightText(date), [date]);
  return (
    <>
      {shown.words.map(({ id, name, rarity }) => (
        <span
          key={id}
          className={`word ${rarity}`}
          style={
            {
              left: shown.fire.left,
              top: shown.fire.top,
              maxWidth: shown.fire.boxWidth,
              '--box-x': `${shown.fire.boxX}px`,
              '--box-y': `${shown.fire.boxY}px`,
            } as CSSProperties
          }
          aria-hidden="true"
        >
          {name}
        </span>
      ))}
      {shown.reward && (
        <Reward
          key={shown.reward.id}
          rarity={shown.reward.rarity}
          leaving={shown.reward.leaving}
          left={shown.fire.left}
          top={shown.reward.top}
        />
      )}
      <p className="unseen" role="status">
        {shown.said}
      </p>
      {!opening && !landing && (
        <div className="night">
          <span>Cubby</span>
          {night && <span>{night}</span>}
          <div
            className="line"
            role="progressbar"
            aria-label="Night passed"
            aria-valuenow={Math.round(shown.night * 100)}
          >
            <i style={{ width: `${shown.night * 100}%` }} />
          </div>
        </div>
      )}
      {shown.tagline !== null && (
        <p className="tagline" style={{ top: shown.tagline }}>
          The daily fire
        </p>
      )}
      {shown.points !== null && (
        <p className="tagline points" style={{ top: shown.points }} aria-hidden="true">
          points
        </p>
      )}
      {shown.sign && (
        <h2
          className="sign"
          style={{ transform: `translate(${shown.sign.left}px, ${shown.sign.top}px)` }}
        >
          <span>How to play</span>
        </h2>
      )}
      {(opening || landing) && (
        <ol
          className={`rules ${opening && learning ? 'open' : ''}`}
          ref={rules}
          style={{ top: shown.rules }}
        >
          {RULES.map(([what, why]) => (
            <li key={what}>
              <b>{what}</b> <span>{why}</span>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}
