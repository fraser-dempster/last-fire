import { useCallback, useEffect, useRef, useState } from 'react';
import type { FinishResponse, Today } from '../../../shared/api';
import { LOG_GAP } from '../../../shared/rules';
import { beginRun, finishRun, getToday, sendAnswer, startRun } from '../api';
import { Campfire } from './campfire';

export const clock = () => performance.now() / 1000;
const wait = (seconds: number) => new Promise((resolve) => setTimeout(resolve, seconds * 1000));

export type Phase =
  'loading' | 'home' | 'landing' | 'playing' | 'won' | 'finishing' | 'over' | 'error';

/** Connects one run of the game to the backend. */
export function useGame() {
  const [phase, setPhase] = useState<Phase>('loading');
  const [today, setToday] = useState<Today | null>(null);
  const [result, setResult] = useState<FinishResponse | null>(null);
  const [message, setMessage] = useState('');
  const [suggestion, setSuggestion] = useState<string>();
  const fire = useRef(new Campfire());
  const run = useRef({ id: '', waiting: [] as string[], busy: false, lastLog: -Infinity });

  const load = useCallback(async () => {
    setPhase('loading');
    fire.current = new Campfire();
    try {
      const [today, started] = await Promise.all([getToday(), startRun()]);
      run.current = { id: started.runId, waiting: [], busy: false, lastLog: -Infinity };
      setToday(today);
      setMessage('');
      if (!started.played) return setPhase('home');
      const result = await finishRun(started.runId);
      fire.current.showEnding(result.seconds, clock());
      setResult(result);
      setPhase('over');
    } catch (error) {
      setMessage((error as Error).message);
      setPhase('error');
    }
  }, []);

  const loaded = useRef(false);
  useEffect(() => {
    if (loaded.current) return; // React runs effects twice in development.
    loaded.current = true;
    void load();
  }, [load]);

  /** Sends answers one at a time, leaving the rules' gap between logs. */
  const sendWaiting = useCallback(async () => {
    const current = run.current;
    if (current.busy || !fire.current.started) return;
    current.busy = true;
    try {
      while (current.waiting.length) {
        await wait(Math.max(0, current.lastLog + LOG_GAP - clock()));
        const text = current.waiting[0];
        const reply = await sendAnswer(current.id, text);
        current.waiting.shift();
        setSuggestion(reply.result === 'unknown' ? reply.suggestion : undefined);
        if (reply.result === 'finished') {
          current.waiting = [];
          break;
        }
        if (reply.result === 'accepted') {
          current.lastLog = clock();
          fire.current.addLog(reply.name, reply.rarity, clock());
          setMessage('');
          if (fire.current.survived) {
            current.waiting = [];
            setPhase('won');
          }
        } else if (reply.result === 'repeat') setMessage(`“${reply.name}” is already on the fire.`);
        else if (reply.result === 'unknown') setMessage(`“${text}” isn’t on today’s list.`);
        else setMessage('One log at a time!');
      }
    } catch (error) {
      current.waiting = [];
      setMessage((error as Error).message);
    } finally {
      current.busy = false;
    }
  }, []);

  const begin = useCallback(() => setPhase('landing'), []);
  /** Cubby is down by the fire. The clock only starts now, so nobody pays for the way there. */
  const play = useCallback(async () => {
    setPhase('playing');
    try {
      await beginRun(run.current.id);
      // Starting after the backend means its clock is never behind ours at sunrise.
      fire.current.start(clock());
      void sendWaiting();
    } catch (error) {
      setMessage((error as Error).message);
      setPhase('error');
    }
  }, [sendWaiting]);

  const submit = useCallback(
    (text: string) => {
      if (!text.trim() || fire.current.over || fire.current.survived) return;
      setMessage('');
      setSuggestion(undefined);
      run.current.waiting.push(text.trim());
      void sendWaiting();
    },
    [sendWaiting],
  );

  const finish = useCallback(async () => {
    setPhase('finishing');
    try {
      // Cubby flies off with the score, so the ending gets a moment to play out first.
      const [result] = await Promise.all([
        finishRun(run.current.id),
        wait(fire.current.survived ? 4 : 3),
      ]);
      setResult(result);
      setPhase('over');
    } catch (error) {
      setMessage((error as Error).message);
      setPhase('error');
    }
  }, []);

  /** Moves the scene on. Called for every frame that gets drawn. */
  const step = useCallback(
    (dt: number) => {
      const now = clock();
      fire.current.step(dt, now);
      // An answer already on its way can still save you.
      if (!fire.current.over && !run.current.busy && fire.current.isDone(now)) {
        fire.current.end(now);
        void finish();
      }
    },
    [finish],
  );

  return {
    phase,
    today,
    result,
    message,
    suggestion,
    fire,
    begin,
    play,
    submit,
    step,
    reload: load,
  };
}
