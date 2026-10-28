export const randInt = (lo: number, hi: number) => lo + Math.floor(Math.random() * (hi - lo + 1));

export const pick = <T,>(xs: readonly T[]): T => xs[Math.floor(Math.random() * xs.length)];

export function shuffle<T>(xs: readonly T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** n distinct ints in [lo, hi] */
export function distinct(n: number, lo: number, hi: number): number[] {
  const s = new Set<number>();
  while (s.size < n) s.add(randInt(lo, hi));
  return [...s];
}

let counter = 0;
export const uid = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${(counter++).toString(36)}`;

/**
 * Shuffled options from right and wrong answers (duplicates of a right answer
 * are dropped from the wrong list). Returns options and the indices that are right.
 */
export function choices(right: string[], wrong: string[], max = 5): { options: string[]; answer: number[] } {
  const seen = new Set(right);
  const w: string[] = [];
  for (const x of wrong) {
    if (!seen.has(x)) {
      seen.add(x);
      w.push(x);
    }
  }
  const options = shuffle([...right, ...shuffle(w).slice(0, Math.max(0, max - right.length))]);
  return { options, answer: right.map((r) => options.indexOf(r)).sort((a, b) => a - b) };
}

/** Same, but options are kept in a fixed order (e.g. O(1) < O(log N) < ...). */
export function orderedChoices(all: string[], right: string[]): { options: string[]; answer: number[] } {
  return { options: all, answer: right.map((r) => all.indexOf(r)).sort((a, b) => a - b) };
}

export const LETTERS = 'ABCDEFGH';
