// Self-balancing trees (Exam 3 Fall 2026, Section 3; final): AVL insertion with rotations,
// which rotation fixes an imbalance, balance factors, minimum AVL sizes, and red-black
// rules. Conventions follow the exam: a single node has height 0 (empty = −1) and
// BF = height(left) − height(right).
import { build, insert as bstInsert, preorder } from '../bst';
import type { Key, Question, TreeNode } from '../types';
import { LETTERS, pick, randInt, shuffle, uid } from '../util';
import { fromStatic, type Static } from './common';

const N = (key: Key, left: TreeNode | null = null, right: TreeNode | null = null, label?: string): TreeNode => ({ key, left, right, label });
export const h = (t: TreeNode | null): number => (t ? 1 + Math.max(h(t.left), h(t.right)) : -1);
export const bf = (t: TreeNode) => h(t.left) - h(t.right);

const rotR = (z: TreeNode): TreeNode => {
  const y = z.left!;
  return N(y.key, y.left, N(z.key, y.right, z.right));
};
const rotL = (z: TreeNode): TreeNode => {
  const y = z.right!;
  return N(y.key, N(z.key, z.left, y.left), y.right);
};

export type Rot = { at: Key; kind: 'right' | 'left' | 'LR' | 'RL' };
const ROT_TEXT: Record<Rot['kind'], (k: Key, c?: Key) => string> = {
  right: (k) => `A single right rotation at ${k}`,
  left: (k) => `A single left rotation at ${k}`,
  LR: (k, c) => `A left rotation at ${c}, then a right rotation at ${k} (LR double rotation)`,
  RL: (k, c) => `A right rotation at ${c}, then a left rotation at ${k} (RL double rotation)`,
};

/** Rebalance one node (its subtrees are already AVL). */
function fix(t: TreeNode, rots: Rot[]): TreeNode {
  const b = bf(t);
  if (b > 1) {
    if (bf(t.left!) >= 0) {
      rots.push({ at: t.key, kind: 'right' });
      return rotR(t);
    }
    rots.push({ at: t.key, kind: 'LR' });
    return rotR(N(t.key, rotL(t.left!), t.right));
  }
  if (b < -1) {
    if (bf(t.right!) <= 0) {
      rots.push({ at: t.key, kind: 'left' });
      return rotL(t);
    }
    rots.push({ at: t.key, kind: 'RL' });
    return rotL(N(t.key, t.left, rotR(t.right!)));
  }
  return t;
}

export function avlInsert(t: TreeNode | null, k: Key, rots: Rot[] = []): TreeNode {
  if (!t) return N(k);
  if (k < t.key) return fix(N(t.key, avlInsert(t.left, k, rots), t.right), rots);
  if (k > t.key) return fix(N(t.key, t.left, avlInsert(t.right, k, rots)), rots);
  return t;
}

export function avlBuild(keys: Key[]) {
  const log: { k: Key; rots: Rot[] }[] = [];
  let t: TreeNode | null = null;
  for (const k of keys) {
    const rots: Rot[] = [];
    t = avlInsert(t, k, rots);
    log.push({ k, rots });
  }
  return { t: t!, log };
}

export const isAVL = (t: TreeNode | null): boolean => !t || (Math.abs(bf(t)) <= 1 && isAVL(t.left) && isAVL(t.right));
const nodes = (t: TreeNode | null): TreeNode[] => (t ? [t, ...nodes(t.left), ...nodes(t.right)] : []);
const withBF = (t: TreeNode | null): TreeNode | null => (t ? N(t.key, withBF(t.left), withBF(t.right), `${t.key} (${bf(t)})`) : null);
const keysOf = () => shuffle(Array.from({ length: 60 }, (_, i) => (i + 1) * 5)).slice(0, 12);
const ans = (options: string[], right: string[]) =>
  `${right
    .map((r) => options.indexOf(r))
    .sort((a, b) => a - b)
    .map((i) => LETTERS[i])
    .join(', ')} — ${right.join('; ')}`;
const four = (right: string, cands: string[], perturb: () => string) => {
  const out = [right];
  for (const c of cands) if (out.length < 4 && !out.includes(c)) out.push(c);
  for (let k = 0; out.length < 4 && k < 200; k++) {
    const c = perturb();
    if (!out.includes(c)) out.push(c);
  }
  return shuffle(out);
};
const q = (p: Omit<Question, 'id' | 'topic' | 'answer'> & { right: string[] }): Question => {
  const { right, ...rest } = p;
  return { ...rest, id: uid('balancing'), topic: 'balancing', answer: right.map((r) => rest.options.indexOf(r)).sort((a, b) => a - b) };
};

// ---------------------------------------------------------------- which rotation?

/** A valid AVL tree; inserting x (plain BST insert) unbalances it. Which rotation fixes it? */
export function rotationQuestion(): Question {
  for (;;) {
    const ks = keysOf();
    const { t } = avlBuild(ks.slice(0, randInt(3, 6)));
    const x = ks[ks.length - 1];
    const rots: Rot[] = [];
    const after = avlInsert(t, x, rots);
    if (rots.length !== 1) continue;
    const r = rots[0];
    const raw = bstInsert(t, x);
    const z = nodes(raw).find((n) => n.key === r.at)!;
    const child = r.kind === 'right' || r.kind === 'LR' ? z.left! : z.right!;
    const right = ROT_TEXT[r.kind](r.at, child.key);
    const options = shuffle([ROT_TEXT.right(r.at), ROT_TEXT.left(r.at), ROT_TEXT.LR(r.at, child.key), ROT_TEXT.RL(r.at, child.key), 'No rotation is needed'].filter((o, i, a) => a.indexOf(o) === i)).slice(0, 5);
    if (!options.includes(right)) continue;
    const zigzag = r.kind === 'LR' || r.kind === 'RL';
    return q({
      points: 3,
      multi: false,
      prompt: `The AVL tree below is valid. Key ${x} is inserted as a new leaf, with no rebalancing yet. What restores the AVL property?`,
      figure: { kind: 'tree', root: t },
      options,
      right: [right],
      hint: 'Walk up from the new leaf to the first node with |BF| = 2. Then look at the first two steps from that node toward the new leaf: same direction (LL or RR) → single rotation; a zig-zag (LR or RL) → double rotation.',
      solution: {
        why: 'The lowest unbalanced ancestor z decides it. Insert went left-left → right rotation at z; right-right → left rotation; left-right → left at z’s child, then right at z; right-left → the mirror.',
        figures: [
          { kind: 'tree', root: withBF(raw), highlight: [r.at, child.key, x], caption: `After the plain insert, labels are key (BF). ${r.at} has BF ${bf(z)}.` },
          { kind: 'tree', root: after, caption: 'After the rotation: a valid AVL tree again.' },
        ],
        steps: [
          `From ${r.at} toward ${x}: ${r.kind === 'right' || r.kind === 'LR' ? 'left' : 'right'} to ${child.key}, then ${r.kind === 'right' || r.kind === 'RL' ? 'left' : 'right'} (${{ right: 'LL', left: 'RR', LR: 'LR', RL: 'RL' }[r.kind]} case).`,
          zigzag ? `A zig-zag needs a double rotation: first rotate at ${child.key} to make it a straight line, then rotate at ${r.at}.` : `A straight line needs one rotation at ${r.at}.`,
        ],
        answer: ans(options, [right]),
        next: 'Straight (LL/RR) → single rotation. Bent (LR/RL) → double rotation. Rotations are O(1).',
      },
    });
  }
}

// ---------------------------------------------------------------- resulting tree

export function avlResultQuestion(): Question {
  for (;;) {
    const ks = keysOf().slice(0, randInt(5, 7));
    const { t, log } = avlBuild(ks);
    const nRots = log.filter((l) => l.rots.length).length;
    if (nRots < 1 || nRots > 3) continue;
    const right = preorder(t).join(' ');
    const plain = preorder(build(ks)).join(' ');
    if (plain === right) continue;
    const pre = preorder(t);
    const options = four(right, [plain], () => {
      const a = [...pre];
      const i = randInt(1, a.length - 1);
      const j = randInt(1, a.length - 1);
      [a[i], a[j]] = [a[j], a[i]];
      return a.join(' ');
    });
    return q({
      points: 4,
      multi: false,
      prompt: `The keys ${ks.join(', ')} are inserted, in that order, into an initially empty AVL tree (rebalancing after every insert). What is the preorder traversal of the final tree?`,
      options,
      right: [right],
      hint: 'Insert one key at a time like a BST, recompute balance factors on the path back up, and rotate at the lowest node with |BF| = 2 before inserting the next key.',
      solution: {
        why: 'AVL insert = BST insert, then fix the lowest unbalanced ancestor with one single or double rotation.',
        figures: [
          { kind: 'tree', root: t, caption: 'The final AVL tree.' },
          { kind: 'tree', root: build(ks), caption: `Plain BST from the same keys (no rotations): preorder ${plain}.` },
        ],
        steps: log.map((l) => `insert ${l.k}${l.rots.length ? `: ${l.rots.map((r) => (r.kind === 'right' || r.kind === 'left' ? `${r.kind} rotation at ${r.at}` : `${r.kind} double rotation at ${r.at}`)).join(', ')}` : ': still balanced'}`),
        answer: ans(options, [right]),
        next: 'Rebalance right after each insert, not once at the end.',
      },
    });
  }
}

// ---------------------------------------------------------------- balance factors

export function bfQuestion(): Question {
  for (;;) {
    const ks = keysOf().slice(0, randInt(6, 8));
    const t = build(ks)!;
    const all = nodes(t);
    if (all.every((n) => Math.abs(bf(n)) <= 1) && Math.random() < 0.7) continue;
    const kind = Math.random() < 0.5 ? 'bf' : 'which';
    if (kind === 'bf') {
      const x = pick(all.filter((n) => n.left || n.right));
      const v = String(bf(x));
      const options = four(v, [String(-bf(x)), String(h(x))], () => String(bf(x) + pick([-2, -1, 1, 2])));
      return q({
        points: 3,
        multi: false,
        prompt: `Using BF = height(left subtree) − height(right subtree), where a single node has height 0 and an empty subtree has height −1, what is the balance factor of ${x.key} in the BST below?`,
        figure: { kind: 'tree', root: t },
        options,
        right: [v],
        hint: 'Height = edges on the longest path down. An empty subtree counts as −1.',
        solution: {
          why: 'BF compares the heights of the two subtrees. AVL requires BF ∈ {−1, 0, 1} at every node.',
          figures: [{ kind: 'tree', root: withBF(t), highlight: [x.key], caption: 'Each node labeled key (BF).' }],
          steps: [`height(left of ${x.key}) = ${h(x.left)}, height(right) = ${h(x.right)}.`, `BF = ${h(x.left)} − (${h(x.right)}) = ${v}.`],
          answer: ans(options, [v]),
          next: 'Left-heavy → positive, right-heavy → negative (with this convention).',
        },
      });
    }
    const bad = all.filter((n) => Math.abs(bf(n)) > 1).map((n) => String(n.key));
    const good = shuffle(all.filter((n) => Math.abs(bf(n)) <= 1).map((n) => String(n.key))).slice(0, Math.max(2, 5 - bad.length));
    if (!bad.length) continue;
    const options = shuffle([...bad.slice(0, 3), ...good]).sort((a, b) => Number(a) - Number(b));
    const right = bad.filter((b) => options.includes(b));
    return q({
      points: 3,
      multi: true,
      prompt: 'Which nodes of this BST violate the AVL balance condition (|height(left) − height(right)| > 1)? Select all that apply.',
      figure: { kind: 'tree', root: t },
      options,
      right,
      hint: 'Compute each listed node’s two subtree heights (empty = −1).',
      solution: {
        why: 'AVL: at every node the subtree heights differ by at most 1. Leaves always have BF 0.',
        figures: [{ kind: 'tree', root: withBF(t), highlight: bad.map(Number), caption: 'Each node labeled key (BF); violations highlighted.' }],
        steps: options.map((k) => {
          const n = all.find((x) => String(x.key) === k)!;
          return `${k}: ${h(n.left)} − (${h(n.right)}) = ${bf(n)}${Math.abs(bf(n)) > 1 ? ' ✘ violates' : ' ✔'}`;
        }),
        answer: ans(options, right),
        next: 'Check every node, not just the root: a tree can be balanced at the root and unbalanced below.',
      },
    });
  }
}

// ---------------------------------------------------------------- minimum AVL size

export function minNodesQuestion(): Question {
  const H = randInt(2, 6);
  const m = [1, 2];
  for (let i = 2; i <= H; i++) m[i] = m[i - 1] + m[i - 2] + 1;
  const v = String(m[H]);
  const options = four(v, [String(2 ** (H + 1) - 1), String(m[H] - 1), String(H + 1), String(2 ** H)], () => String(m[H] + pick([-2, 1, 2, 3])));
  return q({
    points: 3,
    multi: false,
    prompt: `Using the convention that a single node has height 0, what is the minimum number of nodes in an AVL tree of height ${H}?`,
    options,
    right: [v],
    hint: 'The sparsest AVL tree of height h has a root, one subtree of height h − 1 and one of height h − 2, each as sparse as possible.',
    solution: {
      why: 'N(h) = N(h − 1) + N(h − 2) + 1, with N(0) = 1 and N(1) = 2. Like Fibonacci, it grows exponentially, which is why an AVL tree’s height is O(log N).',
      steps: m.slice(0, H + 1).map((x, i) => `N(${i}) = ${i < 2 ? x : `${m[i - 1]} + ${m[i - 2]} + 1 = ${x}`}`),
      answer: ans(options, [v]),
      next: `The maximum is a perfect tree: 2^(h+1) − 1 = ${2 ** (H + 1) - 1}. Don’t mix the two up.`,
    },
  });
}

// ---------------------------------------------------------------- red-black rules

type Col = Record<string, 'R' | 'B'>;
const RB_PROPS = ['The root must be black', 'A red node cannot have a red child', 'Every path from a node to its NIL leaves has the same number of black nodes'];

function rbViolations(t: TreeNode, c: Col): number[] {
  const v = new Set<number>();
  if (c[t.key] === 'R') v.add(0);
  const walk = (n: TreeNode | null): number => {
    if (!n) return 1;
    for (const ch of [n.left, n.right]) if (ch && c[n.key] === 'R' && c[ch.key] === 'R') v.add(1);
    const l = walk(n.left);
    const r = walk(n.right);
    if (l !== r) v.add(2);
    return Math.max(l, r) + (c[n.key] === 'B' ? 1 : 0);
  };
  walk(t);
  return [...v];
}
const colored = (t: TreeNode | null, c: Col): TreeNode | null => (t ? N(t.key, colored(t.left, c), colored(t.right, c), `${t.key} ${c[t.key]}`) : null);

/** Start from a valid coloring of a balanced BST, then maybe break exactly one rule. */
export function rbQuestion(): Question {
  for (;;) {
    const ks = [...new Set(shuffle(Array.from({ length: 40 }, (_, i) => (i + 1) * 5)).slice(0, randInt(6, 9)))].sort((a, b) => a - b);
    const mid = (lo: number, hi: number): Key[] => (lo > hi ? [] : [ks[(lo + hi) >> 1], ...mid(lo, ((lo + hi) >> 1) - 1), ...mid(((lo + hi) >> 1) + 1, hi)]);
    const t = build(mid(0, ks.length - 1))!;
    // valid coloring: black down to the shallowest-leaf depth, red below it (red nodes have black-depth equal paths)
    const depth: Record<string, number> = {};
    const setD = (n: TreeNode | null, d: number): void => {
      if (!n) return;
      depth[n.key] = d;
      setD(n.left, d + 1);
      setD(n.right, d + 1);
    };
    setD(t, 0);
    const minLeaf = (n: TreeNode | null, d: number): number => (!n ? d - 1 : Math.min(minLeaf(n.left, d + 1), minLeaf(n.right, d + 1)));
    const ml = minLeaf(t, 0);
    const c: Col = {};
    for (const n of nodes(t)) c[n.key] = depth[n.key] <= ml ? 'B' : depth[n.key] === ml + 1 ? 'R' : 'B';
    if (rbViolations(t, c).length) continue;
    const mode = pick(['valid', 0, 1, 2] as const);
    const cc = { ...c };
    if (mode === 0) cc[t.key] = 'R';
    if (mode === 1) {
      const p = nodes(t).find((n) => cc[n.key] === 'B' && n !== t && [n.left, n.right].some((ch) => ch && cc[ch.key] === 'R'));
      if (!p) continue;
      cc[p.key] = 'R';
    }
    if (mode === 2) {
      const leaf = nodes(t).find((n) => !n.left && !n.right && cc[n.key] === 'R');
      const blk = nodes(t).find((n) => !n.left && !n.right && cc[n.key] === 'B' && n !== t);
      if (leaf) cc[leaf.key] = 'B';
      else if (blk) cc[blk.key] = 'R';
      else continue;
    }
    const vs = rbViolations(t, cc);
    if (mode === 'valid' ? vs.length !== 0 : vs.length === 0) continue;
    const none = 'None: it is a valid red-black tree';
    const options = [...RB_PROPS, none];
    const right = vs.length ? vs.sort().map((i) => RB_PROPS[i]) : [none];
    const bh = (n: TreeNode | null): string[] => (!n ? ['NIL'] : [...bh(n.left), ...bh(n.right)].map((p) => `${n.key}${cc[n.key] === 'B' ? '●' : '○'} ${p}`));
    const blackCounts = [...new Set(bh(t).map((p) => (p.match(/●/g) ?? []).length))];
    return q({
      points: 3,
      multi: true,
      prompt: 'The BST below is colored as a red-black tree (B = black, R = red; NIL leaves are black and not drawn). Which red-black properties does it violate? Select all that apply (or “None”).',
      figure: { kind: 'tree', root: colored(t, cc) },
      options,
      right,
      hint: 'Check three things: the root’s color, every red node’s children, and the number of black nodes on each path from the root down to a NIL.',
      solution: {
        why: 'Red-black rules: every node is red or black; the root is black; NILs are black; a red node has only black children; every root-to-NIL path has the same number of black nodes. Together these keep the height ≤ 2 log₂(N + 1).',
        figures: [{ kind: 'tree', root: colored(t, cc) }],
        steps: [`Root ${t.key} is ${cc[t.key] === 'B' ? 'black ✔' : 'red ✘'}.`, vs.includes(1) ? 'There is a red node with a red child ✘.' : 'No red node has a red child ✔.', blackCounts.length === 1 ? `Every root-to-NIL path has ${blackCounts[0]} black nodes ✔.` : `Root-to-NIL paths have different black counts (${blackCounts.sort().join(' and ')}) ✘.`],
        answer: ans(options, right),
        next: 'Red nodes don’t count toward black-height. A new node is inserted red, so that black-height never changes on insert.',
      },
    });
  }
}

// ---------------------------------------------------------------- concept bank

export const BALANCING_BANK: Static[] = [
  {
    prompt: 'Which statements are always true of a valid AVL tree with N nodes? Select all correct answers.',
    right: ['Its height is O(log N)', 'At every node, the heights of the two subtrees differ by at most 1', 'find, insert and remove are O(log N) in the worst case'],
    wrong: ['It is a complete binary tree', 'Its inorder traversal is O(log N)', 'Every leaf is at the same depth'],
    hint: 'AVL limits the height difference at each node; it doesn’t force any particular shape.',
    solution: { why: 'The balance condition makes the height O(log N) (about 1.44 log₂N at worst), so every root-to-leaf operation is O(log N). Traversals still visit all N nodes.', steps: ['Complete / same-depth leaves are not required.', 'Inorder visits N nodes: O(N) (Fall Exam 2 Q20).'], answer: 'The first three', next: 'Balanced ≠ complete.' },
  },
  {
    prompt: 'After a single insertion into an AVL tree, how many (single or double) rotations are needed at most to restore balance?',
    right: ['One (single or double) rotation, at the lowest unbalanced ancestor'],
    wrong: ['One rotation at every ancestor of the new node', 'O(log N) rotations', 'None; AVL trees rebalance only on deletion'],
    hint: 'After the rotation, what is the height of that subtree compared with before the insert?',
    solution: { why: 'The rotation brings the subtree back to its height from before the insert, so no ancestor above it changes. (Deletion can need O(log N) rotations, going upward.)', steps: ['Insert: at most one fix.', 'Delete: may cascade up to the root.'], answer: 'One rotation', next: 'Insert: one fix. Delete: possibly many.' },
  },
  {
    prompt: 'What is the time complexity of one rotation in an AVL or red-black tree?',
    right: ['O(1)'],
    wrong: ['O(log N)', 'O(N)', 'O(h)'],
    hint: 'How many pointers does a rotation change?',
    solution: { why: 'A rotation re-links a constant number of pointers. Whole subtrees move without being visited.', steps: ['Three child pointers change (plus the parent link).'], answer: 'O(1)', next: 'Rebalancing costs O(log N) only because of walking the path, not the rotation itself.' },
  },
  {
    prompt: 'Which statements must always be true of a valid red-black tree? Select all correct answers.',
    right: ['The root is black', 'A red node never has a red child', 'Every path from a node down to a NIL leaf has the same number of black nodes', 'Its height is at most 2·log₂(N + 1)'],
    wrong: ['Every leaf is red', 'It is also a valid AVL tree', 'Black nodes can never have black children'],
    hint: 'Recall the five rules and what they imply about the longest vs shortest path.',
    solution: { why: 'The longest path alternates red and black; the shortest is all black. With equal black counts, the longest is at most twice the shortest → height ≤ 2 log₂(N + 1).', steps: ['Not every red-black tree is AVL: red-black trees are less strictly balanced.', 'Black nodes can have black children.'], answer: 'The four true rules', next: 'Red-black: looser balance, fewer rotations than AVL.' },
  },
  {
    prompt: 'What color is a newly inserted node in a red-black tree, and why?',
    right: ['Red, so the black-height of every path stays the same'],
    wrong: ['Black, so the red rule can’t be broken', 'Red, because leaves must be red', 'The same color as its parent'],
    hint: 'Which rule is harder to repair: two reds in a row, or unequal black counts?',
    solution: { why: 'Inserting red can only break “no red-red” (or the root rule), which recoloring and rotations fix locally. Inserting black would break black-height on every path through it.', steps: ['If the parent is black → done.', 'If the parent is red → fix-up: recolor if the uncle is red, rotate if the uncle is black.'], answer: 'Red', next: 'Red uncle → recolor and move up; black uncle → rotate (and recolor).' },
  },
  {
    prompt: 'In red-black insertion fix-up, the new red node’s parent is red and its uncle is also red. What happens?',
    right: ['Recolor: parent and uncle become black, grandparent becomes red, then continue fixing from the grandparent'],
    wrong: ['A single rotation at the grandparent, and done', 'Delete the new node and reinsert it black', 'Nothing; two reds in a row are allowed'],
    hint: 'Red uncle = recolor; black uncle = rotate.',
    solution: { why: 'Recoloring keeps black-heights the same but may create red-red higher up, so the fix continues at the grandparent. If the root ends up red, it is just recolored black.', steps: ['Red uncle → recolor (no rotation).', 'Black uncle → one or two rotations, then stop.'], answer: 'Recolor and move up', next: 'At most 2 rotations per red-black insert.' },
  },
  {
    prompt: 'Compared with AVL trees, red-black trees are:',
    right: ['Less strictly balanced (they can be taller), but need fewer rotations on insert and delete'],
    wrong: ['More strictly balanced, so searches are always faster', 'Not guaranteed O(log N) height', 'Exactly the same as AVL trees with colors added'],
    hint: 'Compare the height bounds: about 1.44 log N vs 2 log N.',
    solution: { why: 'Both are O(log N). AVL is tighter (faster lookups); red-black does less restructuring (cheaper updates). std::map uses red-black.', steps: ['AVL height ≤ ~1.44 log₂N; red-black ≤ 2 log₂(N + 1).'], answer: 'Less strict, fewer rotations', next: 'Both: O(log N) find/insert/remove.' },
  },
  {
    prompt: 'Why is a plain (unbalanced) BST a problem, which self-balancing trees fix?',
    right: ['Inserting keys in sorted order makes a “stick” of height N − 1, so operations become O(N)'],
    wrong: ['A plain BST cannot store duplicates', 'A plain BST’s inorder traversal is not sorted', 'A plain BST needs O(N²) space'],
    hint: 'What shape do sorted inserts produce?',
    solution: { why: 'BST operations are O(h). Without balancing, h can be N − 1. Self-balancing keeps h = O(log N).', steps: ['Sorted inserts → every new key goes to the right → a stick.'], answer: 'Height can become N − 1', next: 'O(h) → O(log N) only if balanced.' },
  },
];

export const balancingGenerators = [rotationQuestion, rotationQuestion, avlResultQuestion, bfQuestion, minNodesQuestion, rbQuestion, rbQuestion];
export const balancingStatic = (): Question => fromStatic('balancing', pick(BALANCING_BANK), 3);
export const genBalancing = () => (Math.random() < 0.3 ? balancingStatic() : pick(balancingGenerators)());
