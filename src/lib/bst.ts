import type { Key, TreeNode } from './types';

const node = (key: Key, left: TreeNode | null = null, right: TreeNode | null = null): TreeNode => ({ key, left, right });

export function insert(root: TreeNode | null, key: Key): TreeNode {
  if (!root) return node(key);
  if (key < root.key) return { ...root, left: insert(root.left, key) };
  if (key > root.key) return { ...root, right: insert(root.right, key) };
  return root; // duplicates ignored
}

export const build = (keys: Key[]) => keys.reduce<TreeNode | null>((t, k) => insert(t, k), null);

export function preorder(t: TreeNode | null, out: Key[] = []): Key[] {
  if (t) {
    out.push(t.key);
    preorder(t.left, out);
    preorder(t.right, out);
  }
  return out;
}

export function inorder(t: TreeNode | null, out: Key[] = []): Key[] {
  if (t) {
    inorder(t.left, out);
    out.push(t.key);
    inorder(t.right, out);
  }
  return out;
}

export function postorder(t: TreeNode | null, out: Key[] = []): Key[] {
  if (t) {
    postorder(t.left, out);
    postorder(t.right, out);
    out.push(t.key);
  }
  return out;
}

export function levelorder(t: TreeNode | null): Key[] {
  const out: Key[] = [];
  const q = t ? [t] : [];
  while (q.length) {
    const n = q.shift()!;
    out.push(n.key);
    if (n.left) q.push(n.left);
    if (n.right) q.push(n.right);
  }
  return out;
}

/** Height counting nodes: empty tree = 0, one node = 1 (the practice exam's convention). */
export const height = (t: TreeNode | null): number => (t ? 1 + Math.max(height(t.left), height(t.right)) : 0);

export const size = (t: TreeNode | null): number => (t ? 1 + size(t.left) + size(t.right) : 0);

export const leaves = (t: TreeNode | null): Key[] =>
  !t ? [] : !t.left && !t.right ? [t.key] : [...leaves(t.left), ...leaves(t.right)];

export function find(t: TreeNode | null, key: Key): TreeNode | null {
  while (t && t.key !== key) t = key < t.key ? t.left : t.right;
  return t;
}

/** Keys visited while searching for key (ends at the key or at the last node before null). */
export function searchPath(t: TreeNode | null, key: Key): Key[] {
  const path: Key[] = [];
  while (t) {
    path.push(t.key);
    if (t.key === key) break;
    t = key < t.key ? t.left : t.right;
  }
  return path;
}

/** Edges from the root to key (root = 0). */
export const depthOf = (t: TreeNode | null, key: Key) => searchPath(t, key).length - 1;

export function parentOf(t: TreeNode | null, key: Key): Key | null {
  const p = searchPath(t, key);
  return p.length > 1 ? p[p.length - 2] : null;
}

export const minKey = (t: TreeNode): Key => (t.left ? minKey(t.left) : t.key);
export const maxKey = (t: TreeNode): Key => (t.right ? maxKey(t.right) : t.key);

export type RemoveMode = 'successor' | 'predecessor';

export function remove(t: TreeNode | null, key: Key, mode: RemoveMode = 'successor'): TreeNode | null {
  if (!t) return null;
  if (key < t.key) return { ...t, left: remove(t.left, key, mode) };
  if (key > t.key) return { ...t, right: remove(t.right, key, mode) };
  if (!t.left) return t.right;
  if (!t.right) return t.left;
  if (mode === 'successor') {
    const y = minKey(t.right);
    return { key: y, left: t.left, right: remove(t.right, y, mode) };
  }
  const y = maxKey(t.left);
  return { key: y, left: remove(t.left, y, mode), right: t.right };
}

export const childCount = (t: TreeNode) => (t.left ? 1 : 0) + (t.right ? 1 : 0);

export const isFull = (t: TreeNode | null): boolean =>
  !t || (childCount(t) !== 1 && isFull(t.left) && isFull(t.right));

export const isPerfect = (t: TreeNode | null) => size(t) === 2 ** height(t) - 1;

export function isComplete(t: TreeNode | null): boolean {
  const q: (TreeNode | null)[] = [t];
  let gap = false;
  while (q.length) {
    const n = q.shift()!;
    if (!n) gap = true;
    else {
      if (gap) return false;
      q.push(n.left, n.right);
    }
  }
  return true;
}

/** Every node: heights of its two subtrees differ by at most 1. */
export const isBalanced = (t: TreeNode | null): boolean =>
  !t || (Math.abs(height(t.left) - height(t.right)) <= 1 && isBalanced(t.left) && isBalanced(t.right));

/** Array layout (root at index `base`); null for empty slots. Trailing nulls trimmed. */
export function toArray(t: TreeNode | null, base: 0 | 1): (Key | null)[] {
  const out: (Key | null)[] = [];
  const put = (n: TreeNode | null, i: number) => {
    if (!n) return;
    while (out.length <= i) out.push(null);
    out[i] = n.key;
    put(n.left, base === 0 ? 2 * i + 1 : 2 * i);
    put(n.right, base === 0 ? 2 * i + 2 : 2 * i + 1);
  };
  put(t, base);
  return out;
}

export const sameShape = (a: TreeNode | null, b: TreeNode | null): boolean =>
  (!a && !b) || (!!a && !!b && a.key === b.key && sameShape(a.left, b.left) && sameShape(a.right, b.right));

export const keysStr = (ks: Key[]) => ks.join(' ');
