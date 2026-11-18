import type { Question, TreeNode } from '../types';
import { choices, pick, randInt, shuffle, uid } from '../util';
import { makeTopic, type Static } from './common';

type HNode = { w: number; sym?: string; left?: HNode; right?: HNode };

export type Huff = { syms: string[]; freq: Record<string, number>; root: HNode; codes: Record<string, string>; merges: string[] };

const SYMBOL_SETS = [
  ['a', 'b', 'c', 'd', 'e', 'f'],
  ['A', 'E', 'I', 'O', 'U', 'Y'],
  ['r', 's', 't', 'l', 'n', 'e'],
  ['p', 'q', 'x', 'y', 'z', 'w'],
];

/** Build with "smaller weight → left (0)". Returns null if any choice was a tie. */
export function buildHuffman(syms: string[], freq: Record<string, number>): Huff | null {
  let pool: HNode[] = syms.map((s) => ({ w: freq[s], sym: s }));
  const merges: string[] = [];
  const label = (n: HNode) => (n.sym ? `${n.sym}:${n.w}` : `(${n.w})`);
  while (pool.length > 1) {
    pool.sort((a, b) => a.w - b.w);
    if (pool[0].w === pool[1].w || (pool.length > 2 && pool[1].w === pool[2].w)) return null;
    const [a, b] = pool;
    const m: HNode = { w: a.w + b.w, left: a, right: b };
    merges.push(`Take the two smallest: ${label(a)} and ${label(b)} → new node (${m.w}), ${label(a)} on the left.`);
    pool = [m, ...pool.slice(2)];
  }
  const codes: Record<string, string> = {};
  const walk = (n: HNode, c: string) => {
    if (n.sym) codes[n.sym] = c || '0';
    else {
      walk(n.left!, c + '0');
      walk(n.right!, c + '1');
    }
  };
  walk(pool[0], '');
  return { syms, freq, root: pool[0], codes, merges };
}

export function randomHuffman(n = randInt(4, 6)): Huff {
  for (;;) {
    const syms = pick(SYMBOL_SETS).slice(0, n);
    const freq: Record<string, number> = {};
    for (const s of syms) freq[s] = randInt(1, 30);
    const h = buildHuffman(syms, freq);
    if (h && new Set(Object.values(h.codes).map((c) => c.length)).size > 1) return h;
  }
}

export function toTree(n: HNode, path = ''): TreeNode {
  return {
    key: path || 'root',
    label: n.sym ? `${n.sym}:${n.w}` : `${n.w}`,
    left: n.left ? toTree(n.left, path + '0') : null,
    right: n.right ? toTree(n.right, path + '1') : null,
  };
}

const total = (h: Huff) => h.syms.reduce((s, x) => s + h.freq[x] * h.codes[x].length, 0);
const freqText = (h: Huff) => h.syms.map((s) => `${s}: ${h.freq[s]}`).join(', ');
const CONV = 'When merging, the smaller-weight subtree becomes the left child; left edges are 0 and right edges are 1.';

const solFigure = (h: Huff) => [{ kind: 'tree' as const, root: toTree(h.root), edgeLabels: true, caption: 'Huffman tree (leaves are symbol:frequency, internal nodes are summed weights)' }];

function totalBitsQuestion(): Question {
  const h = randomHuffman();
  const t = total(h);
  const count = h.syms.reduce((s, x) => s + h.freq[x], 0);
  const fixed = Math.ceil(Math.log2(h.syms.length)) * count;
  const { options, answer } = choices([String(t)], [String(fixed), String(t + randInt(1, 6)), String(t - randInt(1, 6)), String(count), String(t + count)], 4);
  return {
    id: uid('huffman'),
    topic: 'huffman',
    points: 4,
    prompt: `A message uses symbols with these frequencies — ${freqText(h)}. How many bits does the whole message take when encoded with a Huffman code built from these frequencies?`,
    multi: false,
    options,
    answer,
    hint: 'Build the tree by repeatedly merging the two smallest weights. Then total bits = Σ frequency × code length (depth of the leaf).',
    solution: {
      why: 'Huffman\'s greedy algorithm: put every symbol in a pool, repeatedly merge the two smallest weights into a new node with their sum. Each symbol\'s code length is its leaf\'s depth.',
      steps: [...h.merges, ...h.syms.map((s) => `${s}: code ${h.codes[s]} (${h.codes[s].length} bits) × ${h.freq[s]} = ${h.codes[s].length * h.freq[s]}`), `Total = ${t} bits. (Fixed-length would need ${Math.ceil(Math.log2(h.syms.length))} bits × ${count} = ${fixed}.)`],
      answer: String(t),
      next: 'Total bits = Σ freq × depth. Shortcut: it also equals the sum of all internal-node weights.',
      figures: solFigure(h),
    },
  };
}

function codeLengthQuestion(): Question {
  const h = randomHuffman();
  const s = pick(h.syms);
  const len = h.codes[s].length;
  const { options, answer } = choices([String(len)], ['1', '2', '3', '4', '5', String(Math.ceil(Math.log2(h.syms.length)))], 4);
  return {
    id: uid('huffman'),
    topic: 'huffman',
    points: 3,
    prompt: `A Huffman tree is built for symbols with frequencies — ${freqText(h)}. How many bits long is the code for '${s}'?`,
    multi: false,
    options,
    answer,
    hint: 'Code length = depth of the leaf. Build the tree bottom-up by merging the two smallest each time.',
    solution: {
      why: 'Each merge adds one level above the two merged subtrees, so symbols merged early (rare ones) end up deep and get long codes.',
      steps: [...h.merges, `'${s}' ends up at depth ${len}: code ${h.codes[s]}.`],
      answer: String(len),
      next: 'Rare → deep → long code. Frequent → shallow → short code.',
      figures: solFigure(h),
    },
  };
}

function codeQuestion(): Question {
  const h = randomHuffman();
  const s = pick(h.syms);
  const c = h.codes[s];
  const flip = c
    .split('')
    .map((b) => (b === '0' ? '1' : '0'))
    .join('');
  const others = h.syms.filter((x) => x !== s).map((x) => h.codes[x]);
  const { options, answer } = choices([c], [flip, c.split('').reverse().join(''), ...others], 4);
  return {
    id: uid('huffman'),
    topic: 'huffman',
    points: 4,
    prompt: `Build a Huffman tree for the frequencies ${freqText(h)}. ${CONV} What is the code for '${s}'?`,
    multi: false,
    options,
    answer,
    hint: 'Read the code from the root down to the leaf: 0 for each left step, 1 for each right step.',
    solution: {
      why: 'A symbol\'s code is the path from the root to its leaf.',
      steps: [...h.merges, `Path to '${s}': ${c.split('').map((b) => (b === '0' ? 'left' : 'right')).join(', ')} → ${c}.`],
      answer: c,
      next: 'Code = root-to-leaf path. Read top-down (the first merge is at the bottom).',
      figures: solFigure(h),
    },
  };
}

function decodeQuestion(): Question {
  const h = randomHuffman();
  const msg = Array.from({ length: randInt(3, 5) }, () => pick(h.syms));
  const bits = msg.map((s) => h.codes[s]).join('');
  const right = msg.join('');
  const wrong = [shuffle(msg).join(''), [...msg].reverse().join(''), msg.map(() => pick(h.syms)).join(''), msg.slice(1).join('') + pick(h.syms)];
  // a message like "lll" makes the shuffles/reversal equal the answer, so top up with other strings
  for (let g = 0; new Set(wrong.filter((w) => w !== right)).size < 3 && g < 200; g++) wrong.push(msg.map(() => pick(h.syms)).join(''));
  const { options, answer } = choices([right], wrong, 4);
  const table = h.syms.map((s) => `${s} = ${h.codes[s]}`).join(', ');
  return {
    id: uid('huffman'),
    topic: 'huffman',
    points: 3,
    prompt: `A Huffman code is: ${table}. Decode the bit string ${bits}.`,
    multi: false,
    options,
    answer,
    hint: 'Read bits from the left until they match exactly one code — no code is a prefix of another, so there is never a choice.',
    solution: {
      why: 'Huffman codes are prefix-free (no code is the start of another), so you can decode greedily left to right: as soon as the bits so far match a code, that is the symbol. In the tree: start at the root, go left/right per bit, output at a leaf, jump back to the root.',
      steps: msg.map((s) => `${h.codes[s]} → ${s}`),
      answer: right,
      next: 'Decode: walk the tree bit by bit; at a leaf, output and restart at the root.',
      figures: solFigure(h),
    },
  };
}

const BANK: Static[] = [
  {
    prompt: 'Which of these code sets is a valid prefix code (could come from a Huffman tree)?',
    right: ['a = 0, b = 10, c = 110, d = 111'],
    wrong: ['a = 0, b = 01, c = 110, d = 111', 'a = 1, b = 10, c = 100, d = 101', 'a = 00, b = 0, c = 11, d = 10'],
    hint: 'Look for a code that is the beginning of another code.',
    solution: {
      why: 'Prefix-free: no code is a prefix of another. Every Huffman code has this property because symbols sit only at leaves.',
      steps: ['a = 0, b = 01, …: 0 is a prefix of 01. ✘', 'a = 1, b = 10, …: 1 is a prefix of 10. ✘', 'a = 00, b = 0, …: 0 is a prefix of 00. ✘', 'a = 0, b = 10, c = 110, d = 111: no code starts another. ✔'],
      answer: 'a = 0, b = 10, c = 110, d = 111',
      next: 'Symbols only at leaves ⇒ prefix-free ⇒ decodes without separators.',
    },
  },
  {
    prompt: 'Which statements about Huffman trees are true? Select all correct answers.',
    right: ['Symbols are stored only at the leaves', 'More frequent symbols get codes that are no longer than less frequent symbols\' codes', 'Every internal node has exactly two children (the tree is full)', 'With n symbols, the tree has n − 1 internal nodes'],
    wrong: ['A Huffman tree is a binary search tree', 'Every symbol gets a code of the same length', 'The algorithm merges the two largest weights first'],
    hint: 'How is each internal node created?',
    solution: {
      why: 'Every merge makes one internal node with exactly two children, so n leaves need n − 1 merges. Merging the two *smallest* first pushes rare symbols deep.',
      steps: ['It is not a BST: there is no key ordering.', 'Equal code lengths is what a fixed-length code does.'],
      answer: 'The first four',
      next: 'Huffman: greedy, two smallest, full tree, n − 1 merges, prefix-free.',
    },
  },
  {
    prompt: 'What is the main goal of Huffman coding?',
    right: ['Minimize the total number of bits needed to encode a message, given symbol frequencies'],
    wrong: ['Make search for a symbol O(log N)', 'Keep the tree balanced', 'Give every symbol a code of the same length so decoding is easy'],
    hint: 'Compare it to ASCII, where every character takes 8 bits.',
    solution: {
      why: 'Huffman produces an optimal prefix code: frequent symbols get short codes, rare ones long codes, so Σ freq × length is as small as possible.',
      steps: ['Fixed-length codes use ⌈log₂ n⌉ bits for every symbol.', 'Huffman beats or ties that.'],
      answer: 'Minimize total bits',
      next: 'Huffman = compression via variable-length, prefix-free codes.',
    },
  },
  {
    prompt: 'To decode a Huffman-encoded file, what does the decoder need besides the bits?',
    right: ['The code table or tree (or the frequencies used to build it)'],
    wrong: ['Nothing — the bits alone are enough', 'The original file', 'The length of each code word as a separator between symbols'],
    hint: 'Different frequencies give different trees.',
    solution: {
      why: 'The codes depend on the frequencies, so the decoder must get the tree, the table, or the frequencies to rebuild the same tree. No separators are needed because the code is prefix-free.',
      steps: ['Compressed file = header (tree/frequencies) + bits.'],
      answer: 'The tree / table / frequencies',
      next: 'Encoder and decoder must use the same tree.',
    },
  },
];

export const genHuffman = makeTopic('huffman', BANK, [totalBitsQuestion, codeLengthQuestion, codeQuestion, decodeQuestion], 0.3);
export { totalBitsQuestion, codeLengthQuestion, decodeQuestion };
