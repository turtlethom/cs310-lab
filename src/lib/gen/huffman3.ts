// Exam 3 Huffman questions: purpose, first merge from a percentage table, tree shape.
// Mixed with the Exam 2 Huffman generator (codes, total bits, decoding).
import type { Question } from '../types';
import { buildHuffman, genHuffman, toTree } from './huffman';
import { fromStatic, type Static } from './common';
import { choices, pick, shuffle, uid } from '../util';

const LETTER_SETS = ['LMNOPQRS', 'ABCDEFGH', 'TUVWXYZ', 'DEFGHIJK'];

function percentTable(n: number): Record<string, number> | null {
  const syms = pick(LETTER_SETS).slice(0, n).split('');
  for (let t = 0; t < 50; t++) {
    const raw = syms.map(() => 1 + Math.floor(Math.random() * 30));
    const sum = raw.reduce((a, b) => a + b, 0);
    const pct = raw.map((r) => Math.max(1, Math.round((r / sum) * 100)));
    const diff = 100 - pct.reduce((a, b) => a + b, 0);
    pct[pct.indexOf(Math.max(...pct))] += diff;
    if (new Set(pct).size === pct.length && Math.min(...pct) >= 1) return Object.fromEntries(syms.map((s, i) => [s, pct[i]]));
  }
  return null;
}

function firstMergeQuestion(): Question {
  let f: Record<string, number> | null = null;
  while (!f) f = percentTable(pick([6, 7, 8]));
  const syms = Object.keys(f);
  const byW = [...syms].sort((a, b) => f![a] - f![b]);
  const right = `${byW[0]} and ${byW[1]}`;
  const top = byW.slice(-2);
  const wrong = [`${top[0]} and ${top[1]}`, `${byW[1]} and ${byW[2]}`, `${byW[0]} and ${byW[byW.length - 1]}`, 'Any pair can be merged first; the result is equally good'];
  const { options, answer } = choices([right], wrong, 4);
  return {
    id: uid('huffman'),
    topic: 'huffman',
    points: 4,
    prompt: 'A Huffman tree is built for characters with these frequencies. Which two characters are combined into a subtree first?',
    figure: { kind: 'table', head: ['char', 'freq'], rows: syms.map((s) => [s, `${f![s]}%`]) },
    multi: false,
    options,
    answer,
    hint: 'Greedy: always take the two smallest weights out of the priority queue.',
    solution: {
      why: 'Huffman’s algorithm starts with every character as a one-node tree in a min priority queue. Each step removes the two smallest and joins them. The rarest characters get merged first, so they end up deepest (longest codes).',
      steps: [`Sorted: ${byW.map((s) => `${s} ${f![s]}%`).join(', ')}.`, `Two smallest: ${right} → new node ${f[byW[0]] + f[byW[1]]}%.`],
      answer: right,
      next: 'The two *most* frequent are merged last and sit closest to the root.',
    },
  };
}

function codeLengthCompareQuestion(): Question {
  for (;;) {
    const syms = pick(LETTER_SETS).slice(0, 5).split('');
    const freq: Record<string, number> = {};
    for (const s of syms) freq[s] = 1 + Math.floor(Math.random() * 40);
    const h = buildHuffman(syms, freq);
    if (!h) continue;
    const byW = [...syms].sort((a, b) => freq[b] - freq[a]);
    const hi = byW[0];
    const lo = byW[byW.length - 1];
    if (h.codes[hi].length === h.codes[lo].length) continue;
    const right = `'${hi}' gets a code no longer than '${lo}'`;
    const { options, answer } = choices([right], [`'${lo}' gets a shorter code than '${hi}'`, 'Every character gets a code of the same length', `'${hi}' and '${lo}' must share a prefix`], 4);
    return {
      id: uid('huffman'),
      topic: 'huffman',
      points: 3,
      prompt: `Frequencies: ${syms.map((s) => `${s}: ${freq[s]}`).join(', ')}. Without building the whole tree, which statement must be true of the Huffman code?`,
      multi: false,
      options,
      answer,
      hint: 'Rare characters are merged early. Being merged early means ending up … deep or shallow?',
      solution: {
        why: 'A more frequent character is never deeper in a Huffman tree than a less frequent one. That is exactly where the savings come from.',
        steps: [`Here: '${hi}' → ${h.codes[hi]} (${h.codes[hi].length} bits), '${lo}' → ${h.codes[lo]} (${h.codes[lo].length} bits).`],
        answer: right,
        next: 'Code length = depth of the leaf. More frequent → shallower (or equal).',
        figures: [{ kind: 'tree', root: toTree(h.root), edgeLabels: true }],
      },
    };
  }
}

const BANK: Static[] = [
  {
    prompt: 'Which of these is a Huffman tree *not* designed for? Select all that apply.',
    right: ['Inserting, removing and finding characters by value like a dictionary', 'Keeping characters in sorted order like a BST', 'Encrypting a message so that it can’t be read'],
    wrong: ['Producing a variable-length, prefix-free code that compresses a message'],
    multi: true,
    hint: '“Not a general purpose container!” (from the exam notes).',
    solution: {
      why: 'A Huffman tree is built once from character frequencies and then used to read off a code table (and to decode). It has no insert/remove/find operations, no BST ordering, and offers no secrecy.',
      steps: ['Purpose: compression — frequent characters get short bit strings.'],
      answer: 'The three container/BST/encryption options',
      next: 'If a question says Huffman supports find() or O(log N) operations, that option is wrong.',
    },
  },
  {
    prompt: 'All 8 characters in a file appear equally often. How much does a Huffman code save compared with a 3-bit fixed-length code?',
    right: ['Nothing: the Huffman tree is perfectly balanced and every code is 3 bits'],
    wrong: ['About half the bits', 'One bit per character', 'It depends on the order the characters are merged'],
    hint: 'With equal weights, what shape does repeated “merge the two smallest” produce?',
    solution: {
      why: 'Equal frequencies give a balanced (here perfect) tree: every leaf at depth log₂ 8 = 3. That is exactly a fixed-length code. Huffman only helps when frequencies are uneven (exam Q28: you want a tall, lopsided tree).',
      steps: ['8 × 1/8 → merge pairs → 4 × 2/8 → 2 × 4/8 → root. All leaves at depth 3.'],
      answer: 'Nothing',
      next: 'Skewed frequencies → tall tree → big savings. Uniform frequencies → balanced tree → no savings.',
    },
  },
  {
    prompt: 'Why does a Huffman-encoded bit string need no separators between character codes?',
    right: ['The code is prefix-free: characters are only at leaves, so no code is the beginning of another code'],
    wrong: ['Every code has the same length', 'The decoder counts bits in groups of 8', 'Huffman codes always end with a 1'],
    hint: 'When decoding, when do you know a character is complete?',
    solution: {
      why: 'Decoding walks from the root: 0 = left, 1 = right. The moment you hit a leaf, that character is complete and you restart at the root. Because characters never sit on internal nodes, there’s never doubt about where a code ends.',
      steps: ['Codes {0, 01} are not prefix-free: “01” could be 0 then 1… or 01.'],
      answer: 'Prefix-free',
      next: 'Characters only at leaves ⇔ prefix-free.',
    },
  },
  {
    prompt: 'What data structure does Huffman’s algorithm use to repeatedly find the two lowest-frequency trees, and what is the total running time for n characters?',
    right: ['A min priority queue (binary min heap): n − 1 rounds of two extract-mins and one insert → O(n log n)'],
    wrong: ['A hash table: O(n)', 'A sorted linked list re-sorted every round: O(n log n) total', 'A max heap: O(n²)'],
    hint: 'Each round removes two minimums and inserts one new tree.',
    solution: {
      why: 'Build a min heap of n single-node trees (O(n)), then n − 1 rounds of extract-min, extract-min, insert, each O(log n).',
      steps: ['Total O(n log n).'],
      answer: 'Min heap, O(n log n)',
      next: 'This connects heaps (priority queues) and Huffman trees — both on Exam 3.',
    },
  },
];

let deck: Static[] = [];
export function genHuffman3(): Question {
  const r = Math.random();
  if (r < 0.3) {
    if (!deck.length) deck = shuffle(BANK);
    return fromStatic('huffman', deck.pop()!);
  }
  if (r < 0.5) return firstMergeQuestion();
  if (r < 0.6) return codeLengthCompareQuestion();
  return genHuffman();
}

export const huffman3Questions = { firstMergeQuestion, codeLengthCompareQuestion };
