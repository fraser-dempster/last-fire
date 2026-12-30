import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, expect, test } from 'vitest';

const path = (name: string) => fileURLToPath(new URL(name, import.meta.url));
const folder = mkdtempSync(join(tmpdir(), 'last-fire-'));
afterAll(() => rmSync(folder, { recursive: true }));

function save(name: string, text: string) {
  writeFileSync(join(folder, name), text);
  return join(folder, name);
}
function check(...args: string[]) {
  const script = path('../../.claude/skills/daily-prompt/check.ts');
  const { stdout, status } = spawnSync('node', [script, ...args], { encoding: 'utf8' });
  return { stdout, status };
}
/** A list with this many common answers out of 200. */
function list(common: number) {
  const answers = Array.from({ length: 200 }, (_, i) => ({
    name: `thing ${i}`,
    rarity: i < common ? 'common' : 'rare',
  }));
  return save('list.json', JSON.stringify({ prompt: 'x', answers }));
}

test('the check shows words a list is missing', () => {
  const words = save('words.txt', 'The Hedgehogs\ncactis\nteapot\n');
  const { stdout, status } = check(path('../examples/spikes.json'), words);
  expect(status).toBe(0);
  expect(stdout).toContain('Missing, out of 3 words: 2\n  cactis\n  teapot');
});

test('a list is only ready when it is as hard as it should be', () => {
  expect(check(list(15), '--final', 'medium').stdout).toContain('Ready, and medium');
  expect(check(list(8), '--final', 'hard').status).toBe(0);
  expect(check(list(8), '--final', 'easy').status).toBe(1);
  expect(check(list(5), '--final', 'hard').status).toBe(1);
});

test('a short list is never ready', () => {
  const { stdout, status } = check(path('../examples/spikes.json'), '--final', 'medium');
  expect(status).toBe(1);
  expect(stdout).toContain('It needs at least 200 answers.');
});
