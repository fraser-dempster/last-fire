import { findAnswer, toKey } from './match.ts';
import { checkFile } from './prompts.ts';

/** Sorts words by what the game would do with them, to check a list before its day. */
export function tryWords(file: Parameters<typeof checkFile>[0], words: string[]) {
  const { problems, keys } = checkFile(file);
  if (problems.length) throw new Error(problems.join('\n'));
  const listed: string[] = [];
  const typos: { text: string; name: string }[] = [];
  const missing: string[] = [];
  for (const text of words) {
    const name = findAnswer(text, keys);
    if (name === undefined) missing.push(text);
    else if (keys.has(toKey(text))) listed.push(text);
    else typos.push({ text, name });
  }
  return { listed, typos, missing };
}
