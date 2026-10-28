// BST insert/remove as a list of animation steps. Nodes carry a stable id so the
// picture can slide a node to its new place (and keep two nodes that briefly share
// a key apart during the two-children copy).

export type VNode = { id: number; key: number; left: VNode | null; right: VNode | null; ghost?: boolean; doomed?: boolean };

let nextId = 1;
export const vnode = (key: number): VNode => ({ id: nextId++, key, left: null, right: null });

export type RemoveMode = 'successor' | 'predecessor';
export type Case = 0 | 1 | 2; // number of children of the removed node

export type AStep = {
  tree: VNode | null;
  /** node the search is looking at */
  cur?: number;
  /** nodes visited so far (ids) */
  path: number[];
  /** ids drawn in the "attention" color (subtree moving up, successor, ...) */
  mark?: number[];
  msg: string;
  /** remove: which case is active */
  case?: Case;
};

export type Slot = { parent: number; side: 'left' | 'right' };

const clone = (t: VNode | null): VNode | null => (t ? { ...t, left: clone(t.left), right: clone(t.right) } : null);

/** Copy of t with the node `id` replaced by f(node). */
function mapNode(t: VNode | null, id: number, f: (n: VNode) => VNode | null): VNode | null {
  if (!t) return null;
  if (t.id === id) return f(t);
  return { ...t, left: mapNode(t.left, id, f), right: mapNode(t.right, id, f) };
}

export const fromKeys = (keys: number[]) => keys.reduce<VNode | null>((t, k) => insertPlain(t, k), null);

function insertPlain(t: VNode | null, k: number): VNode {
  if (!t) return vnode(k);
  if (k < t.key) return { ...t, left: insertPlain(t.left, k) };
  if (k > t.key) return { ...t, right: insertPlain(t.right, k) };
  return t;
}

export const inorderKeys = (t: VNode | null): number[] => (t ? [...inorderKeys(t.left), t.key, ...inorderKeys(t.right)] : []);
export const preorderKeys = (t: VNode | null): number[] => (t ? [t.key, ...preorderKeys(t.left), ...preorderKeys(t.right)] : []);
export const ids = (t: VNode | null): number[] => (t ? [t.id, ...ids(t.left), ...ids(t.right)] : []);
export const findNode = (t: VNode | null, k: number): VNode | null => (!t ? null : k === t.key ? t : findNode(k < t.key ? t.left : t.right, k));
export const childCount = (n: VNode): Case => ((n.left ? 1 : 0) + (n.right ? 1 : 0)) as Case;

/** The nodes a search for k compares against, and where it ends. */
export function searchPath(t: VNode | null, k: number): { path: VNode[]; found: VNode | null; slot: Slot | null } {
  const path: VNode[] = [];
  let n = t;
  while (n) {
    path.push(n);
    if (k === n.key) return { path, found: n, slot: null };
    const side = k < n.key ? 'left' : 'right';
    if (!n[side]) return { path, found: null, slot: { parent: n.id, side } };
    n = n[side];
  }
  return { path, found: null, slot: null };
}

function compareMsg(k: number, n: VNode) {
  return k < n.key ? `${k} < ${n.key} → go left.` : `${k} > ${n.key} → go right.`;
}

const sorted = (t: VNode | null) => `Inorder is still sorted: ${inorderKeys(t).join(' ')}.`;

export function insertSteps(t: VNode | null, k: number): { steps: AStep[]; result: VNode | null } {
  t = clone(t);
  if (!t) {
    const n = vnode(k);
    return { steps: [{ tree: n, cur: n.id, path: [], msg: `The tree is empty, so ${k} becomes the root.` }], result: n };
  }
  const steps: AStep[] = [];
  const { path, found, slot } = searchPath(t, k);
  const seen: number[] = [];
  for (const n of path) {
    seen.push(n.id);
    if (n === found) {
      steps.push({ tree: t, cur: n.id, path: [...seen], msg: `${k} == ${n.key}: it's already in the tree. A BST has no duplicates, so nothing is inserted.` });
      return { steps, result: t };
    }
    steps.push({ tree: t, cur: n.id, path: [...seen], msg: `Compare ${k} with ${n.key}: ${compareMsg(k, n)}` });
  }
  const parent = path[path.length - 1];
  const nn = vnode(k);
  const withGhost = mapNode(t, slot!.parent, (p) => ({ ...p, [slot!.side]: { ...nn, ghost: true } }));
  steps.push({ tree: withGhost, cur: nn.id, path: [...seen], msg: `${parent.key}'s ${slot!.side} child is nullptr: this empty spot is where ${k} goes.` });
  const result = mapNode(t, slot!.parent, (p) => ({ ...p, [slot!.side]: nn }));
  steps.push({ tree: result, cur: nn.id, path: [], msg: `${parent.key}->${slot!.side} = new Node(${k}). Insert never moves existing nodes; the new node is always a leaf. ${sorted(result)}` });
  return { steps, result };
}

export function removeSteps(t: VNode | null, k: number, mode: RemoveMode): { steps: AStep[]; result: VNode | null } {
  t = clone(t);
  const steps: AStep[] = [];
  const { path, found } = searchPath(t, k);
  const seen: number[] = [];
  for (const n of path) {
    seen.push(n.id);
    if (n !== found) steps.push({ tree: t, cur: n.id, path: [...seen], msg: `Looking for ${k}. Compare with ${n.key}: ${compareMsg(k, n)}` });
  }
  if (!found) {
    steps.push({ tree: t, path: [...seen], msg: `Fell off the tree (nullptr): ${k} isn't in the BST, so there is nothing to remove.` });
    return { steps, result: t };
  }
  const x = found;
  const c = childCount(x);
  const parent = path.length > 1 ? path[path.length - 2] : null;
  const where = parent ? `${parent.key}->${x.key < parent.key ? 'left' : 'right'}` : 'root';
  steps.push({
    tree: t,
    cur: x.id,
    path: [...seen],
    case: c,
    msg: `Found ${k}. It has ${c === 0 ? 'no children (a leaf)' : c === 1 ? 'one child' : 'two children'} → Case ${c === 0 ? '1' : c === 1 ? '2' : '3'}.`,
  });
  if (c === 0) {
    steps.push({ tree: mapNode(t, x.id, (n) => ({ ...n, doomed: true })), cur: x.id, path: [], case: 0, msg: `A leaf has nothing hanging below it, so just unlink it: ${where} = nullptr; delete the node.` });
    const result = mapNode(t, x.id, () => null);
    steps.push({ tree: result, path: [], case: 0, msg: `Removed ${k}. No other node moved. ${sorted(result)}` });
    return { steps, result };
  }
  if (c === 1) {
    const child = (x.left ?? x.right)!;
    steps.push({
      tree: mapNode(t, x.id, (n) => ({ ...n, doomed: true })),
      cur: x.id,
      path: [],
      mark: ids(child),
      case: 1,
      msg: `${k}'s only child is ${child.key}. Its whole subtree is already on the correct side of ${parent ? parent.key : 'everything above'}, so it can move up into ${k}'s place: ${where} = ${k}->${x.left ? 'left' : 'right'}.`,
    });
    const result = mapNode(t, x.id, () => child);
    steps.push({ tree: result, path: [], mark: ids(child), case: 1, msg: `Removed ${k}; ${child.key}'s subtree moved up one level. ${sorted(result)}` });
    return { steps, result };
  }
  // two children: find the successor (or predecessor)
  const succ = mode === 'successor';
  const first = succ ? x.right! : x.left!;
  const walk: number[] = [x.id, first.id];
  steps.push({
    tree: t,
    cur: first.id,
    path: [...walk],
    case: 2,
    msg: `We can't just unlink ${k}: two subtrees would need one parent pointer. Instead, replace its value with the in-order ${mode} — the ${succ ? 'smallest key bigger' : 'largest key smaller'} than ${k}. Step 1: go ${succ ? 'right' : 'left'} once, to ${first.key}.`,
  });
  let y = first;
  while (succ ? y.left : y.right) {
    const nxt = (succ ? y.left : y.right)!;
    walk.push(nxt.id);
    steps.push({ tree: t, cur: nxt.id, path: [...walk], case: 2, msg: `${y.key} has a ${succ ? 'left' : 'right'} child, so keep going ${succ ? 'left' : 'right'}: ${nxt.key}.` });
    y = nxt;
  }
  steps.push({
    tree: t,
    cur: y.id,
    path: [...walk],
    mark: [y.id],
    case: 2,
    msg: `${y.key} has no ${succ ? 'left' : 'right'} child, so it is the ${mode} of ${k}. (It is the ${succ ? 'left-most node in the right' : 'right-most node in the left'} subtree.)`,
  });
  const copied = mapNode(mapNode(t, x.id, (n) => ({ ...n, key: y.key })), y.id, (n) => ({ ...n, doomed: true }));
  steps.push({
    tree: copied,
    cur: x.id,
    path: [],
    mark: [y.id],
    case: 2,
    msg: `Copy ${y.key} into ${k}'s node. Everything on the left is still smaller and everything on the right still larger, so the BST property holds. Now there are two ${y.key}s: delete the old one below.`,
  });
  const yChild = y.left ?? y.right;
  const result = mapNode(copied, y.id, () => yChild);
  steps.push({
    tree: result,
    path: [],
    mark: yChild ? ids(yChild) : [],
    case: 2,
    msg: `The old ${y.key} has ${yChild ? `one child (${yChild.key}), which moves up into its place (case 2)` : 'no children, so it is simply unlinked (case 1)'}. It can never have two children: ${succ ? 'a left child would have been smaller and picked instead' : 'a right child would have been larger and picked instead'}. ${sorted(result)}`,
  });
  return { steps, result };
}

/** Where the walk to the successor/predecessor of the node with key k ends. */
export function replacementOf(t: VNode | null, k: number, mode: RemoveMode): VNode {
  const x = findNode(t, k)!;
  let y = mode === 'successor' ? x.right! : x.left!;
  while (mode === 'successor' ? y.left : y.right) y = (mode === 'successor' ? y.left : y.right)!;
  return y;
}
