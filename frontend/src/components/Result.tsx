import { useState } from 'react';
import type { FinishResponse, Rarity } from '../../../shared/api';
import { NIGHT_SECONDS, RARITIES } from '../../../shared/rules';
import { formatTime, outlastedText, shareText } from '../text';

interface Props {
  date: string;
  result: FinishResponse;
  rarities: Rarity[];
  counts: boolean;
  onAgain(): void;
}

export function Result({ date, result, rarities, counts, onAgain }: Props) {
  const [shared, setShared] = useState('');
  const survived = result.seconds >= NIGHT_SECONDS;
  async function share() {
    const text = shareText(date, result, rarities);
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches)
        await navigator.share({ text });
      else {
        await navigator.clipboard.writeText(text);
        setShared('Copied. Paste it to your friends.');
      }
    } catch (error) {
      if ((error as Error).name !== 'AbortError') setShared('Sharing didn’t work on this device.');
    }
  }
  return (
    <section className="card result" aria-live="polite">
      {survived ? (
        <>
          <h1>You survived the night!</h1>
          <p>The eyes in the dark only wanted breakfast.</p>
        </>
      ) : (
        <>
          <h1 className="score">{formatTime(result.seconds)}</h1>
          <p>
            The fire went out {formatTime(Math.ceil(NIGHT_SECONDS - result.seconds))} before
            sunrise.
          </p>
        </>
      )}
      <p className="outlasted-text">{outlastedText(result)}</p>
      {rarities.length > 0 && (
        <>
          <div className="logs" aria-hidden="true">
            {rarities.map((rarity, i) => (
              <i key={i} className={rarity} />
            ))}
          </div>
          <p className="key">
            {RARITIES.filter((rarity) => rarities.includes(rarity)).map((rarity) => (
              <span key={rarity} className={rarity}>
                {rarities.filter((r) => r === rarity).length} {rarity}
              </span>
            ))}
          </p>
        </>
      )}
      <button className="main" onClick={share}>
        Share my fire
      </button>
      <button className="quiet" onClick={onAgain}>
        Play again for fun
      </button>
      <p className="note" role="status">
        {shared || (counts ? 'New prompt tomorrow.' : 'Only your first try today counts.')}
      </p>
    </section>
  );
}
