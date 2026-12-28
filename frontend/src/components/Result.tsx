import { useState } from 'react';
import type { FinishResponse } from '../../../shared/api';
import { NIGHT_SECONDS } from '../../../shared/rules';
import { outlastedText, shareText } from '../text';
import { Feast } from './Feast';

interface Props {
  date: string;
  result: FinishResponse;
}

export function Result({ date, result }: Props) {
  const [shared, setShared] = useState('');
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
            <p>Breakfast is served.</p>
          </>
        ) : (
          <>
            <h1>The fire went out</h1>
            <p>Your bear is safe in the tent.</p>
          </>
        )}
        <Feast result={result} />
        <p className="outlasted">{outlastedText(result)}</p>
      </div>
      <button className="main" onClick={share}>
        Share my fire
      </button>
      <p className="note" role="status">
        {shared || (survived ? 'See you at tomorrow’s fire.' : 'Rekindle it tomorrow.')}
      </p>
    </section>
  );
}
