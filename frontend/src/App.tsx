import { useEffect, useRef, useState, type FormEvent } from 'react';
import { flushSync } from 'react-dom';
import { Result } from './components/Result';
import { Scene } from './components/Scene';
import { useGame } from './game/useGame';

export function App() {
  const game = useGame();
  const [text, setText] = useState('');
  const input = useRef<HTMLInputElement>(null);

  const playing = game.phase === 'playing' || game.phase === 'finishing';

  // Tells the style sheet how much height is left when a phone's keyboard is open.
  useEffect(() => {
    const view = window.visualViewport;
    const measure = () => document.documentElement.style.setProperty('--room', `${view!.height}px`);
    if (view) measure();
    view?.addEventListener('resize', measure);
    return () => view?.removeEventListener('resize', measure);
  }, []);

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
    <main className={`phone ${playing ? 'playing' : ''}`}>
      <Scene
        fire={game.fire}
        step={game.step}
        over={game.phase === 'home' ? 'title' : playing ? 'clocks' : null}
      />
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
      ) : game.phase === 'loading' || game.phase === 'home' ? (
        <section className="card home">
          <h1>Something is watching from the trees</h1>
          <p>
            It won’t come near the fire. Name things that fit today’s prompt to keep it burning
            until sunrise. The rarer your answer, the longer it burns.
          </p>
          <button className="main" onClick={begin} disabled={game.phase === 'loading'}>
            {game.phase === 'loading' ? 'Gathering wood…' : 'Survive the night'}
          </button>
          <p className="note">
            {game.counts
              ? 'One prompt a day. Your first try counts.'
              : 'You’ve had today’s try. This one is for fun.'}
          </p>
        </section>
      ) : (
        <form className="card" onSubmit={submit}>
          <h1>{game.today?.prompt}</h1>
          <input
            ref={input}
            value={text}
            onChange={(event) => setText(event.target.value)}
            onPaste={(event) => event.preventDefault()}
            readOnly={game.phase !== 'playing'}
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
