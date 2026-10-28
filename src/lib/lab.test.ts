import { describe, expect, it } from 'vitest';
import { build, height, inorder, isBalanced, isComplete, isFull, isPerfect, postorder, preorder, remove, toArray } from './bst';
import { PRINTED, PRINTED_TOTAL } from './printed';
import { GENERATORS, newExam } from './exam';
import { buildHuffman } from './gen/huffman';
import type { Question, Topic } from './types';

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
      for (let i = 0; i < 1500; i++) wellFormed(GENERATORS[t]());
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
