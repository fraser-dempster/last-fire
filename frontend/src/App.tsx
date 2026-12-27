import { useEffect, useRef, useState, type FormEvent } from 'react';
import { TIMES } from './art/palette';
import { Result } from './components/Result';
import { Scene } from './components/Scene';
import { useGame } from './game/useGame';
import { timeOfDay } from './text';

/** Add ?time=Dusk to the address to try another time of day. */
const requested = new URLSearchParams(location.search).get('time');
const TIME = TIMES.find((time) => time === requested) ?? timeOfDay();

export function App() {
  const game = useGame();
  const [text, setText] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const canType = game.phase === 'ready' || game.phase === 'playing';

  useEffect(() => {
    if (game.phase === 'ready') input.current?.focus();
  }, [game.phase]);

  function submit(event: FormEvent) {
    event.preventDefault();
    game.submit(text);
    setText('');
  }

  return (
    <main className="phone">
      <Scene time={TIME} fire={game.fire} campers={game.today?.campers} step={game.step} />
      {game.phase === 'over' && game.result && game.today ? (
        <Result
          date={game.today.date}
          result={game.result}
          rarities={game.rarities}
          counts={game.counts}
          onAgain={game.reload}
        />
      ) : game.phase === 'error' ? (
        <section className="card">
          <h1>The fire won’t light</h1>
          <p className="message" role="alert">
            {game.message}
          </p>
          <button className="main" onClick={game.reload}>
            Try again
          </button>
        </section>
      ) : (
        <form className="card" onSubmit={submit}>
          <h1>{game.today?.prompt ?? 'Gathering wood…'}</h1>
          <input
            ref={input}
            value={text}
            onChange={(event) => setText(event.target.value)}
            onPaste={(event) => event.preventDefault()}
            readOnly={!canType}
            maxLength={40}
            placeholder="Type anything that fits"
            aria-label="Your answer"
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="go"
          />
          <p className="message" role="status">
            {game.message}
          </p>
        </form>
      )}
    </main>
  );
}
