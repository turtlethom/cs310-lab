// Binary heap operations on arrays, root at index 0 (as in the Exam 3 sample).
// Every operation also returns a step list for the animated page.

export type Kind = 'max' | 'min';

export const parent = (i: number) => Math.floor((i - 1) / 2);
export const left = (i: number) => 2 * i + 1;
export const right = (i: number) => 2 * i + 2;

/** true when a should sit above b */
export const above = (kind: Kind, a: number, b: number) => (kind === 'max' ? a > b : a < b);

export type HeapStep = {
  arr: number[];
  /** heap occupies arr[0..size-1]; the rest is the sorted tail (heapsort) */
  size: number;
  /** indices being compared (attention) */
  cmp?: number[];
  /** indices just swapped */
  swap?: number[];
  /** index that is "settled"/final */
  done?: number[];
  msg: string;
  /** pseudo-code line to highlight */
  line?: number;
};

export type Run = { steps: HeapStep[]; result: number[]; swaps: number };

export function isHeap(arr: number[], kind: Kind, size = arr.length) {
  for (let i = 1; i < size; i++) if (above(kind, arr[i], arr[parent(i)])) return false;
  return true;
}

const name = (kind: Kind) => (kind === 'max' ? 'larger' : 'smaller');

/** percolate (sift) up from i. */
export function percUp(arr: number[], i: number, kind: Kind, size: number, steps: HeapStep[]): number {
  let swaps = 0;
  while (i > 0) {
    const p = parent(i);
    if (above(kind, arr[i], arr[p])) {
      steps.push({ arr: [...arr], size, cmp: [i, p], msg: `Compare ${arr[i]} (index ${i}) with its parent ${arr[p]} (index ${p}): ${arr[i]} ${kind === 'max' ? '>' : '<'} ${arr[p]}, so they are out of order.`, line: 6 });
      [arr[i], arr[p]] = [arr[p], arr[i]];
      swaps++;
      steps.push({ arr: [...arr], size, swap: [i, p], msg: `Swap → ${arr[p]} moves up to index ${p}.`, line: 7 });
      i = p;
    } else {
      steps.push({ arr: [...arr], size, cmp: [i, p], msg: `Compare ${arr[i]} with its parent ${arr[p]}: in order. Stop.`, line: 6 });
      return swaps;
    }
  }
  steps.push({ arr: [...arr], size, done: [0], msg: `${arr[0]} reached the root. Stop.`, line: 6 });
  return swaps;
}

/** percolate (sift) down from i within arr[0..size-1]. */
export function percDown(arr: number[], i: number, kind: Kind, size: number, steps: HeapStep[]): number {
  let swaps = 0;
  for (;;) {
    const l = left(i);
    const r = right(i);
    if (l >= size) {
      steps.push({ arr: [...arr], size, cmp: [i], msg: `${arr[i]} (index ${i}) has no children. Stop.`, line: 8 });
      return swaps;
    }
    const c = r < size && above(kind, arr[r], arr[l]) ? r : l;
    const kids = r < size ? `children ${arr[l]} and ${arr[r]}; the ${name(kind)} is ${arr[c]}` : `only child ${arr[l]}`;
    if (above(kind, arr[c], arr[i])) {
      steps.push({ arr: [...arr], size, cmp: [i, c], msg: `${arr[i]} (index ${i}) vs its ${kids}. ${arr[c]} belongs above ${arr[i]}.`, line: 9 });
      [arr[i], arr[c]] = [arr[c], arr[i]];
      swaps++;
      steps.push({ arr: [...arr], size, swap: [i, c], msg: `Swap → ${arr[c]} sinks to index ${c}.`, line: 10 });
      i = c;
    } else {
      steps.push({ arr: [...arr], size, cmp: [i, c], msg: `${arr[i]} (index ${i}) vs its ${kids}. In order. Stop.`, line: 9 });
      return swaps;
    }
  }
}

export function insert(heap: number[], v: number, kind: Kind): Run {
  const arr = [...heap, v];
  const steps: HeapStep[] = [{ arr: [...arr], size: arr.length, cmp: [arr.length - 1], msg: `insert(${v}): put it in the next free array slot, index ${arr.length - 1} (the next spot on the bottom level, keeping the tree complete). Then percolate up.`, line: 0 }];
  const swaps = percUp(arr, arr.length - 1, kind, arr.length, steps);
  return { steps, result: arr, swaps };
}

export function extract(heap: number[], kind: Kind): Run {
  const arr = [...heap];
  const top = arr[0];
  const steps: HeapStep[] = [{ arr: [...arr], size: arr.length, cmp: [0], msg: `extract-${kind}(): the answer is the root, ${top}.`, line: 1 }];
  const last = arr.pop()!;
  if (!arr.length) {
    steps.push({ arr: [], size: 0, msg: 'The heap is now empty.' });
    return { steps, result: [], swaps: 0 };
  }
  arr[0] = last;
  steps.push({ arr: [...arr], size: arr.length, cmp: [0], msg: `Move the last element (${last}) into the root and shrink the heap to ${arr.length}. The shape stays complete, but ${last} is probably too ${kind === 'max' ? 'small' : 'large'} for the root, so percolate down.`, line: 1 });
  const swaps = percDown(arr, 0, kind, arr.length, steps);
  return { steps, result: arr, swaps };
}

/** Floyd's bottom-up build-heap (heapify), O(N). */
export function buildHeap(input: number[], kind: Kind): Run {
  const arr = [...input];
  const n = arr.length;
  const steps: HeapStep[] = [
    {
      arr: [...arr],
      size: n,
      msg: `Build-heap: treat the array as a complete tree. The leaves (indices ${Math.floor(n / 2)}..${n - 1}) are already one-node heaps. Percolate down every non-leaf, from index ⌊n/2⌋ − 1 = ${Math.floor(n / 2) - 1} back to 0.`,
      line: 2,
    },
  ];
  let swaps = 0;
  for (let i = Math.floor(n / 2) - 1; i >= 0; i--) {
    steps.push({ arr: [...arr], size: n, cmp: [i], msg: `Percolate down index ${i} (${arr[i]}). Both of its subtrees are already heaps.`, line: 2 });
    swaps += percDown(arr, i, kind, n, steps);
  }
  steps.push({ arr: [...arr], size: n, done: [], msg: `Done: a valid ${kind} heap after ${swaps} swaps. Total work is O(N), because most nodes are near the bottom and can only sink a little.` });
  return { steps, result: arr, swaps };
}

/** Build by inserting one at a time (O(N log N)); often gives a different array than Floyd. */
export function buildByInserts(input: number[], kind: Kind): number[] {
  let h: number[] = [];
  for (const v of input) h = insert(h, v, kind).result;
  return h;
}

/** In-place heapsort: build a max heap (ascending) or min heap (descending), then N−1 swap+sift rounds. */
export function heapsort(input: number[], kind: Kind = 'max'): Run & { afterBuild: number[]; rounds: number[][] } {
  const b = buildHeap(input, kind);
  const arr = [...b.result];
  const steps: HeapStep[] = [...b.steps];
  const rounds: number[][] = [];
  let swaps = b.swaps;
  for (let end = arr.length - 1; end > 0; end--) {
    steps.push({ arr: [...arr], size: end + 1, cmp: [0, end], msg: `Swap the root ${arr[0]} (the ${kind === 'max' ? 'largest' : 'smallest'} left) with the last heap slot, index ${end}.`, line: 4 });
    [arr[0], arr[end]] = [arr[end], arr[0]];
    swaps++;
    steps.push({ arr: [...arr], size: end, done: [end], msg: `${arr[end]} is now in its final place. The heap shrinks to indices 0..${end - 1}; percolate the new root (${arr[0]}) down.`, line: 4 });
    swaps += percDown(arr, 0, kind, end, steps);
    rounds.push([...arr]);
  }
  steps.push({ arr: [...arr], size: 0, done: arr.map((_, i) => i), msg: `Sorted ${kind === 'max' ? 'ascending' : 'descending'}, in place, with O(1) extra space. O(N) build + (N − 1) × O(log N) = O(N log N).` });
  return { steps, result: arr, swaps, afterBuild: b.result, rounds };
}

/** change the key at i and restore the heap. */
export function changeKey(heap: number[], i: number, v: number, kind: Kind): Run {
  const arr = [...heap];
  const old = arr[i];
  arr[i] = v;
  const up = above(kind, v, old);
  const steps: HeapStep[] = [
    {
      arr: [...arr],
      size: arr.length,
      cmp: [i],
      msg: `A[${i}]: ${old} → ${v}. In a ${kind} heap, a ${v > old ? 'bigger' : 'smaller'} key can only break the order with its ${up ? 'parent' : 'children'}, so percolate ${up ? 'up' : 'down'}.`,
      line: 5,
    },
  ];
  const swaps = up ? percUp(arr, i, kind, arr.length, steps) : percDown(arr, i, kind, arr.length, steps);
  return { steps, result: arr, swaps };
}

export function randomHeap(n: number, kind: Kind, lo = 1, hi = 99): number[] {
  const s = new Set<number>();
  while (s.size < n) s.add(lo + Math.floor(Math.random() * (hi - lo + 1)));
  return buildHeap([...s], kind).result;
}

export const ancestors = (i: number) => {
  const out: number[] = [];
  while (i > 0) {
    i = parent(i);
    out.push(i);
  }
  return out;
};
export const height = (n: number) => (n ? Math.floor(Math.log2(n)) : -1);
