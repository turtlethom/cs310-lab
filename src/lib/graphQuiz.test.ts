import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { createElement } from 'react';
import { QuestionCard, freshState } from '../components/QuestionCard';
import { dijkstra, kruskal } from './graph';
import { dijkstraQuestions, graphGenerator, graphQuiz, mstQuestions } from './graphQuiz';
import type { Question } from './types';

function check(q: Question) {
  expect(new Set(q.options).size, q.prompt).toBe(q.options.length);
  expect(q.options.length, q.prompt).toBeGreaterThanOrEqual(2);
  expect(q.answer.length, q.prompt).toBeGreaterThan(0);
  expect(q.answer.every((i) => i >= 0 && i < q.options.length), q.prompt).toBe(true);
  if (!q.multi) expect(q.answer.length, q.prompt).toBe(1);
  expect(JSON.stringify(q)).not.toMatch(/undefined|NaN|Infinity|null/);
  const html = renderToString(createElement(QuestionCard, { q, n: 1, state: { ...freshState(), picked: q.answer }, onChange: () => {}, mode: 'graded' }));
  expect(html).not.toMatch(/undefined|NaN/);
}

const figGraph = (q: Question) => {
  const f = q.figure as Extract<NonNullable<Question['figure']>, { kind: 'graph' }>;
  return { directed: !!f.directed, vertices: Object.keys(f.nodes).sort(), edges: f.edges };
};

describe('graphs & MST quiz', () => {
  it('quizzes are well formed (many random graphs)', () => {
    for (let k = 0; k < 120; k++) {
      const qs = graphQuiz();
      expect(qs.length).toBeGreaterThanOrEqual(27);
      qs.forEach(check);
      for (const q of qs) if (q.lead) expect(q.lead).toMatch(new RegExp(`next ${qs.filter((x) => x.lead === q.lead).length} questions`));
    }
  });
  it('Dijkstra path answers are the unique shortest path; no distractor is also a shortest path', () => {
    for (let k = 0; k < 150; k++) {
      const q = dijkstraQuestions()[1];
      const g = figGraph(q);
      const t = q.prompt.match(/from A to (\w)/)![1];
      const J = dijkstra(g, 'A');
      const w = (u: string, v: string) => g.edges.find(([a, b]) => a === u && b === v)?.[2] ?? Infinity;
      for (const [i, o] of q.options.entries()) {
        const [d, path] = o.split(', ');
        const p = path.split(' → ');
        const real = p.reduce((s, x, j) => (j ? s + w(p[j - 1], x) : 0), 0);
        const ok = p[0] === 'A' && p[p.length - 1] === t && real === Number(d) && real === J.dist[t];
        expect(ok, `${o} on ${JSON.stringify(g.edges)}`).toBe(q.answer.includes(i));
      }
    }
  });
  it('MST total matches Kruskal', () => {
    for (let k = 0; k < 100; k++) {
      const q = mstQuestions()[0];
      expect(q.options[q.answer[0]]).toBe(String(kruskal(figGraph(q)).total));
    }
  });
  it('drill', () => {
    const g = graphGenerator();
    for (let k = 0; k < 300; k++) {
      const q = g();
      check(q);
      expect(q.lead ?? '').not.toMatch(/next \d+ questions/);
    }
  });
});
