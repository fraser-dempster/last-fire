/** Checks an answer file without opening a database, which `npm run answers import` always does. */
import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { difficultyOf } from '../../../backend/src/difficulty.ts';
import { toKey } from '../../../backend/src/match.ts';
import { checkFile, vagueNames } from '../../../backend/src/prompts.ts';
import { RARITIES } from '../../../shared/rules.ts';

const FEWEST_ANSWERS = 200;
/** With fewer than this, too many players would get stuck at the start. */
const FEWEST_COMMON = 6;

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: { final: { type: 'string' } },
});
const [listPath, wordsPath] = positionals;
if (!listPath) {
  console.error(
    'Usage: node .claude/skills/daily-prompt/check.ts <file.json> [words.txt] [--final]',
  );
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

if (values.final) {
  const reasons: string[] = [];
  const difficulty = difficultyOf(count('common'));
  if (difficulty !== values.final) reasons.push(`It's ${difficulty}, not ${values.final}.`);
  if (count('common') < FEWEST_COMMON)
    reasons.push(`It needs at least ${FEWEST_COMMON} common answers.`);
  if (file.answers.length < FEWEST_ANSWERS)
    reasons.push(`It needs at least ${FEWEST_ANSWERS} answers.`);
  if (reasons.length) {
    show('Not ready', reasons);
    process.exit(1);
  }
  console.log(`Ready, and ${difficulty}`);
}
