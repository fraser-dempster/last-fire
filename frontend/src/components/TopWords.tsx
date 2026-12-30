import { Fragment } from 'react';
import type { FinishResponse } from '../../../shared/api';
import { hasSurvived, WARM } from '../text';

export function Prompt({ text }: { text: string }) {
  return (
    <h1 className="prompt">
      {text.split(' ').map((word, i) => (
        <Fragment key={i}>
          <span style={{ animationDelay: `${0.08 + i * 0.06}s` }}>{word}</span>{' '}
        </Fragment>
      ))}
    </h1>
  );
}

/** Takes the prompt's place once the night is decided. For the eye only, like the score. */
export function Headline({ text, result }: { text: string; result: FinishResponse | null }) {
  const won = result !== null && hasSurvived(result);
  return (
    <p className={`prompt ${result ? 'headline' : ''}`} aria-hidden="true">
      <span>
        {/* The slanted part is left out where there's little room. */}
        {won ? (
          <>
            You survived<i> the night</i>!
          </>
        ) : (
          text
        )}
      </span>
      {result && !won && <small>{WARM}</small>}
    </p>
  );
}
