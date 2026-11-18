import { useState } from 'react';
import { parent, type Kind } from '../../lib/heap';
import {
  apply,
  check,
  describeIndex,
  expected,
  heapFollowups,
  isValid,
  makeTask,
  makeWhere,
  prompt,
  start,
  violations,
  type HeapMove,
  type HeapState,
  type HeapTaskType,
  type WhereTask,
} from '../../lib/build/heap';
import type { Mcq } from '../../lib/build/quiz';
import { pick } from '../../lib/util';
import { Chips, DoneBox, Followups, Instruction, ScoreLine, StepLog, useCoach } from './Coach';

const NODE_W = 50;
const ROW = 66;

// ---------- a heap drawn as tree slots (some may be empty) ----------
function pos(i: number, depth: number) {
  const d = Math.floor(Math.log2(i + 1));
  const p = i - (2 ** d - 1);
  const W = Math.max(6, 2 ** depth) * NODE_W;
  return { x: ((p + 0.5) * W) / 2 ** d, y: 30 + d * ROW };
}

type SlotTreeProps = {
  vals: (number | null)[];
  cls?: (i: number) => string;
  onSlot?: (i: number) => void;
  clickable?: (i: number) => boolean;
  /** text inside an empty slot */
  emptyLabel?: (i: number) => string;
  showIdx?: (i: number) => boolean;
};

export function SlotTree({ vals, cls, onSlot, clickable, emptyLabel, showIdx = () => true }: SlotTreeProps) {
  const n = vals.length;
  const depth = n ? Math.floor(Math.log2(n)) : 0;
  const W = Math.max(6, 2 ** depth) * NODE_W;
  const H = 30 + depth * ROW + 36;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width={W} className="heap-svg build-tree" style={{ maxWidth: '100%' }}>
      {vals.map((v, i) => {
        if (i === 0) return null;
        const a = pos(parent(i), depth);
        const b = pos(i, depth);
        return <line key={`e${i}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} className={v === null ? 'hpedge ghost' : 'hpedge'} />;
      })}
      {vals.map((v, i) => {
        const p = pos(i, depth);
        const can = !!onSlot && (clickable ? clickable(i) : true);
        const c = ['hpnode', v === null && 'empty', cls?.(i), can && 'clickable'].filter(Boolean).join(' ');
        return (
          <g key={v === null ? `e${i}` : `v${v}`} className={c} style={{ transform: `translate(${p.x}px, ${p.y}px)` }} onClick={can ? () => onSlot!(i) : undefined}>
            <g className="pop">
              <circle r={19} />
              <text y={5} textAnchor="middle" className={v === null ? 'elabel' : ''}>
                {v === null ? (emptyLabel?.(i) ?? '') : v}
              </text>
            </g>
            {showIdx(i) && (
              <text y={33} textAnchor="middle" className="hpidx">
                {i}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

function ArrayStrip({ arr, cls, title = 'A' }: { arr: (number | null)[]; cls?: (i: number) => string; title?: string }) {
  return (
    <div className="harr build-arr">
      <span className="arr-name">{title} =</span>
      {arr.map((v, i) => (
        <div key={i} className="arr-col">
          <div className="arr-idx">{i}</div>
          <div className={['arr-cell', v === null && 'empty', cls?.(i)].filter(Boolean).join(' ')}>{v ?? ''}</div>
        </div>
      ))}
    </div>
  );
}

// ---------- texts ----------
const bigger = (k: Kind) => (k === 'max' ? 'larger' : 'smaller');
const gt = (k: Kind) => (k === 'max' ? '>' : '<');

function instruction(s: HeapState): string {
  const { arr, task } = s;
  const k = task.kind;
  switch (s.phase) {
    case 'place': {
      const i = task.order![s.next];
      return `Where does A[${i}] = ${arr[i]} go? Click its slot in the tree. (${s.placed.length} of ${arr.length} placed)`;
    }
    case 'valid':
      return `The tree is drawn. Now check every parent against its children. Is this a valid ${k} heap?`;
    case 'violation':
      return 'Click a node that is out of order with its parent.';
    case 'slot':
      return `insert(${task.value}): click the slot where ${task.value} goes first. (Dashed circles are open spots.)`;
    case 'last':
      return `extract-${k}(): the root ${s.removed} is the answer, and it leaves. Which node moves into the root’s place? Click it.`;
    case 'dir':
      return `A[${task.index}] changed from ${task.start[task.index!]} to ${task.value}. Which way does it have to move?`;
    case 'pick':
      return 'Build-heap: click the next node to percolate down.';
    case 'up':
      return `Percolate up: ${arr[s.cur]} is at index ${s.cur}. Click the node it swaps with, or press “It stays here”.`;
    case 'down':
      return `Percolate down: ${arr[s.cur]} is at index ${s.cur}. Click the child it swaps with, or press “It stays here”.`;
    case 'done':
      return 'Done!';
  }
}

function hintText(s: HeapState): string {
  const { arr, task } = s;
  const k = task.kind;
  const e = expected(s);
  switch (s.phase) {
    case 'place': {
      const i = (e as { i: number }).i;
      return `A[${i}] goes at index ${i}: ${describeIndex(i)}. Slots are numbered level by level, left to right.`;
    }
    case 'valid': {
      if (isValid(arr, k)) return `Yes. Every parent is ${k === 'max' ? '≥' : '≤'} both children.`;
      const c = violations(arr, k)[0];
      return `No: ${arr[c]} (index ${c}) is ${bigger(k)} than its parent ${arr[parent(c)]} (index ${parent(c)}).`;
    }
    case 'violation': {
      const c = violations(arr, k)[0];
      return `Look at index ${c}: ${arr[c]} ${gt(k)} its parent ${arr[parent(c)]}.`;
    }
    case 'slot':
      return `The next free slot is A[${arr.length}]: ${describeIndex(arr.length)}. It’s the leftmost open spot on the bottom level.`;
    case 'last':
      return `The last element: A[${arr.length - 1}] = ${arr[arr.length - 1]} (rightmost on the bottom level).`;
    case 'dir':
      return e.t === 'up'
        ? `${task.value} now belongs higher than before (${k} heap), so it may beat its parent: percolate up.`
        : `${task.value} now belongs lower than before (${k} heap), so a child may beat it: percolate down.`;
    case 'pick':
      return `Next is index ${s.next} (${arr[s.next]}). Build-heap goes from ⌊n/2⌋ − 1 = ${Math.floor(arr.length / 2) - 1} back to 0.`;
    case 'up': {
      const p = parent(s.cur);
      return e.t === 'slot' ? `${arr[s.cur]} ${gt(k)} its parent ${arr[p]} (index ${p}): swap with the parent.` : `${arr[s.cur]} is not ${bigger(k)} than its parent ${arr[p]}: it stays.`;
    }
    case 'down': {
      if (e.t === 'stay') return `${arr[s.cur]} is already ${k === 'max' ? '≥' : '≤'} its children: it stays.`;
      const c = (e as { i: number }).i;
      return `The ${bigger(k)} child is ${arr[c]} (index ${c}), and it is ${bigger(k)} than ${arr[s.cur]}: swap with it.`;
    }
    default:
      return '';
  }
}

// ---------- page ----------
type Mode = HeapTaskType | 'where';
const MODES: { id: Mode; label: string }[] = [
  { id: 'place', label: 'Array → tree' },
  { id: 'insert', label: 'Insert' },
  { id: 'extract', label: 'Extract root' },
  { id: 'change', label: 'Change key' },
  { id: 'build', label: 'Build-heap' },
  { id: 'where', label: 'Where can it be? (Q15)' },
];
type KSel = 'any' | Kind;
const kindOf = (k: KSel): Kind => (k === 'any' ? pick(['max', 'min'] as Kind[]) : k);

export function BuildHeapPage() {
  const c = useCoach();
  const [mode, setMode] = useState<Mode>('insert');
  const [ksel, setKsel] = useState<KSel>('any');
  const [s, setS] = useState<HeapState>(() => start(makeTask('insert', 'max')));
  const [wrong, setWrong] = useState<number | null>(null);
  const [qs, setQs] = useState<Mcq[]>([]);
  const [where, setWhere] = useState<WhereTask>(() => makeWhere('far', 'min'));
  const [picked, setPicked] = useState<number[]>([]);
  const [checked, setChecked] = useState(false);

  const fresh = (m: Mode = mode, k: KSel = ksel) => {
    c.reset();
    setWrong(null);
    setQs([]);
    setPicked([]);
    setChecked(false);
    if (m === 'where') setWhere(makeWhere(undefined, kindOf(k)));
    else setS(start(makeTask(m, kindOf(k))));
  };

  const commit = (next: HeapState) => {
    setS(next);
    setWrong(null);
    if (next.phase === 'done') setQs(heapFollowups(next));
  };

  const move = (m: HeapMove) => {
    if (s.phase === 'done') return;
    const msg = check(s, m);
    if (msg) {
      c.miss(msg);
      setWrong(m.t === 'slot' ? m.i : null);
      return;
    }
    c.good();
    commit(apply(s, m));
  };

  const showMe = () => {
    c.showHint(`Last step: ${hintText(s)}`);
    commit(apply(s, expected(s)));
  };

  // ----- what the tree shows -----
  const { arr, task } = s;
  const k = task.kind;
  let vals: (number | null)[] = arr;
  if (s.phase === 'place') vals = arr.map((v, i) => (s.placed.includes(i) ? v : null));
  if (s.phase === 'slot') {
    const d = Math.floor(Math.log2(arr.length + 1));
    vals = [...arr, ...Array(2 ** (d + 1) - 1 - arr.length).fill(null)];
  }
  const bad = s.phase === 'done' && task.type === 'place' && !isValid(arr, k) ? violations(arr, k) : [];
  const processed = (i: number) => task.type === 'build' && i > s.next && i < Math.floor(arr.length / 2) && (s.phase === 'pick' || s.phase === 'down' || s.phase === 'done');
  const nodeCls = (i: number) =>
    [
      wrong === i && 'wrong',
      i === s.cur && s.phase !== 'done' && 'moving',
      s.phase === 'last' && i === 0 && 'doomed',
      processed(i) && 'done',
      (bad.includes(i) || bad.some((b) => parent(b) === i)) && 'wrong',
      s.phase === 'place' && s.placed[s.placed.length - 1] === i && 'swap',
    ]
      .filter(Boolean)
      .join(' ');
  const clickable = (i: number) => {
    if (s.phase === 'place') return vals[i] === null;
    if (s.phase === 'slot') return vals[i] === null;
    return ['last', 'pick', 'up', 'down', 'violation'].includes(s.phase);
  };
  const arrCls = (i: number) => {
    if (s.phase === 'place') return i === task.order![s.next] ? 'moving' : s.placed.includes(i) ? 'sorted' : '';
    return i === s.cur && s.phase !== 'done' ? 'moving' : '';
  };

  const actions = (() => {
    if (s.phase === 'up' || s.phase === 'down') return <button onClick={() => move({ t: 'stay' })}>It stays here</button>;
    if (s.phase === 'valid')
      return (
        <>
          <button onClick={() => move({ t: 'yes' })}>Yes, valid {k} heap</button>
          <button onClick={() => move({ t: 'no' })}>No, something is out of order</button>
        </>
      );
    if (s.phase === 'dir')
      return (
        <>
          <button onClick={() => move({ t: 'up' })}>↑ Percolate up</button>
          <button onClick={() => move({ t: 'down' })}>↓ Percolate down</button>
        </>
      );
    return null;
  })();

  // ----- where-can-it-be -----
  const toggle = (i: number) => {
    if (checked || i === where.given) return;
    setPicked((p) => (p.includes(i) ? p.filter((x) => x !== i) : [...p, i]));
  };
  const whereVals: (number | null)[] = Array.from({ length: where.slots }, (_, i) => (i === where.given ? where.value! : null));
  const whereCls = (i: number) => {
    const on = picked.includes(i);
    const right = where.answer.includes(i);
    if (!checked) return on ? 'picked' : i === where.given ? 'given' : '';
    if (on && right) return 'done';
    if (on && !right) return 'wrong';
    if (!on && right) return 'missed';
    return where.forced.includes(i) ? 'forced' : i === where.given ? 'given' : '';
  };
  const whereScore = Array.from({ length: where.slots }, (_, i) => i).filter((i) => i !== where.given && picked.includes(i) === where.answer.includes(i)).length;
  const whereTotal = where.slots - (where.given !== undefined ? 1 : 0);

  return (
    <div className="page wide">
      <header className="page-head">
        <h1>Build It: Binary Heaps</h1>
        <p className="muted">
          You make every move: place values, pick the swap, decide when it stops. Wrong moves get a nudge that explains the rule. Root at index 0, children at 2i+1 and 2i+2 (as on the exam).
        </p>
      </header>

      <div className="card controls">
        <Chips
          value={mode}
          options={MODES}
          onChange={(m) => {
            setMode(m);
            fresh(m);
          }}
        />
        <div className="row">
          <span className="muted small">heap:</span>
          <Chips
            value={ksel}
            options={[
              { id: 'any', label: 'random' },
              { id: 'max', label: 'max' },
              { id: 'min', label: 'min' },
            ]}
            onChange={(v) => {
              setKsel(v);
              fresh(mode, v);
            }}
          />
          <button className="primary" onClick={() => fresh()}>
            🎲 New problem
          </button>
        </div>
      </div>

      <div className="trav-grid ll-grid">
        {mode === 'where' ? (
          <div className="card">
            <p className="build-q">{where.prompt}</p>
            <div className="msg">{checked ? `${whereScore} of ${whereTotal} slots right.` : 'Click every slot where the value could be, then press Check.'}</div>
            <SlotTree vals={whereVals} cls={whereCls} onSlot={toggle} clickable={(i) => !checked && i !== where.given} emptyLabel={(i) => `A[${i}]`} showIdx={() => false} />
            <p className="muted small center">{where.slots === 15 ? 'A[15] and beyond are not drawn.' : ''}</p>
            <div className="row">
              {!checked ? (
                <button className="primary" onClick={() => setChecked(true)} disabled={!picked.length}>
                  Check
                </button>
              ) : (
                <button className="primary" onClick={() => fresh()}>
                  Next problem →
                </button>
              )}
              {!checked && <span className="muted small">{picked.length} selected</span>}
            </div>
            {checked && (
              <div className="build-explain">
                <p className="muted small legend-list">
                  <span className="sw ok" /> right pick <span className="sw miss" /> possible, but you missed it <span className="sw bad" /> not possible <span className="sw forced" /> ruled out by the heap order
                </p>
                <ul>
                  {where.explain.map((e, i) => (
                    <li key={i}>{e}</li>
                  ))}
                </ul>
                <p>
                  <b>Answer:</b> {where.answer.map((i) => `A[${i}]`).join(', ')}
                </p>
              </div>
            )}
          </div>
        ) : (
          <div className="card">
            <p className="build-q">{prompt(task)}</p>
            {s.phase !== 'done' ? (
              <Instruction c={c} onHint={() => c.showHint(hintText(s))} onShow={showMe} actions={actions}>
                {instruction(s)}
                {task.type === 'extract' && s.phase !== 'last' && <span className="removed-chip">removed: {s.removed}</span>}
              </Instruction>
            ) : (
              <DoneBox>
                {task.type === 'place'
                  ? isValid(arr, k)
                    ? `That’s the tree, and it is a valid ${k} heap.`
                    : `That’s the tree, and it is NOT a valid ${k} heap: the red pair is out of order.`
                  : `Final heap: [${arr.join(', ')}] after ${s.swaps} swap${s.swaps === 1 ? '' : 's'}.`}{' '}
                <ScoreLine c={c} />
              </DoneBox>
            )}
            <SlotTree vals={vals} cls={nodeCls} onSlot={(i) => move({ t: 'slot', i })} clickable={clickable} showIdx={(i) => s.phase !== 'place' || vals[i] !== null} />
            <ArrayStrip arr={task.type === 'place' || s.phase !== 'slot' ? arr : vals.slice(0, arr.length + 1)} cls={arrCls} />
            {s.phase === 'done' && (
              <>
                <Followups qs={qs} />
                <div className="row">
                  <button className="primary" onClick={() => fresh()}>
                    Next problem →
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        <div className="side">
          {mode !== 'where' && <StepLog lines={s.log} />}
          <div className="card">
            <h4>Rules to remember</h4>
            <ul className="rules small">
              <li>
                parent(i) = ⌊(i − 1)/2⌋ · children 2i+1, 2i+2 · leaves are ⌊n/2⌋ … n−1
              </li>
              <li>
                <b>Insert:</b> next free slot A[n], then percolate <b>up</b> (swap with parent while out of order).
              </li>
              <li>
                <b>Extract:</b> last element → root, then percolate <b>down</b>, always swapping with the {bigger(k)} child.
              </li>
              <li>
                <b>Build-heap:</b> percolate down indices ⌊n/2⌋−1, …, 1, 0 (backwards). O(N).
              </li>
              <li>
                <b>Change key:</b> moved toward the root’s value → up; away → down. Decrease-key on a max heap goes down.
              </li>
              <li>
                <b>Where can it be (Q15):</b> heap order only holds along root-to-leaf paths. Find the ancestors (and descendants) of the given index; everything else is unconstrained.
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

