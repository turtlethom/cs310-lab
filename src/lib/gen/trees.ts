import {
  build,
  childCount,
  depthOf,
  find,
  height,
  inorder,
  isBalanced,
  isComplete,
  isFull,
  isPerfect,
  keysStr,
  leaves,
  levelorder,
  maxKey,
  minKey,
  parentOf,
  postorder,
  preorder,
  remove,
  searchPath,
  size,
  type RemoveMode,
} from '../bst';
import type { Key, Question, TreeNode } from '../types';
import { choices, distinct, pick, randInt, shuffle, uid } from '../util';
import { makeTopic, type Static } from './common';

/** Random insertion order whose tree is not too flat and not a stick. */
function randomKeys(n = randInt(6, 9), lo = 1, hi = 60): number[] {
  for (;;) {
    const ks = distinct(n, lo, hi);
    const h = height(build(ks));
    if (h >= 3 && h <= Math.min(5, n - 1)) return ks;
  }
}

const TRAV = {
  preorder: { f: preorder, rule: 'node, then left subtree, then right subtree (root first)' },
  inorder: { f: inorder, rule: 'left subtree, then node, then right subtree (sorted order for a BST)' },
  postorder: { f: postorder, rule: 'left subtree, then right subtree, then node (root last)' },
} as const;

function insertionSteps(keys: Key[]): string[] {
  const steps: string[] = [];
  let t: TreeNode | null = null;
  for (const k of keys) {
    const path = searchPath(t, k);
    if (!t) steps.push(`${k} becomes the root.`);
    else {
      const parent = path[path.length - 1];
      steps.push(`${k}: ${path.map((p) => `${k < p ? '<' : '>'} ${p}`).join(', ')} → ${k < parent ? 'left' : 'right'} child of ${parent}.`);
    }
    t = build([...keys.slice(0, keys.indexOf(k) + 1)]);
  }
  return steps;
}

function traversalQuestion(): Question {
  const keys = randomKeys();
  const t = build(keys);
  const kind = pick(['preorder', 'inorder', 'postorder'] as const);
  const right = keysStr(TRAV[kind].f(t));
  const wrong = [keysStr(preorder(t)), keysStr(inorder(t)), keysStr(postorder(t)), keysStr(levelorder(t)), keysStr(keys), keysStr([...inorder(t)].reverse()), keysStr([...postorder(t)].reverse())];
  const { options, answer } = choices([right], wrong, 5);
  return {
    id: uid('trees'),
    topic: 'trees',
    points: 3,
    prompt: `Suppose we create a BST by inserting ${keys.join(', ')}, in that order. What is the ${kind} traversal of the tree? Select one answer.`,
    multi: false,
    options,
    answer,
    hint: `Draw the tree first. ${kind[0].toUpperCase() + kind.slice(1)} = ${TRAV[kind].rule}.`,
    solution: {
      why: `Insert each key by walking down from the root: smaller → left, larger → right, until an empty spot. Then ${kind} visits ${TRAV[kind].rule}.`,
      steps: [...insertionSteps(keys), `${kind}: ${right}`],
      answer: right,
      next: 'Pre = root first. In = sorted. Post = root last. Level order = row by row. Watch for distractors that are the other traversals.',
      figures: [{ kind: 'tree', root: t, caption: `BST after inserting ${keys.join(', ')}` }],
    },
  };
}

function heightQuestion(): Question {
  const keys = randomKeys();
  const t = build(keys);
  const h = height(t);
  const edges = Math.random() < 0.5;
  const ans = edges ? h - 1 : h;
  const longest = deepestPath(t);
  const { options, answer } = choices([String(ans)], [ans - 1, ans + 1, ans + 2, ans - 2, keys.length, keys.length - 1].filter((x) => x >= 0).map(String), 4);
  return {
    id: uid('trees'),
    topic: 'trees',
    points: 3,
    prompt: `The numbers ${keys.join(', ')} are inserted into an empty BST in the given order. What is the height of the tree? (Assume a tree with one element has height ${edges ? '0 — i.e., height counts edges' : '1 — i.e., height counts nodes'}.)`,
    multi: false,
    options,
    answer,
    hint: `Draw the tree and find the longest root-to-leaf path. Count ${edges ? 'edges' : 'nodes'}.`,
    solution: {
      why: `Height = length of the longest root-to-leaf path, here counted in ${edges ? 'edges (one node = 0)' : 'nodes (one node = 1)'}.`,
      steps: [...insertionSteps(keys), `Longest path: ${longest.join(' → ')} = ${longest.length} nodes = ${longest.length - 1} edges.`],
      answer: String(ans),
      next: 'Always check which convention the question states: nodes (single node = 1) or edges (single node = 0).',
      figures: [{ kind: 'tree', root: t, highlight: longest, caption: 'Longest path highlighted' }],
    },
  };
}

function deepestPath(t: TreeNode | null): Key[] {
  if (!t) return [];
  const l = deepestPath(t.left);
  const r = deepestPath(t.right);
  return [t.key, ...(l.length >= r.length ? l : r)];
}

function removeQuestion(): Question {
  let keys: number[];
  let t: TreeNode | null;
  let twoKids: Key[];
  do {
    keys = randomKeys(randInt(7, 9));
    t = build(keys);
    twoKids = levelorder(t).filter((k) => childCount(find(t, k)!) === 2);
  } while (!twoKids.length);
  const x = pick(twoKids);
  const mode: RemoveMode = pick(['successor', 'predecessor']);
  const other: RemoveMode = mode === 'successor' ? 'predecessor' : 'successor';
  const after = remove(t, x, mode);
  const xNode = find(t, x)!;
  const y = mode === 'successor' ? minKey(xNode.right!) : maxKey(xNode.left!);
  const right = keysStr(preorder(after));
  const naive = build(keys.filter((k) => k !== x));
  const wrong = [keysStr(preorder(remove(t, x, other))), keysStr(preorder(naive)), keysStr(inorder(after)), keysStr(preorder(t).filter((k) => k !== x)), keysStr(postorder(after))];
  const { options, answer } = choices([right], wrong, 5);
  return {
    id: uid('trees'),
    topic: 'trees',
    points: 4,
    prompt: `A BST is built by inserting ${keys.join(', ')}, in that order. Then ${x} is removed. Because it has two children, it is replaced with its in-order *${mode}* (the ${mode === 'successor' ? 'left-most node in its right subtree' : 'right-most node in its left subtree'}). What is the *preorder* traversal of the resulting tree?`,
    multi: false,
    options,
    answer,
    hint: `Draw the tree. ${mode === 'successor' ? 'Go right once from ' + x + ', then left as far as possible.' : 'Go left once from ' + x + ', then right as far as possible.'} Copy that key into ${x}'s spot and remove it from below.`,
    solution: {
      why: 'Removing a node with two children: copy its in-order successor (or predecessor) Y into it, then delete Y from the subtree. Y has at most one child, so that removal is an easy case (leaf or one child).',
      steps: [
        ...insertionSteps(keys),
        `${mode} of ${x}: ${y}.`,
        `Copy ${y} into ${x}'s node; remove the old ${y} (${childCount(find(t, y)!) === 0 ? 'a leaf — just unlink it' : 'it has one child, which moves up to take its place'}).`,
        `Preorder of the new tree: ${right}`,
      ],
      answer: right,
      next: 'Successor = right once, then all the way left. Predecessor = left once, then all the way right.',
      figures: [
        { kind: 'tree', root: t, highlight: [x, y], caption: `Before: removing ${x}, ${mode} ${y}` },
        { kind: 'tree', root: after, highlight: [y], caption: 'After' },
      ],
    },
  };
}

/** Like printed Q18: which sequence could be a search path for key k? */
function searchPathQuestion(): Question {
  const lo = randInt(10, 60);
  const hi = lo + randInt(400, 600);
  const target = randInt(lo + 150, hi - 150);
  const len = randInt(5, 7);
  const validPath = (): number[] => {
    let l = lo;
    let h = hi;
    const p: number[] = [];
    const used = new Set<number>();
    while (p.length < len) {
      if (h - l < 4) break;
      const k = randInt(l + 1, h - 1);
      if (k === target || used.has(k)) continue;
      used.add(k);
      p.push(k);
      if (target < k) h = k;
      else l = k;
    }
    return p;
  };
  const check = (p: number[]) => {
    let l = -Infinity;
    let h = Infinity;
    for (const k of p) {
      if (k <= l || k >= h || k === target) return false;
      if (target < k) h = k;
      else l = k;
    }
    return true;
  };
  let right = validPath();
  while (right.length < len) right = validPath();
  const wrong: number[][] = [];
  let guard = 0;
  while (wrong.length < 3 && guard++ < 1000) {
    const p = validPath();
    if (p.length < len) continue;
    const i = randInt(2, p.length - 1);
    // break one key: put it outside the window made by an earlier key
    const earlier = p.slice(0, i);
    const goneRight = earlier.filter((k) => target > k);
    const goneLeft = earlier.filter((k) => target < k);
    const bad = Math.random() < 0.5 && goneRight.length ? Math.max(...goneRight) - randInt(1, 30) : goneLeft.length ? Math.min(...goneLeft) + randInt(1, 30) : -1;
    if (bad <= lo || bad >= hi) continue;
    const q = [...p];
    q[i] = bad;
    if (new Set(q).size === q.length && !check(q)) wrong.push(q);
  }
  const fmt = (p: number[]) => p.join(', ');
  const { options, answer } = choices([fmt(right)], wrong.map(fmt), 4);
  const windowSteps = (p: number[]) => {
    let l = lo;
    let h = hi;
    const out: string[] = [];
    for (const k of p) {
      if (k <= l || k >= h) {
        out.push(`${k} is outside (${l}, ${h}) ✘`);
        break;
      }
      if (target < k) h = k;
      else l = k;
      out.push(`${k}: ${target} ${target < k ? '<' : '>'} ${k} → go ${target < k ? 'left' : 'right'}, window (${l}, ${h})`);
    }
    return out.join('; ');
  };
  return {
    id: uid('trees'),
    topic: 'trees',
    points: 4,
    prompt: `A BST stores values in the range ${lo} to ${hi}. The BST has been unsuccessfully searched for key ${target}. Which of the following lists nodes in the order in which we could have encountered them in the search? Select one that applies.`,
    multi: false,
    options,
    answer,
    hint: `Keep a window (low, high) where ${target} can still be. Every key you visit must be inside the current window.`,
    solution: {
      why: 'Going right from k means everything later is > k; going left means everything later is < k. So the window shrinks and every later key must fall inside it.',
      steps: options.map((o) => `${o}: ${windowSteps(o.split(', ').map(Number))}`),
      answer: fmt(right),
      next: 'Write (low, high); at each key update one side; the first key outside the window rules the option out.',
    },
  };
}

function propertiesQuestion(): Question {
  let t: TreeNode | null;
  // mix of shapes so every property shows up sometimes
  const shape = pick(['perfect', 'complete', 'random', 'random', 'full']);
  for (;;) {
    if (shape === 'perfect') t = build(pick([[4, 2, 6, 1, 3, 5, 7], [8, 4, 12, 2, 6, 10, 14], [2, 1, 3]]));
    else if (shape === 'complete') {
      const n = randInt(4, 6);
      t = build(completeOrder(n));
    } else if (shape === 'full') t = build(pick([[5, 3, 8, 7, 9], [6, 2, 8, 1, 4, 3, 5], [10, 5, 15, 12, 18, 11, 13]]));
    else t = build(randomKeys(randInt(5, 8), 1, 40));
    if (size(t) >= 3) break;
  }
  const props: [string, boolean, string][] = [
    ['Full', isFull(t), 'every node has 0 or 2 children'],
    ['Complete', isComplete(t), 'every level full except possibly the last, which is filled from the left with no gaps'],
    ['Perfect', isPerfect(t), 'every level completely full (all leaves at the same depth, every internal node has 2 children)'],
    ['Balanced', isBalanced(t), 'at every node, left and right subtree heights differ by at most 1'],
  ];
  const right = props.filter((p) => p[1]).map((p) => p[0]);
  const optList = [...props.map((p) => p[0]), 'None of these'];
  const ansNames = right.length ? right : ['None of these'];
  return {
    id: uid('trees'),
    topic: 'trees',
    points: 4,
    prompt: 'Which of these properties does the binary tree shown have? Select all correct answers.',
    figure: { kind: 'tree', root: t },
    multi: true,
    options: optList,
    answer: ansNames.map((n) => optList.indexOf(n)),
    hint: 'Check each definition separately. Complete: read the levels left to right — is there a gap before the last node?',
    solution: {
      why: 'Definitions: ' + props.map((p) => `${p[0]} = ${p[2]}`).join('; ') + '.',
      steps: props.map((p) => `${p[0]}: ${p[1] ? 'yes' : 'no'}${explainProp(t, p[0])}`),
      answer: ansNames.join(', '),
      next: 'Perfect ⇒ complete ⇒ balanced; perfect ⇒ full. Full and complete are independent.',
    },
  };
}

function explainProp(t: TreeNode | null, p: string): string {
  if (p === 'Full' && !isFull(t)) return ` — ${levelorder(t).filter((k) => childCount(find(t, k)!) === 1).join(', ')} ha${levelorder(t).filter((k) => childCount(find(t, k)!) === 1).length > 1 ? 've' : 's'} exactly one child`;
  if (p === 'Perfect') return ` — ${size(t)} nodes, height ${height(t)}; perfect needs 2^${height(t)} − 1 = ${2 ** height(t) - 1}`;
  if (p === 'Balanced' && !isBalanced(t)) {
    const bad = levelorder(t).find((k) => {
      const n = find(t, k)!;
      return Math.abs(height(n.left) - height(n.right)) > 1;
    })!;
    const n = find(t, bad)!;
    return ` — at ${bad}: left height ${height(n.left)}, right height ${height(n.right)}`;
  }
  if (p === 'Complete' && !isComplete(t)) return ' — there is a gap (missing child) before a later node in level order';
  return '';
}

/** Insertion order that produces a complete BST with n nodes (keys 1..n). */
function completeOrder(n: number): number[] {
  // assign keys by inorder over the complete shape
  const shape: { l: number; r: number }[] = [];
  for (let i = 0; i < n; i++) shape.push({ l: 2 * i + 1 < n ? 2 * i + 1 : -1, r: 2 * i + 2 < n ? 2 * i + 2 : -1 });
  const keyOf: number[] = Array(n);
  let c = 1;
  const io = (i: number) => {
    if (i < 0) return;
    io(shape[i].l);
    keyOf[i] = c++ * 5;
    io(shape[i].r);
  };
  io(0);
  return keyOf; // level order = valid insertion order
}

function terminologyQuestion(): Question {
  const keys = randomKeys(randInt(7, 9), 1, 50);
  const t = build(keys);
  const deep = levelorder(t).filter((k) => depthOf(t, k) >= 2);
  const x = pick(deep);
  const kind = pick(['depth', 'ancestors', 'leaves', 'parent', 'level'] as const);
  let prompt = '';
  let right: string[] = [];
  let wrong: string[] = [];
  let multi = false;
  let steps: string[] = [];
  const path = searchPath(t, x);
  switch (kind) {
    case 'depth':
    case 'level': {
      const zero = Math.random() < 0.5;
      const d = depthOf(t, x) + (zero ? 0 : 1);
      prompt = `In the tree shown, what is the ${kind} of node ${x}? (The root is at ${kind} ${zero ? 0 : 1}.)`;
      right = [String(d)];
      wrong = [d - 1, d + 1, height(t), height(t) - d].filter((v) => v >= 0).map(String);
      steps = [`Path from root: ${path.join(' → ')} — ${path.length - 1} edges.`, `Root is ${zero ? 0 : 1}, so ${kind} = ${path.length - 1} + ${zero ? 0 : 1} = ${d}.`];
      break;
    }
    case 'ancestors':
      prompt = `In the tree shown, which nodes are ancestors of ${x}? Select all correct answers.`;
      right = path.slice(0, -1).map(String);
      wrong = shuffle(levelorder(t).filter((k) => !path.includes(k)))
        .slice(0, 3)
        .map(String)
        .concat(String(x));
      multi = true;
      steps = [`Ancestors = every node on the path from the root down to ${x}, not counting ${x} itself: ${path.slice(0, -1).join(', ')}.`];
      break;
    case 'leaves': {
      const ls = leaves(t);
      prompt = 'In the tree shown, which nodes are leaves? Select all correct answers.';
      right = ls.map(String);
      wrong = shuffle(levelorder(t).filter((k) => !ls.includes(k)))
        .slice(0, 3)
        .map(String);
      multi = true;
      steps = ['A leaf has no children.', `Leaves: ${ls.join(', ')}.`];
      break;
    }
    case 'parent': {
      const p = parentOf(t, x)!;
      prompt = `In the tree shown, which node is the parent of ${x}?`;
      right = [String(p)];
      wrong = [String(t!.key), ...levelorder(t).filter((k) => k !== p && k !== x).map(String)];
      steps = [`${x} hangs directly under ${p}.`];
      break;
    }
  }
  const { options, answer } = choices(right, wrong, multi ? right.length + 3 : 4);
  return {
    id: uid('trees'),
    topic: 'trees',
    points: 3,
    prompt,
    figure: { kind: 'tree', root: t },
    multi,
    options,
    answer,
    hint: 'Follow the path from the root down to the node, and read the definition carefully (does it include the node itself? where does counting start?).',
    solution: {
      why: 'Parent: the node directly above. Ancestors: every node on the path up to the root. Leaf: no children. Depth/level: number of edges from the root (+1 if the root counts as 1). Height: longest root-to-leaf path.',
      steps,
      answer: right.join(', '),
      next: 'Depth goes down from the root; height goes up from the deepest leaf.',
      figures: [{ kind: 'tree', root: t, highlight: path }],
    },
  };
}

function bstSortQuestion(): Question {
  const keys = randomKeys(randInt(6, 8));
  const t = build(keys);
  const right = keysStr(inorder(t));
  const { options, answer } = choices([right], [keysStr(preorder(t)), keysStr(postorder(t)), keysStr(levelorder(t)), keysStr(keys), keysStr([...inorder(t)].reverse())], 4);
  return {
    id: uid('trees'),
    topic: 'trees',
    points: 3,
    prompt: `"BST sort" inserts ${keys.join(', ')} into an empty BST and then performs a traversal to print them. Which output does BST sort produce?`,
    multi: false,
    options,
    answer,
    hint: 'Which traversal of a BST visits the keys in sorted order?',
    solution: {
      why: 'BST sort = insert everything, then an inorder traversal prints keys in increasing order (left < node < right at every node).',
      steps: [`Inorder: ${right}`, 'Runtime: N inserts × O(h) each. Balanced → O(N log N); already-sorted input makes a stick → O(N²). Plus O(N) for the traversal.'],
      answer: right,
      next: 'BST sort = N inserts + inorder. Best/avg O(N log N), worst O(N²) (sorted input).',
      figures: [{ kind: 'tree', root: t }],
    },
  };
}

function reconstructQuestion(): Question {
  const keys = randomKeys(randInt(6, 8));
  const t = build(keys);
  const pre = preorder(t);
  const right = keysStr(postorder(t));
  const { options, answer } = choices([right], [keysStr(inorder(t)), keysStr([...pre].reverse()), keysStr(levelorder(t)), keysStr([...inorder(t)].reverse())], 4);
  return {
    id: uid('trees'),
    topic: 'trees',
    points: 4,
    prompt: `The preorder traversal of a BST is ${pre.join(' ')}. What is its postorder traversal?`,
    multi: false,
    options,
    answer,
    hint: 'For a BST, the inorder traversal is just the sorted keys — so you have preorder *and* inorder. The first preorder key is the root.',
    solution: {
      why: 'Inserting the preorder sequence into an empty BST rebuilds the same tree (each node is inserted before its descendants). Equivalently: preorder gives the root, sorting gives inorder, and inorder + preorder determine the tree.',
      steps: [`Root = ${pre[0]}. Keys < ${pre[0]} form the left subtree, keys > ${pre[0]} the right; recurse.`, ...insertionSteps(pre), `Postorder: ${right}`],
      answer: right,
      next: 'BST + preorder (or postorder) is enough: inorder is the sorted keys for free.',
      figures: [{ kind: 'tree', root: t }],
    },
  };
}

const BANK: Static[] = [
  {
    prompt: 'Which C++ declaration is an appropriate node for a binary search tree of ints?',
    right: ['struct Node {\n    int data;\n    Node* left;\n    Node* right;\n};'],
    wrong: ['struct Node {\n    int data;\n    Node left;\n    Node right;\n};', 'struct Node {\n    int data;\n    Node* next;\n    Node* prev;\n};', 'struct Node {\n    int data;\n    int left;\n    int right;\n};'],
    hint: 'A node can\'t contain a whole Node by value (infinite size). What do the two links point to?',
    solution: {
      why: 'Each node holds its data and two pointers to child nodes (nullptr when there is no child).',
      steps: ['Node left; (by value) would make the struct infinitely large — compile error.', 'next/prev is a doubly linked list node.', 'int left/right would only work as array indices, not a linked tree.'],
      answer: 'data + Node* left + Node* right',
      next: 'BST class: `Node* root;` (+ maybe `int count;`). Node: data, left, right (sometimes parent).',
    },
  },
  {
    prompt: 'Which recursive function correctly finds a value in a BST?',
    right: ['bool find(Node* n, int x) {\n    if (!n) return false;\n    if (x == n->data) return true;\n    if (x < n->data) return find(n->left, x);\n    return find(n->right, x);\n}'],
    wrong: [
      'bool find(Node* n, int x) {\n    if (x == n->data) return true;\n    if (x < n->data) return find(n->left, x);\n    return find(n->right, x);\n}',
      'bool find(Node* n, int x) {\n    if (!n) return false;\n    if (x == n->data) return true;\n    return find(n->left, x) || find(n->right, x);\n}',
      'bool find(Node* n, int x) {\n    if (!n) return false;\n    if (x == n->data) return true;\n    if (x > n->data) return find(n->left, x);\n    return find(n->right, x);\n}',
    ],
    hint: 'Check the base case, which direction to go, and whether it uses the BST property at all.',
    solution: {
      why: 'Use the BST property to go down only one side: O(h).',
      steps: ['Option without the null check crashes when x is missing.', 'Searching both sides works but is O(N), ignoring the BST property.', 'Going left when x is larger is backwards.'],
      answer: 'null check → equal → go left if smaller, else right',
      next: 'find/insert/remove all walk one path → O(h).',
    },
  },
  {
    prompt: 'A BST is built by inserting N keys that are already in increasing order. Which statements are true? Select all correct answers.',
    right: ['The tree is a "stick": every node has only a right child', 'Its height is N (counting nodes)', 'Searching it is O(N) in the worst case'],
    wrong: ['The tree is complete', 'Searching it is O(log N)', 'An inorder traversal will print the keys in reverse'],
    hint: 'Insert 1, 2, 3, 4 and look at the shape.',
    solution: {
      why: 'Each new key is larger than everything so far, so it goes to the right of the last one: the tree degenerates into a linked list.',
      steps: ['Height N → find/insert/remove O(N).', 'Inorder is still sorted.'],
      answer: 'Stick, height N, O(N) search',
      next: 'BST shape depends on insertion order: sorted input = worst case.',
    },
  },
  {
    prompt: 'What is the maximum number of nodes in a binary tree of height h, where a single node has height 1?',
    order: ['h', '2h', '2ʰ − 1', '2ʰ⁺¹ − 1'],
    right: ['2ʰ − 1'],
    wrong: [],
    hint: 'Level 1 has 1 node, level 2 has 2, level 3 has 4, …',
    solution: {
      why: 'A perfect tree has the most nodes: 1 + 2 + 4 + … + 2ʰ⁻¹ = 2ʰ − 1.',
      steps: ['h = 1: 1. h = 2: 3. h = 3: 7. h = 4: 15.', '(If height counts edges, the formula becomes 2ʰ⁺¹ − 1.)'],
      answer: '2ʰ − 1',
      next: 'Max nodes = 2ʰ − 1 (nodes convention). Min nodes = h (a stick). So height ≥ log₂(N+1).',
    },
  },
  {
    prompt: 'What is the minimum possible height of a binary tree with N nodes?',
    order: ['O(1)', 'about log₂N', 'about N/2', 'N'],
    right: ['about log₂N'],
    wrong: [],
    hint: 'Pack the nodes as tightly as possible — each level doubles.',
    solution: {
      why: 'The shortest tree fills each level completely: N ≤ 2ʰ − 1, so h ≥ log₂(N + 1).',
      steps: ['N = 7 → h = 3; N = 1000 → h = 10.'],
      answer: 'about log₂N (exactly ⌈log₂(N+1)⌉ counting nodes)',
      next: 'Height ranges from ~log₂N (complete) to N (stick).',
    },
  },
  {
    prompt: 'Which traversal of a BST would you use to make a copy of the tree, so that inserting the keys into an empty BST in that order rebuilds the exact same shape?',
    order: ['Preorder', 'Inorder', 'Postorder', 'Any of them'],
    right: ['Preorder'],
    wrong: [],
    hint: 'A parent must be inserted before its children.',
    solution: {
      why: 'Preorder lists each node before its subtrees, so each key finds the same parent it had before.',
      steps: ['Inorder = sorted → rebuilds a stick.', 'Postorder puts children before parents → different shape.'],
      answer: 'Preorder',
      next: 'Copy = preorder. Delete/destroy = postorder. Sorted output = inorder.',
    },
  },
  {
    prompt: 'When removing a node from a BST that has exactly *one* child, what happens?',
    right: ['Its parent\'s pointer is redirected to the node\'s only child, then the node is deleted'],
    wrong: ['The node is replaced with its in-order successor', 'The whole subtree under the node is deleted', 'The node\'s data is set to 0 and the node stays'],
    hint: 'The child (and its subtree) needs to stay in the tree.',
    solution: {
      why: 'The child\'s subtree is entirely on the correct side of the parent already, so it can take the removed node\'s place.',
      steps: ['parent->left (or right) = node->left ? node->left : node->right; delete node;', 'If the node was the root, root = its child.'],
      answer: 'Child moves up into its place',
      next: 'Three cases: leaf → unlink; one child → splice child up; two children → copy successor/predecessor, delete that.',
    },
  },
  {
    prompt: 'Which statements about trees are true? Select all correct answers.',
    right: ['Every node except the root has exactly one parent', 'A tree with N nodes has N − 1 edges', 'The root is an ancestor of every other node'],
    wrong: ['A binary tree node can have three children', 'A leaf has exactly one child', 'Siblings must have the same number of children'],
    hint: 'Each edge connects a node to its parent.',
    solution: {
      why: 'In a tree, each non-root node has one edge up to its parent, so there are N − 1 edges, and following parents always reaches the root.',
      steps: ['Binary: at most 2 children.', 'Leaf: 0 children.', 'Siblings share a parent, nothing else.'],
      answer: 'The first three',
      next: 'Know: root, leaf, internal node, parent, child, sibling, ancestor, descendant, subtree, depth, level, height.',
    },
  },
];

export const genTrees = makeTopic(
  'trees',
  BANK,
  [traversalQuestion, traversalQuestion, heightQuestion, removeQuestion, removeQuestion, searchPathQuestion, propertiesQuestion, propertiesQuestion, terminologyQuestion, bstSortQuestion, reconstructQuestion],
  0.25,
);
export { traversalQuestion, heightQuestion, removeQuestion, searchPathQuestion, propertiesQuestion, terminologyQuestion, bstSortQuestion, reconstructQuestion };
