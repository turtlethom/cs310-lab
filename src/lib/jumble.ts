// Shuffle a question's options and relabel the option letters in its hint and solution, so a
// fixed exam can't be answered from memory of "Q15 is C". Unsafe cases are left alone:
//  - an option that names other options ("Both A and C", "A, B and C") — order matters;
//  - A–E used as names in the question itself (graph vertices, files A.h, class B) — the
//    solution's letters might be those names, not option letters.
// "All / none / both / neither of the above" keep their place; everything else moves.
import type { Figure, Question } from './types';
import { shuffle } from './util';

const LET = 'ABCDEFGH';

/** an option that refers to other options by letter */
const REFERS = /\b[A-H](?:\s*,\s*[A-H])*,?\s*(?:and|or|&)\s+[A-H]\b|\b(?:[Oo]ptions?|[Cc]hoices?)\s+[A-H]\b|^\s*[A-H]\s*(?:only)?\s*$/;
const ABOVE = /\b(?:above|previous)\b|^\s*(?:all|none) of these\s*$/i;

// after "A ", these words mean A is an option letter (“A and C”, “A is wrong”), not the article “a”
const VERBY = new Set(['and', 'or', 'is', 'isn’t', "isn't", 'was', 'only', 'would', 'gives', 'holds', 'tie', 'ties', 'says', 'also', 'too', 'are', 'fails', 'works', 'can', 'could', 'must', 'does', 'wins', 'misses', 'describes', 'has', 'needs', 'uses', 'matches', 'claims', 'confuses', 'reverses', 'swaps', 'skips', 'stops', 'forgets', 'treats', 'assumes', 'adds', 'counts', 'loses', 'leaks', 'crashes', 'deletes', 'prints', 'makes', 'sets', 'puts', 'keeps', 'returns', 'reads', 'writes']);

/** “A” followed by a word (“A FIFO queue”, “A hash table”) is the article, unless the word is a verb or “and”. */
function isArticle(rest: string): boolean {
  if (/^ [`*“"]/.test(rest)) return true; // A `const` reference, A *pointer*
  const w = rest.match(/^ ([A-Za-z’'][A-Za-z’'-]+|[a-z])/);
  return !!w && !VERBY.has(w[1].toLowerCase());
}

/** Standalone A–H that read as names (not the article "A") in the question's own text. */
function usesLetterNames(text: string): boolean {
  const re = /\b([A-H])\b/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    const rest = text.slice(m.index + 1);
    if (m[1] === 'A' && isArticle(rest)) continue;
    if (/^\+\+/.test(rest)) continue; // C++
    return true;
  }
  return false;
}

const figText = (f?: Figure) => (!f ? '' : f.kind === 'graph' ? Object.keys(f.nodes).join(' ') : JSON.stringify(f));

export function canJumble(q: Question): boolean {
  if (q.options.length < 2) return false;
  if (q.options.some((o) => REFERS.test(o))) return false;
  const own = [q.lead, q.leadCode, q.prompt, q.code, q.after, figText(q.figure), ...(q.figures ?? []).map(figText), ...q.options].filter(Boolean).join('\n');
  if (usesLetterNames(own)) return false;
  // the solution names things A–E (vertices, nodes, files): its letters aren't option letters
  const sol = [q.hint, q.solution.why, ...q.solution.steps, q.solution.next].join('\n');
  return !NAMES_IN_SOLUTION.test(sol);
}

const NAMES_IN_SOLUTION = /\b[A-H] ?(?:→|->|—>) ?[A-H]\b|\b[A-H] = \d|\b(?:Extract|extract|visit|Visit|vertex|node|root|child|parent) [A-H]\b|\b[A-H]\.(?:h|cpp|o|dis|fin|d|f|finish|discover)\b/;

/** Replace option letters in prose using the old → new letter map. Lists (“A, C and D”) stay sorted. */
export function relabel(text: string, map: Record<string, string>): string {
  const graphy = /\bV\b/.test(text); // then E is the edge count
  const one = (l: string, at: number, s: string): string => {
    if (!(l in map)) return l;
    const rest = s.slice(at + 1);
    if (/^\+\+|^-[a-z]|^\[|^\.[a-z]/i.test(rest)) return l; // C++, B-tree, A[i], A.h
    if (/Q\d+-$/.test(s.slice(0, at))) return l; // “Exam 4 Q18-C” names a key, not this question
    if (l === 'E' && graphy) return l;
    if (/^ was the answer to Q\d/.test(rest)) return l; // another question's answer
    if (l === 'A' && isArticle(rest)) return l;
    return map[l];
  };
  return text.replace(/\b[A-H](?:(?:, and |, or |, | and | or )[A-H])*\b/g, (whole: string, at: number, s: string) => {
    if (whole.length === 1) return one(whole, at, s);
    const letters = whole.match(/[A-H]/g)!.map((l) => (l in map ? map[l] : l)).sort();
    let k = 0;
    return whole.replace(/[A-H]/g, () => letters[k++]);
  });
}

export function jumble(q: Question): Question {
  if (!canJumble(q)) return q;
  const pinned = q.options.map((o) => ABOVE.test(o));
  const free = q.options.map((_, i) => i).filter((i) => !pinned[i]);
  let order: number[] = [];
  // a real shuffle: try a few times to move at least one option
  for (let t = 0; t < 6; t++) {
    const s = shuffle(free);
    let k = 0;
    order = q.options.map((_, i) => (pinned[i] ? i : s[k++]));
    if (order.some((o, i) => o !== i) || free.length < 2) break;
  }
  // order[newPos] = oldPos
  const map: Record<string, string> = {};
  order.forEach((old, pos) => (map[LET[old]] = LET[pos]));
  const options = order.map((old) => q.options[old]);
  const answer = q.answer.map((a) => order.indexOf(a)).sort((x, y) => x - y);
  const s = q.solution;
  return {
    ...q,
    options,
    answer,
    hint: relabel(q.hint, map),
    solution: { ...s, why: relabel(s.why, map), steps: s.steps.map((x) => relabel(x, map)), answer: relabel(s.answer, map), next: relabel(s.next, map) },
  };
}

export const jumbleAll = (qs: Question[]) => qs.map(jumble);
