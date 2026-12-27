/** Turns what someone typed into a key, so "The Sea-Urchins" and "sea urchin" are the same. */
export function toKey(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f'’]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/^(a|an|the|some) (?=.)/, '')
    .split(' ')
    .map(singular)
    .join('');
}

function singular(word: string): string {
  if (word.length < 4 || /(ss|us|is)$/.test(word)) return word;
  if (word.endsWith('ies') && word.length > 4) return word.slice(0, -3) + 'y';
  if (/(ch|sh|x|ss|z)es$/.test(word)) return word.slice(0, -2);
  return word.endsWith('s') ? word.slice(0, -1) : word;
}

/** Finds the answer for a key, forgiving small typos when only one answer is that close. */
export function findAnswer(key: string, keys: Map<string, number>): number | undefined {
  const exact = keys.get(key);
  if (exact !== undefined) return exact;
  const allowed = key.length >= 9 ? 2 : key.length >= 5 ? 1 : 0;
  let best = allowed + 1;
  let found = new Set<number>();
  if (!allowed) return undefined;
  for (const [candidate, answer] of keys) {
    if (Math.abs(candidate.length - key.length) > allowed || candidate.length < 5) continue;
    const distance = edits(key, candidate);
    if (distance < best) {
      best = distance;
      found = new Set([answer]);
    } else if (distance === best) found.add(answer);
  }
  return best <= allowed && found.size === 1 ? [...found][0] : undefined;
}

/** How many letters you'd add, remove, change or swap to get from one word to the other. */
function edits(a: string, b: string): number {
  const rows = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) rows[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const same = a[i - 1] === b[j - 1] ? 0 : 1;
      rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + same);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
      }
    }
  }
  return rows[a.length][b.length];
}
