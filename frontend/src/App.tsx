import { useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { flushSync } from 'react-dom';
import { Example } from './components/Example';
import { Result } from './components/Result';
import { Scene } from './components/Scene';
import { useGame } from './game/useGame';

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
  const [learning, setLearning] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  useVisibleScreen();
  const opening = game.phase === 'home' || game.phase === 'loading';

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
        opening={opening}
        date={game.today?.date}
      />
      {game.phase === 'playing' && <h1 className="prompt">{game.today?.prompt}</h1>}
      <div className={`panel ${opening && !learning ? 'opening' : game.phase}`} ref={panel}>
        {game.phase === 'over' && game.result && game.today ? (
          <Result date={game.today.date} result={game.result} />
        ) : game.phase === 'error' ? (
          <section>
            <h1>The fire won’t light</h1>
            <p role="alert">{game.message}</p>
            <button className="main" onClick={game.reload}>
              Try again
            </button>
          </section>
        ) : opening ? (
          <section>
            {learning ? (
              <>
                <h1>Keep the fire lit until sunrise</h1>
                <p>Name things that fit tonight’s theme. Every answer feeds the fire.</p>
                <Example />
                <p>Rarer answers burn longer and score more.</p>
              </>
            ) : (
              <h1 className="unseen">Cubby</h1>
            )}
            <button className="main" onClick={begin} disabled={game.phase === 'loading'}>
              {game.phase === 'loading' ? 'Gathering wood…' : 'Start'}
            </button>
            <button className="plain" onClick={() => setLearning(!learning)}>
              {learning ? 'Back' : 'How to play'}
            </button>
            {!learning && <p className="note">You get one night a day.</p>}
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
