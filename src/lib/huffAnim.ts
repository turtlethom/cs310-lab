// Huffman tree building, encoding and decoding as animation steps.
// Convention: merge the two smallest weights; the smaller one (first out of the
// priority queue) becomes the left child (bit 0). Ties go to the tree that has been in
// the queue longest, so every run is deterministic.

export type HN = { id: string; w: number; sym?: string; left?: HN; right?: HN; seq: number };

export type HStep = {
  forest: HN[];
  /** node ids to draw in the attention color */
  mark?: string[];
  /** node ids on the current root-to-leaf path */
  path?: string[];
  /** draw 0/1 on the edges */
  bits?: boolean;
  msg: string;
  /** symbol whose row is highlighted in the code table */
  row?: string;
  /** encode/decode progress */
  stream?: { bits: string; used: number; out: string };
};

export type Freq = { syms: string[]; freq: Record<string, number> };

export const label = (n: HN) => (n.sym !== undefined ? `${show(n.sym)}:${n.w}` : `${n.w}`);
export const show = (s: string) => (s === ' ' ? '␣' : s);

/** "abracadabra" (counts letters) or "a:5 b:9 c:12" (a table). */
export function parseInput(text: string): Freq | null {
  const t = text.trim();
  if (!t) return null;
  const table = [...t.matchAll(/(\S)\s*[:=]\s*(\d+)/g)];
  const freq: Record<string, number> = {};
  if (table.length) {
    for (const m of table) if (Number(m[2]) > 0) freq[m[1]] = Number(m[2]);
  } else for (const c of t) freq[c] = (freq[c] ?? 0) + 1;
  const syms = Object.keys(freq).sort((a, b) => freq[a] - freq[b] || a.localeCompare(b));
  return syms.length ? { syms, freq } : null;
}

const byWeight = (a: HN, b: HN) => a.w - b.w || a.seq - b.seq;

export function leavesOf(f: Freq): HN[] {
  return f.syms.map((s, i) => ({ id: `leaf-${s}`, w: f.freq[s], sym: s, seq: i })).sort(byWeight);
}

export function merge(a: HN, b: HN, seq: number): HN {
  return { id: `n${seq}`, w: a.w + b.w, left: a, right: b, seq };
}

export function codesOf(root: HN): Record<string, string> {
  const out: Record<string, string> = {};
  const go = (n: HN, c: string) => {
    if (n.sym !== undefined) out[n.sym] = c || '0';
    else {
      go(n.left!, c + '0');
      go(n.right!, c + '1');
    }
  };
  go(root, '');
  return out;
}

export function pathTo(root: HN, sym: string): string[] {
  const go = (n: HN | undefined, acc: string[]): string[] | null => {
    if (!n) return null;
    const p = [...acc, n.id];
    if (n.sym === sym) return p;
    return go(n.left, p) ?? go(n.right, p);
  };
  return go(root, []) ?? [];
}

export const totalBits = (f: Freq, codes: Record<string, string>) => f.syms.reduce((s, x) => s + f.freq[x] * codes[x].length, 0);
export const count = (f: Freq) => f.syms.reduce((s, x) => s + f.freq[x], 0);
export const fixedBits = (f: Freq) => Math.max(1, Math.ceil(Math.log2(f.syms.length))) * count(f);

export function buildSteps(f: Freq): { steps: HStep[]; root: HN; codes: Record<string, string> } {
  let forest = leavesOf(f);
  let seq = forest.length;
  const steps: HStep[] = [
    {
      forest,
      msg: `Every symbol starts as its own one-node tree, weighted by its frequency. They all go into a priority queue (min-heap), shown here smallest first: ${forest.map(label).join(', ')}.`,
    },
  ];
  while (forest.length > 1) {
    const [a, b, ...rest] = forest;
    const tie = rest.length && rest[0].w === b.w ? ` (Tie: ${label(rest[0])} has the same weight as ${label(b)}. Either choice gives an optimal code with the same total bits; here the one that has waited longer goes first.)` : '';
    steps.push({ forest, mark: [a.id, b.id], msg: `Remove the two smallest from the queue: ${label(a)} and ${label(b)}.${tie}` });
    const m = merge(a, b, seq++);
    forest = [m, ...rest].sort(byWeight);
    steps.push({
      forest,
      mark: [m.id],
      msg: `Join them under a new parent with weight ${a.w} + ${b.w} = ${m.w}. The smaller one (${label(a)}) goes on the left. Put the new tree back into the queue: ${forest.map(label).join(', ')}.`,
    });
  }
  const root = forest[0];
  const codes = codesOf(root);
  const n = f.syms.length;
  steps.push({
    forest,
    bits: true,
    msg: `One tree left: this is the Huffman tree. ${n} leaves and ${n - 1} internal nodes (one per merge), and every internal node has exactly 2 children. Label every left edge 0 and every right edge 1.`,
  });
  const order = [...f.syms].sort((x, y) => f.freq[y] - f.freq[x]);
  for (const s of order) {
    const p = pathTo(root, s);
    const c = codes[s];
    steps.push({
      forest,
      bits: true,
      path: p,
      row: s,
      msg: `'${show(s)}' (frequency ${f.freq[s]}): read the edges from the root down to its leaf → ${c.split('').map((b) => (b === '0' ? 'left' : 'right')).join(', ') || '(single symbol)'} → code ${c}, ${c.length} bit${c.length === 1 ? '' : 's'}. In the message: ${f.freq[s]} × ${c.length} = ${f.freq[s] * c.length} bits.${order.indexOf(s) === 0 ? ' The most frequent symbol is near the top, so its code is short.' : ''}`,
    });
  }
  const t = totalBits(f, codes);
  const k = Math.max(1, Math.ceil(Math.log2(n)));
  steps.push({
    forest,
    bits: true,
    msg: `Total = Σ frequency × code length = ${f.syms.map((s) => `${f.freq[s]}·${codes[s].length}`).join(' + ')} = ${t} bits. A fixed-length code needs ⌈log₂ ${n}⌉ = ${k} bits per symbol: ${k} × ${count(f)} = ${fixedBits(f)} bits. (Shortcut: the total also equals the sum of all internal-node weights.)`,
  });
  return { steps, root, codes };
}

export function encodeSteps(root: HN, codes: Record<string, string>, word: string): HStep[] {
  const forest = [root];
  const chars = [...word].filter((c) => codes[c] !== undefined);
  const steps: HStep[] = [];
  let bits = '';
  for (const [k, c] of chars.entries()) {
    bits += codes[c];
    steps.push({ forest, bits: true, path: pathTo(root, c), row: c, stream: { bits, used: bits.length, out: chars.slice(0, k + 1).join('') }, msg: `'${show(c)}' → follow root to leaf → ${codes[c]}. Append it.` });
  }
  steps.push({
    forest,
    bits: true,
    stream: { bits, used: bits.length, out: chars.join('') },
    msg: `Encoded "${chars.map(show).join('')}" as ${bits} (${bits.length} bits). No separators are needed between codes, because no code is the beginning of another one (prefix-free). In 8-bit ASCII it would be ${chars.length * 8} bits.`,
  });
  return steps;
}

export function decodeSteps(root: HN, bits: string): HStep[] {
  const forest = [root];
  const steps: HStep[] = [];
  let out = '';
  let n = root;
  let path = [root.id];
  steps.push({ forest, bits: true, path, stream: { bits, used: 0, out }, msg: 'Start at the root. Read the bits left to right: 0 = go left, 1 = go right. At a leaf, output its symbol and jump back to the root.' });
  for (let i = 0; i < bits.length; i++) {
    const b = bits[i];
    const nx = b === '0' ? n.left : n.right;
    if (!nx) {
      steps.push({ forest, bits: true, path, stream: { bits, used: i, out }, msg: `Bit ${b} leads nowhere: this bit string isn't a valid encoding for this tree.` });
      return steps;
    }
    n = nx;
    path = [...path, n.id];
    if (n.sym !== undefined) {
      out += n.sym;
      steps.push({ forest, bits: true, path, row: n.sym, stream: { bits, used: i + 1, out }, msg: `Bit ${b} → ${b === '0' ? 'left' : 'right'} → leaf '${show(n.sym)}'. Output '${show(n.sym)}' and go back to the root.` });
      n = root;
      path = [root.id];
    } else steps.push({ forest, bits: true, path, stream: { bits, used: i + 1, out }, msg: `Bit ${b} → go ${b === '0' ? 'left' : 'right'} (internal node, weight ${n.w}). Not a leaf yet, so keep reading.` });
  }
  steps.push({
    forest,
    bits: true,
    stream: { bits, used: bits.length, out },
    msg: n === root ? `Done: "${[...out].map(show).join('')}". Because symbols are only at leaves, there was never a choice about where one code ends.` : 'The bits ran out partway down the tree: this bit string is incomplete.',
  });
  return steps;
}
