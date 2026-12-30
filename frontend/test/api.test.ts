import { afterEach, expect, test, vi } from 'vitest';
import { finishRun, getToday, Refused, savedDevice, startRun } from '../src/api';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

/** Starts a run in a browser with this storage, and returns the ID it sent. */
async function sentWith(localStorage: Partial<Storage>) {
  const fetch = vi.fn(async () => Response.json({}));
  vi.stubGlobal('localStorage', localStorage);
  vi.stubGlobal('fetch', fetch);
  await startRun();
  const [, request] = fetch.mock.calls[0] as unknown as [string, RequestInit];
  return JSON.parse(request.body as string).deviceId;
}

test('the privacy page shows the same ID the game sends', async () => {
  const kept = new Map<string, string>();
  const sent = await sentWith({
    getItem: (key) => kept.get(key) ?? null,
    setItem: (key, value) => void kept.set(key, value),
  });
  expect(sent).toMatch(/^[0-9a-f]{32}$/);
  expect(savedDevice()).toBe(sent);
});

test('the game still starts when the browser blocks storage', async () => {
  const blocked = () => {
    throw new Error('blocked');
  };
  expect(await sentWith({ getItem: blocked, setItem: blocked })).toMatch(/^[0-9a-f]{32}$/);
  expect(savedDevice()).toBeNull();
});

/** Asks a backend that always answers like this, and counts how often it was asked. */
async function askWith(ask: () => Promise<unknown>, answer: () => Promise<Response>) {
  vi.useFakeTimers();
  const fetch = vi.fn(answer);
  vi.stubGlobal('fetch', fetch);
  const asking = ask();
  asking.catch(() => {}); // Looked at by the test, once the waits are over.
  await vi.runAllTimersAsync();
  return { asking, fetch };
}

test('whatever goes wrong with the connection, players get plain words', async () => {
  const troubles = [
    () => Promise.reject(new TypeError('Failed to fetch')),
    async () => new Response('<h1>Bad gateway</h1>', { status: 502 }),
    async () => new Response('<!doctype html>'),
    async () => Response.json({ error: 'Too Many Requests' }, { status: 429 }),
  ];
  for (const trouble of troubles) {
    const { asking, fetch } = await askWith(finishRun.bind(null, 'run'), trouble);
    await expect(asking).rejects.toThrow('The campfire can’t be reached. Check your connection.');
    expect(fetch).toHaveBeenCalledTimes(5);
  }
});

test('a clear no is passed on, and not asked again', async () => {
  const { asking, fetch } = await askWith(getToday, async () =>
    Response.json({ error: 'There is no prompt for today yet.' }, { status: 404 }),
  );
  await expect(asking).rejects.toThrow(new Refused('There is no prompt for today yet.'));
  expect(fetch).toHaveBeenCalledOnce();
});
