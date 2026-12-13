import { describe, expect, it } from 'vitest';
import { PRINTED4, PRINTED4_TOTAL } from './printed4';
import { PRINTED1 } from './printed1';
import { PRINTED2_FALL, PRINTED2_FALL_TOTAL } from './printed2fall';
import { isRight } from '../components/QuestionCard';
import { PRINTED3_FALL, PRINTED3_FALL_TOTAL } from './printed3fall';
import { FINAL_ALT } from './final';
import { bfs, dfs, dijkstra, kruskal, prim, pathTo } from './graph';
import { G_BFS, G_BFS2, G_DFS, G_DFS2, G_DIJ2, G_MST2, G_W } from './graphExamples';
import { build, inorder, isComplete, isFull, isPerfect, height, postorder, preorder, remove } from './bst';
import * as H from './heap';
import { partition } from './sort';
import { buildHuffman } from './gen/huffman';
import { buildOpen, probe } from './hash';
import type { Question } from './types';

function wellFormed(q: Question) {
  expect(q.options.length).toBeGreaterThanOrEqual(2);
  expect(new Set(q.options).size).toBe(q.options.length);
  expect(q.answer.length).toBeGreaterThan(0);
  for (const a of q.answer) expect(a).toBeLessThan(q.options.length);
  if (!q.multi && !q.anyOf) expect(q.answer.length).toBe(1);
  expect(q.solution.steps.length).toBeGreaterThan(0);
  expect(q.hint.length).toBeGreaterThan(0);
}

const key = (q: Question) => q.options[q.answer[0]];
const byPrompt = (s: string) => {
  const hits = FINAL_ALT.filter((q) => q.prompt.includes(s));
  expect(hits.length).toBe(1);
  return hits[0];
};

describe('Exam 4 sample (Spring 2026)', () => {
  it('has 33 questions worth 100 points, matching the highlighted key', () => {
    expect(PRINTED4.length).toBe(33);
    expect(PRINTED4_TOTAL).toBe(100);
    const letters = PRINTED4.map((q) => q.answer.map((a) => 'ABCDE'[a]).join(''));
    expect(letters).toEqual(['C', 'D', 'B', 'D', 'A', 'C', 'BC', 'B', 'B', 'B', 'B', 'C', 'BD', 'A', 'B', 'AB', 'B', 'ABD', 'AC', 'A', 'D', 'B', 'D', 'A', 'B', 'AC', 'A', 'B', 'D', 'C', 'C', 'D', 'B']);
    PRINTED4.forEach(wellFormed);
    expect(PRINTED4.map((q) => q.num)).toEqual(Array.from({ length: 33 }, (_, i) => i + 1));
  });
});

const letters = (qs: Question[]) => qs.map((q) => q.answer.map((a) => 'ABCDE'[a]).join(''));

describe('Exam 1 (Fall 2026)', () => {
  it('has 22 questions matching the highlighted key', () => {
    expect(letters(PRINTED1)).toEqual(['AB', 'B', 'AB', 'BD', 'D', 'C', 'B', 'A', 'C', 'B', 'B', 'BD', 'C', 'C', 'A', 'A', 'D', 'E', 'B', 'C', 'BCE', 'B']);
    PRINTED1.forEach(wellFormed);
  });
});

describe('Exam 2 (Fall 2026)', () => {
  it('has 23 questions worth 100 points matching the highlighted key', () => {
    expect(PRINTED2_FALL_TOTAL).toBe(100);
    expect(letters(PRINTED2_FALL)).toEqual(['C', 'DE', 'AC', 'BCD', 'ACD', 'AD', 'B', 'BD', 'C', 'A', 'C', 'B', 'AD', 'B', 'A', 'CD', 'AB', 'C', 'A', 'D', 'C', 'BC', 'D']);
    PRINTED2_FALL.forEach(wellFormed);
  });
  it('Q13 accepts A or D alone, not both', () => {
    const q13 = PRINTED2_FALL[12];
    expect([isRight(q13, [0]), isRight(q13, [3]), isRight(q13, [0, 3]), isRight(q13, [1])]).toEqual([true, true, false, false]);
  });
  it('Q11 and Q14 list traces', () => {
    type N = { v: number; next: N | null };
    const mk = (k: number): N => { let h: N | null = null; for (let i = k; i >= 1; i--) h = { v: i, next: h }; return h!; };
    const out = (h: N | null) => { const a: number[] = []; for (; h; h = h.next) a.push(h.v); return a.join(', '); };
    const f = (p: N | null): N | null => { if (!p || !p.next) return p; const q = p.next; p.next = f(q.next); q.next = p; return q; };
    expect(out(f(mk(7)))).toBe(PRINTED2_FALL[10].options[2].replace(/\s*\(.*\)/, ''));
    const one = mk(6);
    let head: N = one, p: N | null = head;
    while (p && p.next) { const q: N = p.next; p.next = q.next; q.next = head; head = q; p = p.next; }
    expect(out(one)).toBe('1, 3, 5');
  });
});

describe('Exam 3 (Fall 2026)', () => {
  it('has 28 + 6 questions matching the highlighted key', () => {
    expect(letters(PRINTED3_FALL)).toEqual([
      'C', 'AE', 'BCD', 'B', 'A', 'AC', 'C', 'AD', 'BC', 'E',
      'AC', 'AC', 'B', 'BD', 'B', 'BC', 'B', 'AC', 'AD',
      'ABD', 'AC', 'D',
      'B', 'BC', 'A', 'B', 'B', 'D',
      'ABD', 'C', 'B', 'AC', 'ACD', 'ACD',
    ]);
    expect(PRINTED3_FALL_TOTAL).toBe(125);
    expect(PRINTED3_FALL.slice(0, 28).reduce((s, q) => s + q.points, 0)).toBe(100);
    PRINTED3_FALL.forEach(wellFormed);
  });
  it('Q21 Huffman: C and D same length, total 124, E not strictly shortest', () => {
    const h = buildHuffman(['A', 'B', 'C', 'D', 'E'], { A: 5, B: 9, C: 12, D: 13, E: 16 })!;
    const f = { A: 5, B: 9, C: 12, D: 13, E: 16 };
    expect(Object.entries(f).reduce((s, [c, w]) => s + w * h.codes[c].length, 0)).toBe(124);
    expect(h.codes.C.length).toBe(h.codes.D.length);
    expect(h.codes.E.length).toBe(h.codes.C.length);
  });
});

describe('graph algorithms on the study-guide graphs', () => {
  it('BFS / DFS', () => {
    expect(bfs(G_BFS.g, 'A').order.join('')).toBe('ABCDEFGH');
    const d = dfs(G_DFS.g);
    expect(d.kinds.map((k) => `${k.u}${k.v}:${k.kind}`)).toEqual(['AB:tree', 'BC:tree', 'CA:back', 'AC:forward', 'AD:tree', 'DC:cross', 'ED:cross', 'EF:tree', 'FE:back']);
    expect([d.d.A, d.f.A, d.d.C, d.f.C]).toEqual([1, 8, 3, 4]);
  });
  it('Dijkstra, Kruskal, Prim on the weighted guide graph', () => {
    const r = dijkstra(G_W.g, 'A');
    expect(r.order.join('')).toBe('ACBDEF');
    expect(r.dist).toEqual({ A: 0, B: 3, C: 2, D: 8, E: 10, F: 12 });
    expect(pathTo(r.pred, 'F').join('')).toBe('ACBDF');
    expect(kruskal(G_W.g)).toMatchObject({ total: 13, tree: ['B-C', 'A-C', 'D-E', 'E-F', 'B-D'] });
    expect(prim(G_W.g, 'A').total).toBe(13);
  });
});

describe('alternative final', () => {
  it('is well formed', () => {
    FINAL_ALT.forEach(wellFormed);
    expect(new Set(FINAL_ALT.map((q) => q.id)).size).toBe(FINAL_ALT.length);
    const graphs = FINAL_ALT.filter((q) => q.topic === 'graphs').length;
    const trees = FINAL_ALT.filter((q) => q.topic === 'trees' || q.topic === 'balancing').length;
    expect(graphs + trees).toBeGreaterThanOrEqual(FINAL_ALT.length * 0.4);
  });

  it('BST questions', () => {
    const t = build([50, 30, 70, 20, 40, 60, 80, 35]);
    expect(key(byPrompt('*preorder* traversal of the resulting'))).toBe(preorder(t).join(' '));
    expect(key(byPrompt('*postorder* traversal of the same'))).toBe(postorder(t).join(' '));
    expect(key(byPrompt('remove 30 using'))).toBe(preorder(remove(t, 30, 'successor')).join(' '));
    expect(inorder(t).join(' ')).toBe('20 30 35 40 50 60 70 80');
    const s = build([40, 20, 60, 10, 30, 50]);
    expect([isComplete(s), isFull(s), isPerfect(s), height(s) - 1]).toEqual([true, false, false, 2]);
  });

  it('heap, partition, Huffman, probing questions', () => {
    const fmt = (a: number[]) => `[${a.join(', ')}]`;
    expect(key(byPrompt('Insert 95'))).toBe(fmt(H.insert([90, 70, 80, 40, 60, 50, 30], 95, 'max').result));
    expect(key(byPrompt('extract-max on the same'))).toBe(fmt(H.extract([90, 70, 80, 40, 60, 50, 30], 'max').result));
    expect(key(byPrompt('bottom-up build-heap'))).toBe(fmt(H.buildHeap([3, 9, 2, 1, 4, 5], 'max').result));
    const a = [5, 2, 8, 1, 9, 3];
    partition(a, 0, 5);
    expect(key(byPrompt('Lomuto partition'))).toBe(fmt(a));
    const h = buildHuffman(['A', 'B', 'C', 'D', 'E'], { A: 2, B: 3, C: 6, D: 7, E: 13 })!;
    const bits = Object.entries({ A: 2, B: 3, C: 6, D: 7, E: 13 }).reduce((s, [c, f]) => s + f * h.codes[c].length, 0);
    expect(key(byPrompt('Huffman tree is built'))).toBe(String(bits));
    expect(key(byPrompt('At which index does 4'))).toBe(String(buildOpen([15, 26, 37, 4], 11, 'linear')!.indexOf(4)));
    expect(key(byPrompt('(h + i²) mod 8'))).toBe([0, 1, 2, 3].map((i) => (3 + i * i) % 8).join(', '));
    expect(probe('quadratic', 3, 3, 8)).toBe(4);
  });

  it('graph questions', () => {
    expect(key(byPrompt('BFS *dequeue*'))).toBe(bfs(G_BFS2.g, 'A').order.join(' '));
    expect(key(byPrompt('DFS *discover*'))).toBe('A B C F E D G');
    expect(key(byPrompt('parent of G'))).toBe('parent E, 3 edges');
    const d = dfs(G_DFS2.g);
    const kind = (u: string, v: string) => d.kinds.find((k) => k.u === u && k.v === v)!.kind;
    expect(key(byPrompt('R → P, P → R, and S → R'))).toBe([kind('R', 'P'), kind('P', 'R'), kind('S', 'R')].join(', '));
    const r = dijkstra(G_DIJ2.g, 'S');
    expect(key(byPrompt('removed from the priority queue'))).toBe(r.order.join(' '));
    expect(key(byPrompt('shortest distance from S to E'))).toBe(`${r.dist.E}, ${pathTo(r.pred, 'E').join(' → ')}`);
    // C lowered: ∞ → 11 → 10 → 9
    const cVals = [...new Set(r.rows.map((x) => x.dist.C).filter((x) => x !== Infinity))];
    expect(key(byPrompt('C’s distance *lowered*'))).toBe(String(cVals.length));
    const k = kruskal(G_MST2.g);
    expect(key(byPrompt('first* one it rejects'))).toBe(`${k.steps.find((s) => !s.accepted)!.edge.replace('-', '–')} (${k.steps.find((s) => !s.accepted)!.w})`);
    expect(key(byPrompt('total weight of the minimum spanning tree'))).toBe(String(k.total));
    expect(prim(G_MST2.g, 'G').total).toBe(k.total);
    expect(key(byPrompt('Prim’s algorithm is started at vertex G'))).toBe('E–G (9), C–E (5), B–E (7)');
  });
});
