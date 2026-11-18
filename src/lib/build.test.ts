import { describe, expect, it } from 'vitest';
import * as H from './heap';
import * as SO from './sort';
import * as BH from './build/heap';
import * as BF from './build/huff';
import * as BS from './build/sort';
import * as BHa from './build/hash';
import * as HT from './hash';
import { codesOf, parseInput, totalBits, buildSteps } from './huffAnim';
import { distinct, randInt } from './util';
import type { Mcq } from './build/quiz';

function goodMcq(q: Mcq) {
  expect(q.options.length).toBeGreaterThanOrEqual(2);
  expect(new Set(q.options).size).toBe(q.options.length);
  expect(q.answer).toBeGreaterThanOrEqual(0);
  expect(q.answer).toBeLessThan(q.options.length);
}

describe('build-it heaps', () => {
  const types: BH.HeapTaskType[] = ['place', 'insert', 'extract', 'change', 'build'];
  it('a perfect run matches heap.ts and every expected move passes check()', () => {
    for (let r = 0; r < 300; r++)
      for (const type of types) {
        const task = BH.makeTask(type);
        let s = BH.start(task);
        for (let g = 0; s.phase !== 'done' && g < 500; g++) {
          const m = BH.expected(s);
          expect(BH.check(s, m)).toBeNull();
          s = BH.apply(s, m);
        }
        expect(s.phase).toBe('done');
        const k = task.kind;
        if (type === 'insert') expect(s.arr).toEqual(H.insert(task.start, task.value!, k).result);
        if (type === 'extract') expect(s.arr).toEqual(H.extract(task.start, k).result);
        if (type === 'change') expect(s.arr).toEqual(H.changeKey(task.start, task.index!, task.value!, k).result);
        if (type === 'build') {
          expect(s.arr).toEqual(H.buildHeap(task.start, k).result);
          expect(s.swaps).toBe(H.buildHeap(task.start, k).swaps);
        }
        if (type !== 'place') expect(H.isHeap(s.arr, k)).toBe(true);
        BH.heapFollowups(s).forEach(goodMcq);
      }
  });
  it('wrong moves get a nudge', () => {
    const s = BH.start({ type: 'insert', kind: 'max', start: [50, 30, 40, 10, 20], value: 45 });
    expect(BH.check(s, { t: 'slot', i: 6 })).toMatch(/next free slot/);
    const s2 = BH.apply(s, { t: 'slot', i: 5 }); // 45 at index 5, parent 40
    expect(BH.check(s2, { t: 'stay' })).toMatch(/swap/);
    const s3 = BH.apply(s2, { t: 'slot', i: 2 }); // now 45 vs 50
    expect(BH.check(s3, { t: 'slot', i: 0 })).toMatch(/stays/);
    expect(BH.apply(s3, { t: 'stay' }).arr).toEqual([50, 30, 45, 10, 20, 40]);
  });
  it('percolate-down insists on the larger child', () => {
    const s = BH.start({ type: 'extract', kind: 'max', start: [90, 70, 80, 10, 20, 30] });
    const s2 = BH.apply(s, { t: 'slot', i: 5 }); // 30 to root: [30,70,80,10,20]
    expect(BH.check(s2, { t: 'slot', i: 1 })).toMatch(/larger child/);
    expect(BH.check(s2, { t: 'slot', i: 2 })).toBeNull();
  });
  it('where-could-it-be answers (Q15 is one instance)', () => {
    // exact Q15: min heap, A[3] = 50, 75 → not 0 or 1 (ancestors), not 3 itself
    const anc = H.ancestors(3);
    expect(anc).toEqual([1, 0]);
    for (let r = 0; r < 300; r++) {
      const w = BH.makeWhere();
      expect(w.answer.length).toBeGreaterThan(0);
      expect(w.answer.every((i) => i >= 0 && i < w.slots)).toBe(true);
      if (w.given !== undefined) expect(w.answer).not.toContain(w.given);
    }
    const kth = BH.makeWhere('kth', 'max');
    expect(kth.answer).not.toContain(0);
    const ext = BH.makeWhere('extreme', 'min');
    expect(ext.answer.every((i) => 2 * i + 1 >= ext.slots)).toBe(true);
  });
});

describe('build-it Huffman', () => {
  it('perfect play gives the same total bits as the animated build', () => {
    for (const text of [BF.Q27, ...BF.WORDS, 'A:1 B:1 C:2 D:3 E:5']) {
      const f = parseInput(text)!;
      let s = BF.startHuff(f);
      while (!BF.finished(s)) {
        const [a, b] = BF.expectedPair(s);
        expect(BF.checkFirst(s, a)).toBeNull();
        expect(BF.checkPair(s, a, b)).toBeNull();
        s = BF.combine(s, b, a); // order of clicks must not matter
      }
      const ref = buildSteps(f);
      expect(totalBits(f, codesOf(s.forest[0]))).toBe(totalBits(f, ref.codes));
      BF.huffFollowups(s).forEach(goodMcq);
    }
  });
  it('Q27: R and P go first; a heavier pick is nudged', () => {
    const s = BF.startHuff(parseInput(BF.Q27)!);
    const [a, b] = BF.expectedPair(s);
    expect([a.sym, b.sym].sort()).toEqual(['P', 'R']);
    const L = s.forest.find((t) => t.sym === 'L')!;
    expect(BF.checkFirst(s, L)).toMatch(/two smallest/);
    expect(BF.checkPair(s, a, s.forest.find((t) => t.sym === 'N')!)).toMatch(/not one of the two smallest/);
  });
});

describe('build-it sorting', () => {
  it('quicksort: perfect play makes the same partitions as quickSortTrace', () => {
    for (let r = 0; r < 300; r++) {
      const n = randInt(5, 10);
      const a = r % 3 === 0 ? Array.from({ length: n }, () => randInt(1, 9)) : distinct(n, 1, 99);
      let s = BS.startQuick(a, { predict: true, once: false });
      for (let g = 0; s.phase !== 'done' && g < 2000; g++) {
        const m = BS.qExpected(s);
        expect(BS.qCheck(s, m)).toBeNull();
        s = BS.qApply(s, m);
      }
      const t = SO.quickSortTrace(a);
      expect(s.arr).toEqual([...a].sort((x, y) => x - y));
      expect(s.after).toEqual(t.parts.map((p) => p.result));
      expect(s.maxDepth).toBe(t.maxDepth);
      BS.quickFollowups(s, n).forEach(goodMcq);
    }
  });
  it('quicksort once: stops after the first partition', () => {
    const s = BS.qSolve(BS.startQuick([2, 8, 7, 1, 3, 5, 6, 4], { predict: false, once: true }));
    expect(s.arr).toEqual([2, 1, 3, 4, 7, 5, 6, 8]); // CLRS figure 7.1
    expect(s.done).toEqual([3]);
  });
  it('quicksort nudges', () => {
    const s = BS.startQuick([2, 8, 7, 1, 3, 5, 6, 4], { predict: true, once: true });
    expect(BS.qCheck(s, { t: 'predict', k: 2 })).toMatch(/Count/);
    expect(BS.qCheck(s, { t: 'predict', k: 3 })).toBeNull();
    const s2 = BS.qApply(s, { t: 'predict', k: 3 });
    expect(BS.qCheck(s2, { t: 'gt' })).toMatch(/≤/);
  });
  it('merge sort: perfect play makes the same merges as mergeSortTrace', () => {
    for (let r = 0; r < 300; r++) {
      const n = randInt(4, 10);
      const a = r % 3 === 0 ? Array.from({ length: n }, () => randInt(1, 5)) : distinct(n, 1, 99);
      let s = BS.startMerge(a);
      for (let g = 0; s.phase !== 'done' && g < 2000; g++) {
        const m = BS.mExpected(s);
        expect(BS.mCheck(s, m)).toBeNull();
        s = BS.mApply(s, m);
      }
      const t = SO.mergeSortTrace(a);
      expect(s.arr).toEqual(t.result);
      expect(s.after).toEqual(t.merges.map((m) => m.result));
      expect(s.maxDepth).toBe(t.maxDepth);
      expect(s.merges).toBe(n - 1);
      expect(s.nodes.every((x) => x.done)).toBe(true);
      BS.mergeFollowups(s, n).forEach(goodMcq);
    }
  });
  it('merge sort nudges: split point and ties', () => {
    const s = BS.startMerge([5, 3, 3, 1, 4]);
    expect(BS.mCheck(s, { t: 'split', g: 2 })).toMatch(/mid/);
    expect(BS.mCheck(s, { t: 'split', g: 3 })).toBeNull();
  });
});

describe('build-it hash tables (the two empties)', () => {
  it('every scenario exercises each rule, and perfect play matches hash.ts', () => {
    for (const method of ['linear', 'quadratic', 'double'] as const)
      for (const m of [11, 13])
        for (let r = 0; r < 60; r++) {
          let s = BHa.makeHashTask(method, m);
          const [rem, fnd, miss, ins] = s.ops.map((o) => o.key);
          const delSlot = s.cells.indexOf(rem);
          const afterRemove = HT.removeOpen(s.cells, rem, s.method, s.R).cells;
          for (let g = 0; !s.done && g < 200; g++) {
            const mv = BHa.hExpected(s);
            expect(BHa.hCheck(s, mv)).toBeNull();
            s = BHa.hApply(s, mv);
          }
          expect(s.done).toBe(true);
          const [r1, r2, r3, r4] = s.results;
          expect(r1.at).toBe(delSlot);
          expect(r2.at).toBe(HT.findOpen(afterRemove, fnd, s.method, s.R).at);
          expect(r2.at).toBeGreaterThanOrEqual(0);
          expect(r3.at).toBe(-1);
          expect(r3.probes).toBe(HT.findOpen(afterRemove, miss, s.method, s.R).probes.length);
          expect(r4.at).toBe(delSlot); // insert reuses the empty-after-removal slot
          expect(s.cells[delSlot]).toBe(ins);
          BHa.hashFollowups(s).forEach(goodMcq);
        }
  });
  it('nudges: stopping at DEL, and leaving empty-from-start on remove', () => {
    let s = BHa.makeHashTask('linear', 11);
    // walk remove() up to the key, then try the wrong kind of empty
    while (BHa.hExpected(s) === 'next') s = BHa.hApply(s, 'next');
    expect(BHa.hExpected(s)).toBe('markDel');
    expect(BHa.hCheck(s, 'markNil')).toMatch(/empty-after-removal/);
    s = BHa.hApply(s, 'markDel');
    // the find that passes the DEL slot: claiming "not found" there is nudged
    const del = s.cells.indexOf('DEL');
    while (BHa.curSlot(s) !== del) s = BHa.hApply(s, BHa.hExpected(s));
    expect(BHa.hCheck(s, 'notfound')).toMatch(/Keep going/);
  });
});
