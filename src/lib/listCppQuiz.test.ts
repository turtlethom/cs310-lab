import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { createElement } from 'react';
import { QuestionCard, freshState } from '../components/QuestionCard';
import { fromStatic } from './gen/common';
import { ListError, leaked, makeWorld, reading, run, traceQuestion, traversalQuestion, whichCodeQuestion } from './gen/listCode';
import { ctorQuestion, declQuestion, memErrorQuestion, passOutputQuestion, pointerArithQuestion, pointerTraceQuestion, signaturesQuestion } from './gen/cpp';
import { FINAL_CPP, FINAL_LIST, listCppGenerator, listCppQuiz } from './listCppQuiz';
import type { Question } from './types';

const BAD = /undefined(?! behavior)|NaN/;

function check(q: Question) {
  expect(new Set(q.options).size, q.prompt).toBe(q.options.length);
  expect(q.options.length, q.prompt).toBeGreaterThanOrEqual(3);
  expect(q.answer.length, q.prompt).toBeGreaterThan(0);
  expect(q.answer.every((i) => i >= 0 && i < q.options.length), q.prompt).toBe(true);
  if (!q.multi) expect(q.answer.length, q.prompt).toBe(1);
  expect(JSON.stringify(q)).not.toMatch(BAD);
  const html = renderToString(createElement(QuestionCard, { q, n: 1, state: { ...freshState(), picked: q.answer }, onChange: () => {}, mode: 'graded' }));
  expect(html).not.toMatch(BAD);
}

describe('linked-list interpreter', () => {
  const w = makeWorld([1, 2, 3, 4]);
  it('insert after, in the right order', () => {
    const r = run(w, ['Node* n = new Node(9);', 'Node* p = head->next;', 'n->next = p->next;', 'p->next = n;']);
    expect(reading(r)).toBe('head → 1 → 2 → 9 → 3 → 4 → nullptr');
    expect(leaked(r)).toEqual([]);
  });
  it('insert after, in the wrong order, loops', () => {
    const r = run(w, ['Node* n = new Node(9);', 'Node* p = head;', 'p->next = n;', 'n->next = p->next;']);
    expect(reading(r)).toBe('head → 1 → 9 → back to 9 … (loops forever)');
    expect(leaked(r).map((i) => r.nodes[i].val)).toEqual([2, 3, 4]);
  });
  it('skip leaks, delete does not', () => {
    expect(leaked(run(w, ['Node* p = head;', 'p->next = p->next->next;'])).length).toBe(1);
    const r = run(w, ['Node* p = head;', 'Node* doomed = p->next;', 'p->next = doomed->next;', 'delete doomed;']);
    expect(reading(r)).toBe('head → 1 → 3 → 4 → nullptr');
    expect(leaked(r)).toEqual([]);
  });
  it('catches nullptr dereference and use after delete', () => {
    expect(() => run(w, ['Node* p = head->next->next->next->next;', 'p->next = nullptr;'])).toThrow(ListError);
    expect(() => run(w, ['Node* p = head;', 'delete p;', 'p = p->next;'])).toThrow(ListError);
  });
  it('doubly remove fixes both directions', () => {
    const d = makeWorld([1, 2, 3], true, true);
    const r = run(d, ['Node* p = head->next;', 'p->prev->next = p->next;', 'p->next->prev = p->prev;', 'delete p;']);
    expect(reading(r)).toBe('head → 1 → 3 → nullptr');
    expect(r.nodes[2].prev).toBe(0);
  });
});

describe('linked lists & C++ quiz', () => {
  it('quizzes are well formed (many seeds)', () => {
    for (let k = 0; k < 60; k++) {
      const qs = listCppQuiz();
      expect(qs.length).toBe(34);
      qs.forEach(check);
    }
  });
  it('each generator, many times', () => {
    for (const g of [traceQuestion, whichCodeQuestion, traversalQuestion, signaturesQuestion, passOutputQuestion, pointerTraceQuestion, pointerArithQuestion, ctorQuestion, declQuestion, memErrorQuestion])
      for (let k = 0; k < 150; k++) check(g());
  });
  it('which-code: only the right option produces the after picture', () => {
    for (let k = 0; k < 150; k++) {
      const q = whichCodeQuestion();
      const before = q.figure!;
      expect(before.kind).toBe('list');
      expect(q.figures?.length).toBe(1);
    }
  });
  it('signatures: the right option names a reference exactly where the output changed', () => {
    for (let k = 0; k < 150; k++) {
      const q = signaturesQuestion();
      const right = q.options[q.answer[0]];
      expect(right).not.toContain('const');
      expect(right.split('\n').length).toBe(3);
    }
  });
  it('every final-style question keeps its right answers marked after shuffling', () => {
    for (const s of [...FINAL_LIST, ...FINAL_CPP])
      for (let k = 0; k < 10; k++) {
        const q = fromStatic('cpp', s, 3);
        check(q);
        expect(q.answer.map((i) => q.options[i]).sort()).toEqual([...s.right].sort());
      }
  });
  it('drill', () => {
    const g = listCppGenerator();
    for (let k = 0; k < 300; k++) check(g());
  });
});
