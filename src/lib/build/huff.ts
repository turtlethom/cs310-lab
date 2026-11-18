// "Build it yourself" Huffman tree: the learner picks the two roots to combine at every step.
// Same convention as huffAnim.ts: the smaller weight becomes the left child (bit 0).
import { codesOf, count, label, leavesOf, merge, parseInput, show, totalBits, type Freq, type HN } from '../huffAnim';
import { pick, randInt, shuffle } from '../util';
import { mcq, type Mcq } from './quiz';

export type HuffState = { f: Freq; forest: HN[]; seq: number; log: string[] };

const byWeight = (a: HN, b: HN) => a.w - b.w || a.seq - b.seq;

export const Q27 = 'L:20 M:10 N:7 O:12 P:6 Q:35 R:2 S:8';
export const WORDS = ['mississippi', 'abracadabra', 'bookkeeper', 'go go gophers', 'she sells sea shells', 'banana bandana', 'tennessee'];

export function randomTable(): Freq {
  const n = randInt(5, 7);
  const syms = shuffle('ABCDEFGHJKLMNPRSTW'.split('')).slice(0, n).sort();
  const text = syms.map((s) => `${s}:${randInt(1, 18)}`).join(' ');
  return parseInput(text)!;
}

export function freqFor(source: 'q27' | 'table' | 'word', custom?: string): Freq {
  if (custom) return parseInput(custom)!;
  if (source === 'q27') return parseInput(Q27)!;
  if (source === 'word') return parseInput(pick(WORDS))!;
  return randomTable();
}

export function startHuff(f: Freq): HuffState {
  return { f, forest: leavesOf(f), seq: f.syms.length, log: [] };
}

export const isPercent = (f: Freq) => count(f) === 100;

/** the root (tree in the forest) that contains node id */
export function rootOf(forest: HN[], id: string): HN | null {
  const has = (n: HN | undefined): boolean => !!n && (n.id === id || has(n.left) || has(n.right));
  return forest.find((t) => has(t)) ?? null;
}

const sortedW = (s: HuffState) => s.forest.map((t) => t.w).sort((a, b) => a - b);

const SUBTREE = 'A combined subtree counts as one item, weighted by the number in its circle (the sum of its leaves).';

/** check the first of the two picks */
export function checkFirst(s: HuffState, t: HN): string | null {
  const w = sortedW(s);
  if (t.w <= w[1]) return null;
  return `${label(t)} has weight ${t.w}, but at least two trees in the queue weigh less. Huffman’s algorithm always removes the two smallest.${t.left ? '' : ' ' + SUBTREE}`;
}

/** check the pair once both are picked */
export function checkPair(s: HuffState, a: HN, b: HN): string | null {
  if (a.id === b.id) return 'Pick two different trees.';
  const w = sortedW(s);
  const p = [a.w, b.w].sort((x, y) => x - y);
  if (p[0] === w[0] && p[1] === w[1]) return null;
  const off = a.w > w[1] ? a : b;
  return `${label(off)} (weight ${off.w}) is not one of the two smallest. ${SUBTREE}`;
}

/** the two trees the algorithm takes next (ties: the one that has waited longest) */
export function expectedPair(s: HuffState): [HN, HN] {
  const [a, b] = [...s.forest].sort(byWeight);
  return [a, b];
}

export function combine(s: HuffState, x: HN, y: HN): HuffState {
  const [a, b] = [x, y].sort(byWeight);
  const m = merge(a, b, s.seq);
  const forest = [m, ...s.forest.filter((t) => t.id !== a.id && t.id !== b.id)].sort(byWeight);
  const tie = s.forest.filter((t) => t.w === b.w).length > (a.w === b.w ? 2 : 1) ? ' (there was a tie, and either choice gives the same total bits)' : '';
  const msg = `${label(a)} + ${label(b)} → new subtree ${m.w}. ${label(a)} is the smaller, so it goes left (0)${tie}. Queue: ${forest.map(label).join(', ')}.`;
  return { ...s, forest, seq: s.seq + 1, log: [...s.log, msg] };
}

export const finished = (s: HuffState) => s.forest.length === 1;

export function heightOf(n: HN): number {
  return n.left ? 1 + Math.max(heightOf(n.left), heightOf(n.right!)) : 0;
}

export function huffFollowups(s: HuffState): Mcq[] {
  const f = s.f;
  const root = s.forest[0];
  const codes = codesOf(root);
  const syms = f.syms;
  const n = syms.length;
  const out: Mcq[] = [];
  // 1. read a code off the tree
  const longest = Math.max(...syms.map((x) => codes[x].length));
  const target = pick(syms.filter((x) => codes[x].length >= Math.min(3, longest)));
  const c = codes[target];
  const flip = (b: string) => b.split('').map((d) => (d === '0' ? '1' : '0')).join('');
  out.push(
    mcq(
      `What is the code for '${show(target)}' in your tree? (left edge = 0, right edge = 1)`,
      c,
      [flip(c), c.split('').reverse().join(''), c.slice(0, -1) + (c.endsWith('0') ? '1' : '0'), ...syms.filter((x) => x !== target).map((x) => codes[x])],
      `Follow the edges from the root down to '${show(target)}': ${c.split('').map((b) => (b === '0' ? 'left' : 'right')).join(', ')} → ${c}. Codes are read top-down, and no code is a prefix of another because every symbol is a leaf.`,
    ),
  );
  // 2. tree shape
  out.push(
    mcq(
      `Your tree has ${n} leaves. How many internal (non-leaf) nodes does it have?`,
      String(n - 1),
      [String(n), String(n - 2), String(2 * n - 1), String(Math.ceil(Math.log2(n)))],
      `Every merge creates exactly one internal node, and it takes ${n} − 1 merges to go from ${n} trees down to 1. A Huffman tree is a full binary tree: every internal node has exactly 2 children.`,
    ),
  );
  // 3. size of the encoding
  const bits = totalBits(f, codes);
  const fixed = Math.max(1, Math.ceil(Math.log2(n)));
  if (isPercent(f)) {
    const avg = (bits / 100).toFixed(2);
    const plain = (syms.reduce((t, x) => t + codes[x].length, 0) / n).toFixed(2);
    out.push(
      mcq(
        'On average, how many bits does one character take with your codes?',
        avg,
        [fixed.toFixed(2), plain, (bits / 100 + 0.25).toFixed(2), (bits / 100 - 0.2).toFixed(2)],
        `Weight each code length by its frequency: ${syms.map((x) => `${f.freq[x]}%·${codes[x].length}`).join(' + ')} = ${avg} bits. A fixed-length code for ${n} symbols needs ⌈log₂ ${n}⌉ = ${fixed} bits each, so Huffman saves ${(100 - (bits / (100 * fixed)) * 100).toFixed(0)}%.`,
      ),
    );
  } else {
    out.push(
      mcq(
        `How many bits does the whole message (${count(f)} characters) take with your codes?`,
        String(bits),
        [String(fixed * count(f)), String(bits + randInt(1, 4)), String(bits - randInt(1, 4)), String(syms.reduce((t, x) => t + codes[x].length, 0))],
        `Total = Σ frequency × code length = ${syms.map((x) => `${f.freq[x]}·${codes[x].length}`).join(' + ')} = ${bits}. A fixed-length code would need ${fixed} × ${count(f)} = ${fixed * count(f)} bits.`,
      ),
    );
  }
  return out;
}
