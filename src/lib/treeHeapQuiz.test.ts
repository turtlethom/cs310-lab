import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { createElement } from 'react';
import { QuestionCard, freshState } from '../components/QuestionCard';
import { inorder } from './bst';
import { avlBuild, bf, h, isAVL, rbQuestion, rotationQuestion, avlResultQuestion, minNodesQuestion } from './gen/balancing';
import { treeHeapGenerator, treeHeapQuiz } from './treeHeapQuiz';
import type { Question, TreeNode } from './types';
import { shuffle } from './util';

function check(q: Question) {
  expect(new Set(q.options).size, q.prompt).toBe(q.options.length);
  expect(q.answer.length, q.prompt).toBeGreaterThan(0);
  expect(q.answer.every((i) => i >= 0 && i < q.options.length), q.prompt).toBe(true);
  if (!q.multi) expect(q.answer.length, q.prompt).toBe(1);
  expect(JSON.stringify(q)).not.toMatch(/undefined|NaN/);
  const html = renderToString(createElement(QuestionCard, { q, n: 1, state: { ...freshState(), picked: q.answer }, onChange: () => {}, mode: 'graded' }));
  expect(html).not.toMatch(/undefined|NaN/);
}

describe('AVL', () => {
  it('every insert sequence gives a valid AVL tree holding the same keys in order', () => {
    for (let k = 0; k < 500; k++) {
      const keys = shuffle(Array.from({ length: 30 }, (_, i) => i + 1)).slice(0, 5 + (k % 20));
      const { t } = avlBuild(keys);
      expect(isAVL(t)).toBe(true);
      expect(inorder(t)).toEqual([...keys].sort((a, b) => a - b));
    }
  });
  it('sorted inserts 1..7 give the perfect tree rooted at 4', () => {
    const { t } = avlBuild([1, 2, 3, 4, 5, 6, 7]);
    expect(t.key).toBe(4);
    expect(h(t)).toBe(2);
    expect(bf(t)).toBe(0);
  });
  it('min nodes for height 3 is 7 and height 4 is 12 (Exam 3 Fall Q30)', () => {
    for (let k = 0; k < 50; k++) {
      const q = minNodesQuestion();
      const H = Number(q.prompt.match(/AVL tree of height (\d)/)![1]);
      expect(q.options[q.answer[0]]).toBe(String({ 2: 4, 3: 7, 4: 12, 5: 20, 6: 33 }[H]));
    }
  });
});

describe('red-black question', () => {
  it('the marked answer matches the colors drawn', () => {
    for (let k = 0; k < 200; k++) {
      const q = rbQuestion();
      const root = (q.figure as { root: TreeNode }).root;
      const col = (n: TreeNode) => n.label!.split(' ')[1];
      const v: string[] = [];
      if (col(root) === 'R') v.push('root');
      const bh = (n: TreeNode | null): number => {
        if (!n) return 1;
        for (const c of [n.left, n.right]) if (c && col(n) === 'R' && col(c) === 'R' && !v.includes('red')) v.push('red');
        const l = bh(n.left);
        const r = bh(n.right);
        if (l !== r && !v.includes('bh')) v.push('bh');
        return l + (col(n) === 'B' ? 1 : 0);
      };
      bh(root);
      const picked = q.answer.map((i) => q.options[i]);
      expect(picked.some((o) => o.startsWith('The root')), JSON.stringify(root)).toBe(v.includes('root'));
      expect(picked.some((o) => o.startsWith('A red node'))).toBe(v.includes('red'));
      expect(picked.some((o) => o.startsWith('Every path'))).toBe(v.includes('bh'));
      expect(picked.some((o) => o.startsWith('None'))).toBe(v.length === 0);
    }
  });
});

describe('trees & heaps quiz', () => {
  it('quizzes are well formed (many seeds)', () => {
    for (let k = 0; k < 80; k++) {
      const qs = treeHeapQuiz();
      expect(qs.length).toBe(31);
      qs.forEach(check);
    }
  });
  it('balancing generators are well formed', () => {
    for (let k = 0; k < 200; k++) [rotationQuestion(), avlResultQuestion(), rbQuestion()].forEach(check);
  });
  it('drill', () => {
    const g = treeHeapGenerator();
    for (let k = 0; k < 300; k++) check(g());
  });
});
