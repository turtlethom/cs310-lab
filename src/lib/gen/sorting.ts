import type { Question } from '../types';
import { countingSortTrace, mergeSortTrace, partition, quickSortTrace, type SortStep } from '../sort';
import { makeTopic, type Static } from './common';
import { choices, distinct, pick, randInt, uid } from '../util';

const fmt = (a: (number | null)[]) => `[${a.join(', ')}]`;

function nearMisses(right: number[], extra: number[][]): string[] {
  const out = extra.map(fmt);
  for (let t = 0; t < 6; t++) {
    const a = [...right];
    const i = randInt(0, a.length - 1);
    const j = randInt(0, a.length - 1);
    [a[i], a[j]] = [a[j], a[i]];
    out.push(fmt(a));
  }
  return out.filter((x) => x !== fmt(right));
}

const LOMUTO = 'partition(A, lo, hi):\n  pivot = A[hi]; i = lo - 1\n  for j = lo to hi - 1:\n    if A[j] <= pivot: i++; swap A[i], A[j]\n  swap A[i+1], A[hi]\n  return i + 1';

function partitionQuestion(): Question {
  let input: number[] = [];
  let out: number[] = [];
  for (;;) {
    input = distinct(randInt(7, 8), 1, 60);
    out = [...input];
    const p = partition(out, 0, out.length - 1);
    if (p > 1 && p < out.length - 2) break;
  }
  const steps: SortStep[] = [];
  partition([...input], 0, input.length - 1, steps);
  const pivot = input[input.length - 1];
  const stable = [...input.slice(0, -1).filter((x) => x <= pivot), pivot, ...input.slice(0, -1).filter((x) => x > pivot)];
  const sorted = [...input].sort((a, b) => a - b);
  const { options, answer } = choices([fmt(out)], [fmt(stable), fmt(sorted), ...nearMisses(out, [])], 4);
  return {
    id: uid('sorting'),
    topic: 'sorting',
    points: 4,
    prompt: `Quicksort uses the Lomuto partition below (pivot = last element). What does ${fmt(input)} look like after the *first* call partition(A, 0, ${input.length - 1})?`,
    code: LOMUTO,
    multi: false,
    options,
    answer,
    hint: 'Keep i = end of the “≤ pivot” region. Scan j left to right; each time A[j] ≤ pivot, advance i and swap A[i] with A[j]. Finally swap the pivot into A[i+1].',
    solution: {
      why: 'Partition puts the pivot in its final sorted position, with smaller-or-equal values to its left and larger values to its right — but the two sides are NOT sorted and their order depends on the swaps. That’s why the “stable” and “sorted” options are wrong.',
      steps: steps.map((s) => s.msg),
      answer: fmt(out),
      next: 'One partition = O(n) for a range of n. Quicksort = partition, then recurse on both sides.',
      figures: [{ kind: 'array', cells: out, marks: { [out.indexOf(pivot)]: 'pivot' } }],
    },
  };
}

function pivotFinalQuestion(): Question {
  const input = distinct(randInt(7, 9), 1, 80);
  const pivot = input[input.length - 1];
  const at = input.filter((x) => x < pivot).length;
  const { options, answer } = choices([String(at)], [String(input.length - 1), String(Math.floor(input.length / 2)), String(at + 1), String(Math.max(0, at - 1))], 4);
  return {
    id: uid('sorting'),
    topic: 'sorting',
    points: 3,
    prompt: `Quicksort with pivot = last element is called on ${fmt(input)} (indices from 0). After the first partition, at which index does the pivot ${pivot} end up?`,
    multi: false,
    options,
    answer,
    hint: 'You don’t need to trace the swaps: where does the pivot belong in the final sorted array?',
    solution: {
      why: 'After partitioning, the pivot is in its final sorted position. Its index = the number of elements smaller than it (distinct values).',
      steps: [`Elements < ${pivot}: ${input.filter((x) => x < pivot).join(', ') || 'none'} → ${at} of them.`, `So ${pivot} lands at index ${at}.`],
      answer: String(at),
      next: 'Best pivot = the median (index ≈ n/2, balanced halves, O(n log n)). Worst = min or max (index 0 or n−1, O(n²)).',
    },
  };
}

function mergeStackQuestion(): Question {
  const n = randInt(7, 10);
  const input = distinct(n, 1, 90);
  const t = mergeSortTrace(input);
  const deep = t.calls.filter((c) => c.stack.length >= 3);
  const c = pick(deep);
  const right = c.stack.join(' → ');
  const wrong: string[] = [];
  // skip a middle frame
  wrong.push([...c.stack.slice(0, 1), ...c.stack.slice(2)].join(' → '));
  // include a call that already returned (a common misconception: finished calls stay on the stack)
  const idx = t.calls.indexOf(c);
  const gone = t.calls.slice(0, idx).reverse().find((x) => !c.stack.includes(x.stack[x.stack.length - 1]));
  if (gone) wrong.push([...c.stack.slice(0, -1), gone.stack[gone.stack.length - 1], c.stack[c.stack.length - 1]].join(' → '));
  wrong.push([...c.stack].reverse().join(' → '));
  wrong.push(c.stack.slice(-1)[0]);
  const { options, answer } = choices([right], wrong, 4);
  return {
    id: uid('sorting'),
    topic: 'sorting',
    points: 4,
    prompt: `Merge sort is called as mergeSort(A, 0, ${n - 1}) on an array of ${n} elements. Each call with lo < hi computes mid = ⌊(lo + hi)/2⌋, calls mergeSort(lo, mid), then mergeSort(mid+1, hi), then merges. At the moment the call ${c.stack[c.stack.length - 1]} starts running, which frames are on the runtime stack (bottom → top)? (Frames are written mergeSort(lo, hi).)`,
    multi: false,
    options,
    answer,
    hint: 'The stack holds exactly the chain of calls that are *still waiting*: the root, its child that contains this range, and so on down. Calls that already returned are gone.',
    solution: {
      why: 'Each call stays on the stack until both of its recursive calls and its merge have finished. So at any moment the stack is one root-to-node path in the recursion tree: the chain of ranges that contain the current range.',
      steps: c.stack.map((f, i) => (i === 0 ? `${f} — the original call (bottom).` : `${f} — called by the frame below it (its range is half of the one below).`)),
      answer: right,
      next: `Merge sort’s stack depth is ⌈log₂ n⌉ + 1 = ${t.maxDepth} here: O(log n) stack space, plus O(n) for the merge buffer.`,
    },
  };
}

function mergeStateQuestion(): Question {
  const n = randInt(6, 8);
  const input = distinct(n, 1, 90);
  const t = mergeSortTrace(input);
  const k = randInt(2, Math.min(4, t.merges.length - 1));
  const right = t.merges[k - 1].result;
  const { options, answer } = choices(
    [fmt(right)],
    [fmt(t.merges[k - 2]?.result ?? input), fmt(t.merges[k].result), fmt([...input].sort((a, b) => a - b)), ...nearMisses(right, [])],
    4,
  );
  return {
    id: uid('sorting'),
    topic: 'sorting',
    points: 4,
    prompt: `Top-down merge sort (mid = ⌊(lo + hi)/2⌋, left half first) sorts ${fmt(input)}. What does the array look like right after the ${['', '1st', '2nd', '3rd', '4th'][k]} merge completes?`,
    multi: false,
    options,
    answer,
    hint: 'Follow the recursion depth-first: keep splitting the *left* half until you reach single elements; the first merge combines the first two elements.',
    solution: {
      why: 'Merge sort is depth-first: the left half is completely sorted (all its merges done) before the right half is even split. So merges happen bottom-up along the left side first.',
      steps: t.merges.slice(0, k).map((m, i) => `Merge ${i + 1}: range ${m.lo}..${m.hi} → ${fmt(m.result)}`),
      answer: fmt(right),
      next: 'Draw the recursion tree, then number the merges in postorder (left subtree, right subtree, node). That’s the runtime stack in action.',
    },
  };
}

function countingQuestion(): Question {
  const k = randInt(4, 6);
  const input = Array.from({ length: randInt(7, 9) }, () => randInt(0, k));
  const t = countingSortTrace(input, k);
  const which = pick(['hist', 'prefix'] as const);
  const right = which === 'hist' ? t.histogram : t.prefix;
  const other = which === 'hist' ? t.prefix : t.histogram;
  const shifted = [0, ...t.prefix.slice(0, -1)];
  const { options, answer } = choices([fmt(right)], [fmt(other), fmt(shifted), ...nearMisses(right, [])], 4);
  return {
    id: uid('sorting'),
    topic: 'sorting',
    points: 3,
    prompt: `Counting sort (CLRS) sorts A = ${fmt(input)}, whose keys are in 0..${k}, using a count array C[0..${k}]. What is C ${which === 'hist' ? 'after the counting loop, before the prefix sums' : 'after the prefix-sum loop (C[i] += C[i−1])'}?`,
    multi: false,
    options,
    answer,
    hint: which === 'hist' ? 'C[v] = how many times v appears in A.' : 'First count each key, then make each entry a running total: C[v] = number of keys ≤ v.',
    solution: {
      why: 'Counting sort never compares keys. It counts how many of each key there are, turns counts into running totals (which tell each key its final position), then places keys into the output from right to left so equal keys keep their order (stable).',
      steps: [`Counts: C = ${fmt(t.histogram)}.`, `Prefix sums: C = ${fmt(t.prefix)} (the last entry is N = ${input.length}).`, `Output: ${fmt(t.result)}.`],
      answer: fmt(right),
      next: 'O(N + k) time and space. Great when k = O(N); terrible when the key range is huge (k = 10⁹).',
    },
  };
}

function quickStackQuestion(): Question {
  const n = randInt(5, 8);
  const kind = pick(['sorted', 'reverse'] as const);
  const input = Array.from({ length: n }, (_, i) => (kind === 'sorted' ? (i + 1) * 10 : (n - i) * 10));
  const t = quickSortTrace(input);
  const right = String(t.maxDepth);
  const { options, answer } = choices([right], [String(Math.ceil(Math.log2(n)) + 1), String(n * n), String(Math.floor(n / 2)), String(t.maxDepth - 1), String(t.maxDepth + 1)], 4);
  return {
    id: uid('sorting'),
    topic: 'sorting',
    points: 3,
    prompt: `Recursive quicksort (Lomuto, pivot = last element, recursing on the left part then the right part, base case lo ≥ hi) is called as quickSort(A, 0, ${n - 1}) on the ${kind === 'sorted' ? 'already sorted' : 'reverse-sorted'} array ${fmt(input)}. What is the maximum number of quickSort frames on the runtime stack at once (count the original call and base-case calls)?`,
    multi: false,
    options,
    answer,
    hint: 'With a sorted array and pivot = last, every partition puts the pivot at one end. How big is the next subproblem?',
    solution: {
      why: 'A min or max pivot splits n elements into n − 1 and 0. The recursion becomes a chain of n nested calls, so the stack grows linearly — the worst case for both time (O(n²)) and stack space (O(n)).',
      steps: [kind === 'sorted' ? 'Pivot is always the largest → left part has n − 1 elements, right part is empty.' : 'Pivot is always the smallest → left part is empty, right part has n − 1 elements.', `Trace: the deepest moment has ${t.maxDepth} frames on the stack.`],
      answer: right,
      next: 'Fixes: median-of-three or random pivot (average O(log n) depth); always recurse on the smaller part first and loop on the larger → O(log n) stack guaranteed.',
    },
  };
}

function propertiesQuestion(): Question {
  const rows: [string, string, string, string, string, string][] = [
    // name, best, avg, worst, extra space, stable
    ['merge sort', 'O(N log N)', 'O(N log N)', 'O(N log N)', 'O(N)', 'yes'],
    ['quicksort', 'O(N log N)', 'O(N log N)', 'O(N²)', 'O(log N) stack (O(N) worst)', 'no'],
    ['heapsort', 'O(N log N)', 'O(N log N)', 'O(N log N)', 'O(1)', 'no'],
    ['counting sort', 'O(N + k)', 'O(N + k)', 'O(N + k)', 'O(N + k)', 'yes'],
  ];
  const [name, , avg, worst] = pick(rows);
  const asked = pick(['worst', 'avg'] as const);
  const right = asked === 'worst' ? worst : avg;
  const { options, answer } = choices([right], ['O(N log N)', 'O(N²)', 'O(N + k)', 'O(N)', 'O(log N)'], 4);
  return {
    id: uid('sorting'),
    topic: 'sorting',
    points: 2,
    prompt: `What is the ${asked === 'worst' ? 'worst-case' : 'average-case'} running time of ${name}? (N elements${name === 'counting sort' ? ', keys in 0..k' : ''}.)`,
    multi: false,
    options,
    answer,
    hint: 'Think about what the algorithm does at each level of recursion, and how many levels there can be.',
    solution: {
      why: 'Merge sort always halves (log N levels × O(N) merging). Quicksort halves only with good pivots; bad pivots give N levels. Heapsort is N × O(log N) extractions. Counting sort makes two passes over N keys and over the k + 1 counts.',
      steps: rows.map((r) => `${r[0]}: best ${r[1]}, avg ${r[2]}, worst ${r[3]}, extra ${r[4]}, stable: ${r[5]}`),
      answer: right,
      next: 'Comparison sorts can’t beat Ω(N log N) in the worst case. Counting sort escapes that bound because it never compares keys.',
      figures: [{ kind: 'table', head: ['sort', 'best', 'average', 'worst', 'extra space', 'stable'], rows }],
    },
  };
}

const BANK: Static[] = [
  {
    prompt: 'How do quicksort and merge sort differ in *when* they do their main work relative to the recursive calls?',
    right: ['Quicksort partitions *before* recursing (no work after); merge sort recurses first and merges *after* both calls return'],
    wrong: ['Both partition before recursing', 'Merge sort partitions before recursing; quicksort merges afterwards', 'Neither uses recursion; both are iterative'],
    hint: 'Where does the pivot go? When can two halves be merged?',
    solution: {
      why: 'Quicksort: partition(lo, hi) puts the pivot in its final spot, then sorts each side independently — nothing to combine. Merge sort: split blindly in the middle, sort each half, then the merge does the real work.',
      steps: ['Quicksort = hard split, easy combine.', 'Merge sort = easy split, hard combine.'],
      answer: 'The first one',
      next: 'This is why merge sort always gets balanced halves (O(N log N) guaranteed) and quicksort depends on the pivot.',
    },
  },
  {
    prompt: 'What causes quicksort’s O(N²) worst case?',
    right: ['The pivot is repeatedly the smallest or largest element (e.g. already sorted input with pivot = last), so each partition only removes one element'],
    wrong: ['The input contains duplicate values', 'The array has an odd number of elements', 'The merge step copies the array each time'],
    hint: 'Sizes of the subproblems after each partition: n−1 and 0 → n−2 and 0 → …',
    solution: {
      why: 'Partition costs O(n) for a range of n. If the pivot is an extreme, the next call has n − 1 elements, then n − 2, … Total n + (n−1) + … + 1 = O(n²), and the recursion depth is n.',
      steps: ['Sorted input + last-element pivot = classic worst case.', 'Median-of-three or a random pivot makes it very unlikely.'],
      answer: 'The first one',
      next: 'Best/average: pivot near the median → log n levels × O(n) = O(n log n).',
    },
  },
  {
    prompt: 'How much runtime-stack space does merge sort use for its recursion on N elements, and how much extra array space?',
    right: ['O(log N) stack frames (the recursion depth), plus O(N) for the temporary merge array'],
    wrong: ['O(N) stack frames and O(1) extra array space', 'O(1) stack and O(1) extra space — it is in place', 'O(N log N) stack frames'],
    hint: 'Each call halves the range. How deep can that go? And where does merge put its output?',
    solution: {
      why: 'The stack holds one root-to-leaf path of the recursion tree, and halving gives ⌈log₂ N⌉ + 1 levels. Merging two sorted halves needs somewhere to write the result: a temporary array of up to N elements.',
      steps: ['Stack: O(log N). Merge buffer: O(N). Total extra: O(N).', 'So merge sort is not in place.'],
      answer: 'The first one',
      next: 'Quicksort: O(log N) stack average, O(N) worst, no merge buffer → “in place”.',
    },
  },
  {
    prompt: 'Which sorting algorithms are stable (equal keys keep their original relative order)? Select all that apply.',
    right: ['Merge sort (when ties take from the left half)', 'Counting sort (when the output is filled from right to left)'],
    wrong: ['Quicksort (Lomuto or Hoare)', 'Heapsort'],
    multi: true,
    hint: 'Algorithms that swap elements across long distances can jump one equal key over another.',
    solution: {
      why: 'Stability matters when sorting records by one field after another. Merge sort only moves elements by merging neighbors in order. Counting sort’s right-to-left placement keeps equal keys in input order. Quicksort’s partition swaps and heapsort’s root-to-end swaps jump over equal keys.',
      steps: ['Counting sort is the inner step of radix sort precisely because it is stable.'],
      answer: 'Merge sort and counting sort',
      next: 'Stable: merge, counting (and insertion). Not stable: quick, heap (and selection).',
    },
  },
  {
    prompt: 'When is counting sort a good choice?',
    right: ['When the keys are integers in a small range 0..k with k = O(N); then it runs in O(N + k) = O(N)'],
    wrong: ['Whenever N is large, regardless of the keys', 'For sorting arbitrary strings or floating-point numbers', 'When you must sort in place with O(1) extra space'],
    hint: 'It allocates an array indexed by key value.',
    solution: {
      why: 'Counting sort uses the key itself as an index into C[0..k] — the same idea as direct indexing in hashing. If k is huge, C is huge (time and space O(N + k)).',
      steps: ['Grades 0..100 for 10,000 students: perfect.', 'Keys up to 10⁹: C would have a billion entries — bad.'],
      answer: 'The first one',
      next: 'It is not a comparison sort, so the Ω(N log N) lower bound doesn’t apply.',
    },
  },
  {
    prompt: 'Why can counting sort beat the Ω(N log N) lower bound for sorting?',
    right: ['The lower bound applies only to comparison-based sorts; counting sort never compares two keys, it uses them as array indices'],
    wrong: ['It doesn’t; counting sort is O(N log N)', 'Because it is recursive', 'Because it uses a heap internally'],
    hint: 'What operation does the lower-bound proof count?',
    solution: {
      why: 'The decision-tree argument: a comparison sort must distinguish N! orderings, each comparison has 2 outcomes, so it needs ≥ log₂(N!) = Θ(N log N) comparisons. Counting sort makes zero comparisons, using extra knowledge (keys are small integers).',
      steps: ['Merge, quick, heap: comparison sorts → Ω(N log N).', 'Counting (and radix, bucket): not comparison sorts.'],
      answer: 'The first one',
      next: 'Trade-off: counting sort needs O(N + k) extra space and integer keys.',
    },
  },
  {
    prompt: 'Quicksort is called on an array of N elements. Each recursive call pushes a frame on the runtime stack. What is the maximum stack depth in the worst case, and how can it be limited?',
    right: ['O(N); recurse on the smaller part and loop (tail call) on the larger part to guarantee O(log N)'],
    wrong: ['O(log N) always, no matter the pivots', 'O(1), since quicksort is in place', 'O(N log N); nothing can limit it'],
    hint: 'Worst case: each partition removes just the pivot. And which part should get the real recursive call?',
    solution: {
      why: 'Bad pivots make a chain of N nested calls. If you make the recursive call only on the smaller part (≤ half) and handle the larger part with a loop, each nested call has at most half the elements → depth ≤ log₂ N.',
      steps: ['This is tail-call elimination applied by hand (see recursion Q2).'],
      answer: 'The first one',
      next: '“In place” for quicksort means no big auxiliary array; the stack is still O(log N) at best.',
    },
  },
  {
    prompt: 'Which sorts run in O(N log N) time in the *worst* case? Select all that apply.',
    right: ['Merge sort', 'Heapsort'],
    wrong: ['Quicksort with pivot = last element', 'Quicksort with median-of-three pivot'],
    multi: true,
    hint: 'Median-of-three makes the worst case unlikely, not impossible.',
    solution: {
      why: 'Merge sort always splits in half. Heapsort is N extractions of O(log N). Every quicksort variant with a deterministic pivot rule has some input that makes it O(N²) (median-of-three included).',
      steps: ['Randomized quicksort: O(N log N) *expected* for every input, still O(N²) worst.'],
      answer: 'Merge sort and heapsort',
      next: 'In practice quicksort is often fastest anyway (small constants, cache friendly).',
    },
  },
];

export const sortingQuestions = { partitionQuestion, pivotFinalQuestion, mergeStackQuestion, mergeStateQuestion, countingQuestion, quickStackQuestion, propertiesQuestion };

export const genSorting = makeTopic('sorting', BANK, [partitionQuestion, pivotFinalQuestion, mergeStackQuestion, mergeStateQuestion, countingQuestion, quickStackQuestion, propertiesQuestion], 0.4);
