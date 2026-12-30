import {
  Fragment,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type MouseEvent,
} from 'react';
import { LANDS, SETTLED } from './art/ending';
import { Result } from './components/Result';
import { Scene } from './components/Scene';
import { useGame } from './game/useGame';
import { hasSurvived, RULES, WARM, spokenResult } from './text';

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

/** What it says at the top once the night is decided. */
function headlineFor({ phase, result, fire }: ReturnType<typeof useGame>) {
  if (result) return hasSurvived(result) ? 'You survived the night!' : 'The fire went out';
  if (phase === 'won') return 'Your fire will last!';
  if (phase !== 'finishing') return null;
  return fire.current.survived ? 'The sun is up!' : 'The fire is out';
}

/** Focusing the text box opens a phone's keyboard, and that's for the player to do. */
const byTouch = ({ detail, nativeEvent }: MouseEvent) =>
  navigator.maxTouchPoints > 0 &&
  detail > 0 && // Pressing a key clicks 0 times.
  (nativeEvent as PointerEvent).pointerType !== 'mouse';

export function App() {
  const game = useGame();
  const [text, setText] = useState('');
  const [learning, setLearning] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const touched = useRef(navigator.maxTouchPoints > 0);
  const panel = useRef<HTMLDivElement>(null);
  useVisibleScreen();
  const opening = game.phase === 'home' || game.phase === 'loading';

  const landing = game.phase === 'landing';

  useEffect(() => {
    if (game.phase === 'playing' && !touched.current) input.current?.focus();
  }, [game.phase]);
  function submit(event: FormEvent) {
    event.preventDefault();
    game.submit(text);
    setText('');
  }

  function begin(event: MouseEvent) {
    touched.current = byTouch(event);
    game.begin();
  }

  const home = (
    <section>
      <h1 className="unseen">Cubby</h1>
      <button className="main" onClick={begin} disabled={game.phase === 'loading'}>
        {game.phase === 'loading' ? 'Gathering wood…' : 'Start'}
      </button>
      <button className="plain" onClick={() => setLearning(!learning)}>
        {learning ? 'Back' : 'How to play'}
      </button>
      <p className="note">One try a night</p>
    </section>
  );

  const { result } = game;
  const lost = result !== null && !hasSurvived(result);
  const headline = headlineFor(game);
  // The words wait until the score is there. Coming back later, it already is.
  const down = LANDS - (game.fire.current.isOld ? SETTLED : 0);

  return (
    <main className="app" style={{ '--down': `${down}s` } as CSSProperties}>
      <Scene
        fire={game.fire}
        step={game.step}
        panel={panel}
        opening={opening}
        learning={learning}
        landing={landing}
        onLanded={game.play}
        date={game.today?.date}
        result={result}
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
      {headline && (
        <p className={`prompt ${result ? 'headline' : ''}`} key={game.phase} aria-hidden="true">
          <span>
            {/* The slanted part is left out where there's little room. */}
            {result && hasSurvived(result) ? (
              <>
                You survived<i> the night</i>!
              </>
            ) : (
              headline
            )}
          </span>
          {lost && <small>{WARM}</small>}
        </p>
      )}
      {/* Always here, because screen readers only speak up about changes inside it. */}
      <div className="unseen" role="status">
        {opening && learning && RULES.map((rule) => <p key={rule[0]}>{rule.join(' ')}.</p>)}
        {game.phase === 'playing' && <p>{game.today?.prompt}</p>}
        {headline && <h1>{headline}</h1>}
        {result && spokenResult(result).map((line) => <p key={line}>{line}</p>)}
      </div>
      {landing && (
        <div className="panel leaving opening" inert>
          {home}
        </div>
      )}
      <div
        className={`panel ${opening ? 'opening' : game.phase} ${lost ? 'lost' : ''}`}
        ref={panel}
      >
        {result && game.today ? (
          <Result date={game.today.date} result={result} />
        ) : game.phase === 'error' ? (
          <section>
            <h1>The fire won’t light</h1>
            <p role="alert">{game.message}</p>
            <button className="main" onClick={game.retry}>
              Try again
            </button>
          </section>
        ) : opening ? (
          home
        ) : headline ? null : (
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
