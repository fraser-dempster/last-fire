import { useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { flushSync } from 'react-dom';
import { NIGHT_SECONDS } from '../../shared/rules';
import { Result } from './components/Result';
import { Scene } from './components/Scene';
import { useGame } from './game/useGame';
import { formatTime } from './text';

/** Anything that hides this much of the page, in CSS pixels, is a keyboard and not a toolbar. */
const KEYBOARD = 120;

/** Keeps the game inside the part of the screen you can see. iPhones slide the keyboard over it. */
function useVisibleScreen() {
  // Before the first paint, and before the scene measures itself.
  useLayoutEffect(() => {
    const view = window.visualViewport;
    if (!view) return;
    const page = document.documentElement;
    const measure = () => {
      if (view.scale > 1.01) return; // Someone zooming in to read should see it get bigger.
      page.style.setProperty('--screen-top', `${view.offsetTop}px`);
      page.style.setProperty('--screen-height', `${view.height}px`);
      page.classList.toggle('keyboard', page.clientHeight - view.height > KEYBOARD);
    };
    measure();
    view.addEventListener('resize', measure);
    view.addEventListener('scroll', measure);
    return () => {
      view.removeEventListener('resize', measure);
      view.removeEventListener('scroll', measure);
    };
  }, []);
}

export function App() {
  const game = useGame();
  const [text, setText] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  useVisibleScreen();

  const playing = game.phase === 'playing';

  function begin() {
    // Phones only open the keyboard if the box is focused during the tap itself.
    flushSync(() => void game.begin());
    input.current?.focus();
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    game.submit(text);
    setText('');
  }

  return (
    <main className="app">
      <Scene
        fire={game.fire}
        step={game.step}
        panel={panel}
        over={
          game.phase === 'home' || game.phase === 'loading'
            ? 'logo'
            : playing || game.phase === 'won'
              ? 'clocks'
              : null
        }
      />
      <div className="panel" ref={panel}>
        {game.phase === 'over' && game.result && game.today ? (
          <Result
            date={game.today.date}
            result={game.result}
            rarities={game.rarities}
            counts={game.counts}
            onAgain={game.reload}
          />
        ) : game.phase === 'error' ? (
          <section>
            <h1>The fire won’t light</h1>
            <p role="alert">{game.message}</p>
            <button className="main" onClick={game.reload}>
              Try again
            </button>
          </section>
        ) : game.phase === 'loading' || game.phase === 'home' ? (
          <section>
            <h1>Eyes in the dark</h1>
            <p>
              Only your fire holds them back. Keep it lit for {formatTime(NIGHT_SECONDS)}, until
              sunrise.
            </p>
            <p>Name things that fit the prompt to feed it. Rarer answers burn longer.</p>
            <button className="main" onClick={begin} disabled={game.phase === 'loading'}>
              {game.phase === 'loading' ? 'Gathering wood…' : 'Survive the night'}
            </button>
            {game.counts && <p className="note">Today’s first try counts.</p>}
          </section>
        ) : game.phase === 'won' ? (
          <section role="status">
            <h1>Your fire will last!</h1>
            <p>Here comes the sun.</p>
          </section>
        ) : game.phase === 'finishing' ? (
          <section role="status">
            <h1>{game.fire.current.survived ? 'The sun is up!' : 'The fire is out'}</h1>
          </section>
        ) : (
          <form onSubmit={submit}>
            <h1>{game.today?.prompt}</h1>
            <input
              ref={input}
              value={text}
              onChange={(event) => setText(event.target.value)}
              onPaste={(event) => event.preventDefault()}
              maxLength={40}
              placeholder="Type an answer"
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
      </div>
    </main>
  );
}
