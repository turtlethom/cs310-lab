// "Build it yourself" quicksort (Lomuto, pivot = last) and merge sort (mid = ⌊(lo+hi)/2⌋).
// Same conventions as sort.ts, so a perfect run produces exactly the same partitions / merges.
// The recursion is simulated with an explicit frame stack so the page can show the runtime stack.
import { mcq, type Mcq } from './quiz';

// ======================= quicksort =======================

export type QFrame = { lo: number; hi: number; p?: number; stage: 'part' | 'left' | 'right' | 'ret' };
export type QPhase = 'predict' | 'scan' | 'place' | 'done';

export type QState = {
  arr: number[];
  frames: QFrame[];
  done: number[];
  phase: QPhase;
  lo: number;
  hi: number;
  i: number;
  j: number;
  predict: boolean;
  once: boolean;
  parts: number;
  maxDepth: number;
  /** array after each partition (for checking against sort.ts) */
  after: number[][];
  log: string[];
};

export type QMove = { t: 'predict'; k: number } | { t: 'le' } | { t: 'gt' } | { t: 'place'; k: number };

export const qframe = (f: { lo: number; hi: number }) => `quickSort(${f.lo}, ${f.hi})`;

function qPush(s: QState, lo: number, hi: number): QState {
  const frames = [...s.frames, { lo, hi, stage: 'part' as const }];
  return { ...s, frames, maxDepth: Math.max(s.maxDepth, frames.length) };
}

/** run the automatic parts (base cases, returns, recursive calls) up to the next decision */
function qAdvance(s0: QState): QState {
  let s = s0;
  for (let guard = 0; guard < 1000; guard++) {
    const top = s.frames[s.frames.length - 1];
    if (!top) return { ...s, phase: 'done', log: [...s.log, `Sorted: [${s.arr.join(', ')}]. The stack got ${s.maxDepth} frames deep.`] };
    const rest = s.frames.slice(0, -1);
    if (top.stage === 'part') {
      if (top.lo >= top.hi) {
        const done = top.lo === top.hi ? [...s.done, top.lo] : s.done;
        const what = top.lo === top.hi ? `one element (${s.arr[top.lo]}), already in place` : 'empty range';
        s = { ...s, done, frames: rest, log: [...s.log, `${qframe(top)}: ${what} → base case, return.`] };
        continue;
      }
      return { ...s, phase: s.predict ? 'predict' : 'scan', lo: top.lo, hi: top.hi, i: top.lo - 1, j: top.lo };
    }
    if (top.stage === 'left') {
      s = qPush({ ...s, frames: [...rest, { ...top, stage: 'right' }] }, top.lo, top.p! - 1);
      continue;
    }
    if (top.stage === 'right') {
      s = qPush({ ...s, frames: [...rest, { ...top, stage: 'ret' }] }, top.p! + 1, top.hi);
      continue;
    }
    s = { ...s, frames: rest, log: [...s.log, `${qframe(top)}: both sides sorted → return (pop the frame).`] };
  }
  return s;
}

export function startQuick(arr: number[], opts: { predict: boolean; once: boolean }): QState {
  const s: QState = { arr: [...arr], frames: [], done: [], phase: 'scan', lo: 0, hi: arr.length - 1, i: -1, j: 0, predict: opts.predict, once: opts.once, parts: 0, maxDepth: 0, after: [], log: [] };
  return qAdvance(qPush(s, 0, arr.length - 1));
}

export const pivotOf = (s: QState) => s.arr[s.hi];

/** where the pivot will end up: right after everything ≤ it */
export function pivotSpot(s: QState) {
  let c = 0;
  for (let k = s.lo; k < s.hi; k++) if (s.arr[k] <= s.arr[s.hi]) c++;
  return s.lo + c;
}

export function qExpected(s: QState): QMove {
  if (s.phase === 'predict') return { t: 'predict', k: pivotSpot(s) };
  if (s.phase === 'scan') return s.arr[s.j] <= pivotOf(s) ? { t: 'le' } : { t: 'gt' };
  return { t: 'place', k: s.i + 1 };
}

export function qCheck(s: QState, m: QMove): string | null {
  const e = qExpected(s);
  const p = pivotOf(s);
  if (m.t === e.t && (m.t === 'le' || m.t === 'gt' || m.k === (e as { k: number }).k)) return null;
  if (s.phase === 'predict')
    return `The pivot ends up right after every value that is ≤ it. Count how many of A[${s.lo}..${s.hi - 1}] are ≤ ${p}; the pivot lands that many places after index ${s.lo}.`;
  if (s.phase === 'scan') {
    const v = s.arr[s.j];
    return m.t === 'le'
      ? `${v} > ${p}, so it belongs on the right side. Leave it where it is: the “> pivot” part just grows by one as j moves on.`
      : `${v} ≤ ${p}, so it has to join the “≤ pivot” part on the left: i moves up one, and A[i] swaps with A[j].`;
  }
  return `The pivot swaps with A[i + 1]: the first value of the “> pivot” part. Right now i = ${s.i}.`;
}

export function qApply(s: QState, m: QMove): QState {
  const p = pivotOf(s);
  if (s.phase === 'predict') return { ...s, phase: 'scan', log: [...s.log, `partition(${s.lo}, ${s.hi}): pivot = A[${s.hi}] = ${p}. Predicted landing spot: index ${(m as { k: number }).k}.`] };
  if (s.phase === 'scan') {
    const arr = [...s.arr];
    let i = s.i;
    let msg: string;
    if (m.t === 'le') {
      i++;
      [arr[i], arr[s.j]] = [arr[s.j], arr[i]];
      msg = `j = ${s.j}: ${s.arr[s.j]} ≤ ${p} → i = ${i}${i === s.j ? ' (swaps with itself)' : `, swap A[${i}] ↔ A[${s.j}]`}.`;
    } else msg = `j = ${s.j}: ${s.arr[s.j]} > ${p} → leave it.`;
    const j = s.j + 1;
    return { ...s, arr, i, j, phase: j === s.hi ? 'place' : 'scan', log: [...s.log, msg] };
  }
  // place the pivot
  const arr = [...s.arr];
  const at = s.i + 1;
  [arr[at], arr[s.hi]] = [arr[s.hi], arr[at]];
  const top = s.frames[s.frames.length - 1];
  const frames = [...s.frames.slice(0, -1), { ...top, p: at, stage: 'left' as const }];
  const left = arr.slice(s.lo, at);
  const right = arr.slice(at + 1, s.hi + 1);
  const sides = `${left.length ? `[${left.join(', ')}] ≤ ` : '(nothing smaller) '}${p}${right.length ? ` < [${right.join(', ')}]` : ' (nothing bigger)'}`;
  const msg = `Swap the pivot into A[${at}] → ${sides}. ${p} is in its final place.`;
  const next: QState = { ...s, arr, frames, done: [...s.done, at], parts: s.parts + 1, after: [...s.after, [...arr]], log: [...s.log, msg] };
  if (s.once) return { ...next, phase: 'done' };
  return qAdvance(next);
}

export function qSolve(s: QState): QState {
  let x = s;
  for (let g = 0; x.phase !== 'done' && g < 2000; g++) x = qApply(x, qExpected(x));
  return x;
}

export function quickFollowups(s: QState, n: number): Mcq[] {
  const lg = Math.ceil(Math.log2(n));
  const out: Mcq[] = [];
  if (s.once) {
    const p = s.arr[s.done[0]];
    out.push(
      mcq(
        'After one partition, which value(s) are guaranteed to be in their final sorted position?',
        `Only the pivot (${p})`,
        [`The pivot and everything to its left`, `The first and last elements`, `None of them until the whole sort finishes`, `Every value ≤ ${p}`],
        `Partition only promises: everything left of the pivot is ≤ it and everything right is > it. The two sides are still unsorted inside, but the pivot itself never moves again.`,
      ),
    );
  } else {
    out.push(
      mcq(
        'What was the maximum depth of the runtime stack during your sort?',
        String(s.maxDepth),
        [String(s.maxDepth + 1), String(Math.max(1, s.maxDepth - 1)), String(n), String(lg)].filter((x) => x !== String(s.maxDepth)),
        `Look at the stack panel: the deepest moment had ${s.maxDepth} quickSort frames. Good splits give about log₂ N + 1; lopsided splits make it deeper.`,
      ),
    );
  }
  out.push(
    mcq(
      'Quicksort with pivot = last element runs on an array that is already sorted (N values). How deep does the runtime stack get?',
      'About N frames: O(N)',
      ['About log₂ N frames: O(log N)', 'Exactly 2 frames', 'About N² frames'],
      'The pivot is always the largest value, so every partition puts all N − 1 others on the left and nothing on the right. Each call only removes one value: N levels of recursion, and N + (N−1) + … = O(N²) comparisons.',
    ),
  );
  return out;
}

// ======================= merge sort =======================

export type MFrame = { lo: number; hi: number; mid?: number; stage: 'split' | 'left' | 'right' | 'merge' | 'ret' };
export type MNode = { lo: number; hi: number; depth: number; vals: number[]; done: boolean };
export type MPhase = 'split' | 'merge' | 'done';

export type MState = {
  arr: number[];
  frames: MFrame[];
  nodes: MNode[];
  phase: MPhase;
  L: number[];
  R: number[];
  li: number;
  ri: number;
  out: number[];
  merges: number;
  maxDepth: number;
  /** array after each merge (for checking against sort.ts) */
  after: number[][];
  log: string[];
};

export type MMove = { t: 'split'; g: number } | { t: 'take'; side: 'L' | 'R' };

export const mframe = (f: { lo: number; hi: number }) => `mergeSort(${f.lo}, ${f.hi})`;

function mPush(s: MState, lo: number, hi: number): MState {
  const frames = [...s.frames, { lo, hi, stage: 'split' as const }];
  const nodes = [...s.nodes, { lo, hi, depth: frames.length - 1, vals: s.arr.slice(lo, hi + 1), done: false }];
  return { ...s, frames, nodes, maxDepth: Math.max(s.maxDepth, frames.length) };
}

const markDone = (nodes: MNode[], lo: number, hi: number, vals: number[]) => nodes.map((n) => (n.lo === lo && n.hi === hi ? { ...n, vals, done: true } : n));

function mAdvance(s0: MState): MState {
  let s = s0;
  for (let guard = 0; guard < 1000; guard++) {
    const top = s.frames[s.frames.length - 1];
    if (!top) return { ...s, phase: 'done', log: [...s.log, `Sorted: [${s.arr.join(', ')}]. ${s.merges} merges; the stack got ${s.maxDepth} frames deep.`] };
    const rest = s.frames.slice(0, -1);
    if (top.stage === 'split') {
      if (top.lo >= top.hi) {
        s = { ...s, frames: rest, nodes: markDone(s.nodes, top.lo, top.hi, s.arr.slice(top.lo, top.hi + 1)), log: [...s.log, `${mframe(top)}: one element (${s.arr[top.lo]}) is already sorted → base case, return.`] };
        continue;
      }
      return { ...s, phase: 'split' };
    }
    if (top.stage === 'left') {
      s = mPush({ ...s, frames: [...rest, { ...top, stage: 'right' }] }, top.lo, top.mid!);
      continue;
    }
    if (top.stage === 'right') {
      s = mPush({ ...s, frames: [...rest, { ...top, stage: 'merge' }] }, top.mid! + 1, top.hi);
      continue;
    }
    if (top.stage === 'merge') {
      return { ...s, phase: 'merge', L: s.arr.slice(top.lo, top.mid! + 1), R: s.arr.slice(top.mid! + 1, top.hi + 1), li: 0, ri: 0, out: [] };
    }
    s = { ...s, frames: rest };
  }
  return s;
}

export function startMerge(arr: number[]): MState {
  const s: MState = { arr: [...arr], frames: [], nodes: [], phase: 'split', L: [], R: [], li: 0, ri: 0, out: [], merges: 0, maxDepth: 0, after: [], log: [] };
  return mAdvance(mPush(s, 0, arr.length - 1));
}

export const mTop = (s: MState) => s.frames[s.frames.length - 1];

export function mExpected(s: MState): MMove {
  if (s.phase === 'split') {
    const t = mTop(s);
    return { t: 'split', g: Math.floor((t.lo + t.hi) / 2) + 1 };
  }
  return { t: 'take', side: s.L[s.li] <= s.R[s.ri] ? 'L' : 'R' };
}

export function mCheck(s: MState, m: MMove): string | null {
  const e = mExpected(s);
  if (m.t === 'split' && e.t === 'split') {
    if (m.g === e.g) return null;
    const t = mTop(s);
    return `mid = ⌊(lo + hi)/2⌋ = ⌊(${t.lo} + ${t.hi})/2⌋. The left half is lo..mid and the right half starts at mid + 1, so with an odd size the left half gets the extra element.`;
  }
  if (m.t === 'take' && e.t === 'take') {
    if (m.side === e.side) return null;
    const a = s.L[s.li];
    const b = s.R[s.ri];
    if (a === b) return `Both fronts are ${a}. On a tie, take from the LEFT half first. That keeps equal values in their original order, which is what makes merge sort stable.`;
    return `Compare the two fronts: ${a} (left) and ${b} (right). Merge always takes the smaller one next.`;
  }
  return 'Not that.';
}

export function mApply(s: MState, m: MMove): MState {
  const t = mTop(s);
  if (m.t === 'split') {
    const mid = m.g - 1;
    const frames = [...s.frames.slice(0, -1), { ...t, mid, stage: 'left' as const }];
    const msg = `${mframe(t)}: mid = ⌊(${t.lo} + ${t.hi})/2⌋ = ${mid} → left ${t.lo}..${mid}, right ${mid + 1}..${t.hi}. Call the left half first.`;
    return mAdvance({ ...s, frames, log: [...s.log, msg] });
  }
  const fromL = m.side === 'L';
  const v = fromL ? s.L[s.li] : s.R[s.ri];
  let li = s.li + (fromL ? 1 : 0);
  let ri = s.ri + (fromL ? 0 : 1);
  let out = [...s.out, v];
  const log = [...s.log, `Take ${v} from the ${fromL ? 'left' : 'right'} half.`];
  if (li === s.L.length || ri === s.R.length) {
    const restL = s.L.slice(li);
    const restR = s.R.slice(ri);
    const leftover = [...restL, ...restR];
    if (leftover.length) log.push(`The ${li === s.L.length ? 'left' : 'right'} half is used up → copy the rest [${leftover.join(', ')}].`);
    out = [...out, ...leftover];
    li = s.L.length;
    ri = s.R.length;
  }
  if (out.length < t.hi - t.lo + 1) return { ...s, li, ri, out, log };
  const arr = [...s.arr];
  out.forEach((x, k) => (arr[t.lo + k] = x));
  const frames = [...s.frames.slice(0, -1), { ...t, stage: 'ret' as const }];
  log.push(`${mframe(t)}: merged → [${out.join(', ')}], copied back into ${t.lo}..${t.hi}. Return (pop the frame).`);
  return mAdvance({ ...s, arr, frames, li, ri, out, nodes: markDone(s.nodes, t.lo, t.hi, out), merges: s.merges + 1, after: [...s.after, [...arr]], log });
}

export function mSolve(s: MState): MState {
  let x = s;
  for (let g = 0; x.phase !== 'done' && g < 2000; g++) x = mApply(x, mExpected(x));
  return x;
}

export function mergeFollowups(s: MState, n: number): Mcq[] {
  const lg = Math.ceil(Math.log2(n));
  return [
    mcq(
      'What was the maximum depth of the runtime stack?',
      String(s.maxDepth),
      [String(n), String(lg), String(Math.ceil(n / 2)), String(s.maxDepth + 1)].filter((x) => x !== String(s.maxDepth)),
      `Merge sort always halves, so the depth is ⌈log₂ N⌉ + 1 = ${lg} + 1 = ${lg + 1} frames for N = ${n}, no matter what the values are.`,
    ),
    mcq(
      `How many merge operations did sorting ${n} values take?`,
      String(n - 1),
      [String(n), String(lg), String(n * lg), String(Math.floor(n / 2))],
      `Every merge glues two pieces into one. You start with ${n} one-element pieces and end with 1, so there are ${n} − 1 merges.`,
    ),
    mcq(
      'Why is merge sort NOT an in-place sort?',
      'merge() copies the two halves into a temporary array: O(N) extra space',
      ['The recursion uses O(N) stack frames', 'It has to copy the whole input before it starts', 'It sorts by counting the values instead of comparing them'],
      'The recursion is only O(log N) deep. The real cost is merge(): it needs a temporary array as big as the piece it merges, up to N.',
    ),
  ];
}
