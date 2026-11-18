// "Build it yourself" heap exercises as a small state machine.
// The page asks for one move at a time; check() says whether a move is right (and why not),
// expected() is the right move (used for hints / "show me"), apply() performs a move.
// Conventions match heap.ts: root at index 0, children 2i+1 and 2i+2.
import { above, ancestors, buildHeap, left, parent, right, type Kind } from '../heap';
import { distinct, pick, randInt, shuffle } from '../util';
import { mcq, type Mcq } from './quiz';

export type HeapTaskType = 'place' | 'insert' | 'extract' | 'change' | 'build';

export type HeapTask = {
  type: HeapTaskType;
  kind: Kind;
  /** starting array */
  start: number[];
  /** insert: value; change: new value */
  value?: number;
  /** change: index whose key changes */
  index?: number;
  /** place: order in which the array cells are asked for */
  order?: number[];
};

export type Phase = 'place' | 'valid' | 'violation' | 'slot' | 'last' | 'dir' | 'pick' | 'up' | 'down' | 'done';

export type HeapState = {
  task: HeapTask;
  arr: number[];
  phase: Phase;
  /** index of the element that is moving (up/down) */
  cur: number;
  /** build: next index to percolate down; place: position in task.order */
  next: number;
  /** place: indices filled in so far */
  placed: number[];
  removed?: number;
  swaps: number;
  log: string[];
};

export type HeapMove = { t: 'slot'; i: number } | { t: 'stay' } | { t: 'yes' } | { t: 'no' } | { t: 'up' } | { t: 'down' };

const bigger = (k: Kind) => (k === 'max' ? 'larger' : 'smaller');
const gt = (k: Kind) => (k === 'max' ? '>' : '<');

export function isValid(arr: number[], kind: Kind) {
  for (let i = 1; i < arr.length; i++) if (above(kind, arr[i], arr[parent(i)])) return false;
  return true;
}

/** child indices that are out of order with their parent */
export function violations(arr: number[], kind: Kind) {
  const out: number[] = [];
  for (let i = 1; i < arr.length; i++) if (above(kind, arr[i], arr[parent(i)])) out.push(i);
  return out;
}

export function describeIndex(i: number) {
  if (i === 0) return 'index 0 is the root';
  const p = parent(i);
  return `index ${i} is the ${i === left(p) ? 'left' : 'right'} child of index ${p} (${i === left(p) ? `2·${p}+1` : `2·${p}+2`} = ${i})`;
}

// ---------------- task makers ----------------

export function makeTask(type: HeapTaskType, kind: Kind = pick(['max', 'min'] as Kind[])): HeapTask {
  const heap = (n: number) => buildHeap(distinct(n, 1, 99), kind).result;
  switch (type) {
    case 'place': {
      const n = randInt(7, 10);
      let arr = heap(n);
      // half the time, break the heap by swapping a child with its parent
      if (Math.random() < 0.5) {
        const i = randInt(1, n - 1);
        arr = [...arr];
        [arr[i], arr[parent(i)]] = [arr[parent(i)], arr[i]];
      }
      return { type, kind, start: arr, order: shuffle(arr.map((_, i) => i)) };
    }
    case 'insert': {
      const start = heap(randInt(6, 10));
      let v: number;
      do v = kind === 'max' ? randInt(40, 99) : randInt(1, 60);
      while (start.includes(v));
      return { type, kind, start, value: v };
    }
    case 'extract':
      return { type, kind, start: heap(randInt(7, 11)) };
    case 'change': {
      // usually a key that must sink (decrease-key on a max heap, as in Exam 3 Q11–13), sometimes one that rises
      for (;;) {
        const start = heap(randInt(7, 11));
        const down = Math.random() < 0.7;
        const i = down ? randInt(0, Math.floor(start.length / 2) - 1) : randInt(1, start.length - 1);
        const smaller = down === (kind === 'max');
        const pool = Array.from({ length: 99 }, (_, j) => j + 1).filter((v) => !start.includes(v) && (smaller ? v < start[i] : v > start[i]));
        if (pool.length) return { type, kind, start, index: i, value: pick(pool) };
      }
    }
    case 'build':
      return { type, kind, start: distinct(randInt(7, 9), 1, 99) };
  }
}

export function prompt(t: HeapTask): string {
  const H = `Binary ${t.kind === 'max' ? 'Max' : 'Min'} Heap`;
  const a = `[${t.start.join(', ')}]`;
  switch (t.type) {
    case 'place':
      return `This array represents a ${H}: A = ${a}. How does the tree look? Put each value where it belongs in the tree, then decide whether it really is a valid ${t.kind} heap.`;
    case 'insert':
      return `How would the ${H} below look after insert(${t.value})? Do every step yourself.`;
    case 'extract':
      return `How does the ${H} below look after one call to extract-${t.kind}() (remove the root)? Do every step yourself.`;
    case 'change':
      return `In the ${H} below, the key at index ${t.index} (${t.start[t.index!]}) changes to ${t.value}${t.kind === 'max' && t.value! < t.start[t.index!] ? ' — a decrease-key, like Exam 3 Q11–13' : ''}. Restore the heap.`;
    case 'build':
      return `Run Floyd’s build-heap (heapify) on A = ${a} to make a ${H}. Pick each node to percolate down, in the right order, then do its swaps.`;
  }
}

export function start(task: HeapTask): HeapState {
  const s: HeapState = { task, arr: [...task.start], phase: 'done', cur: -1, next: 0, placed: [], swaps: 0, log: [] };
  switch (task.type) {
    case 'place':
      return { ...s, phase: 'place' };
    case 'insert':
      return { ...s, phase: 'slot' };
    case 'extract':
      return { ...s, phase: 'last', removed: task.start[0] };
    case 'change':
      return { ...s, arr: task.start.map((v, i) => (i === task.index ? task.value! : v)), phase: 'dir', cur: task.index! };
    case 'build':
      return { ...s, phase: 'pick', next: Math.floor(task.start.length / 2) - 1 };
  }
}

// ---------------- what the right move is ----------------

/** best child for percolate-down, or -1 when there is no child */
function bestChild(arr: number[], i: number, kind: Kind) {
  const l = left(i);
  const r = right(i);
  if (l >= arr.length) return -1;
  return r < arr.length && above(kind, arr[r], arr[l]) ? r : l;
}

export function expected(s: HeapState): HeapMove {
  const { arr, task } = s;
  const k = task.kind;
  switch (s.phase) {
    case 'place':
      return { t: 'slot', i: task.order![s.next] };
    case 'valid':
      return isValid(arr, k) ? { t: 'yes' } : { t: 'no' };
    case 'violation':
      return { t: 'slot', i: violations(arr, k)[0] };
    case 'slot':
      return { t: 'slot', i: arr.length };
    case 'last':
      return { t: 'slot', i: arr.length - 1 };
    case 'dir':
      return above(k, task.value!, task.start[task.index!]) ? { t: 'up' } : { t: 'down' };
    case 'pick':
      return { t: 'slot', i: s.next };
    case 'up': {
      const p = parent(s.cur);
      return s.cur > 0 && above(k, arr[s.cur], arr[p]) ? { t: 'slot', i: p } : { t: 'stay' };
    }
    case 'down': {
      const c = bestChild(arr, s.cur, k);
      return c >= 0 && above(k, arr[c], arr[s.cur]) ? { t: 'slot', i: c } : { t: 'stay' };
    }
    case 'done':
      return { t: 'stay' };
  }
}

const same = (a: HeapMove, b: HeapMove) => a.t === b.t && (a.t !== 'slot' || (b.t === 'slot' && a.i === b.i));

/** null when the move is right, otherwise a nudge that explains the rule (not the answer). */
export function check(s: HeapState, m: HeapMove): string | null {
  const e = expected(s);
  const { arr, task } = s;
  const k = task.kind;
  if (s.phase === 'violation' && m.t === 'slot') {
    // accept either end of any out-of-order edge
    const bad = violations(arr, k);
    if (bad.includes(m.i) || bad.some((c) => parent(c) === m.i)) return null;
    return `${arr[m.i]} is in order with its parent and its children. Look for a child that is ${bigger(k)} than its parent.`;
  }
  if (same(e, m)) return null;
  switch (s.phase) {
    case 'place': {
      const want = e.t === 'slot' ? e.i : 0;
      return `That slot is index ${m.t === 'slot' ? m.i : '?'}, but this value is A[${want}]. Count the slots level by level, left to right, starting at 0 for the root (children of i are 2i+1 and 2i+2).`;
    }
    case 'valid':
      return m.t === 'yes'
        ? `Check every parent–child pair: in a ${k} heap each parent must be ${k === 'max' ? '≥' : '≤'} both of its children. At least one pair is out of order.`
        : `Look again: every parent is ${k === 'max' ? '≥' : '≤'} its children, all the way down. Siblings don’t need any order between them.`;
    case 'slot':
      return `A heap must stay a complete tree, so a new value can only go into the next free slot: the leftmost open spot on the bottom level, which is A[size] = A[${arr.length}].`;
    case 'last':
      return `The tree has to stay complete, so the only node that can leave its spot is the last one: the rightmost node on the bottom level, A[size − 1] = A[${arr.length - 1}].`;
    case 'dir':
      return m.t === 'up'
        ? `${task.value} is ${task.value! > task.start[task.index!] ? 'bigger' : 'smaller'} than before. In a ${k} heap that can only break the order with its children (they might now belong above it), so it has to go down.`
        : `${task.value} is ${task.value! > task.start[task.index!] ? 'bigger' : 'smaller'} than before. In a ${k} heap it might now belong above its parent, so it has to go up. Its children are still fine.`;
    case 'pick': {
      const n = arr.length;
      if (m.t === 'slot' && m.i >= Math.floor(n / 2)) return `Index ${m.i} is a leaf (no children), and a single node is already a heap. Build-heap starts at the last node that has a child, ⌊n/2⌋ − 1, and works backward to 0.`;
      return `Build-heap goes backward through the non-leaves: from ⌊n/2⌋ − 1 = ${Math.floor(n / 2) - 1} down to 0. That way both subtrees below a node are already heaps when you get to it.`;
    }
    case 'up': {
      const p = parent(s.cur);
      if (m.t === 'stay') return `${arr[s.cur]} ${gt(k)} its parent ${arr[p]}. That breaks the ${k}-heap order, so they swap.`;
      if (m.t === 'slot' && m.i === p) return `${arr[s.cur]} is not ${bigger(k)} than its parent ${arr[p]}, so the order is fine. It stays here.`;
      return `Percolate-up only ever swaps with the parent, at index ⌊(i − 1)/2⌋. ${s.cur === 0 ? 'It is already the root.' : ''}`;
    }
    case 'down': {
      const c = bestChild(arr, s.cur, k);
      const l = left(s.cur);
      const r = right(s.cur);
      if (m.t === 'stay') return `${arr[s.cur]} has a child that is ${bigger(k)} than it (${arr[c]}), so the order is broken. Swap with a child.`;
      if (m.t === 'slot' && (m.i === l || m.i === r)) {
        if (c >= 0 && above(k, arr[c], arr[s.cur]) && m.i !== c)
          return `Swap with the ${bigger(k)} child (${arr[c]}), not ${arr[m.i]}. If ${arr[m.i]} moved up it would sit above ${arr[c]}, which breaks the order again.`;
        return `${arr[s.cur]} is already ${k === 'max' ? '≥' : '≤'} its children. It stays here.`;
      }
      return `Percolate-down only swaps with a child: 2i+1 or 2i+2.`;
    }
    default:
      return 'Not that one.';
  }
}

// ---------------- performing a move ----------------

function swap(arr: number[], a: number, b: number) {
  const out = [...arr];
  [out[a], out[b]] = [out[b], out[a]];
  return out;
}

/** finish a percolation: what happens next */
function settle(s: HeapState, msg: string): HeapState {
  const log = [...s.log, msg];
  if (s.task.type === 'build') {
    const next = s.next - 1;
    if (next < 0) return { ...s, log: [...log, `All non-leaves done → a valid ${s.task.kind} heap after ${s.swaps} swaps.`], phase: 'done', cur: -1 };
    return { ...s, log, phase: 'pick', next, cur: -1 };
  }
  return { ...s, log, phase: 'done', cur: -1 };
}

/** if the moving element has nowhere to go, stop automatically */
function autoStop(s: HeapState): HeapState {
  if (s.phase === 'up' && s.cur === 0) return settle(s, `${s.arr[0]} reached the root. Done.`);
  if (s.phase === 'down' && left(s.cur) >= s.arr.length) return settle(s, `${s.arr[s.cur]} is at a leaf (index ${s.cur}, no children). Done.`);
  return s;
}

export function apply(s: HeapState, m: HeapMove): HeapState {
  const { arr, task } = s;
  const k = task.kind;
  switch (s.phase) {
    case 'place': {
      const i = (m as { i: number }).i;
      const placed = [...s.placed, i];
      const log = [...s.log, `A[${i}] = ${arr[i]} → ${describeIndex(i)}.`];
      if (placed.length === arr.length) return { ...s, placed, log, phase: 'valid' };
      return { ...s, placed, log, next: s.next + 1 };
    }
    case 'valid':
      if (m.t === 'yes') return { ...s, log: [...s.log, `Valid ${k} heap: every parent is ${k === 'max' ? '≥' : '≤'} its children.`], phase: 'done' };
      return { ...s, log: [...s.log, 'Not a valid heap. Which node is out of place?'], phase: 'violation' };
    case 'violation': {
      const i = (m as { i: number }).i;
      const c = violations(arr, k).find((x) => x === i || parent(x) === i)!;
      return { ...s, log: [...s.log, `${arr[c]} (index ${c}) ${gt(k)} its parent ${arr[parent(c)]} (index ${parent(c)}): out of order.`], phase: 'done' };
    }
    case 'slot': {
      const n = arr.length;
      const next = { ...s, arr: [...arr, task.value!], cur: n, phase: 'up' as Phase, log: [...s.log, `${task.value} goes into the next free slot, A[${n}] (${describeIndex(n)}).`] };
      return autoStop(next);
    }
    case 'last': {
      const last = arr[arr.length - 1];
      const rest = arr.slice(0, -1);
      if (!rest.length) return { ...s, arr: [], phase: 'done', log: [...s.log, 'The heap is empty now.'] };
      rest[0] = last;
      return autoStop({ ...s, arr: rest, cur: 0, phase: 'down', log: [...s.log, `Remove the root ${s.removed}. Move the last element ${last} into the root; the heap shrinks to ${rest.length}.`] });
    }
    case 'dir':
      return autoStop({ ...s, phase: m.t === 'up' ? 'up' : 'down', log: [...s.log, `A[${s.cur}] = ${task.value}: percolate ${m.t}.`] });
    case 'pick':
      return autoStop({ ...s, cur: s.next, phase: 'down', log: [...s.log, `Percolate down index ${s.next} (${arr[s.next]}).`] });
    case 'up':
    case 'down': {
      if (m.t === 'stay') {
        const why = s.phase === 'up' ? `${arr[s.cur]} is in order with its parent ${arr[parent(s.cur)]}` : `${arr[s.cur]} is in order with its children`;
        return settle(s, `${why}. It stays at index ${s.cur}.`);
      }
      const j = (m as { i: number }).i;
      const moved = swap(arr, s.cur, j);
      const msg = `Swap ${arr[s.cur]} with ${arr[j]}: ${arr[s.cur]} moves ${s.phase} to index ${j}.`;
      return autoStop({ ...s, arr: moved, cur: j, swaps: s.swaps + 1, log: [...s.log, msg] });
    }
    case 'done':
      return s;
  }
}

/** the right moves from here to the end (for tests and "show me the rest") */
export function solve(s: HeapState): HeapState {
  let x = s;
  for (let guard = 0; x.phase !== 'done' && guard < 500; guard++) x = apply(x, expected(x));
  return x;
}

// ---------------- Q15-style "where could this value be?" ----------------

export type WhereTask = {
  kind: Kind;
  /** how many slots are drawn */
  slots: number;
  prompt: string;
  /** indices that are possible */
  answer: number[];
  /** index given in the prompt (if any) and the value stored there */
  given?: number;
  value?: number;
  explain: string[];
  /** indices to draw as "forced" in the explanation */
  forced: number[];
};

export const descendants = (i: number, n: number) => {
  const out: number[] = [];
  const go = (j: number) => {
    for (const c of [left(j), right(j)])
      if (c < n) {
        out.push(c);
        go(c);
      }
  };
  go(i);
  return out;
};

export const depthOf = (i: number) => Math.floor(Math.log2(i + 1));

export function makeWhere(variant = pick(['far', 'near', 'kth', 'extreme'] as const), kind: Kind = pick(['max', 'min'] as Kind[])): WhereTask {
  const H = `Binary ${kind === 'max' ? 'Max' : 'Min'} Heap`;
  const all = (n: number) => Array.from({ length: n }, (_, i) => i);
  if (variant === 'far' || variant === 'near') {
    const slots = 15;
    const i = randInt(1, 6);
    const x = randInt(30, 70);
    // far side: a value the ancestors must beat (min heap: bigger than x). near side: the other way.
    const biggerY = (variant === 'far') === (kind === 'min');
    const y = biggerY ? x + randInt(5, 25) : x - randInt(5, 25);
    const anc = ancestors(i);
    const desc = descendants(i, slots);
    const ruledOut = variant === 'far' ? anc : desc;
    const answer = all(slots).filter((j) => j !== i && !ruledOut.includes(j));
    const word = kind === 'min' ? 'smaller' : 'larger';
    const explain =
      variant === 'far'
        ? [
            `Ancestors of index ${i}: ${anc.join(', ')} (parent = ⌊(i − 1)/2⌋, repeated up to the root).`,
            `In a ${kind} heap every ancestor is ${word} than its descendants, so A[${anc.join('], A[')}] all hold values ${kind === 'min' ? '<' : '>'} ${x}.`,
            `${y} is ${kind === 'min' ? 'bigger' : 'smaller'} than ${x}, so it can’t be an ancestor of index ${i}.`,
            `Every other slot (siblings, cousins, the other subtree, and ${i}’s own descendants) has no ordering against A[${i}], so ${y} could be there.`,
          ]
        : [
            `Descendants of index ${i} (shown part of the tree): ${desc.length ? desc.join(', ') : 'none'} (children 2i+1 and 2i+2, repeated).`,
            `In a ${kind} heap every descendant of A[${i}] is ${kind === 'min' ? 'bigger' : 'smaller'} than ${x}.`,
            `${y} is ${kind === 'min' ? 'smaller' : 'bigger'} than ${x}, so it can’t be below index ${i}.`,
            `It can be an ancestor of ${i} (they must be ${word} than ${x}, and ${y} is), and anywhere in other subtrees.`,
          ];
    return {
      kind,
      slots,
      given: i,
      value: x,
      prompt: `Suppose a ${H} that resides in array A contains 100 different values, with A[${i}]=${x}. Where might the value ${y} be stored? Select all possible locations among A[0]–A[14], one or more.`,
      answer,
      explain,
      forced: ruledOut,
    };
  }
  if (variant === 'kth') {
    const slots = 15;
    const kk = randInt(2, 4);
    const nth = ['', '', '2nd', '3rd', '4th'][kk];
    const what = kind === 'max' ? 'largest' : 'smallest';
    const answer = all(slots).filter((j) => depthOf(j) >= 1 && depthOf(j) <= kk - 1);
    return {
      kind,
      slots,
      prompt: `A ${H} in array A contains 100 different values. Where might the ${nth} ${what} value be stored? Select all possible locations among A[0]–A[14].`,
      answer,
      explain: [
        `The only values allowed above a node are values that are ${kind === 'max' ? 'larger' : 'smaller'} than it.`,
        `The ${nth} ${what} value has exactly ${kk - 1} value${kk > 2 ? 's' : ''} ${kind === 'max' ? 'larger' : 'smaller'} than it, so it can have at most ${kk - 1} ancestor${kk > 2 ? 's' : ''}: depth ≤ ${kk - 1}.`,
        'It can’t be the root (depth 0): the root holds the very ' + what + ' value.',
        `So any slot at depth 1${kk > 2 ? `–${kk - 1}` : ''} is possible: ${answer.join(', ')}.`,
      ],
      forced: [0],
    };
  }
  // extreme: the largest value of a min heap (or smallest of a max heap) must be a leaf
  const slots = randInt(9, 15);
  const leaves = all(slots).filter((j) => left(j) >= slots);
  const what = kind === 'min' ? 'largest' : 'smallest';
  return {
    kind,
    slots,
    prompt: `A ${H} holds exactly ${slots} different values in A[0..${slots - 1}]. Where might the ${what} value be stored? Select all possible locations.`,
    answer: leaves,
    explain: [
      `Every internal node needs a child that is ${kind === 'min' ? 'bigger' : 'smaller'} than it. The ${what} value has nothing ${kind === 'min' ? 'bigger' : 'smaller'}, so it can’t have children.`,
      `So it must be a leaf. With n = ${slots}, the leaves are indices ⌊n/2⌋ = ${Math.floor(slots / 2)} through n − 1 = ${slots - 1}.`,
      'Any leaf works: leaves in different subtrees have no order between them.',
    ],
    forced: all(slots).filter((j) => left(j) < slots),
  };
}

// ---------------- quick checks after a finished build ----------------

export function heapFollowups(s: HeapState): Mcq[] {
  const t = s.task;
  const n = s.arr.length;
  const h = n ? Math.floor(Math.log2(n)) : 0;
  const k = t.kind;
  switch (t.type) {
    case 'place': {
      const i = randInt(3, n - 1);
      const j = randInt(0, Math.floor(n / 2) - 1);
      return [
        mcq(`With the root at index 0, which index is the parent of A[${i}]?`, String(parent(i)), [String(Math.floor(i / 2)), String(i - 1), String(2 * i + 1), String(Math.floor(i / 2) + 1)], `parent(i) = ⌊(i − 1)/2⌋ = ⌊${i - 1}/2⌋ = ${parent(i)}. (⌊i/2⌋ is the formula when the root is at index 1.)`),
        mcq(`Which indices are the children of A[${j}]?`, `${2 * j + 1} and ${2 * j + 2}`, [`${2 * j} and ${2 * j + 1}`, `${j + 1} and ${j + 2}`, `${2 * j - 1} and ${2 * j}`], `children(i) = 2i + 1 and 2i + 2 = ${2 * j + 1} and ${2 * j + 2}.`),
      ];
    }
    case 'insert': {
      const at = s.arr.indexOf(t.value!);
      return [
        mcq(`Which index holds ${t.value} after the insert?`, String(at), [String(n - 1), String(parent(n - 1)), '0', String(at + 1)], `It started at A[${n - 1}] and moved up ${s.swaps} time${s.swaps === 1 ? '' : 's'}, ending at A[${at}].`),
        mcq(`What is the most swaps insert() could ever need on a heap with ${n} values?`, `${h} (the height, ⌊log₂ N⌋)`, [`${n - 1} (N − 1)`, `${Math.ceil(n / 2)} (N/2)`, '1'], 'Percolate-up moves one level per swap, so at most the height of the tree: O(log N).'),
      ];
    }
    case 'extract': {
      const old = t.start;
      return [
        mcq('Which value is at the root now?', String(s.arr[0]), [String(s.removed), String(old[old.length - 1]), String(old[1] === s.arr[0] ? old[2] : old[1])], `The last element moved to the root and sank; the ${k === 'max' ? 'larger' : 'smaller'} of the old root’s children rose to the top.`),
        mcq(`Worst-case O() of extract-${k}() on a heap of N values?`, 'O(log N)', ['O(1)', 'O(N)', 'O(N log N)'], 'Percolate-down does at most one swap per level: O(height) = O(log N).'),
      ];
    }
    case 'change':
      return [
        mcq(`Where did the changed key (${t.value}) end up?`, `index ${s.arr.indexOf(t.value!)}`, [`index ${t.index}`, 'index 0', `index ${n - 1}`, `index ${left(t.index!)}`], `It moved ${s.swaps} level${s.swaps === 1 ? '' : 's'} from index ${t.index}.`),
        mcq(`Worst-case O() of decrease-key on a max heap (Exam 3 Q12)?`, 'O(log N)', ['O(1)', 'O(N)', 'O(N log N)'], 'A decreased key can sink from the root to a leaf: one swap per level, O(log N). (Its *average* over a random index is O(1), because most nodes are near the bottom: Q13.)'),
      ];
    case 'build':
      return [
        mcq('How many swaps did your build-heap make?', String(s.swaps), [String(s.swaps + 1), String(Math.max(0, s.swaps - 1)), String(n), String(Math.floor(n / 2))], `Count the swap lines in the step log: ${s.swaps}.`),
        mcq('What is the O() of Floyd’s bottom-up build-heap?', 'O(N)', ['O(log N)', 'O(N log N)', 'O(N²)'], 'Half the nodes are leaves (no work), a quarter sink at most 1 level, an eighth at most 2… the total is less than N swaps. Inserting one at a time would be O(N log N).'),
      ];
  }
}
