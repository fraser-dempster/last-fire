import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { Night } from '../../shared/api';
import { Refused } from '../src/api';
import { Campfire } from '../src/game/campfire';
import { deliver } from '../src/game/deliver';
import { clock } from '../src/game/pace';

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const lost = () => Promise.reject(new TypeError('Failed to fetch'));
const night = (...logs: Night['logs']) => Response.json({ elapsed: 5, logs });
const accepted = { result: 'accepted', name: 'cactus', rarity: 'common' };

/** Sends "cactus" to a backend that gives these replies in turn, and lists what was asked. */
async function deliverWith(replies: (() => Response | Promise<Response>)[], elapsed = 5) {
  const asked: string[] = [];
  vi.stubGlobal('fetch', async (url: string) => {
    asked.push(url.split('/').at(-1)!);
    return replies.shift()!();
  });
  const fire = new Campfire();
  fire.catchUp({ elapsed, logs: [] }, clock());
  const onTrouble = vi.fn();
  const sending = deliver(fire, 'run', 'cactus', onTrouble);
  sending.catch(() => {}); // Looked at below, once the waits are over.
  await vi.runAllTimersAsync();
  return { sending, asked, onTrouble };
}

test('an answer that never arrived is sent again', async () => {
  const { sending, asked, onTrouble } = await deliverWith([
    lost,
    () => night(),
    () => Response.json(accepted),
  ]);
  expect(await sending).toEqual(accepted);
  expect(asked).toEqual(['answers', 'start', 'answers']);
  expect(onTrouble).toHaveBeenCalledOnce();
});

test('an answer that landed without a reply counts, and is not sent twice', async () => {
  const { sending, asked } = await deliverWith([
    lost,
    lost,
    () => night({ at: 4, rarity: 'common' }),
  ]);
  expect(await sending).toEqual(accepted);
  expect(asked).toEqual(['answers', 'start', 'start']);
});

test('it stops trying once the fire is out, or when the backend says no', async () => {
  const late = await deliverWith([lost], 25);
  await expect(late.sending).rejects.toThrow('can’t be reached');
  const refused = await deliverWith([() => Response.json({ error: 'No.' }, { status: 400 })]);
  await expect(refused.sending).rejects.toThrow(Refused);
});
