// Merge sort, quicksort and counting sort as step lists that include the runtime stack.
// Conventions (stated in the questions and on the page):
//   merge sort: mid = ⌊(lo + hi) / 2⌋, left half lo..mid, right half mid+1..hi.
//   quicksort: Lomuto partition (CLRS), pivot = last element A[hi].
//   counting sort: CLRS — count, prefix sums, then place from right to left (stable).

export type SortStep = {
  arr: number[];
  /** runtime stack, bottom first */
  stack: string[];
  /** the subarray the top frame works on */
  range?: [number, number];
  /** cells to highlight */
  hl?: number[];
  /** quicksort: pivot index; i boundary (last index of the "≤ pivot" region) */
  pivot?: number;
  bound?: number;
  /** merge sort: index where the right half starts */
  split?: number;
  /** cells in final position */
  done?: number[];
  /** counting sort */
  counts?: number[];
  countHl?: number;
  out?: (number | null)[];
  outHl?: number;
  msg: string;
  /** which line of the pseudo-code is running */
  line?: number;
};

// ---------------- merge sort ----------------
export type MergeEvent = { lo: number; mid: number; hi: number; result: number[] };

export function mergeSortTrace(input: number[]) {
  const arr = [...input];
  const steps: SortStep[] = [];
  const merges: MergeEvent[] = [];
  const calls: { lo: number; hi: number; stack: string[] }[] = [];
  const stack: string[] = [];
  let maxDepth = 0;
  const frame = (lo: number, hi: number) => `mergeSort(${lo}, ${hi})`;
  const go = (lo: number, hi: number) => {
    stack.push(frame(lo, hi));
    maxDepth = Math.max(maxDepth, stack.length);
    calls.push({ lo, hi, stack: [...stack] });
    if (lo >= hi) {
      steps.push({ arr: [...arr], stack: [...stack], range: [lo, hi], hl: [lo], msg: `${frame(lo, hi)}: one element is already sorted. Base case — return without recursing.`, line: 0 });
      stack.pop();
      return;
    }
    const mid = Math.floor((lo + hi) / 2);
    steps.push({ arr: [...arr], stack: [...stack], range: [lo, hi], split: mid + 1, msg: `${frame(lo, hi)}: mid = ⌊(${lo} + ${hi})/2⌋ = ${mid}. First sort the left half ${lo}..${mid} (push a new frame).`, line: 1 });
    go(lo, mid);
    steps.push({ arr: [...arr], stack: [...stack], range: [lo, hi], split: mid + 1, msg: `Back in ${frame(lo, hi)}: left half done. Now sort the right half ${mid + 1}..${hi}.`, line: 2 });
    go(mid + 1, hi);
    const L = arr.slice(lo, mid + 1);
    const R = arr.slice(mid + 1, hi + 1);
    const out: number[] = [];
    let i = 0;
    let j = 0;
    while (i < L.length && j < R.length) out.push(L[i] <= R[j] ? L[i++] : R[j++]);
    out.push(...L.slice(i), ...R.slice(j));
    steps.push({ arr: [...arr], stack: [...stack], range: [lo, hi], split: mid + 1, hl: range(lo, hi), msg: `Back in ${frame(lo, hi)}: both halves are sorted: [${L.join(', ')}] and [${R.join(', ')}]. Merge them, repeatedly taking the smaller front element (ties take the left one → stable).`, line: 3 });
    for (let k = 0; k < out.length; k++) arr[lo + k] = out[k];
    merges.push({ lo, mid, hi, result: [...arr] });
    steps.push({ arr: [...arr], stack: [...stack], range: [lo, hi], hl: range(lo, hi), msg: `Merged → [${out.join(', ')}] copied back into ${lo}..${hi} (merge needs a temporary array of size ${out.length}: O(N) extra space). Return; pop this frame.`, line: 4 });
    stack.pop();
  };
  go(0, arr.length - 1);
  steps.push({ arr: [...arr], stack: [], done: range(0, arr.length - 1), msg: `Sorted. The stack never got deeper than ${maxDepth} frames (≈ log₂ N + 1). Merge sort does its real work *after* the recursive calls return.` });
  return { steps, merges, calls, result: arr, maxDepth };
}

// ---------------- quicksort (Lomuto) ----------------
export type PartitionEvent = { lo: number; hi: number; pivot: number; at: number; result: number[] };

export function partition(arr: number[], lo: number, hi: number, steps?: SortStep[], stack: string[] = []) {
  const pivot = arr[hi];
  let i = lo - 1;
  steps?.push({ arr: [...arr], stack: [...stack], range: [lo, hi], pivot: hi, bound: i, msg: `partition(${lo}, ${hi}): pivot = A[${hi}] = ${pivot}. i = ${i} marks the end of the “≤ pivot” region (empty so far).`, line: 1 });
  for (let j = lo; j < hi; j++) {
    if (arr[j] <= pivot) {
      i++;
      [arr[i], arr[j]] = [arr[j], arr[i]];
      steps?.push({ arr: [...arr], stack: [...stack], range: [lo, hi], pivot: hi, bound: i, hl: i === j ? [j] : [i, j], msg: `j = ${j}: ${arr[i]} ≤ ${pivot}, so grow the region: i = ${i}${i === j ? ' (swap with itself)' : `, swap A[${i}] and A[${j}]`}.`, line: 2 });
    } else steps?.push({ arr: [...arr], stack: [...stack], range: [lo, hi], pivot: hi, bound: i, hl: [j], msg: `j = ${j}: ${arr[j]} > ${pivot}, leave it (it stays in the “> pivot” region).`, line: 2 });
  }
  [arr[i + 1], arr[hi]] = [arr[hi], arr[i + 1]];
  steps?.push({ arr: [...arr], stack: [...stack], range: [lo, hi], hl: [i + 1], done: [i + 1], msg: `Swap the pivot into A[${i + 1}]. Everything left of it is ≤ ${pivot}, everything right is > ${pivot}: ${pivot} is in its final sorted position.`, line: 3 });
  return i + 1;
}

export function quickSortTrace(input: number[]) {
  const arr = [...input];
  const steps: SortStep[] = [];
  const parts: PartitionEvent[] = [];
  const stack: string[] = [];
  const done = new Set<number>();
  let maxDepth = 0;
  const frame = (lo: number, hi: number) => `quickSort(${lo}, ${hi})`;
  const go = (lo: number, hi: number) => {
    stack.push(frame(lo, hi));
    maxDepth = Math.max(maxDepth, stack.length);
    if (lo >= hi) {
      if (lo === hi) done.add(lo);
      steps.push({ arr: [...arr], stack: [...stack], range: [lo, hi], done: [...done], msg: `${frame(lo, hi)}: ${lo === hi ? 'one element' : 'empty range'} — base case, return.`, line: 0 });
      stack.pop();
      return;
    }
    const p = partition(arr, lo, hi, steps, stack);
    done.add(p);
    parts.push({ lo, hi, pivot: arr[p], at: p, result: [...arr] });
    steps[steps.length - 1].done = [...done];
    steps.push({ arr: [...arr], stack: [...stack], range: [lo, hi], done: [...done], msg: `Recurse on the left part ${lo}..${p - 1}.`, line: 4 });
    go(lo, p - 1);
    steps.push({ arr: [...arr], stack: [...stack], range: [lo, hi], done: [...done], msg: `Back in ${frame(lo, hi)}. Recurse on the right part ${p + 1}..${hi}.`, line: 5 });
    go(p + 1, hi);
    stack.pop();
  };
  go(0, arr.length - 1);
  steps.push({ arr: [...arr], stack: [], done: range(0, arr.length - 1), msg: `Sorted. Max stack depth: ${maxDepth} frames. Quicksort does its real work (partition) *before* the recursive calls; there is no merge step.` });
  return { steps, parts, result: arr, maxDepth };
}

// ---------------- counting sort ----------------
export function countingSortTrace(input: number[], k = Math.max(...input)) {
  const counts = Array(k + 1).fill(0);
  const steps: SortStep[] = [{ arr: [...input], stack: [], counts: [...counts], out: Array(input.length).fill(null), msg: `Keys are integers 0..${k}. Make a count array C[0..${k}] of zeros, and an output array B of size ${input.length}.`, line: 0 }];
  for (let j = 0; j < input.length; j++) {
    counts[input[j]]++;
    steps.push({ arr: [...input], stack: [], hl: [j], counts: [...counts], countHl: input[j], out: Array(input.length).fill(null), msg: `A[${j}] = ${input[j]} → C[${input[j]}]++ (now ${counts[input[j]]}).`, line: 1 });
  }
  const histogram = [...counts];
  for (let i = 1; i <= k; i++) counts[i] += counts[i - 1];
  const prefix = [...counts];
  steps.push({ arr: [...input], stack: [], counts: [...counts], out: Array(input.length).fill(null), msg: `Prefix sums: C[i] += C[i − 1]. Now C[v] = how many keys are ≤ v = one past the last slot where a v goes: [${counts.join(', ')}].`, line: 2 });
  const out: (number | null)[] = Array(input.length).fill(null);
  for (let j = input.length - 1; j >= 0; j--) {
    const v = input[j];
    out[counts[v] - 1] = v;
    counts[v]--;
    steps.push({ arr: [...input], stack: [], hl: [j], counts: [...counts], countHl: v, out: [...out], outHl: counts[v], msg: `j = ${j}: A[${j}] = ${v} goes to B[C[${v}] − 1] = B[${counts[v]}]; then C[${v}]-- . (Going right to left keeps equal keys in their original order → stable.)`, line: 3 });
  }
  steps.push({ arr: [...input], stack: [], counts: [...counts], out: [...out], msg: `Done: [${out.join(', ')}]. No comparisons between keys at all: O(N + k) time, O(N + k) extra space.` });
  return { steps, histogram, prefix, result: out as number[] };
}

export function range(lo: number, hi: number) {
  const r: number[] = [];
  for (let i = lo; i <= hi; i++) r.push(i);
  return r;
}
