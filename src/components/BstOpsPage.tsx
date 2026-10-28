import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import {
  childCount,
  findNode,
  fromKeys,
  inorderKeys,
  insertSteps,
  removeSteps,
  replacementOf,
  searchPath,
  type AStep,
  type Case,
  type RemoveMode,
  type Slot,
  type VNode,
} from '../lib/bstAnim';
import { distinct, pick, randInt } from '../lib/util';

const PRESETS: { name: string; keys: number[] }[] = [
  { name: 'Exam Q15: 7, 10, 4, 6, 3, 9', keys: [7, 10, 4, 6, 3, 9] },
  { name: 'Bigger', keys: [50, 30, 70, 20, 40, 60, 80, 35, 45, 65] },
  { name: 'Exam Q19: 10, 1, 3, 5, 15, 12, 16', keys: [10, 1, 3, 5, 15, 12, 16] },
  { name: 'Sorted input (a stick)', keys: [1, 2, 3, 4, 5] },
];

const SPEEDS = [
  { name: 'slow', ms: 2600 },
  { name: 'normal', ms: 1600 },
  { name: 'fast', ms: 800 },
];

const SLOT = 60;
const ROW = 76;
const R = 19;

type P = { x: number; y: number };

function layout(t: VNode | null) {
  const pos = new Map<number, P>();
  const nodes: VNode[] = [];
  const edges: { from: number; to: number }[] = [];
  let col = 0;
  let depth = 0;
  const go = (n: VNode | null, d: number) => {
    if (!n) return;
    go(n.left, d + 1);
    pos.set(n.id, { x: 40 + SLOT / 2 + col++ * SLOT, y: 36 + d * ROW });
    nodes.push(n);
    depth = Math.max(depth, d);
    go(n.right, d + 1);
    if (n.left) edges.push({ from: n.id, to: n.left.id });
    if (n.right) edges.push({ from: n.id, to: n.right.id });
  };
  go(t, 0);
  return { pos, nodes, edges, w: Math.max(320, 80 + col * SLOT), h: 80 + (depth + 1) * ROW };
}

type ViewProps = {
  t: VNode | null;
  step?: AStep;
  slots?: boolean;
  onNode?: (n: VNode) => void;
  onSlot?: (s: Slot) => void;
  picked?: number[];
  wrong?: number | string | null;
};

function TreeView({ t, step, slots, onNode, onSlot, picked = [], wrong }: ViewProps) {
  const { pos, nodes, edges, w, h } = useMemo(() => layout(t), [t]);
  const path = new Set([...(step?.path ?? []), ...picked]);
  const mark = new Set(step?.mark ?? []);
  if (!t) return <div className="empty-tree muted">(empty tree, insert a key to start)</div>;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width={w} className="bst-svg" style={{ maxWidth: '100%' }}>
      {edges.map((e) => {
        const a = pos.get(e.from)!;
        const b = pos.get(e.to)!;
        const on = path.has(e.from) && path.has(e.to);
        return <path key={e.to} className={on ? 'bedge on' : 'bedge'} style={{ d: `path("M ${a.x} ${a.y} L ${b.x} ${b.y}")` } as CSSProperties} />;
      })}
      {slots &&
        nodes.flatMap((n) =>
          (['left', 'right'] as const)
            .filter((s) => !n[s])
            .map((s) => {
              const p = pos.get(n.id)!;
              const x = p.x + (s === 'left' ? -SLOT / 2 : SLOT / 2);
              const y = p.y + ROW * 0.62;
              const id = `${n.id}-${s}`;
              return (
                <g key={id} className={`slot${wrong === id ? ' wrong' : ''}`} onClick={() => onSlot?.({ parent: n.id, side: s })}>
                  <line x1={p.x} y1={p.y} x2={x} y2={y} className="slot-edge" />
                  <circle cx={x} cy={y} r={11} />
                  <text x={x} y={y + 5} textAnchor="middle">
                    +
                  </text>
                </g>
              );
            }),
        )}
      {nodes.map((n) => {
        const p = pos.get(n.id)!;
        const cls = ['bnode', n.ghost && 'ghost', n.doomed && 'doomed', path.has(n.id) && 'path', mark.has(n.id) && 'mark', step?.cur === n.id && 'cur', wrong === n.id && 'wrong', onNode && 'clickable']
          .filter(Boolean)
          .join(' ');
        return (
          <g key={n.id} className={cls} style={{ transform: `translate(${p.x}px, ${p.y}px)` }} onClick={onNode ? () => onNode(n) : undefined}>
            <g className="pop">
              <circle r={R} />
              <text y={5} textAnchor="middle">
                {n.key}
              </text>
            </g>
          </g>
        );
      })}
    </svg>
  );
}

type Challenge =
  | { kind: 'insert'; key: number; path: number[]; slot: Slot; clicked: number[]; stage: 'path' | 'slot' | 'done' }
  | { kind: 'remove'; key: number; c: Case; stage: 'case' | 'replacement' | 'done' };

function makeChallenge(t: VNode | null, prevKind?: string): Challenge {
  const keys = inorderKeys(t);
  const doInsert = keys.length < 4 ? true : keys.length > 11 ? false : prevKind === 'insert' ? Math.random() < 0.3 : Math.random() < 0.6;
  if (doInsert) {
    let k: number;
    do k = randInt(1, 99);
    while (keys.includes(k));
    const { path, slot } = searchPath(t, k);
    return { kind: 'insert', key: k, path: path.map((n) => n.id), slot: slot!, clicked: [], stage: 'path' };
  }
  // favor the tricky two-children case
  const two = keys.filter((k) => childCount(findNode(t, k)!) === 2);
  const k = two.length && Math.random() < 0.55 ? pick(two) : pick(keys);
  return { kind: 'remove', key: k, c: childCount(findNode(t, k)!), stage: 'case' };
}

const CASE_NAMES = ['Leaf (no children)', 'One child', 'Two children'];

export function BstOpsPage() {
  const [tree, setTree] = useState<VNode | null>(() => fromKeys(PRESETS[0].keys));
  const [steps, setSteps] = useState<AStep[]>([]);
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [key, setKey] = useState('8');
  const [typed, setTyped] = useState(PRESETS[0].keys.join(', '));
  const [mode, setMode] = useState<RemoveMode>('successor');
  const [tab, setTab] = useState<'watch' | 'try'>('watch');
  const [ch, setCh] = useState<Challenge | null>(null);
  const [nudge, setNudge] = useState('');
  const [wrong, setWrong] = useState<number | string | null>(null);
  const [score, setScore] = useState({ right: 0, total: 0, clean: true });

  const step = steps.length ? steps[i] : undefined;
  const shown = step ? step.tree : tree;
  const done = !steps.length || i >= steps.length - 1;

  const run = (r: { steps: AStep[]; result: VNode | null }, from = 0, prefix = '') => {
    setSteps(prefix ? r.steps.map((s) => ({ ...s, msg: prefix + s.msg })) : r.steps);
    setTree(r.result);
    setI(from);
    setPlaying(true);
  };

  useEffect(() => {
    if (!playing) return;
    if (i >= steps.length - 1) {
      setPlaying(false);
      return;
    }
    const id = setTimeout(() => setI((x) => x + 1), SPEEDS[speed].ms);
    return () => clearTimeout(id);
  }, [playing, i, steps.length, speed]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === 'INPUT' || !steps.length) return;
      if (e.key === 'ArrowRight') setI((x) => Math.min(x + 1, steps.length - 1));
      else if (e.key === 'ArrowLeft') setI((x) => Math.max(x - 1, 0));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [steps.length]);

  const num = () => {
    const k = Number(key);
    return Number.isInteger(k) ? k : null;
  };

  const buildAnimated = (keys: number[]) => {
    let t: VNode | null = null;
    const all: AStep[] = [];
    for (const k of keys) {
      const r = insertSteps(t, k);
      all.push(...r.steps.map((s) => ({ ...s, msg: `Insert ${k}: ${s.msg}` })));
      t = r.result;
    }
    setSteps(all);
    setTree(t);
    setI(0);
    setPlaying(true);
  };

  const setInstant = (keys: number[]) => {
    setTree(fromKeys(keys));
    setSteps([]);
    setPlaying(false);
    setCh(null);
  };

  const parsed = () => [...new Set(typed.split(/[\s,]+/).filter(Boolean).map(Number).filter(Number.isInteger))].slice(0, 15);

  // ---- your turn ----
  const newChallenge = (prev?: Challenge | null) => {
    setSteps([]);
    setPlaying(false);
    setNudge('');
    setWrong(null);
    setCh(makeChallenge(tree, prev?.kind));
    setScore((s) => ({ ...s, clean: true }));
  };
  useEffect(() => {
    if (tab === 'watch' && ch) setCh(null);
    if (tab !== 'try' || ch) return;
    if (inorderKeys(tree).length < 3) setTree(fromKeys(distinct(7, 1, 99)));
    else newChallenge();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, ch, tree]);

  const finish = (c: Challenge) => {
    setScore((s) => ({ right: s.right + (s.clean ? 1 : 0), total: s.total + 1, clean: true }));
    setNudge('');
    setWrong(null);
    setCh({ ...c, stage: 'done' } as Challenge);
  };
  const miss = (msg: string, w: number | string | null) => {
    setNudge(msg);
    setWrong(w);
    setScore((s) => ({ ...s, clean: false }));
  };

  const keyOf = (id: number) => {
    const f = (n: VNode | null): number | null => (!n ? null : n.id === id ? n.key : f(n.left) ?? f(n.right));
    return f(tree);
  };

  const onNode = (n: VNode) => {
    if (!ch || ch.kind === 'insert') {
      if (!ch || ch.stage !== 'path') return;
      const want = ch.path[ch.clicked.length];
      if (n.id === want) {
        const clicked = [...ch.clicked, n.id];
        setNudge('');
        setWrong(null);
        setCh({ ...ch, clicked, stage: clicked.length === ch.path.length ? 'slot' : 'path' });
      } else if (!ch.clicked.length) miss('Every search starts at the root.', n.id);
      else {
        const lastKey = keyOf(ch.clicked[ch.clicked.length - 1])!;
        miss(`From ${lastKey}: is ${ch.key} smaller or bigger than ${lastKey}? Smaller goes left, bigger goes right. Click that child.`, n.id);
      }
      return;
    }
    if (ch.stage !== 'replacement') return;
    const y = replacementOf(tree, ch.key, mode);
    if (n.id === y.id) {
      finish(ch);
      const r = removeSteps(tree, ch.key, mode);
      run(r, r.steps.findIndex((s) => s.case !== undefined));
    } else if (n.key === ch.key) miss(`That's the node being removed. Its ${mode} is somewhere below it.`, n.id);
    else
      miss(
        mode === 'successor'
          ? `The successor is the smallest key bigger than ${ch.key}: go right once from ${ch.key}, then left as far as you can.`
          : `The predecessor is the largest key smaller than ${ch.key}: go left once from ${ch.key}, then right as far as you can.`,
        n.id,
      );
  };

  const onSlot = (s: Slot) => {
    if (!ch || ch.kind !== 'insert' || ch.stage !== 'slot') return;
    if (s.parent === ch.slot.parent && s.side === ch.slot.side) {
      finish(ch);
      const r = insertSteps(tree, ch.key);
      run(r, r.steps.length - 2);
    } else miss(`${ch.key} goes at the end of the search path you just clicked: the empty child of its last node, on the side the last comparison says.`, `${s.parent}-${s.side}`);
  };

  const pickCase = (c: Case) => {
    if (!ch || ch.kind !== 'remove' || ch.stage !== 'case') return;
    if (c !== ch.c) {
      miss(`Count the children of ${ch.key} directly below it (not grandchildren). Missing children don't count.`, null);
      return;
    }
    setNudge('');
    if (c === 2) setCh({ ...ch, stage: 'replacement' });
    else {
      finish(ch);
      const r = removeSteps(tree, ch.key, mode);
      run(r, r.steps.findIndex((s) => s.case !== undefined));
    }
  };

  const target = ch?.kind === 'remove' ? findNode(tree, ch.key) : null;
  const tryStep: AStep | undefined =
    ch && ch.stage !== 'done'
      ? ch.kind === 'insert'
        ? { tree, path: ch.clicked, msg: '' }
        : { tree, cur: target?.id, path: [], msg: '' }
      : undefined;

  const activeCase = step?.case;

  return (
    <div className="page wide">
      <header className="page-head">
        <h1>BST Insert &amp; Remove</h1>
        <p className="muted">Watch each comparison of an insert and each case of a remove, then do them yourself.</p>
      </header>

      <div className="card explain">
        <h3>The one rule</h3>
        <p>
          The <b>BST property</b>: for every node, <b>everything in its left subtree is smaller</b> and <b>everything in its right subtree is larger</b>. Insert and remove both exist to keep that true. Because of it, a search only goes down one path:
          at each node, smaller → go left, bigger → go right. That's why all three operations are <b>O(h)</b>, the height of the tree.
        </p>
      </div>

      <div className="card controls">
        <div className="tabs">
          <button className={tab === 'watch' ? 'tab on' : 'tab'} onClick={() => setTab('watch')}>
            ▶ Watch it
          </button>
          <button className={tab === 'try' ? 'tab on' : 'tab'} onClick={() => setTab('try')}>
            ✋ Your turn
          </button>
        </div>
        {tab === 'watch' && (
          <div className="row">
            <label htmlFor="bkey">Key:</label>
            <input id="bkey" className="keybox" value={key} onChange={(e) => setKey(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && num() !== null && run(insertSteps(tree, num()!))} />
            <button className="primary" disabled={num() === null} onClick={() => run(insertSteps(tree, num()!))}>
              Insert
            </button>
            <button className="primary" disabled={num() === null || !tree} onClick={() => run(removeSteps(tree, num()!, mode))}>
              Remove
            </button>
            <span className="muted small">Tip: click a node in the tree to put its key here.</span>
          </div>
        )}
        <div className="row">
          <span>Two-children removal uses the in-order</span>
          {(['successor', 'predecessor'] as const).map((m) => (
            <button key={m} className={mode === m ? 'chip on' : 'chip'} onClick={() => setMode(m)}>
              {m}
            </button>
          ))}
          <span className="muted small">{mode === 'successor' ? '(right once, then all the way left)' : '(left once, then all the way right)'}</span>
        </div>
        <div className="row">
          <span>Start from:</span>
          {PRESETS.map((p) => (
            <button key={p.name} className="chip" onClick={() => (setTyped(p.keys.join(', ')), setInstant(p.keys))}>
              {p.name}
            </button>
          ))}
          <button
            className="chip"
            onClick={() => {
              const k = distinct(randInt(6, 9), 1, 99);
              setTyped(k.join(', '));
              setInstant(k);
            }}
          >
            🎲 Random
          </button>
          <button className="chip" onClick={() => setInstant([])}>
            Empty tree
          </button>
        </div>
        {tab === 'watch' && (
          <div className="row">
            <label htmlFor="bkeys">Insertion order:</label>
            <input id="bkeys" className="keys" value={typed} onChange={(e) => setTyped(e.target.value)} />
            <button onClick={() => buildAnimated(parsed())}>▶ Build it one insert at a time</button>
            <button onClick={() => setInstant(parsed())}>Build instantly</button>
          </div>
        )}
      </div>

      <div className="trav-grid">
        <div className="card">
          {tab === 'try' && ch && (
            <div className="challenge">
              <div className="row">
                <b className="big">
                  {ch.kind === 'insert' ? `Insert ${ch.key}` : `Remove ${ch.key}`}
                </b>
                <span className="muted small">
                  score: {score.right} / {score.total} without a nudge
                </span>
              </div>
              {ch.kind === 'insert' && ch.stage === 'path' && <p>Click each node the search compares {ch.key} with, in order, starting at the root.</p>}
              {ch.kind === 'insert' && ch.stage === 'slot' && <p>Now click the empty spot (+) where {ch.key} goes.</p>}
              {ch.kind === 'remove' && ch.stage === 'case' && (
                <div>
                  <p>{ch.key} is circled. Which removal case is it?</p>
                  <div className="row">
                    {CASE_NAMES.map((n, c) => (
                      <button key={n} onClick={() => pickCase(c as Case)}>
                        Case {c + 1}: {n}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {ch.kind === 'remove' && ch.stage === 'replacement' && <p>Right, two children. Click the node whose value will replace {ch.key}: its in-order <b>{mode}</b>.</p>}
              {nudge && <p className="nudge">✗ {nudge}</p>}
            </div>
          )}
          <TreeView
            t={tryStep ? tree : shown}
            step={tryStep ?? step}
            slots={ch?.kind === 'insert' && ch.stage === 'slot'}
            onNode={tab === 'try' ? (tryStep ? onNode : undefined) : (n) => setKey(String(n.key))}
            onSlot={onSlot}
            wrong={wrong}
          />
          {(!tryStep || ch?.stage === 'done') && (
            <>
              <div className="msg">{step ? step.msg : tab === 'watch' ? 'Type a key and press Insert or Remove, or build a tree one insert at a time.' : ''}</div>
              {steps.length > 0 && (
                <div className="row player">
                  <button onClick={() => setI((x) => Math.max(x - 1, 0))} disabled={i === 0}>
                    ◀ Back
                  </button>
                  <button className="primary" onClick={() => (done ? (setI(0), setPlaying(true)) : setPlaying((p) => !p))}>
                    {playing ? '⏸ Pause' : done ? '↺ Replay' : '▶ Play'}
                  </button>
                  <button onClick={() => setI((x) => Math.min(x + 1, steps.length - 1))} disabled={done}>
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
              )}
              {tab === 'try' && ch?.stage === 'done' && (
                <div className="row">
                  <span className="good">✓ Done, watch it happen above.</span>
                  <button className="primary" onClick={() => newChallenge(ch)}>
                    Next challenge →
                  </button>
                </div>
              )}
            </>
          )}
          <p className="muted small">Inorder (always sorted): {inorderKeys(shown).join(' ') || '(empty)'}</p>
        </div>

        <div className="side">
          <div className="card">
            <h4>Insert(k)</h4>
            <ol className="rules">
              <li>Start at the root.</li>
              <li>k smaller → go left; k bigger → go right; equal → already there.</li>
              <li>When the next child is nullptr, put k there as a new leaf.</li>
            </ol>
            <p className="muted small">Existing nodes never move. Insertion order decides the shape: sorted input makes a stick (height N).</p>
          </div>
          <div className="card">
            <h4>Remove(k): find it, then 3 cases</h4>
            <div className={activeCase === 0 ? 'case on' : 'case'}>
              <b>Case 1, leaf:</b> unlink it (parent's pointer = nullptr). Nothing else moves.
            </div>
            <div className={activeCase === 1 ? 'case on' : 'case'}>
              <b>Case 2, one child:</b> the child (with its whole subtree) moves up into the node's place.
            </div>
            <div className={activeCase === 2 ? 'case on' : 'case'}>
              <b>Case 3, two children:</b> find the in-order {mode} Y ({mode === 'successor' ? 'right once, then all the way left' : 'left once, then all the way right'}), copy Y's value into the node, then remove the old Y, which is always
              case 1 or 2.
            </div>
          </div>
          <div className="card">
            <h4>Legend</h4>
            <p className="small legend-list">
              <span className="sw cur" /> looking at now <span className="sw path" /> search path <span className="sw mark" /> moving / replacement <span className="sw doomed" /> being removed <span className="sw ghost" /> new spot
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
