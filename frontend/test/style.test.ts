/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

test('the browser can not scroll the game to show the text box as it slides in', () => {
  const style = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8');
  expect(style.match(/^\.app \{[^}]*\}/m)![0]).toContain('overflow: clip;');
});
