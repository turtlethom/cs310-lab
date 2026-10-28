import type { Key, TreeNode } from './types';

export type Order = 'preorder' | 'inorder' | 'postorder';

/** Where the walker stands next to a node: left side, underneath, right side. */
export type Side = 'L' | 'B' | 'R';

/** Which side of a node you are passing when that order writes it down. */
export const FLAG: Record<Order, Side> = { preorder: 'L', inorder: 'B', postorder: 'R' };

type Line = 'visit' | 'left' | 'right';
export const BODY: Record<Order, Line[]> = {
  preorder: ['visit', 'left', 'right'],
  inorder: ['left', 'visit', 'right'],
  postorder: ['left', 'right', 'visit'],
};

export function codeLines(order: Order): string[] {
  const text: Record<Line, string> = {
    visit: '    visit(n);  // write it down',
    left: `    ${order}(n->left);`,
    right: `    ${order}(n->right);`,
  };
  return [`void ${order}(Node* n) {`, '    if (n == nullptr) return;', ...BODY[order].map((l) => text[l]), '}'];
}

export type Step = {
  node: Key;
  side: Side;
  /** index into codeLines() to highlight */
  line: number;
  /** call stack, bottom first */
  stack: Key[];
  /** keys written down so far (including this step) */
  out: Key[];
  /** true when this step writes `node` down */
  visit: boolean;
  msg: string;
};

/** Every step of the recursive traversal, for the animation. */
export function traversalSteps(root: TreeNode | null, order: Order): Step[] {
  const steps: Step[] = [];
  const out: Key[] = [];
  const lineOf = (l: Line) => 2 + BODY[order].indexOf(l);
  const walk = (n: TreeNode, stack: Key[], from: string) => {
    const st = [...stack, n.key];
    steps.push({ node: n.key, side: 'L', line: 0, stack: st, out: [...out], visit: false, msg: `${from}Call ${order}(${n.key}). It is not nullptr, so keep going.` });
    let side: Side = 'L';
    for (const l of BODY[order]) {
      if (l === 'visit') {
        out.push(n.key);
        const why =
          order === 'preorder'
            ? 'Preorder writes a node down as soon as it arrives, before either subtree.'
            : order === 'inorder'
              ? `Inorder writes a node down after its whole left subtree is done${n.left ? '' : ' (here the left subtree is empty)'}, before the right subtree.`
              : `Postorder writes a node down only after both subtrees are done${!n.left && !n.right ? ' (a leaf has none, so right away)' : ''}.`;
        steps.push({ node: n.key, side, line: lineOf('visit'), stack: st, out: [...out], visit: true, msg: `Visit ${n.key} → write it down. ${why}` });
        continue;
      }
      const child = l === 'left' ? n.left : n.right;
      const after: Side = l === 'left' ? 'B' : 'R';
      const dir = l === 'left' ? 'left' : 'right';
      if (child) {
        walk(child, st, `${n.key} goes down to its ${dir} child. `);
        side = after;
        steps.push({
          node: n.key,
          side,
          line: lineOf(l),
          stack: st,
          out: [...out],
          visit: false,
          msg: `${order}(${child.key}) has returned: the whole ${dir} subtree of ${n.key} is done. Back at ${n.key}.`,
        });
      } else {
        side = after;
        steps.push({
          node: n.key,
          side,
          line: lineOf(l),
          stack: st,
          out: [...out],
          visit: false,
          msg: `${n.key} has no ${dir} child: ${order}(nullptr) returns immediately. Nothing to do.`,
        });
      }
    }
  };
  if (root) walk(root, [], '');
  const last = steps[steps.length - 1];
  if (last) steps.push({ ...last, visit: false, line: codeLines(order).length - 1, stack: [], msg: `Done! The ${order} is ${out.join(' ')}.` });
  return steps;
}
