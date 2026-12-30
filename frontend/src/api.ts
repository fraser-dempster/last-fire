import type {
  AnswerResponse,
  FinishResponse,
  Night,
  StartRunResponse,
  Today,
} from '../../shared/api';

const BASE = import.meta.env.VITE_API_URL ?? '';
export const wait = (seconds: number) =>
  new Promise((resolve) => setTimeout(resolve, seconds * 1000));

/** The backend understood and said no, so asking again won't help. */
export class Refused extends Error {}

async function call<T>(path: string, seconds: number, body?: object): Promise<T> {
  const response = await fetch(BASE + path, {
    method: body ? 'POST' : 'GET',
    headers: body && { 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
    // Without a limit, a reply that never comes would freeze the night.
    signal: AbortSignal.timeout(seconds * 1000),
  }).catch(() => null);
  const reply = await response?.json().catch(() => null);
  if (response?.ok && reply) return reply;
  if (response && [400, 404].includes(response.status) && reply?.error)
    throw new Refused(reply.error);
  throw new Error('The campfire can’t be reached. Check your connection.');
}

/** Tries again after each of these waits, in seconds. Only for calls that are safe to repeat. */
async function keepTrying<T>(waits: number[], ask: () => Promise<T>): Promise<T> {
  for (const seconds of waits) {
    try {
      return await ask();
    } catch (error) {
      if (error instanceof Refused) throw error;
    }
    // Not all at the same moment, or a backend that's just back goes straight down again.
    await wait(seconds * (0.75 + Math.random() / 2));
  }
  return ask();
}

/** The random name this browser has kept, if it has one. */
export function savedDevice() {
  try {
    return localStorage.getItem('device');
  } catch {
    return null; // Storage is blocked, for example in private browsing.
  }
}
/** For browsers that block storage: they keep the same name for as long as the page is open. */
let unsaved: string | undefined;
/** A random name for this browser, so everyone gets one night a day. */
function deviceId() {
  const saved = savedDevice() ?? unsaved;
  if (saved) return saved;
  unsaved = randomId();
  try {
    localStorage.setItem('device', unsaved);
  } catch {
    // It can still be used for this visit.
  }
  return unsaved;
}
const randomId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) =>
    n.toString(16).padStart(2, '0'),
  ).join('');

export const getToday = () => keepTrying([0.5, 1.5], () => call<Today>('/api/today', 8));
export const startRun = () =>
  keepTrying([0.5, 1.5], () => call<StartRunResponse>('/api/runs', 8, { deviceId: deviceId() }));
export const beginRun = (runId: string) =>
  keepTrying([0.3, 0.6, 1.2], () => call<Night>(`/api/runs/${runId}/start`, 3, {}));
/** Never repeated here: `deliver` first finds out whether the answer landed. */
export const sendAnswer = (runId: string, text: string) =>
  call<AnswerResponse>(`/api/runs/${runId}/answers`, 3, { text });
export const finishRun = (runId: string) =>
  keepTrying([0.5, 1, 2, 4], () => call<FinishResponse>(`/api/runs/${runId}/finish`, 8, {}));
