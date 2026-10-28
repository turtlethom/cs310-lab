import { useEffect, useMemo, useState } from 'react';
import { build, inorder, postorder, preorder } from '../lib/bst';
import { codeLines, FLAG, traversalSteps, type Order, type Side } from '../lib/traversal';
import type { Key, TreeNode } from '../lib/types';
import { distinct, randInt } from '../lib/util';

const ORDERS: Order[] = ['preorder', 'inorder', 'postorder'];
const RULE: Record<Order, string> = {
  preorder: 'Node → Left → Right (write the node first)',
  inorder: 'Left → Node → Right (write the node in the middle)',
  postorder: 'Left → Right → Node (write the node last)',
};
const FLAG_WORD: Record<Side, string> = { L: 'left side', B: 'bottom', R: 'right side' };
const TRAV: Record<Order, (t: TreeNode | null) => Key[]> = { preorder, inorder, postorder };

const PRESETS: { name: string; keys: number[] }[] = [
  { name: 'Small (3 nodes)', keys: [2, 1, 3] },
  { name: 'Exam Q15: 7, 10, 4, 6, 3, 9', keys: [7, 10, 4, 6, 3, 9] },
  { name: 'Perfect (7 nodes)', keys: [50, 30, 70, 20, 40, 60, 80] },
  { name: 'Lopsided', keys: [10, 5, 3, 8, 7, 15] },
];

const SPEEDS = [
  { name: 'slow', ms: 1800 },
  { name: 'normal', ms: 1100 },
  { name: 'fast', ms: 500 },
];

// ---- layout: x = inorder position, y = depth ----
const SLOT = 64;
const ROW = 78;
const R = 19;
type Pos = { x: number; y: number };

function layout(t: TreeNode | null) {
  const pos = new Map<Key, Pos>();
  const edges: [Key, Key][] = [];
  let col = 0;
  let depth = 0;
  const go = (n: TreeNode | null, d: number) => {
    if (!n) return;
    go(n.left, d + 1);
    pos.set(n.key, { x: 34 + SLOT / 2 + col++ * SLOT, y: 40 + d * ROW });
    depth = Math.max(depth, d);
    go(n.right, d + 1);
    if (n.left) edges.push([n.key, n.left.key]);
    if (n.right) edges.push([n.key, n.right.key]);
  };
  go(t, 0);
  return { pos, edges, w: 68 + col * SLOT, h: 90 + depth * ROW };
}

const OFF = R + 12;
const sidePos = (p: Pos, s: Side): Pos => (s === 'L' ? { x: p.x - OFF, y: p.y } : s === 'B' ? { x: p.x, y: p.y + OFF } : { x: p.x + OFF, y: p.y });

type TreeViewProps = {
  t: TreeNode | null;
  order: Order;
  out: Key[];
  current?: Key;
  walker?: Pos;
  trail?: Pos[];
  fullTrail?: Pos[];
  onClick?: (k: Key) => void;
  wrong?: Key | null;
};

function TreeView({ t, order, out, current, walker, trail, fullTrail, onClick, wrong }: TreeViewProps) {
  const { pos, edges, w, h } = useMemo(() => layout(t), [t]);
  const pts = (ps: Pos[]) => ps.map((p) => `${p.x},${p.y}`).join(' ');
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width={w} className="trav-svg" style={{ maxWidth: '100%' }}>
      {edges.map(([a, b]) => (
        <line key={`${a}-${b}`} x1={pos.get(a)!.x} y1={pos.get(a)!.y} x2={pos.get(b)!.x} y2={pos.get(b)!.y} className="edge" />
      ))}
      {fullTrail && <polyline points={pts(fullTrail)} className="trail-full" />}
      {trail && trail.length > 1 && <polyline points={pts(trail)} className="trail" />}
      {[...pos.entries()].map(([k, p]) => {
        const f = sidePos(p, FLAG[order]);
        const n = out.indexOf(k);
        return (
          <g key={String(k)} onClick={onClick ? () => onClick(k) : undefined} className={onClick ? 'clickable' : undefined}>
            {/* the flag: where the walk writes this node down */}
            <circle cx={f.x} cy={f.y} r={5} className={n >= 0 ? 'flag done' : 'flag'} />
            <circle cx={p.x} cy={p.y} r={R} className={`tnode${n >= 0 ? ' done' : ''}${current === k ? ' cur' : ''}${wrong === k ? ' wrong' : ''}`} />
            <text x={p.x} y={p.y + 5} textAnchor="middle" className="node-text">
              {k}
            </text>
            {n >= 0 && (
              <g>
                <circle cx={p.x + R - 2} cy={p.y - R + 2} r={9} className="badge" />
                <text x={p.x + R - 2} y={p.y - R + 6} textAnchor="middle" className="badge-text">
                  {n + 1}
                </text>
              </g>
            )}
          </g>
        );
      })}
      {walker && <circle r={8} className="walker" style={{ transform: `translate(${walker.x}px, ${walker.y}px)` }} />}
    </svg>
  );
}

function OutputRow({ all, out, label }: { all: Key[]; out: Key[]; label: string }) {
  return (
    <div className="outrow">
      <span className="muted">{label}</span>
      {all.map((_, i) => (
        <span key={i} className={i < out.length ? 'outbox on' : 'outbox'}>
          {i < out.length ? out[i] : ''}
        </span>
      ))}
    </div>
  );
}

function randomTree(): number[] {
  return distinct(randInt(5, 8), 1, 60);
}

export function TraversalPage() {
  const [keys, setKeys] = useState<number[]>(PRESETS[1].keys);
  const [typed, setTyped] = useState(PRESETS[1].keys.join(', '));
  const [order, setOrder] = useState<Order>('preorder');
  const [mode, setMode] = useState<'watch' | 'try'>('watch');
  const t = useMemo(() => build(keys), [keys]);
  const steps = useMemo(() => traversalSteps(t, order), [t, order]);
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const { pos } = useMemo(() => layout(t), [t]);

  // "your turn" state
  const answer = useMemo(() => TRAV[order](t), [t, order]);
  const [picked, setPicked] = useState<Key[]>([]);
  const [wrong, setWrong] = useState<Key | null>(null);
  const [wrongMsg, setWrongMsg] = useState('');

  useEffect(() => {
    setI(0);
    setPlaying(false);
    setPicked([]);
    setWrong(null);
    setWrongMsg('');
  }, [t, order, mode]);

  useEffect(() => {
    if (!playing) return;
    if (i >= steps.length - 1) {
      setPlaying(false);
      return;
    }
    const id = setTimeout(() => setI((x) => Math.min(x + 1, steps.length - 1)), SPEEDS[speed].ms);
    return () => clearTimeout(id);
  }, [playing, i, steps.length, speed]);

  useEffect(() => {
    if (mode !== 'watch') return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === 'INPUT') return;
      if (e.key === 'ArrowRight') setI((x) => Math.min(x + 1, steps.length - 1));
      else if (e.key === 'ArrowLeft') setI((x) => Math.max(x - 1, 0));
      else if (e.key === ' ') {
        e.preventDefault();
        setPlaying((p) => !p);
      } else return;
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode, steps.length]);

  const step = steps[i];
  const at = (k: Key, s: Side) => sidePos(pos.get(k)!, s);
  const trail = steps.slice(0, i + 1).map((s) => at(s.node, s.side));
  const fullTrail = steps.map((s) => at(s.node, s.side));
  const lines = codeLines(order);

  const applyTyped = () => {
    const ks = [...new Set(typed.split(/[\s,]+/).filter(Boolean).map(Number).filter((x) => Number.isFinite(x)))];
    if (ks.length) setKeys(ks.slice(0, 12));
  };

  const clickNode = (k: Key) => {
    if (picked.length >= answer.length || picked.includes(k)) return;
    const want = answer[picked.length];
    if (k === want) {
      setPicked([...picked, k]);
      setWrong(null);
      setWrongMsg('');
    } else {
      setWrong(k);
      setWrongMsg(nudge(t, order, picked, k));
    }
  };

  return (
    <div className="page wide">
      <header className="page-head">
        <h1>Tree Traversals</h1>
        <p className="muted">
          Watch how preorder, inorder and postorder walk through a tree, step by step, then try it yourself by clicking the nodes in order.
        </p>
      </header>

      <div className="card explain">
        <h3>The big idea</h3>
        <p>
          All three traversals do the <b>same walk</b>. They start at the root, go all the way down the left subtree, then the right subtree, and come back up. The only difference is <b>when they write a node down</b>:
        </p>
        <ul>
          <li>
            <b>Preorder</b>: <i>Node, Left, Right</i>. Write the node down the moment you <b>arrive</b>, before either child.
          </li>
          <li>
            <b>Inorder</b>: <i>Left, Node, Right</i>. Write it down <b>between</b> the left and right subtrees. For a BST this always comes out <b>sorted</b>.
          </li>
          <li>
            <b>Postorder</b>: <i>Left, Right, Node</i>. Write it down when you <b>leave</b> it for the last time, after both children. The root is always <b>last</b>.
          </li>
        </ul>
        <p>
          <b>The trick for the exam:</b> trace a line around the outside of the tree, starting at the root's left side and hugging every node counter-clockwise (that's the dashed line below). Each node has a dot on its <b>left side</b>, <b>bottom</b> and <b>right side</b>. Write a node down when your line passes its <b>left</b> side for preorder, its <b>bottom</b> for inorder, or its <b>right</b> side for postorder.
        </p>
      </div>

      <div className="card controls">
        <div className="row">
          <span>Traversal:</span>
          {ORDERS.map((o) => (
            <button key={o} className={order === o ? 'chip on' : 'chip'} onClick={() => setOrder(o)}>
              {o}
            </button>
          ))}
          <span className="muted rule">{RULE[order]}</span>
        </div>
        <div className="row">
          <span>Tree:</span>
          {PRESETS.map((p) => (
            <button key={p.name} className={keys.join() === p.keys.join() ? 'chip on' : 'chip'} onClick={() => (setKeys(p.keys), setTyped(p.keys.join(', ')))}>
              {p.name}
            </button>
          ))}
          <button
            className="chip"
            onClick={() => {
              const k = randomTree();
              setKeys(k);
              setTyped(k.join(', '));
            }}
          >
            🎲 Random BST
          </button>
        </div>
        <div className="row">
          <label htmlFor="keys">Or insert your own keys into a BST:</label>
          <input id="keys" className="keys" value={typed} onChange={(e) => setTyped(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && applyTyped()} />
          <button onClick={applyTyped}>Build</button>
        </div>
        <div className="tabs">
          <button className={mode === 'watch' ? 'tab on' : 'tab'} onClick={() => setMode('watch')}>
            ▶ Watch it
          </button>
          <button className={mode === 'try' ? 'tab on' : 'tab'} onClick={() => setMode('try')}>
            ✋ Your turn
          </button>
        </div>
      </div>

      {mode === 'watch' && step && (
        <div className="trav-grid">
          <div className="card">
            <TreeView t={t} order={order} out={step.out} current={step.node} walker={at(step.node, step.side)} trail={trail} fullTrail={fullTrail} />
            <p className="legend muted">
              <span className="lg walker-lg" /> you are here · <span className="lg flag-lg" /> where {order} writes the node down (its {FLAG_WORD[FLAG[order]]}) ·{' '}
              <span className="lg badge-lg" /> order written
            </p>
            <OutputRow all={answer} out={step.out} label={`${order}:`} />
            <div className="msg">{step.msg}</div>
            <div className="row player">
              <button onClick={() => (setI(0), setPlaying(false))} title="Restart">
                ⏮
              </button>
              <button onClick={() => setI((x) => Math.max(x - 1, 0))} disabled={i === 0} title="Back (←)">
                ◀ Back
              </button>
              <button className="primary" onClick={() => (i >= steps.length - 1 ? (setI(0), setPlaying(true)) : setPlaying((p) => !p))}>
                {playing ? '⏸ Pause' : i >= steps.length - 1 ? '↺ Replay' : '▶ Play'}
              </button>
              <button onClick={() => setI((x) => Math.min(x + 1, steps.length - 1))} disabled={i >= steps.length - 1} title="Step (→)">
                Step ▶
              </button>
              <span className="muted">
                step {i + 1} / {steps.length}
              </span>
              <span className="speed">
                {SPEEDS.map((s, j) => (
                  <button key={s.name} className={speed === j ? 'chip on' : 'chip'} onClick={() => setSpeed(j)}>
                    {s.name}
                  </button>
                ))}
              </span>
            </div>
            <p className="muted small">Keyboard: ← → to step, space to play or pause.</p>
          </div>
          <div className="side">
            <div className="card">
              <h4>The code (current line highlighted)</h4>
              <pre className="code trav-code">
                {lines.map((l, j) => (
                  <div key={j} className={j === step.line ? 'cl on' : 'cl'}>
                    {l}
                  </div>
                ))}
              </pre>
            </div>
            <div className="card">
              <h4>Call stack</h4>
              <p className="muted small">Each call waits here until its subtree is done. The top call is the one running.</p>
              <div className="stack">
                {step.stack.length === 0 && <div className="muted">(empty: all calls returned)</div>}
                {[...step.stack].reverse().map((k, j) => (
                  <div key={j} className={j === 0 ? 'frame top' : 'frame'}>
                    {order}({k})
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {mode === 'try' && (
        <div className="card">
          <p>
            Click the nodes in <b>{order}</b> order. <span className="muted">{RULE[order]}</span>
          </p>
          <TreeView t={t} order={order} out={picked} onClick={clickNode} wrong={wrong} fullTrail={picked.length === answer.length ? steps.map((s) => at(s.node, s.side)) : undefined} />
          <OutputRow all={answer} out={picked} label="your answer:" />
          {wrongMsg && <p className="nudge">✗ {wrongMsg}</p>}
          {picked.length === answer.length ? (
            <div className="row">
              <span className="good">✓ That's the {order}: {answer.join(' ')}</span>
              <button
                className="primary"
                onClick={() => {
                  const k = randomTree();
                  setKeys(k);
                  setTyped(k.join(', '));
                }}
              >
                Another tree →
              </button>
              <button onClick={() => setOrder(ORDERS[(ORDERS.indexOf(order) + 1) % 3])}>Same tree, {ORDERS[(ORDERS.indexOf(order) + 1) % 3]} →</button>
            </div>
          ) : (
            <div className="row">
              <button
                onClick={() => {
                  setPicked([...picked, answer[picked.length]]);
                  setWrong(null);
                  setWrongMsg('');
                }}
              >
                Show me the next one
              </button>
              <button onClick={() => (setPicked([]), setWrong(null), setWrongMsg(''))}>Start over</button>
            </div>
          )}
        </div>
      )}

      <div className="card">
        <h3>All three for this tree</h3>
        <table className="compare">
          <tbody>
            {ORDERS.map((o) => (
              <tr key={o}>
                <td>
                  <b>{o}</b>
                </td>
                <td className="mono">{TRAV[o](t).join(' ')}</td>
                <td className="muted">{o === 'preorder' ? 'root is first' : o === 'inorder' ? 'sorted (BST)' : 'root is last'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="muted small">
          Quick checks on the exam: in preorder the root is <b>first</b>, in postorder the root is <b>last</b>, and the inorder of a BST is just the keys <b>sorted</b>. Use these to rule out wrong options fast.
        </p>
      </div>
    </div>
  );
}

/** A nudge for a wrong click in "your turn", without giving the answer away. */
function nudge(t: TreeNode | null, order: Order, picked: Key[], clicked: Key): string {
  const done = new Set(picked);
  const find = (n: TreeNode | null, k: Key): TreeNode | null => (!n ? null : n.key === k ? n : find(n.left, k) ?? find(n.right, k));
  const keysIn = (n: TreeNode | null): Key[] => (n ? [n.key, ...keysIn(n.left), ...keysIn(n.right)] : []);
  const c = find(t, clicked)!;
  const pendingLeft = keysIn(c.left).filter((k) => !done.has(k));
  const pendingRight = keysIn(c.right).filter((k) => !done.has(k));
  if (order === 'postorder' && (pendingLeft.length || pendingRight.length))
    return `${clicked} can't be written yet: postorder writes a node only after both of its subtrees are finished, and ${clicked} still has unvisited nodes below it.`;
  if (order === 'inorder' && pendingLeft.length) return `${clicked} can't be written yet: inorder finishes a node's whole left subtree first, and ${clicked}'s left subtree isn't done.`;
  if (picked.length === 0) {
    if (order === 'preorder') return 'Preorder always starts with the root.';
    return `Start at the root and keep going ${order === 'inorder' ? 'left' : 'down (left first)'} as far as you can.`;
  }
  return `Not ${clicked} yet. Follow the walk: from the last node you wrote, where does the walk go next? Left subtrees before right ones.`;
}
