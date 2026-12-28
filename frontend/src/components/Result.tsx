import { useState } from 'react';
import type { FinishResponse } from '../../../shared/api';
import { NIGHT_SECONDS, RARITIES } from '../../../shared/rules';
import { countFood, outlastedText, shareText } from '../text';

interface Props {
  date: string;
  result: FinishResponse;
}

export function Result({ date, result }: Props) {
  const [shared, setShared] = useState('');
  const { rarities } = result;
  const survived = result.seconds >= NIGHT_SECONDS;
  async function share() {
    const text = shareText(date, result, location.origin);
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches)
        await navigator.share({ text });
      else {
        await navigator.clipboard.writeText(text);
        setShared('Copied, with a link. Paste it to a friend.');
      }
    } catch (error) {
      if ((error as Error).name !== 'AbortError') setShared('Sharing didn’t work on this device.');
    }
  }
  return (
    <section className="result" aria-live="polite">
      <div className="scroll">
        {survived ? (
          <>
            <h1>You survived the night!</h1>
            <p>The sun is up, and breakfast is ready.</p>
          </>
        ) : (
          <>
            <h1>The fire went out</h1>
            <p>It didn’t last until sunrise.</p>
          </>
        )}
        <p className="outlasted">{outlastedText(result)}</p>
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
                  {countFood(rarity, rarities.filter((r) => r === rarity).length)}
                </span>
              ))}
            </p>
          </>
        )}
      </div>
      <button className="main" onClick={share}>
        Share my fire
      </button>
      <p className="note" role="status">
        {shared || 'New prompt tomorrow.'}
      </p>
    </section>
  );
}
