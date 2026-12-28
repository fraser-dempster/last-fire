import { afterEach, expect, test, vi } from 'vitest';
import { servedDate } from '../src/prompts.ts';

const now = new Date('2026-12-28T12:00:00Z');
afterEach(() => vi.unstubAllEnvs());

test("today's prompt is served unless another date is chosen", () => {
  vi.stubEnv('GAME_TIME_ZONE', 'UTC');
  vi.stubEnv('PROMPT_DATE', '');
  expect(servedDate(now)).toBe('2026-12-28');
  vi.stubEnv('PROMPT_DATE', '2026-12-31');
  expect(servedDate(now)).toBe('2026-12-31');
});

test('production ignores the chosen date', () => {
  vi.stubEnv('GAME_TIME_ZONE', 'UTC');
  vi.stubEnv('PROMPT_DATE', '2026-12-31');
  vi.stubEnv('NODE_ENV', 'production');
  expect(servedDate(now)).toBe('2026-12-28');
});
