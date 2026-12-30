import type { MouseEvent } from 'react';

interface Props {
  loading: boolean;
  /** Whether How to play is open. */
  learning: boolean;
  onStart(event: MouseEvent): void;
  onLearn(): void;
}

export function Home({ loading, learning, onStart, onLearn }: Props) {
  return (
    <section>
      <h1 className="unseen">Cubby</h1>
      <button className="main" onClick={onStart} disabled={loading}>
        {loading ? 'Gathering wood…' : 'Start'}
      </button>
      <button className="plain" onClick={onLearn}>
        {learning ? 'Back' : 'How to play'}
      </button>
      <p className="note">One try a night</p>
    </section>
  );
}
