import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { createElement } from 'react';
import { QuestionCard, freshState } from '../components/QuestionCard';
import { fromStatic } from './gen/common';
import { FINAL_HASH, FINAL_SORT, hashSortGenerator, hashSortQuiz } from './hashSortQuiz';
import type { Question } from './types';

function check(q: Question) {
  expect(new Set(q.options).size, q.prompt).toBe(q.options.length);
  expect(q.answer.length, q.prompt).toBeGreaterThan(0);
  expect(q.answer.every((i) => i >= 0 && i < q.options.length), q.prompt).toBe(true);
  if (!q.multi) expect(q.answer.length, q.prompt).toBe(1);
  expect(JSON.stringify(q)).not.toMatch(/undefined|NaN/);
  const html = renderToString(createElement(QuestionCard, { q, n: 1, state: { ...freshState(), picked: q.answer }, onChange: () => {}, mode: 'graded' }));
  expect(html).not.toMatch(/undefined|NaN/);
}

describe('hash tables & sorting quiz', () => {
  it('quizzes are well formed (many seeds)', () => {
    for (let k = 0; k < 80; k++) {
      const qs = hashSortQuiz();
      expect(qs.length).toBe(33);
      qs.forEach(check);
    }
  });
  it('every final-style question keeps its right answers marked after shuffling', () => {
    for (const s of [...FINAL_HASH, ...FINAL_SORT])
      for (let k = 0; k < 10; k++) {
        const q = fromStatic('hashing', s, 3);
        check(q);
        expect(q.answer.map((i) => q.options[i]).sort()).toEqual([...s.right].sort());
      }
  });
  it('drill', () => {
    const g = hashSortGenerator();
    for (let k = 0; k < 300; k++) check(g());
  });
});
