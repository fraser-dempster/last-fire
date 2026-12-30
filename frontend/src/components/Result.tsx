import { useEffect, useState } from 'react';
import type { FinishResponse } from '../../../shared/api';
import { cameraPicture } from '../art/camera';
import { foodPicture } from '../art/food';
import { EMAIL, emailLink, INSTAGRAM, instagramLink } from '../links';
import { bonusRows, foodRows, goodbyeText, outlastedParts, shareText, withCommas } from '../text';
import { Picture } from './Picture';

/** How long the button says how sharing went, in seconds. */
const NOTE_FOR = 4;
const COPIED = ['Copied, with a link.', 'Paste it to a friend.'];
const FAILED = ['Sharing didn’t work', 'on this device.'];

function ShareButton({ date, result }: { date: string; result: FinishResponse }) {
  const [note, setNote] = useState<string[] | null>(null);
  useEffect(() => {
    if (!note) return;
    const timer = setTimeout(() => setNote(null), NOTE_FOR * 1000);
    return () => clearTimeout(timer);
  }, [note]);
  async function share() {
    const text = shareText(date, result, location.origin);
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches)
        await navigator.share({ text });
      else {
        await navigator.clipboard.writeText(text);
        setNote([...COPIED]);
      }
    } catch (error) {
      if ((error as Error).name !== 'AbortError') setNote([...FAILED]);
    }
  }
  return (
    <>
      <button className="main" onClick={share} aria-label="Share my fire">
        {note ? <small>{note.join('\n')}</small> : 'Share my fire'}
      </button>
      <p className="unseen" role="status">
        {note?.join(' ')}
      </p>
    </>
  );
}

/** What the score is made of, for the eye only: `spokenResult` is what screen readers get. */
function Tally({ result }: { result: FinishResponse }) {
  const bonuses = bonusRows(result.score);
  const { before, percent, after } = outlastedParts(result);
  return (
    <div className="tally" aria-hidden="true">
      <ul>
        {foodRows(result.rarities).map(({ rarity, count }) => (
          <li key={rarity}>
            <Picture of={foodPicture(rarity)} />x{count}
          </li>
        ))}
      </ul>
      {bonuses.length > 0 && (
        <div className="bonuses">
          <p>Bonus</p>
          {bonuses.map(({ text, points }) => (
            <p key={text}>
              {text} <span>+{withCommas(points)}</span>
            </p>
          ))}
        </div>
      )}
      <p className="outlasted">
        {before}
        {percent && (
          <span>
            <b>{percent}</b>
            {after}
          </span>
        )}
      </p>
      <p className="goodbye">{goodbyeText(result)}</p>
    </div>
  );
}

export function Result({ date, result }: { date: string; result: FinishResponse }) {
  return (
    <section className="result">
      <Tally result={result} />
      <div className="actions">
        <ShareButton date={date} result={result} />
        <a
          className="follow"
          href={instagramLink(INSTAGRAM)}
          target="_blank"
          rel="noreferrer"
          aria-label="Follow us on Instagram"
        >
          <Picture of={cameraPicture} />
          <span>@{INSTAGRAM || 'yourhandle'}</span>
          <b>Follow</b>
        </a>
        <nav className="links">
          <a href="/privacy.html">Privacy</a>
          <a href={emailLink(EMAIL)}>Contact us</a>
        </nav>
      </div>
    </section>
  );
}
