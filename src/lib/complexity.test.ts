import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { createElement } from 'react';
import { FACTS, complexityGenerator, complexityQuiz, factQuestion } from './complexity';
import { QuestionCard, freshState } from '../components/QuestionCard';
import { ComplexityCheatSheet } from '../components/ComplexityCheatSheet';
import type { Question } from './types';

function check(q: Question) {
  expect(new Set(q.options).size, q.prompt).toBe(q.options.length);
  expect(q.answer.length, q.prompt).toBeGreaterThan(0);
  expect(q.answer.every((i) => i >= 0 && i < q.options.length), q.prompt).toBe(true);
  if (!q.multi) expect(q.answer.length, q.prompt).toBe(1);
  if (q.multi) expect(q.options.length).toBeGreaterThanOrEqual(3);
  const text = JSON.stringify(q);
  expect(text).not.toMatch(/undefined|NaN|Infinity/);
  const html = renderToString(createElement(QuestionCard, { q, n: 1, state: { ...freshState(), picked: q.answer }, onChange: () => {}, mode: 'graded' }));
  expect(html).not.toMatch(/undefined|NaN/);
}

describe('time complexity quiz', () => {
  it('every generated quiz is well formed (many seeds)', () => {
    for (let k = 0; k < 150; k++) {
      const qs = complexityQuiz();
      expect(qs.length).toBe(33);
      qs.forEach(check);
    }
  });
  it('every fact makes a valid question with its answer and trap among the options', () => {
    for (const f of FACTS)
      for (let k = 0; k < 10; k++) {
        const q = factQuestion(f);
        check(q);
        expect(q.options[q.answer[0]]).toBe(f.a);
        if (f.trap) expect(q.options).toContain(f.trap);
      }
  });
  it('the drill generator', () => {
    const g = complexityGenerator();
    for (let k = 0; k < 400; k++) check(g());
  });
  it('cheat sheet renders', () => {
    const html = renderToString(createElement(ComplexityCheatSheet));
    expect(html).toContain('Θ(1 + α)');
    expect(html).not.toMatch(/undefined|NaN/);
  });
});
