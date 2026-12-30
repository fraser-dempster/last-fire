import { Fragment, useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react';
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

  const landing = game.phase === 'landing';

  useEffect(() => {
    // On a touch screen this could open the keyboard, and that's for the player to do.
    if (game.phase === 'playing' && !navigator.maxTouchPoints) input.current?.focus();
  }, [game.phase]);
  function submit(event: FormEvent) {
    event.preventDefault();
    game.submit(text);
    setText('');
  }

  const home = (
    <section>
      <h1 className="unseen">Cubby</h1>
      <button className="main" onClick={game.begin} disabled={game.phase === 'loading'}>
        {game.phase === 'loading' ? 'Gathering wood…' : 'Start'}
      </button>
      <button className="plain" onClick={() => setLearning(!learning)}>
        {learning ? 'Back' : 'How to play'}
      </button>
      <p className="note">One try a night</p>
    </section>
  );

  return (
    <main className="app">
      <Scene
        fire={game.fire}
        step={game.step}
        panel={panel}
        opening={opening}
        learning={learning}
        landing={landing}
        onLanded={game.play}
        date={game.today?.date}
      />
      {game.phase === 'playing' && (
        <h1 className="prompt">
          {game.today?.prompt.split(' ').map((word, i) => (
            <Fragment key={i}>
              <span style={{ animationDelay: `${0.08 + i * 0.06}s` }}>{word}</span>{' '}
            </Fragment>
          ))}
        </h1>
      )}
      {landing && (
        <div className="panel leaving opening" inert>
          {home}
        </div>
      )}
      <div className={`panel ${opening ? 'opening' : game.phase}`} ref={panel}>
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
          home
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
              {game.suggestion ? (
                <>
                  Did you mean{' '}
                  <button
                    type="button"
                    className="suggestion"
                    // Keeps the text box focused, so the phone's keyboard stays open.
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => game.submit(game.suggestion!)}
                  >
                    {game.suggestion}
                  </button>
                  ?
                </>
              ) : (
                game.message
              )}
            </p>
          </form>
        )}
      </div>
    </main>
  );
}
