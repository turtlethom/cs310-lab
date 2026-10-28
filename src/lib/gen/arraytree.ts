import { build, height, levelorder, inorder, preorder, toArray } from '../bst';
import type { Key, Question, TreeNode } from '../types';
import { choices, distinct, pick, randInt, uid } from '../util';
import { makeTopic, type Static } from './common';

type Base = 0 | 1;

const F = {
  0: { left: '2i + 1', right: '2i + 2', parent: '⌊(i − 1) / 2⌋', l: (i: number) => 2 * i + 1, r: (i: number) => 2 * i + 2, p: (i: number) => Math.floor((i - 1) / 2) },
  1: { left: '2i', right: '2i + 1', parent: '⌊i / 2⌋', l: (i: number) => 2 * i, r: (i: number) => 2 * i + 1, p: (i: number) => Math.floor(i / 2) },
};

const baseText = (b: Base) => (b === 0 ? 'The root is stored at index 0.' : 'The root is stored at index 1 (index 0 is unused).');

/** A complete tree of letters stored in level order. */
function letterArray(n: number, base: Base): (Key | null)[] {
  const letters = 'ABCDEFGHIJKLMNOP'.slice(0, n).split('');
  return base === 0 ? letters : [null, ...letters];
}

function letterTree(cells: (Key | null)[], base: Base): TreeNode | null {
  const at = (i: number): TreeNode | null =>
    i < cells.length && cells[i] !== null ? { key: cells[i]!, left: at(F[base].l(i)), right: at(F[base].r(i)) } : null;
  return at(base);
}

function relationQuestion(): Question {
  const base: Base = pick([0, 1]);
  const n = randInt(9, 14);
  const cells = letterArray(n, base);
  const rel = pick(['left', 'right', 'parent'] as const);
  const valid = cells
    .map((_, i) => i)
    .filter((i) => cells[i] !== null && (rel === 'parent' ? i > base : F[base][rel === 'left' ? 'l' : 'r'](i) < cells.length));
  const i = pick(valid);
  const j = rel === 'left' ? F[base].l(i) : rel === 'right' ? F[base].r(i) : F[base].p(i);
  const other = (b: Base) => (rel === 'left' ? F[b].l(i) : rel === 'right' ? F[b].r(i) : F[b].p(i));
  const wrongIdx = [other(base === 0 ? 1 : 0), j + 1, j - 1, rel === 'parent' ? i - 1 : 2 * i, i + 1, i * 2 + 3];
  const name = (k: number) => `${cells[k] ?? '—'} (index ${k})`;
  const right = name(j);
  const wrong = wrongIdx.filter((k) => k >= base && k < cells.length && k !== j).map(name);
  const { options, answer } = choices([right], wrong, 4);
  const askByIndex = Math.random() < 0.5;
  const label = askByIndex ? `the node at index ${i}` : `node ${cells[i]}`;
  return {
    id: uid('arraytree'),
    topic: 'arraytree',
    points: 3,
    prompt: `A complete binary tree is stored in an array in level order. ${baseText(base)} The array is shown below. What is the ${rel === 'parent' ? 'parent' : `${rel} child`} of ${label}?`,
    figure: { kind: 'array', cells, marks: base === 1 ? { 0: 'unused' } : undefined },
    multi: false,
    options,
    answer,
    hint: `${baseText(base)} Use the ${base === 0 ? '0-based' : '1-based'} formula; the other convention's formula gives a classic wrong answer.`,
    solution: {
      why: `Root at index ${base}: left(i) = ${F[base].left}, right(i) = ${F[base].right}, parent(i) = ${F[base].parent}.`,
      steps: [
        `${cells[i]} is at index i = ${i}.`,
        rel === 'left' ? `left = 2·${i}${base === 0 ? ' + 1' : ''} = ${j}` : rel === 'right' ? `right = 2·${i} + ${base === 0 ? 2 : 1} = ${j}` : `parent = ${base === 0 ? `⌊(${i} − 1) / 2⌋` : `⌊${i} / 2⌋`} = ${j}`,
        `array[${j}] = ${cells[j]}.`,
      ],
      answer: right,
      next: 'Root at 0: 2i+1, 2i+2, (i−1)/2. Root at 1: 2i, 2i+1, i/2. Check with the root: its left child must be the next index.',
      figures: [{ kind: 'tree', root: letterTree(cells, base), highlight: [cells[i]!, cells[j]!] }],
    },
  };
}

function formulaQuestion(): Question {
  const base: Base = pick([0, 1]);
  const i = randInt(3, 40);
  const rel = pick(['left', 'right', 'parent'] as const);
  const j = rel === 'left' ? F[base].l(i) : rel === 'right' ? F[base].r(i) : F[base].p(i);
  const o: Base = base === 0 ? 1 : 0;
  const alt = rel === 'left' ? F[o].l(i) : rel === 'right' ? F[o].r(i) : F[o].p(i);
  const { options, answer } = choices([String(j)], [String(alt), String(j + 1), String(j - 1), String(rel === 'parent' ? Math.floor(i / 2) + 1 : 2 * i + 3)], 4);
  return {
    id: uid('arraytree'),
    topic: 'arraytree',
    points: 3,
    prompt: `A binary tree is stored in an array. ${baseText(base)} What is the index of the ${rel === 'parent' ? 'parent' : `${rel} child`} of the node at index ${i}?`,
    multi: false,
    options,
    answer,
    hint: 'Sanity check your formula on the root and its two children first.',
    solution: {
      why: `Root at index ${base}: left(i) = ${F[base].left}, right(i) = ${F[base].right}, parent(i) = ${F[base].parent} (integer division).`,
      steps: [`${rel}(${i}) = ${rel === 'left' ? F[base].left : rel === 'right' ? F[base].right : F[base].parent} with i = ${i} → ${j}.`, `Check with the root: root ${base} → left ${F[base].l(base)}, right ${F[base].r(base)}.`],
      answer: String(j),
      next: 'Root at 0: 2i+1 / 2i+2 / (i−1)/2. Root at 1: 2i / 2i+1 / i/2.',
    },
  };
}

function smallTree(): TreeNode | null {
  for (;;) {
    const ks = distinct(randInt(5, 7), 1, 30);
    const t = build(ks);
    const h = height(t);
    if (h >= 3 && h <= 4) return t;
  }
}

const fmtArr = (a: (Key | null)[]) => '[' + a.map((x) => (x === null ? '—' : x)).join(', ') + ']';

function toArrayQuestion(): Question {
  const base: Base = pick([0, 1]);
  const t = smallTree();
  const arr = toArray(t, base);
  const lv = levelorder(t);
  const pad = (xs: (Key | null)[]) => (base === 1 ? [null, ...xs] : xs);
  const right = fmtArr(arr);
  const wrong = [fmtArr(pad(lv)), fmtArr(pad(preorder(t))), fmtArr(pad(inorder(t))), fmtArr(toArray(t, base === 0 ? 1 : 0))];
  const { options, answer } = choices([right], wrong, 4);
  return {
    id: uid('arraytree'),
    topic: 'arraytree',
    points: 4,
    prompt: `The binary tree shown is stored in an array using the child-index formulas, with "—" marking an empty slot. ${baseText(base)} Which array represents it (up to the last used slot)?`,
    figure: { kind: 'tree', root: t },
    multi: false,
    options,
    answer,
    hint: 'Place the root, then put each child at its formula index. Missing children leave holes; the array is NOT just the level-order list.',
    solution: {
      why: `Every node at index i puts its children at ${F[base].left} and ${F[base].right}, whether they exist or not. Missing nodes leave empty slots.`,
      steps: placementSteps(t, base),
      answer: right,
      next: 'Only a complete tree fills the array without gaps. Skinny trees waste lots of slots (a stick of height h needs about 2ʰ slots).',
    },
  };
}

function placementSteps(t: TreeNode | null, base: Base): string[] {
  const steps: string[] = [];
  const go = (n: TreeNode | null, i: number) => {
    if (!n) return;
    steps.push(`${n.key} → index ${i}${n.left || n.right ? ` (children at ${F[base].l(i)}, ${F[base].r(i)})` : ''}`);
    go(n.left, F[base].l(i));
    go(n.right, F[base].r(i));
  };
  go(t, base);
  return steps;
}

function slotsQuestion(): Question {
  const t = smallTree();
  const arr = toArray(t, 0);
  const need = arr.length;
  const { options, answer } = choices([String(need)], [String(levelorder(t).length), String(2 ** height(t) - 1 === need ? need + 1 : 2 ** height(t) - 1), String(need - 1), String(need + 2)], 4);
  return {
    id: uid('arraytree'),
    topic: 'arraytree',
    points: 3,
    prompt: 'The binary tree shown is stored in an array with the root at index 0 (left = 2i + 1, right = 2i + 2). What is the smallest array size that can hold it?',
    figure: { kind: 'tree', root: t },
    multi: false,
    options,
    answer,
    hint: 'Find the index of every node; the deepest, right-most ones decide the size.',
    solution: {
      why: 'The array must reach the largest index any node uses. Gaps in the tree still take up slots.',
      steps: [...placementSteps(t, 0), `Largest index = ${need - 1} → size ${need}.`],
      answer: String(need),
      next: 'Size = largest used index + 1 (root at 0). A perfect tree of height h uses exactly 2ʰ − 1 slots.',
    },
  };
}

const BANK: Static[] = [
  {
    prompt: 'Which statements about array-based vs linked (pointer-based) binary trees are true? Select all correct answers.',
    right: ['An array-based tree stores no child pointers; children are found with index arithmetic', 'A complete tree fits in an array with no empty slots', 'A very unbalanced tree can waste a huge number of array slots'],
    wrong: ['An array-based tree always uses less memory than a linked tree', 'In an array-based tree, finding the parent of a node is O(log N)', 'A linked tree needs O(2ᴺ) extra space for pointers'],
    hint: 'Think about a complete tree vs a stick (every node only has a right child).',
    solution: {
      why: 'Array trees trade pointers for index math. Complete trees pack perfectly; skinny trees leave most slots empty (a right stick of height h needs about 2ʰ slots for h nodes).',
      steps: ['parent/child = O(1) index arithmetic.', 'Linked tree: 2 pointers per node → O(N) extra.'],
      answer: 'The first three',
      next: 'Array representation is great for complete trees, terrible for skinny ones.',
    },
  },
  {
    prompt: 'A tree is a "right stick": every node has only a right child, and there are 4 nodes. Stored in an array with the root at index 0, what is the index of the 4th (deepest) node?',
    order: ['3', '6', '14', '15'],
    right: ['14'],
    wrong: [],
    hint: 'Right child of i is 2i + 2. Apply it three times starting from 0.',
    solution: {
      why: 'Following right children: 0 → 2 → 6 → 14.',
      steps: ['0 → 2·0 + 2 = 2', '2 → 2·2 + 2 = 6', '6 → 2·6 + 2 = 14', 'So 15 slots hold just 4 nodes.'],
      answer: '14',
      next: 'Right stick (root at 0): indices 0, 2, 6, 14, 30 … = 2ᵏ⁺¹ − 2.',
    },
  },
  {
    prompt: 'In an array-based binary tree with the root at index 1, how can you tell that the node at index i is a leaf, if the tree is complete and has N nodes (stored at indices 1…N)?',
    right: ['2i > N'],
    wrong: ['2i + 1 > N', 'i > N / 4', 'i == N'],
    hint: 'A leaf has no left child. Where would its left child be?',
    solution: {
      why: 'Left child of i is 2i. If 2i is past the last used index N, there is no left child — and in a complete tree, no left child means no right child either.',
      steps: ['Leaves are indices ⌊N/2⌋ + 1 … N.', '(Root at 0: leaf ⇔ 2i + 1 ≥ N.)'],
      answer: '2i > N',
      next: 'Check the left child index against the size.',
    },
  },
];

export const genArrayTree = makeTopic('arraytree', BANK, [relationQuestion, relationQuestion, formulaQuestion, toArrayQuestion, slotsQuestion], 0.25);
export { relationQuestion, formulaQuestion, toArrayQuestion };
