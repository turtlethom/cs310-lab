import { describe, expect, it } from 'vitest';
import { canJumble, jumble, relabel } from './jumble';
import { PRINTED4 } from './printed4';
import { FINAL_ALT } from './final';
import { PRINTED1 } from './printed1';
import { PRINTED2_FALL } from './printed2fall';
import { PRINTED3_FALL } from './printed3fall';
import { PRINTED } from './printed';
import { PRINTED3, PRINTED3_STRUCK } from './printed3';
import type { Question } from './types';

const ALL: Question[] = [...PRINTED4, ...FINAL_ALT, ...PRINTED1, ...PRINTED2_FALL, ...PRINTED3_FALL, ...PRINTED, ...PRINTED3, ...PRINTED3_STRUCK];
const L = 'ABCDEFGH';
/** "B and D", "A, C and D (per the key)", "C — 1 1" → the letters it names */
const lettersOf = (s: string) => s.match(/^([A-H](?:(?:, | and | or |, and )[A-H])*)(?![a-z])/)?.[1].match(/[A-H]/g) ?? null;

describe('jumbled answer options', () => {
  it('most fixed-exam questions shuffle', () => {
    expect(ALL.filter(canJumble).length / ALL.length).toBeGreaterThan(0.8);
  });

  it('keeps the same options and the same right answers, just reordered', () => {
    for (const q of ALL)
      for (let k = 0; k < 20; k++) {
        const j = jumble(q);
        expect([...j.options].sort()).toEqual([...q.options].sort());
        expect(j.answer.map((i) => j.options[i]).sort()).toEqual(q.answer.map((i) => q.options[i]).sort());
        q.options.forEach((o, i) => {
          if (/of the above/i.test(o)) expect(j.options[i], q.id).toBe(o);
        });
      }
  });

  it('the solution’s answer line names the new letters', () => {
    let checked = 0;
    for (const q of ALL) {
      const before = lettersOf(q.solution.answer);
      if (!before || before.join() !== q.answer.map((i) => L[i]).join() || !canJumble(q)) continue;
      for (let k = 0; k < 20; k++) {
        const j = jumble(q);
        expect(lettersOf(j.solution.answer), `${q.id}: ${j.solution.answer}`).toEqual(j.answer.map((i) => L[i]));
      }
      checked++;
    }
    expect(checked).toBeGreaterThan(100);
  });

  it('relabels option letters but not names, C++, arrays, or the article', () => {
    const m = { A: 'C', B: 'A', C: 'B', D: 'D', E: 'E' };
    expect(relabel('A ✔ tight. B ✘ no. So A and C tie.', m)).toBe('C ✔ tight. A ✘ no. So B and C tie.');
    expect(relabel('A hash table in C++ stores A[i]; A `const` ref; see Exam 4 Q18-C.', m)).toBe('A hash table in C++ stores A[i]; A `const` ref; see Exam 4 Q18-C.');
    expect(relabel('space O(V + E); E is wrong', m)).toBe('space O(V + E); E is wrong');
  });

  it('leaves questions alone whose letters are names', () => {
    for (const q of ALL) if (q.figure?.kind === 'graph' && Object.keys(q.figure.nodes).some((v) => /^[A-H]$/.test(v))) expect(canJumble(q), q.id).toBe(false);
    expect(canJumble(PRINTED4.find((q) => q.num === 2)!)).toBe(false); // “Both A and C”
  });
});
