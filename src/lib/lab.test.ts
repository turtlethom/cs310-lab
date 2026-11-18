import { describe, expect, it } from 'vitest';
import { build, height, inorder, isBalanced, isComplete, isFull, isPerfect, postorder, preorder, remove, toArray } from './bst';
import { PRINTED, PRINTED_TOTAL } from './printed';
import { EXAM3_GENERATORS, GENERATORS, newExam, newExam3 } from './exam';
import { buildHuffman } from './gen/huffman';
import type { OpenCell, Question, Topic } from './types';

function wellFormed(q: Question) {
  expect(q.options.length).toBeGreaterThanOrEqual(2);
  expect(new Set(q.options).size).toBe(q.options.length);
  expect(q.answer.length).toBeGreaterThan(0);
  for (const a of q.answer) {
    expect(a).toBeGreaterThanOrEqual(0);
    expect(a).toBeLessThan(q.options.length);
  }
  if (!q.multi) expect(q.answer.length).toBe(1);
  expect(q.solution.steps.length).toBeGreaterThan(0);
  expect(q.hint.length).toBeGreaterThan(0);
}

describe('printed exam', () => {
  it('has 27 questions worth 100 points, matching the highlighted solutions', () => {
    expect(PRINTED.length).toBe(27);
    expect(PRINTED_TOTAL).toBe(100);
    const letters = PRINTED.map((q) => q.answer.map((a) => 'ABCDE'[a]).join(''));
    expect(letters).toEqual(['AB', 'C', 'C', 'B', 'C', 'C', 'B', 'B', 'B', 'D', 'C', 'A', 'AD', 'CD', 'D', 'AD', 'A', 'C', 'C', 'B', 'C', 'C', 'C', 'B', 'B', 'D', 'C']);
    PRINTED.forEach(wellFormed);
  });
  it('Q15 and Q19 trees agree with the printed answers', () => {
    expect(postorder(build([7, 10, 4, 6, 3, 9])).join(' ')).toBe('3 6 4 9 10 7');
    expect(height(build([10, 1, 3, 5, 15, 12, 16]))).toBe(4);
  });
});

describe('bst', () => {
  it('traversals and removal', () => {
    const t = build([50, 30, 70, 20, 40, 60, 80]);
    expect(preorder(t).join(' ')).toBe('50 30 20 40 70 60 80');
    expect(inorder(t).join(' ')).toBe('20 30 40 50 60 70 80');
    expect(preorder(remove(t, 50, 'successor')).join(' ')).toBe('60 30 20 40 70 80');
    expect(preorder(remove(t, 50, 'predecessor')).join(' ')).toBe('40 30 20 70 60 80');
    expect(isPerfect(t) && isComplete(t) && isFull(t) && isBalanced(t)).toBe(true);
  });
  it('shape properties', () => {
    const rootLeft = build([2, 1]);
    expect([isFull(rootLeft), isComplete(rootLeft), isBalanced(rootLeft)]).toEqual([false, true, true]);
    const rootRight = build([1, 2]);
    expect(isComplete(rootRight)).toBe(false);
    const stick = build([1, 2, 3]);
    expect(isBalanced(stick)).toBe(false);
  });
  it('array layouts', () => {
    const t = build([2, 1, 3]);
    expect(toArray(t, 0)).toEqual([2, 1, 3]);
    expect(toArray(t, 1)).toEqual([null, 2, 1, 3]);
    expect(toArray(build([1, 2, 3, 4]), 0)).toEqual([1, null, 2, null, null, null, 3, null, null, null, null, null, null, null, 4]);
  });
});

describe('huffman', () => {
  it('builds the textbook example', () => {
    const h = buildHuffman(['a', 'b', 'c', 'd'], { a: 1, b: 2, c: 4, d: 8 })!;
    expect(h.codes).toEqual({ a: '000', b: '001', c: '01', d: '1' });
  });
  it('rejects ambiguous ties', () => {
    expect(buildHuffman(['a', 'b', 'c'], { a: 2, b: 2, c: 2 })).toBeNull();
  });
});

describe('generators', () => {
  for (const t of Object.keys(GENERATORS) as Topic[]) {
    it(`${t}: 1500 samples are well-formed`, () => {
      for (let i = 0; i < 1500; i++) wellFormed(GENERATORS[t]!());
    });
  }
  it('new exam: 27 questions, ~100 points', () => {
    for (let i = 0; i < 100; i++) {
      const e = newExam();
      expect(e.length).toBe(27);
      e.forEach(wellFormed);
      const pts = e.reduce((s, q) => s + q.points, 0);
      expect(pts).toBeGreaterThan(85);
      expect(pts).toBeLessThan(110);
    }
  });
});

import { traversalSteps } from './traversal';

describe('traversal animation', () => {
  it('writes nodes in the same order as the traversal functions', () => {
    for (let i = 0; i < 200; i++) {
      const keys = [...new Set(Array.from({ length: 8 }, () => Math.floor(Math.random() * 50)))];
      const t = build(keys);
      for (const [o, f] of [['preorder', preorder], ['inorder', inorder], ['postorder', postorder]] as const) {
        const steps = traversalSteps(t, o);
        expect(steps.filter((s) => s.visit).map((s) => s.node)).toEqual(f(t));
        expect(steps[steps.length - 1].out).toEqual(f(t));
        // writes happen at the flag side: pre = left, in = bottom, post = right
        expect(new Set(steps.filter((s) => s.visit).map((s) => s.side))).toEqual(new Set([{ preorder: 'L', inorder: 'B', postorder: 'R' }[o]]));
      }
    }
  });
});

import { fromKeys, insertSteps, preorderKeys, removeSteps } from './bstAnim';

describe('BST insert/remove animation', () => {
  it('ends with the same tree as bst.ts', () => {
    for (let n = 0; n < 300; n++) {
      const keys = [...new Set(Array.from({ length: 9 }, () => 1 + Math.floor(Math.random() * 40)))];
      const t = fromKeys(keys);
      const k = 1 + Math.floor(Math.random() * 40);
      const ins = insertSteps(t, k);
      expect(preorderKeys(ins.result)).toEqual(preorder(build([...keys, k])));
      expect(preorderKeys(ins.steps[ins.steps.length - 1].tree)).toEqual(preorderKeys(ins.result));
      for (const mode of ['successor', 'predecessor'] as const) {
        const rm = removeSteps(t, k, mode);
        expect(preorderKeys(rm.result)).toEqual(preorder(remove(build(keys), k, mode)));
        expect(preorderKeys(rm.steps[rm.steps.length - 1].tree)).toEqual(preorderKeys(rm.result));
      }
    }
  });
});

import { contents as cContents, dequeueSteps, emptyState, enqueueSteps, front as cFront, randomState, resizeSteps } from './circAnim';

describe('circular array animation', () => {
  it('behaves like a FIFO queue in both conventions, with and without resizing', () => {
    for (const conv of ['count', 'slot'] as const) {
      for (let n = 0; n < 200; n++) {
        let s = emptyState(5 + (n % 4), n % 5);
        const model: number[] = [];
        let v = 0;
        for (let k = 0; k < 30; k++) {
          if (Math.random() < 0.55) {
            const r = enqueueSteps(s, ++v, conv, n % 2 === 0);
            const max = conv === 'count' ? s.cap : s.cap - 1;
            if (r.result !== s) model.push(v);
            else expect(s.count).toBe(max);
            s = r.result;
          } else {
            const before = s.count ? s.cells[cFront(s)] : null;
            s = dequeueSteps(s, conv).result;
            if (before !== null) expect(model.shift()).toBe(before);
          }
          expect(cContents(s)).toEqual(model);
        }
        if (s.count) expect(cContents(resizeSteps(s, conv).result)).toEqual(model);
      }
      for (let n = 0; n < 200; n++) expect(randomState(conv).count).toBeGreaterThanOrEqual(0);
    }
  });
});

import * as LA from './listAnim';

describe('linked list animation', () => {
  it('every operation gives the right list in every flavor', () => {
    for (const doubly of [false, true])
      for (const tail of [false, true])
        for (const dummy of [false, true]) {
          const f = { doubly, tail, dummy };
          for (let n = 0; n < 40; n++) {
            const vals = [...new Set(Array.from({ length: n % 6 }, () => 1 + Math.floor(Math.random() * 30)))];
            const st = LA.makeList(vals, f);
            const check = (r: LA.Run, want: number[]) => {
              expect(LA.values(r.result)).toEqual(want);
              expect(LA.values(r.steps[r.steps.length - 1].st)).toEqual(want);
              expect(r.steps.every((s) => s.line < r.code.length)).toBe(true);
              // tail really points at the last node, and prev pointers mirror next
              const order: number[] = [];
              for (let p = r.result.head; p !== null; p = r.result.nodes[p].next) order.push(p);
              if (tail) expect(r.result.tail).toBe(order.length ? order[order.length - 1] : null);
              if (doubly) order.forEach((id, i) => expect(r.result.nodes[id].prev).toBe(order[i - 1] ?? null));
            };
            check(LA.pushFront(st, f, 99), [99, ...vals]);
            check(LA.pushBack(st, f, 99), [...vals, 99]);
            check(LA.popFront(st, f), vals.slice(1));
            check(LA.popBack(st, f), vals.slice(0, -1));
            check(LA.find(st, f, 5), vals);
            if (vals.length) {
              const k = vals[Math.floor(Math.random() * vals.length)];
              const i = vals.indexOf(k);
              check(LA.remove(st, f, k), vals.filter((v) => v !== k));
              check(LA.insertAfter(st, f, k, 99), [...vals.slice(0, i + 1), 99, ...vals.slice(i + 1)]);
              if (doubly || i < vals.length - 1) check(LA.deleteGiven(st, f, k), vals.filter((v) => v !== k));
            }
          }
        }
  });
  it('ordering challenges: their own listed order is valid', () => {
    for (const p of LA.parsonsChallenges(50, [3, 8, 12, 20])) {
      const keys = p.lines.map((l) => l.k);
      for (const [a, b] of p.before) expect(keys.indexOf(a)).toBeLessThan(keys.indexOf(b));
      expect(LA.values(p.run(LA.makeList(p.vals, p.flavor)).result).length).toBeGreaterThan(0);
    }
  });
});

import * as HA from './huffAnim';

describe('huffman animation', () => {
  it('builds optimal prefix codes that round-trip', () => {
    for (let n = 0; n < 300; n++) {
      const syms = 'abcdefg'.slice(0, 2 + (n % 6)).split('');
      const text = syms.map((s) => s.repeat(1 + Math.floor(Math.random() * 15))).join('');
      const f = HA.parseInput(text)!;
      const { steps, root, codes } = HA.buildSteps(f);
      // n − 1 merges, two steps each, plus intro, final, one per code, total
      expect(steps.length).toBe(1 + 2 * (syms.length - 1) + 1 + syms.length + 1);
      // prefix-free
      const cs = Object.values(codes);
      for (const a of cs) for (const b of cs) if (a !== b) expect(b.startsWith(a)).toBe(false);
      // total bits = sum of internal weights
      let internal = 0;
      const walk = (x: HA.HN) => {
        if (x.left) {
          internal += x.w;
          walk(x.left);
          walk(x.right!);
        }
      };
      walk(root);
      expect(HA.totalBits(f, codes)).toBe(internal);
      // encode → decode round trip
      const word = syms.slice(0, 3).join('') + syms[0];
      const enc = HA.encodeSteps(root, codes, word);
      const bits = enc[enc.length - 1].stream!.bits;
      const dec = HA.decodeSteps(root, bits);
      expect(dec[dec.length - 1].stream!.out).toBe(word);
    }
  });
  it('agrees with the textbook example', () => {
    const f = HA.parseInput('a:5 b:9 c:12 d:13 e:16 f:45')!;
    const { codes } = HA.buildSteps(f);
    expect(HA.totalBits(f, codes)).toBe(224);
    expect(codes.f).toBe('0');
  });
});

// ---------------- Exam 3 ----------------
import { PRINTED3, PRINTED3_ALL, PRINTED3_STRUCK } from './printed3';
import * as HT from './hash';
import * as HP from './heap';
import * as SO from './sort';

describe('exam 3 sample', () => {
  it('has all 28 questions, numbered 1–28, matching the highlighted key', () => {
    expect(PRINTED3_ALL.map((q) => q.num)).toEqual(Array.from({ length: 28 }, (_, i) => i + 1));
    expect(PRINTED3_ALL.reduce((s, q) => s + q.points, 0)).toBe(100);
    const letters = PRINTED3_ALL.map((q) => q.answer.map((a) => 'ABCDE'[a]).join(''));
    expect(letters).toEqual(['B', 'C', 'AB', 'B', 'AC', 'C', 'B', 'BCD', 'C', 'BCD', 'B', 'B', 'A', 'AC', 'CDE', 'AD', 'B', 'C', 'A', 'CD', 'A', 'C', 'A', 'D', 'A', 'B', 'C', 'A']);
    PRINTED3_ALL.forEach(wellFormed);
  });
  it('splits into the 18 questions on the exam (70 pts) and the 10 struck ones (30 pts)', () => {
    expect(PRINTED3.length).toBe(18);
    expect(PRINTED3.reduce((s, q) => s + q.points, 0)).toBe(70);
    expect(PRINTED3_STRUCK.map((q) => q.num)).toEqual([16, 17, 18, 19, 20, 21, 22, 23, 24, 25]);
  });
  it('Q15: 75 can only go where 50 has no ancestor relationship', () => {
    expect(HP.ancestors(3)).toEqual([1, 0]);
  });
});

describe('exam 3 generators', () => {
  for (const t of Object.keys(EXAM3_GENERATORS) as Topic[]) {
    it(`${t}: 1500 samples are well-formed`, () => {
      for (let i = 0; i < 1500; i++) wellFormed(EXAM3_GENERATORS[t]!());
    });
  }
  it('new exam 3: well-formed, ~85 points', () => {
    for (let i = 0; i < 100; i++) {
      const e = newExam3();
      e.forEach(wellFormed);
      const pts = e.reduce((s, q) => s + q.points, 0);
      expect(pts).toBeGreaterThan(70);
      expect(pts).toBeLessThan(110);
    }
  });
});

describe('hash tables', () => {
  it('probe formulas', () => {
    expect(HT.sequence('linear', 25, 11, 4)).toEqual([3, 4, 5, 6]);
    expect(HT.sequence('quadratic', 25, 11, 4)).toEqual([3, 4, 7, 1]);
    // h2(25) = 7 - 25 % 7 = 3
    expect(HT.sequence('double', 25, 11, 4)).toEqual([3, 6, 9, 1]);
    expect(HT.sequence('quadratic', 0, 8, 8)).toEqual([0, 1, 4, 1, 0, 1, 4, 1]);
  });
  it('insert/find/remove keep every live key findable (DELETE markers)', () => {
    for (const method of ['linear', 'quadratic', 'double'] as const) {
      for (let n = 0; n < 300; n++) {
        let cells: OpenCell[] = Array(11).fill(null);
        const live = new Set<number>();
        for (let k = 0; k < 20; k++) {
          const key = 1 + Math.floor(Math.random() * 60);
          if (Math.random() < 0.6 && !live.has(key) && live.size < 5) {
            const r = HT.insertOpen(cells, key, method);
            if (r.at >= 0) {
              cells = r.cells;
              live.add(key);
            }
          } else if (live.size) {
            const v = [...live][Math.floor(Math.random() * live.size)];
            cells = HT.removeOpen(cells, v, method).cells;
            live.delete(v);
          }
          for (const v of live) expect(cells[HT.findOpen(cells, v, method).at]).toBe(v);
        }
      }
    }
  });
  it('chaining puts the newest key first', () => {
    expect(HT.buildChains([3, 8, 13], 5)[3]).toEqual([13, 8, 3]);
    expect(HT.nextPrime(22)).toBe(23);
  });
});

describe('heaps', () => {
  it('operations keep the heap property and the same values', () => {
    for (let n = 0; n < 300; n++) {
      const vals = [...new Set(Array.from({ length: 1 + (n % 12) }, () => Math.floor(Math.random() * 100)))];
      for (const kind of ['max', 'min'] as const) {
        const b = HP.buildHeap(vals, kind).result;
        expect(HP.isHeap(b, kind)).toBe(true);
        expect([...b].sort((x, y) => x - y)).toEqual([...vals].sort((x, y) => x - y));
        expect(HP.isHeap(HP.buildByInserts(vals, kind), kind)).toBe(true);
        const ins = HP.insert(b, 500, kind).result;
        expect(HP.isHeap(ins, kind)).toBe(true);
        const ex = HP.extract(b, kind);
        expect(HP.isHeap(ex.result, kind)).toBe(true);
        expect(ex.result.length).toBe(b.length - 1);
        const i = Math.floor(Math.random() * b.length);
        expect(HP.isHeap(HP.changeKey(b, i, Math.floor(Math.random() * 100), kind).result, kind)).toBe(true);
      }
      expect(HP.heapsort(vals, 'max').result).toEqual([...vals].sort((x, y) => x - y));
      expect(HP.heapsort(vals, 'min').result).toEqual([...vals].sort((x, y) => y - x));
    }
  });
  it('build-heap textbook example', () => {
    expect(HP.buildHeap([4, 1, 3, 2, 16, 9, 10, 14, 8, 7], 'max').result).toEqual([16, 14, 10, 8, 7, 9, 3, 2, 4, 1]);
  });
});

describe('sorting traces', () => {
  it('sort correctly and keep the stack balanced', () => {
    for (let n = 0; n < 300; n++) {
      const vals = Array.from({ length: 1 + (n % 11) }, () => Math.floor(Math.random() * 10));
      const want = [...vals].sort((a, b) => a - b);
      const m = SO.mergeSortTrace(vals);
      expect(m.result).toEqual(want);
      expect(m.steps[m.steps.length - 1].stack).toEqual([]);
      const q = SO.quickSortTrace(vals);
      expect(q.result).toEqual(want);
      expect(SO.countingSortTrace(vals).result).toEqual(want);
    }
  });
  it('Lomuto partition (CLRS example)', () => {
    const a = [2, 8, 7, 1, 3, 5, 6, 4];
    expect(SO.partition(a, 0, 7)).toBe(3);
    expect(a).toEqual([2, 1, 3, 4, 7, 5, 6, 8]);
  });
  it('counting sort (CLRS example)', () => {
    const t = SO.countingSortTrace([2, 5, 3, 0, 2, 3, 0, 3], 5);
    expect(t.histogram).toEqual([2, 0, 2, 3, 0, 1]);
    expect(t.prefix).toEqual([2, 2, 4, 7, 7, 8]);
  });
});
