import type { Question } from '../types';
import { ancestors, buildByInserts, buildHeap, changeKey, extract, heapsort, insert, isHeap, left, parent, randomHeap, right, type Kind } from '../heap';
import { BIG_O, makeTopic, type Static } from './common';
import { choices, distinct, orderedChoices, pick, randInt, shuffle, uid } from '../util';

const fmt = (a: number[]) => `[${a.join(', ')}]`;
const CONV = 'The heap is stored in an array with the root at index 0 (children of i at 2i+1 and 2i+2).';
const heapFig = (arr: number[], highlight: number[] = [], caption?: string) => ({ kind: 'heap' as const, arr, highlight, caption });
const stepText = (steps: { msg: string }[]) => steps.map((s) => s.msg);

/** wrong answers that look plausible: random reorder of the right one that is still a different array */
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

function insertQuestion(): Question {
  const kind: Kind = pick(['max', 'max', 'min']);
  let heap: number[] = [];
  let v = 0;
  let r = insert([], 0, kind);
  // a value that has to move up must beat the parent of the next free slot; if no such
  // value is left (e.g. that parent is 2 and 1 is already in a min heap), draw a new heap
  search: for (;;) {
    heap = randomHeap(randInt(6, 8), kind);
    for (let tries = 0; tries < 60; tries++) {
      v = randInt(1, 99);
      if (heap.includes(v)) continue;
      r = insert(heap, v, kind);
      if (r.swaps >= 1) break search;
    }
  }
  const noSift = [...heap, v];
  const oneSwap = (() => {
    const a = [...heap, v];
    const i = a.length - 1;
    [a[i], a[parent(i)]] = [a[parent(i)], a[i]];
    return a;
  })();
  const { options, answer } = choices([fmt(r.result)], nearMisses(r.result, [noSift, oneSwap, [v, ...heap]]), 4);
  return {
    id: uid('heaps'),
    topic: 'heaps',
    points: 4,
    prompt: `The binary ${kind} heap below is ${fmt(heap)}. ${CONV} What does the array look like after insert(${v})?`,
    figure: heapFig(heap),
    multi: false,
    options,
    answer,
    hint: 'Put the new value in the next free slot (end of the array), then swap it with its parent while it is out of order.',
    solution: {
      why: 'insert keeps the tree *complete* by adding at the end of the array, then repairs the heap order along the one path from the new leaf to the root: percolate up.',
      steps: stepText(r.steps),
      answer: fmt(r.result),
      next: `insert = append + percolate up: at most height = ⌊log₂ N⌋ swaps → O(log N). Here: ${r.swaps} swap${r.swaps === 1 ? '' : 's'}.`,
      figures: [heapFig(r.result)],
    },
  };
}

function extractQuestion(): Question {
  const kind: Kind = pick(['max', 'max', 'min']);
  let heap: number[] = [];
  let r = extract([1], kind);
  for (;;) {
    heap = randomHeap(randInt(7, 9), kind);
    r = extract(heap, kind);
    if (r.swaps >= 2) break;
  }
  const last = heap[heap.length - 1];
  const noSift = [last, ...heap.slice(1, -1)];
  // wrong child: always swap with the left child
  const wrongChild = (() => {
    const a = [...noSift];
    let i = 0;
    while (left(i) < a.length && (kind === 'max' ? a[left(i)] > a[i] : a[left(i)] < a[i])) {
      [a[i], a[left(i)]] = [a[left(i)], a[i]];
      i = left(i);
    }
    return a;
  })();
  const shifted = heap.slice(1);
  const { options, answer } = choices([fmt(r.result)], nearMisses(r.result, [noSift, wrongChild, shifted]), 4);
  return {
    id: uid('heaps'),
    topic: 'heaps',
    points: 4,
    prompt: `The binary ${kind} heap is ${fmt(heap)}. ${CONV} What does the array look like after one extract-${kind}()?`,
    figure: heapFig(heap),
    multi: false,
    options,
    answer,
    hint: `Move the *last* element to the root, then percolate it down, always swapping with the ${kind === 'max' ? 'larger' : 'smaller'} child.`,
    solution: {
      why: `The root holds the ${kind}. To remove it without breaking the complete shape, the last array element fills the hole at the root, and then sinks along one path (percolate down), swapping with the ${kind === 'max' ? 'larger' : 'smaller'} child so the new parent is ${kind === 'max' ? '≥' : '≤'} both children.`,
      steps: stepText(r.steps),
      answer: fmt(r.result),
      next: `Always the ${kind === 'max' ? 'larger' : 'smaller'} child — swapping with the other child would put a ${kind === 'max' ? 'smaller' : 'larger'} value above its sibling. O(log N).`,
      figures: [heapFig(r.result)],
    },
  };
}

function buildQuestion(): Question {
  const kind: Kind = pick(['max', 'max', 'min']);
  let input: number[] = [];
  let b = buildHeap([1], kind);
  let ins: number[] = [];
  for (;;) {
    input = distinct(randInt(7, 8), 1, 60);
    if (isHeap(input, kind)) continue;
    b = buildHeap(input, kind);
    ins = buildByInserts(input, kind);
    if (fmt(ins) !== fmt(b.result)) break;
  }
  const sorted = [...input].sort((x, y) => (kind === 'max' ? y - x : x - y));
  const { options, answer } = choices([fmt(b.result)], [fmt(ins), fmt(sorted), ...nearMisses(b.result, [])], 4);
  return {
    id: uid('heaps'),
    topic: 'heaps',
    points: 4,
    prompt: `Run the O(N) bottom-up build-heap (heapify) algorithm to turn ${fmt(input)} into a binary ${kind} heap. ${CONV} What is the resulting array?`,
    multi: false,
    options,
    answer,
    hint: `Start at the last non-leaf, index ⌊n/2⌋ − 1 = ${Math.floor(input.length / 2) - 1}, and percolate down each index going backwards to 0.`,
    solution: {
      why: 'Floyd’s build-heap percolates down every internal node from the bottom up. When it reaches node i, both subtrees of i are already heaps, so one percolate-down fixes the subtree rooted at i. (Inserting the values one by one gives a different, also valid, heap — that option is a trap.)',
      steps: stepText(b.steps),
      answer: fmt(b.result),
      next: 'Build-heap is O(N), not O(N log N): about half the nodes are leaves (no work), a quarter sink ≤ 1 level, an eighth ≤ 2, … Σ h/2^h converges.',
      figures: [heapFig(b.result)],
    },
  };
}

function heapsortQuestion(): Question {
  let input: number[] = [];
  let hs = heapsort([2, 1]);
  for (;;) {
    input = distinct(randInt(6, 7), 1, 60);
    hs = heapsort(input, 'max');
    if (!isHeap(input, 'max')) break;
  }
  const k = randInt(1, 2);
  const right = hs.rounds[k - 1];
  const other = hs.rounds[k] ?? hs.afterBuild;
  const sortedTailWrong = [...right.slice(0, right.length - k).sort((a, b) => b - a), ...right.slice(right.length - k)];
  const { options, answer } = choices([fmt(right)], [fmt(hs.afterBuild), fmt(other), fmt(sortedTailWrong), ...nearMisses(right, [])], 4);
  return {
    id: uid('heaps'),
    topic: 'sorting',
    points: 4,
    prompt: `Heapsort sorts ${fmt(input)} into ascending order in place: first build-heap makes a max heap, then it repeatedly swaps the root with the last heap element and percolates down. ${CONV} What is the array after build-heap and then ${k} swap-and-percolate round${k > 1 ? 's' : ''}?`,
    multi: false,
    options,
    answer,
    hint: 'First do the bottom-up build-heap. Each round: swap A[0] with the last slot of the heap, shrink the heap by one, percolate the new root down (only inside the shrunken heap).',
    solution: {
      why: 'Heapsort grows a sorted region at the right end. The max of the heap is always at A[0], and the slot just past the shrinking heap is exactly where that max belongs in ascending order.',
      steps: [`After build-heap: ${fmt(hs.afterBuild)}.`, ...hs.rounds.slice(0, k).map((a, i) => `After round ${i + 1}: ${fmt(a)} (last ${i + 1} sorted).`)],
      answer: fmt(right),
      next: 'Ascending → max heap. In place, O(1) extra space, O(N log N) in every case, not stable.',
      figures: [{ kind: 'array', cells: right, marks: Object.fromEntries(Array.from({ length: k }, (_, i) => [right.length - 1 - i, 'sorted'])) }],
    },
  };
}

function indexQuestion(): Question {
  const i = randInt(1, 14);
  const which = pick(['parent', 'left', 'right'] as const);
  const val = which === 'parent' ? parent(i) : which === 'left' ? left(i) : right(i);
  const wrong = which === 'parent' ? [Math.floor(i / 2), i - 1, Math.floor((i + 1) / 2)] : which === 'left' ? [2 * i, 2 * i + 2, i + 1] : [2 * i + 1, 2 * i + 3, 2 * i];
  const { options, answer } = choices([String(val)], wrong.map(String), 4);
  return {
    id: uid('heaps'),
    topic: 'heaps',
    points: 2,
    prompt: `A binary heap is stored in an array with the root at index 0. What is the index of the ${which === 'parent' ? 'parent' : which + ' child'} of index ${i}?`,
    multi: false,
    options,
    answer,
    hint: 'Root at 0: left = 2i + 1, right = 2i + 2, parent = ⌊(i − 1)/2⌋. (Root at 1 would be 2i, 2i + 1, ⌊i/2⌋ — a common mix-up.)',
    solution: {
      why: 'A heap is a complete tree, so it fits level by level in an array with no gaps and no pointers. The positions are pure arithmetic.',
      steps: [which === 'parent' ? `⌊(${i} − 1)/2⌋ = ${val}` : which === 'left' ? `2·${i} + 1 = ${val}` : `2·${i} + 2 = ${val}`],
      answer: String(val),
      next: 'Check yourself on a tiny tree: index 0 has children 1 and 2; index 1 has children 3 and 4.',
    },
  };
}

function validQuestion(): Question {
  const kind: Kind = pick(['max', 'min']);
  const good = [randomHeap(7, kind), randomHeap(7, kind)];
  const bad: number[][] = [];
  while (bad.length < 2) {
    const a = shuffle(randomHeap(7, kind));
    if (!isHeap(a, kind)) bad.push(a);
  }
  // a classic trap: sorted descending/ascending is a valid heap
  const sorted = [...good[0]].sort((x, y) => (kind === 'max' ? y - x : x - y));
  const right = [...new Set([fmt(good[0]), fmt(sorted)])];
  const { options, answer } = choices(right, bad.map(fmt), 4);
  return {
    id: uid('heaps'),
    topic: 'heaps',
    points: 4,
    prompt: `Which of these arrays are valid binary ${kind} heaps (root at index 0)? Select all that apply.`,
    multi: true,
    options,
    answer,
    hint: `Check every index i ≥ 1 against its parent ⌊(i − 1)/2⌋: the parent must be ${kind === 'max' ? '≥' : '≤'} the child.`,
    solution: {
      why: `The heap-order property: every parent is ${kind === 'max' ? '≥' : '≤'} its children. The shape property (complete tree) is automatic for an array with no gaps. A sorted array is always a valid heap (but a heap is usually not sorted).`,
      steps: options.map((o) => {
        const a = JSON.parse(o) as number[];
        const badI = a.findIndex((x, i) => i > 0 && (kind === 'max' ? x > a[parent(i)] : x < a[parent(i)]));
        return badI < 0 ? `${o}: every parent is ${kind === 'max' ? '≥' : '≤'} its children ✔` : `${o}: A[${badI}] = ${a[badI]} is ${kind === 'max' ? 'bigger' : 'smaller'} than its parent A[${parent(badI)}] = ${a[parent(badI)]} ✘`;
      }),
      answer: right.join(' and '),
      next: 'Heap order is only parent vs child. Siblings can be in any order, which is why a heap is not sorted and can’t be binary searched.',
    },
  };
}

function changeKeyQuestion(): Question {
  const kind: Kind = 'max';
  let heap: number[] = [];
  let r = changeKey([1], 0, 1, kind);
  let i = 0;
  let v = 0;
  for (;;) {
    heap = randomHeap(randInt(7, 9), kind);
    i = randInt(0, heap.length - 1);
    v = heap[i] + pick([-1, 1]) * randInt(10, 40);
    if (v < 1 || heap.includes(v)) continue;
    r = changeKey(heap, i, v, kind);
    if (r.swaps >= 1) break;
  }
  const up = v > heap[i];
  const naive = [...heap];
  naive[i] = v;
  const { options, answer } = choices([fmt(r.result)], nearMisses(r.result, [naive]), 4);
  return {
    id: uid('heaps'),
    topic: 'heaps',
    points: 4,
    prompt: `In the max heap ${fmt(heap)} (root at index 0), the key at index ${i} is ${up ? 'increased' : 'decreased'} from ${heap[i]} to ${v} and the heap is repaired with the correct percolate operation. What is the resulting array?`,
    figure: heapFig(heap, [i]),
    multi: false,
    options,
    answer,
    hint: up ? 'A bigger key in a max heap might be bigger than its parent. Which direction does it move?' : 'A smaller key in a max heap might be smaller than a child. Which direction does it move?',
    solution: {
      why: `increase-key in a max heap → percolate up (only the parent relationship can break). decrease-key → percolate down (only the children can break), swapping with the larger child.`,
      steps: stepText(r.steps),
      answer: fmt(r.result),
      next: 'Max heap: increase → up, decrease → down. Min heap: decrease → up, increase → down. Both O(log N) worst case.',
      figures: [heapFig(r.result)],
    },
  };
}

function whereQuestion(): Question {
  // Exam Q15 style: min heap with distinct values, A[i] = v; where might a larger value be?
  const i = randInt(3, 6);
  const anc = ancestors(i);
  const pool = shuffle([0, 1, 2, 3, 4, 5, 6].filter((x) => x !== i && x !== anc[0]));
  const opts = [anc[0], ...pool.slice(0, 4)].sort((a, b) => a - b);
  const rightIdx = opts.filter((c) => !anc.includes(c));
  const v = randInt(30, 60);
  const big = v + randInt(10, 30);
  const { options, answer } = orderedChoices(
    opts.map((c) => `A[${c}]`),
    rightIdx.map((c) => `A[${c}]`),
  );
  return {
    id: uid('heaps'),
    topic: 'heaps',
    points: 4,
    prompt: `A binary min heap stored in array A (root at index 0) contains 50 different values, with A[${i}] = ${v}. Where might the value ${big} be stored? Select all possible locations.`,
    multi: true,
    options,
    answer,
    hint: `List the ancestors of index ${i}: parent(i) = ⌊(i − 1)/2⌋, repeated up to 0. In a min heap every ancestor is smaller than ${v}.`,
    solution: {
      why: 'Heap order only constrains values along a root-to-leaf path. The ancestors of A[i] must be smaller than A[i] in a min heap; every other position can hold a larger value.',
      steps: [`Ancestors of ${i}: ${anc.join(', ')} → all < ${v}, so ${big} can’t be there.`, `Every other listed index (${rightIdx.join(', ')}) is a sibling, cousin, or descendant, with no order relative to ${v}.`],
      answer: rightIdx.map((c) => `A[${c}]`).join(', '),
      next: 'Same trick for a max heap: ancestors are bigger. Descendants of A[i] must be larger (min heap), but anything off the path is unconstrained.',
    },
  };
}

function bigOQuestion(): Question {
  const ops: [string, string, string][] = [
    ['readMax() (peek at the max) on a max heap', 'O(1)', 'The max is always A[0].'],
    ['insert(value) on a heap, worst case', 'O(log N)', 'Append, then percolate up one root-to-leaf path: ≤ ⌊log₂ N⌋ swaps.'],
    ['extract-max() on a max heap, worst case', 'O(log N)', 'Last element to the root, percolate down one path.'],
    ['build-heap (heapify) of N values with the bottom-up algorithm', 'O(N)', 'Σ over heights of N/2^(h+1)·h = O(N).'],
    ['inserting N values into an empty heap one at a time, worst case', 'O(N log N)', 'N inserts × O(log N) each (e.g. ascending values into a max heap).'],
    ['heapsort of N values, worst case', 'O(N log N)', 'O(N) build + N extractions × O(log N).'],
    ['find(value) in a heap, worst case', 'O(N)', 'Heap order says nothing about where a non-root value is; scan the array.'],
    ['finding the minimum in a max heap', 'O(N)', 'The min is one of the ~N/2 leaves; check them all → O(N/2) = O(N).'],
    ['increase-key(i, amount) on a max heap, worst case', 'O(log N)', 'Percolate up from i.'],
  ];
  const [op, right, why] = pick(ops);
  const { options, answer } = orderedChoices(BIG_O.slice(0, 5), [right]);
  return {
    id: uid('heaps'),
    topic: 'heaps',
    points: 3,
    prompt: `What is the tight upper bound O() for ${op}? (N = number of elements.)`,
    multi: false,
    options,
    answer,
    hint: 'How many root-to-leaf paths does it walk, and how long is one path in a complete tree?',
    solution: {
      why: 'A heap of N nodes is a complete binary tree of height ⌊log₂ N⌋. One percolate is O(log N); operations that touch one path cost that.',
      steps: [why],
      answer: right,
      next: 'Heap cheat sheet: readMax O(1) · insert/extract/changeKey O(log N) · buildHeap O(N) · heapsort O(N log N) · find O(N).',
    },
  };
}

const BANK: Static[] = [
  {
    prompt: 'Which two properties define a binary max heap? Select all that apply.',
    right: ['Shape: it is a complete binary tree (every level full except possibly the last, which is filled left to right)', 'Order: every node’s key is ≥ the keys of its children'],
    wrong: ['Every node’s left child is smaller than its right child', 'An inorder traversal visits the keys in sorted order', 'Every root-to-leaf path has the same length'],
    multi: true,
    hint: 'One property is about the *shape*, one about the *keys*. The BST property is not one of them.',
    solution: {
      why: 'Completeness lets the heap live in an array with no gaps or pointers, and guarantees height ⌊log₂ N⌋. Heap order puts the max at the root. There is no left/right order between siblings.',
      steps: ['BST: left < node < right. Heap: parent ≥ children. Different!', '“All paths the same length” would be a perfect tree; heaps only need complete.'],
      answer: 'Shape (complete) and order (parent ≥ children)',
      next: 'If either property breaks, fix it: insert/extract keep the shape and then percolate to restore order.',
    },
  },
  {
    prompt: 'Why is a binary heap stored in an array instead of with nodes and pointers?',
    right: ['A complete tree has no gaps level by level, so parent/child positions are simple index arithmetic; no pointer space, and the next free slot is just A[size]'],
    wrong: ['Arrays let us binary search the heap in O(log N)', 'Pointers can’t represent a tree with two children', 'Arrays keep the values sorted automatically'],
    hint: 'What makes 2i+1 and 2i+2 always work?',
    solution: {
      why: 'Because the tree is complete, level-order positions fill the array with no holes. Children of i are at 2i+1, 2i+2 (root 0); parent is ⌊(i−1)/2⌋. Finding the “last” node (needed by insert and extract) is O(1): it’s A[size−1].',
      steps: ['A heap is not sorted, so binary search doesn’t apply.'],
      answer: 'The first one',
      next: 'Root at 1 version (some books): children 2i, 2i+1, parent ⌊i/2⌋. Always check which one a question uses.',
    },
  },
  {
    prompt: 'When should you use percolate-up and when percolate-down? Select all correct statements.',
    right: [
      'insert() uses percolate-up from the new last slot',
      'extract-max() uses percolate-down from the root after moving the last element there',
      'increase-key() on a max heap uses percolate-up',
      'build-heap (heapify) uses percolate-down on every non-leaf, from the bottom up',
    ],
    wrong: ['decrease-key() on a max heap uses percolate-up'],
    multi: true,
    hint: 'A value moves toward where it belongs: in a max heap big values rise, small values sink.',
    solution: {
      why: 'Percolate-up fixes a node that might be too big for its parent (max heap). Percolate-down fixes a node that might be too small for its children.',
      steps: ['New leaf (insert) → only its parent can be wrong → up.', 'New root (extract) → only its children can be wrong → down.', 'Bigger key (max heap) → up; smaller key → down.', 'Build-heap: each subtree root might be too small → down.'],
      answer: 'All but the decrease-key one',
      next: 'Min heap: swap the words “increase” and “decrease”.',
    },
  },
  {
    prompt: 'Why is bottom-up build-heap O(N) while inserting the N values one at a time is O(N log N)?',
    right: ['Build-heap percolates *down*, so the many nodes near the bottom move only a little; inserts percolate *up*, so the many nodes near the bottom may each travel the full height'],
    wrong: ['Build-heap skips half of the values', 'Build-heap uses a faster comparison', 'They are both O(N log N); build-heap only has a smaller constant'],
    hint: 'Half the nodes are leaves. How far does a leaf travel when it percolates down? When it percolates up?',
    solution: {
      why: 'Work for a node = the distance it can move. Percolating down, a node at height h moves ≤ h; N/2 leaves have h = 0, N/4 have h = 1 … total Σ N·h/2^(h+1) = O(N). Percolating up, a leaf can move ⌊log N⌋ levels, and there are N/2 leaves → O(N log N).',
      steps: ['Sum: N(0/2 + 1/4 + 2/8 + 3/16 + …) = N·1 = O(N).'],
      answer: 'The first one',
      next: 'Exam Q13 uses the same sum: average decrease-key on a random index is O(1).',
    },
  },
  {
    prompt: 'In a binary max heap with N distinct values, where can the smallest value be?',
    right: ['At any leaf, indices ⌊N/2⌋ through N−1 (root at 0)'],
    wrong: ['Always at A[N−1]', 'Always at A[1] or A[2]', 'Anywhere in the array'],
    hint: 'Can the smallest value have a child?',
    solution: {
      why: 'A node with a child must be ≥ that child, so the minimum can’t have children: it must be a leaf. In a complete tree the leaves are the last ⌈N/2⌉ positions, and the min can be at any of them.',
      steps: ['N = 7: leaves are indices 3, 4, 5, 6.', 'Finding the min in a max heap = scan the leaves = O(N).'],
      answer: 'At any leaf',
      next: 'This is why a max heap can’t do extract-min efficiently (exam Q10).',
    },
  },
  {
    prompt: 'What is the height of a binary heap with N elements?',
    right: ['⌊log₂ N⌋ edges'],
    wrong: ['N − 1', '⌈N/2⌉', 'It depends on the order of insertion; it could be N − 1'],
    hint: 'A heap is always complete. How many nodes fit in a complete tree of height h?',
    solution: {
      why: 'A complete tree of height h has between 2^h and 2^(h+1) − 1 nodes, so h = ⌊log₂ N⌋. Unlike a BST, the insertion order can never make a heap tall.',
      steps: ['N = 1 → 0, N = 2..3 → 1, N = 4..7 → 2, N = 8..15 → 3.'],
      answer: '⌊log₂ N⌋',
      next: 'This guaranteed height is why every heap operation is O(log N) worst case.',
    },
  },
  {
    prompt: 'Which statements about heapsort are true? Select all that apply.',
    right: ['It runs in O(N log N) in the best, average and worst case', 'It sorts in place with O(1) extra space', 'It is not stable'],
    wrong: ['It runs in O(N) because build-heap is O(N)', 'It needs O(N) extra space for a second array', 'To sort ascending in place you should build a min heap'],
    multi: true,
    hint: 'Build-heap is only the first phase. And where do extracted values go?',
    solution: {
      why: 'Build O(N), then N−1 rounds of swap + percolate-down O(log N) each. Extracted maxes go into the freed slot at the end of the array, so no second array is needed. Long-distance swaps can reorder equal keys → not stable.',
      steps: ['Ascending in place → max heap (the max goes to the end first).', 'A min heap would leave the smallest at the end → descending.'],
      answer: 'O(N log N) always, in place, not stable',
      next: 'Compare: merge sort is stable but O(N) extra space; quicksort is in place but O(N²) worst case; heapsort is in place and O(N log N) worst case.',
    },
  },
  {
    prompt: 'A priority queue needs insert, readMax and extractMax. Why is a binary heap a better choice than a sorted array?',
    right: ['A heap does insert in O(log N); a sorted array needs O(N) to shift elements for each insert'],
    wrong: ['A sorted array can’t find the max in O(1)', 'A heap uses less memory than an array', 'A heap supports find(value) in O(log N)'],
    hint: 'Both can read the max in O(1). Compare insert.',
    solution: {
      why: 'Sorted array: readMax O(1), extractMax O(1) (take from the end), but insert must shift up to N elements → O(N). Heap: O(1), O(log N), O(log N). Over many mixed operations the heap wins.',
      steps: ['Unsorted array: insert O(1) but extractMax O(N).', 'Heap balances both at O(log N).'],
      answer: 'The first one',
      next: 'Huffman’s algorithm uses exactly this: a min priority queue (min heap) of trees.',
    },
  },
  {
    prompt: 'What is the average-case cost of insert() into a binary heap built from random values?',
    right: ['O(1): a random new value usually belongs near the bottom, so it percolates up only a constant number of levels on average'],
    wrong: ['O(log N), the same as the worst case', 'O(N)', 'O(N log N)'],
    hint: 'Half the nodes in a heap are leaves. Where does a random new value most likely belong?',
    solution: {
      why: 'Like exam Q13’s decrease-key: most of a heap’s values live in the bottom levels, so a random new value only has to climb a few levels. The expected number of swaps is a constant (about 1.6). The worst case (a new max) is still O(log N).',
      steps: ['Worst case: inserting a new maximum climbs all ⌊log₂ N⌋ levels.', 'Average: constant.'],
      answer: 'O(1)',
      next: 'When a question says “average/expected”, think about where a *random* element sits in the heap.',
    },
  },
];

export const heapQuestions = { insertQuestion, extractQuestion, buildQuestion, heapsortQuestion, indexQuestion, validQuestion, changeKeyQuestion, whereQuestion, bigOQuestion };

export const genHeaps = makeTopic('heaps', BANK, [insertQuestion, extractQuestion, buildQuestion, heapsortQuestion, indexQuestion, validQuestion, changeKeyQuestion, whereQuestion, bigOQuestion], 0.35);
