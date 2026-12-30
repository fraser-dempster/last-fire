import { Component, type ReactNode } from 'react';

/** What players see instead of an empty page when the game breaks. React only allows a class here. */
export class CrashScreen extends Component<{ children: ReactNode }, { broken: boolean }> {
  state = { broken: false };
  static getDerivedStateFromError() {
    return { broken: true };
  }
  render() {
    if (!this.state.broken) return this.props.children;
    return (
      <main className="app">
        <div className="panel error">
          <section role="alert">
            <h1>Something went wrong</h1>
            <p>Reload to go back to your fire.</p>
            <button className="main" onClick={() => location.reload()}>
              Reload
            </button>
          </section>
        </div>
      </main>
    );
  }
}
