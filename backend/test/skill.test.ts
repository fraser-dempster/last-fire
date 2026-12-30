import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';

const path = (name: string) => fileURLToPath(new URL(name, import.meta.url));

test('the daily-prompt check shows words a list is missing', () => {
  const folder = mkdtempSync(join(tmpdir(), 'last-fire-'));
  try {
    const words = join(folder, 'words.txt');
    writeFileSync(words, 'The Hedgehogs\ncactis\nteapot\n');
    const script = path('../../.claude/skills/daily-prompt/check.ts');
    const output = execFileSync('node', [script, path('../examples/spikes.json'), words], {
      encoding: 'utf8',
    });
    expect(output).toContain('Problems: 0');
    expect(output).toContain('Missing, out of 3 words: 2\n  cactis\n  teapot');
  } finally {
    rmSync(folder, { recursive: true });
  }
});
