/** Checks an answer file without opening a database, which `npm run answers import` always does. */
import { readFileSync } from 'node:fs';
import { toKey } from '../../../backend/src/match.ts';
import { checkFile, vagueNames } from '../../../backend/src/prompts.ts';
import { RARITIES } from '../../../shared/rules.ts';

const [listPath, wordsPath] = process.argv.slice(2);
if (!listPath) {
  console.error('Usage: node .claude/skills/daily-prompt/check.ts <file.json> [words.txt]');
  process.exit(1);
}

const show = (title: string, lines: string[]) =>
  console.log([`${title}: ${lines.length}`, ...lines.map((line) => `  ${line}`)].join('\n'));

const file = JSON.parse(readFileSync(listPath, 'utf8'));
const { problems, keys } = checkFile(file);
show('Problems', problems);
if (problems.length) process.exit(1);

const count = (rarity: string) =>
  file.answers.filter((answer: { rarity: string }) => answer.rarity === rarity).length;
console.log(`Answers: ${file.answers.length}`);
for (const rarity of RARITIES) console.log(`  ${rarity}: ${count(rarity)}`);
show('Vague names', vagueNames(file));

if (wordsPath) {
  const words = readFileSync(wordsPath, 'utf8')
    .split('\n')
    .filter((word) => toKey(word));
  // Typos don't count here, so a fair word can't hide behind a similar one.
  show(
    `Missing, out of ${words.length} words`,
    words.filter((word) => !keys.has(toKey(word))),
  );
}
