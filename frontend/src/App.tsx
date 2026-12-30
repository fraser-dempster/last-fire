import { useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import { LANDS, SETTLED } from './art/ending';
import { AnswerForm } from './components/AnswerForm';
import { Home } from './components/Home';
import { Result } from './components/Result';
import { Scene } from './components/Scene';
import { Headline, Prompt } from './components/TopWords';
import { useGame } from './game/useGame';
import { hasSurvived, headlineFor, RULES, spokenResult } from './text';
import { useVisibleScreen } from './useVisibleScreen';

/** Focusing the text box opens a phone's keyboard, and that's for the player to do. */
const byTouch = ({ detail, nativeEvent }: MouseEvent) =>
  navigator.maxTouchPoints > 0 &&
  detail > 0 && // Pressing a key clicks 0 times.
  (nativeEvent as PointerEvent).pointerType !== 'mouse';

export function App() {
  const game = useGame();
  const { phase, result, today } = game;
  const [learning, setLearning] = useState(false);
  const [touched, setTouched] = useState(navigator.maxTouchPoints > 0);
  const panel = useRef<HTMLDivElement>(null);
  useVisibleScreen();
  const opening = phase === 'home' || phase === 'loading';
  const landing = phase === 'landing';

  function begin(event: MouseEvent) {
    setTouched(byTouch(event));
    game.begin();
  }

  const home = (
    <Home
      loading={phase === 'loading'}
      learning={learning}
      onStart={begin}
      onLearn={() => setLearning(!learning)}
    />
  );
  const lost = result !== null && !hasSurvived(result);
  const headline = headlineFor(phase, result, game.fire.current.survived);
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
      {phase === 'playing' && today && <Prompt text={today.prompt} />}
      {headline && <Headline key={phase} text={headline} result={result} />}
      {/* Always here, because screen readers only speak up about changes inside it. */}
      <div className="unseen" role="status">
        {opening && learning && RULES.map((rule) => <p key={rule[0]}>{rule.join(' ')}.</p>)}
        {phase === 'playing' && <p>{today?.prompt}</p>}
        {headline && <h1>{headline}</h1>}
        {result && spokenResult(result).map((line) => <p key={line}>{line}</p>)}
      </div>
      {landing && (
        <div className="panel leaving opening" inert>
          {home}
        </div>
      )}
      <div className={`panel ${opening ? 'opening' : phase} ${lost ? 'lost' : ''}`} ref={panel}>
        {result && today ? (
          <Result date={today.date} result={result} />
        ) : phase === 'error' ? (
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
          <AnswerForm
            focused={phase === 'playing' && !touched}
            message={game.message}
            suggestion={game.suggestion}
            onAnswer={game.submit}
          />
        )}
      </div>
    </main>
  );
}
