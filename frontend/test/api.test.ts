import { afterEach, expect, test, vi } from 'vitest';
import { savedDevice, startRun } from '../src/api';

afterEach(() => vi.unstubAllGlobals());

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
