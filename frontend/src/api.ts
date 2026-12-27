import type { AnswerResponse, FinishResponse, StartRunResponse, Today } from '../../shared/api';

const BASE = import.meta.env.VITE_API_URL ?? '';

async function call<T>(path: string, body?: object): Promise<T> {
  const response = await fetch(BASE + path, {
    method: body ? 'POST' : 'GET',
    headers: body && { 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  });
  if (!response.ok) {
    const problem = await response.json().catch(() => null);
    throw new Error(problem?.error ?? 'The campfire can’t be reached. Check your connection.');
  }
  return response.status === 204 ? (undefined as T) : response.json();
}

/** A random name for this browser, so only the first try each day counts. */
function deviceId() {
  try {
    const saved = localStorage.getItem('device');
    if (saved) return saved;
    const created = randomId();
    localStorage.setItem('device', created);
    return created;
  } catch {
    return randomId(); // Storage is blocked, for example in private browsing.
  }
}
const randomId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) =>
    n.toString(16).padStart(2, '0'),
  ).join('');

export const getToday = () => call<Today>('/api/today');
export const startRun = () => call<StartRunResponse>('/api/runs', { deviceId: deviceId() });
export const beginRun = (runId: string) => call<void>(`/api/runs/${runId}/start`, {});
export const sendAnswer = (runId: string, text: string) =>
  call<AnswerResponse>(`/api/runs/${runId}/answers`, { text });
export const finishRun = (runId: string) => call<FinishResponse>(`/api/runs/${runId}/finish`, {});
