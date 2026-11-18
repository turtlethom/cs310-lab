import { useEffect, useMemo, useState } from 'react';
import { buildHeap, changeKey, extract, heapsort, insert, isHeap, left, parent, randomHeap, right, type HeapStep, type Kind, type Run } from '../lib/heap';
import { distinct, pick, randInt } from '../lib/util';
import { CodePanel, parseNums, PlayerBar, useStepper } from './Player';

const MAX_N = 15;
const NODE_W = 54;
const ROW = 70;

const codeLines = (kind: Kind) => {
  const beats = kind === 'max' ? '>' : '<';
  const notBeats = kind === 'max' ? '≤' : '≥';
  return [
    'insert(v):',
    '    A[n++] = v; percolateUp(n − 1)',
    `extract${kind === 'max' ? 'Max' : 'Min'}():  (answer = A[0])`,
    '    A[0] = A[−−n]; percolateDown(0)',
    'buildHeap():',
    '    for i = n/2 − 1 down to 0: percDown(i)',
    'heapsort():',
    '    buildHeap(); for end = n−1 down to 1:',
    '        swap(A[0], A[end]); percDown(0)',
    'changeKey(i, v):',
    `    A[i] = v; percUp if ${kind === 'max' ? 'grew' : 'shrank'}, else percDown`,
    'percolateUp(i):',
    `    while i > 0 and A[i] ${beats} A[parent(i)]:`,
    '        swap with parent; i = parent(i)',
    'percolateDown(i):',
    '    while i has a child in the heap:',
    `        c = ${kind === 'max' ? 'larger' : 'smaller'} child; stop if A[c] ${notBeats} A[i]`,
    '        swap(A[i], A[c]); i = c',
  ];
};
/** heap.ts step.line → row in codeLines */
const LINE_MAP = [1, 3, 5, 7, 8, 10, 12, 13, 15, 16, 17];

// ---------- tree + array view ----------
function pos(i: number, depth: number) {
  const d = Math.floor(Math.log2(i + 1));
  const p = i - (2 ** d - 1);
  const W = Math.max(6, 2 ** depth) * NODE_W;
  return { x: ((p + 0.5) * W) / 2 ** d, y: 30 + d * ROW };
}

type ViewProps = { step: HeapStep; onNode?: (i: number) => void; wrong?: number | null; moving?: number | null };

function HeapView({ step, onNode, wrong, moving }: ViewProps) {
  const { arr, size } = step;
  const n = arr.length;
  const depth = n ? Math.floor(Math.log2(n)) : 0;
  const W = Math.max(6, 2 ** depth) * NODE_W;
  const H = 30 + depth * ROW + 34;
  const cmp = new Set(step.cmp ?? []);
  const sw = new Set(step.swap ?? []);
  const done = new Set(step.done ?? []);
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} width={W} className="heap-svg" style={{ maxWidth: '100%' }}>
        {arr.map((_, i) => {
          if (i === 0 || i >= size) return null;
          const a = pos(parent(i), depth);
          const b = pos(i, depth);
          const on = (cmp.has(i) && cmp.has(parent(i))) || (sw.has(i) && sw.has(parent(i)));
          return <line key={`e${i}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} className={on ? 'hpedge on' : 'hpedge'} />;
        })}
        {arr.map((v, i) => {
          const p = pos(i, depth);
          const cls = ['hpnode', i >= size && 'gone', cmp.has(i) && 'cmp', sw.has(i) && 'swap', done.has(i) && 'done', moving === i && 'moving', wrong === i && 'wrong', onNode && i < size && 'clickable'].filter(Boolean).join(' ');
          return (
            <g key={`v${v}`} className={cls} style={{ transform: `translate(${p.x}px, ${p.y}px)` }} onClick={onNode && i < size ? () => onNode(i) : undefined}>
              <g className="pop">
                <circle r={19} />
                <text y={5} textAnchor="middle">
                  {v}
                </text>
              </g>
              <text y={33} textAnchor="middle" className="hpidx">
                {i}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="harr">
        {arr.map((v, i) => (
          <div key={i} className="arr-col">
            <div className="arr-idx">{i}</div>
            <div className={['arr-cell', i >= size && 'sorted', cmp.has(i) && 'cmp', sw.has(i) && 'swap', moving === i && 'moving'].filter(Boolean).join(' ')}>{v}</div>
            <div className="arr-mark">{i === size && size < n ? 'sorted →' : ''}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------- your turn ----------
type Ch = { kind: Kind; title: string; run: Run; states: number[][]; path: number[]; start: number; size: number };

function makeCh(kind: Kind): Ch {
  for (;;) {
    const heap = randomHeap(randInt(7, 12), kind);
    const op = pick(['insert', 'extract', 'change'] as const);
    let run: Run;
    let start = 0;
    let title = '';
    if (op === 'insert') {
      const v = distinct(1, 1, 99).find((x) => !heap.includes(x))!;
      run = insert(heap, v, kind);
      start = heap.length;
      title = `insert(${v})`;
    } else if (op === 'extract') {
      run = extract(heap, kind);
      start = 0;
      title = `extract-${kind}()`;
    } else {
      const i = randInt(0, heap.length - 1);
      const v = randInt(1, 99);
      if (heap.includes(v)) continue;
      run = changeKey(heap, i, v, kind);
      start = i;
      title = `change A[${i}] from ${heap[i]} to ${v}`;
    }
    const path = run.steps.filter((s) => s.swap).map((s) => s.swap![1]);
    if (!path.length && Math.random() < 0.8) continue;
    const first = run.steps.find((s) => s.line === 6 || s.line === 8 || s.line === 9)!;
    const states = [first.arr, ...run.steps.filter((s) => s.swap).map((s) => s.arr)];
    return { kind, title, run, states, path, start, size: run.result.length };
  }
}

const PRESETS = ['4 1 3 2 16 9 10 14 8 7', '10 20 30 40 50 60 70', '70 60 50 40 30 20 10', '35 33 42 10 14 19 27 44 26 31'];

export function HeapPage() {
  const [kind, setKind] = useState<Kind>('max');
  const [heap, setHeap] = useState<number[]>(() => buildHeap([4, 1, 3, 2, 16, 9, 10, 14, 8, 7], 'max').result);
  const p = useStepper<HeapStep>([{ arr: heap, size: heap.length, msg: 'A max heap. Insert a value, extract the max, change a key, or build a heap / heapsort from your own array.' }], false);
  const [val, setVal] = useState('15');
  const [idx, setIdx] = useState('4');
  const [arrText, setArrText] = useState(PRESETS[0]);
  const [err, setErr] = useState('');
  const [tab, setTab] = useState<'watch' | 'try'>('watch');

  const [ch, setCh] = useState<Ch>(() => makeCh('max'));
  const [k, setK] = useState(0);
  const [wrong, setWrong] = useState<number | null>(null);
  const [nudge, setNudge] = useState('');
  const [finished, setFinished] = useState(false);
  const [score, setScore] = useState({ right: 0, total: 0 });
  const [clean, setClean] = useState(true);

  const step = p.step;

  const play = (r: Run, next: number[]) => {
    setHeap(next);
    p.play(r.steps);
  };

  const doInsert = () => {
    const v = Number(val);
    if (!Number.isInteger(v) || v < 0 || v > 999) return setErr('Values are whole numbers 0–999.');
    if (heap.includes(v)) return setErr(`${v} is already in the heap (this page keeps values distinct so you can follow each one).`);
    if (heap.length >= MAX_N) return setErr(`Keep it to ${MAX_N} values so the tree fits.`);
    setErr('');
    const r = insert(heap, v, kind);
    play(r, r.result);
    setVal(String(randInt(1, 99)));
  };
  const doExtract = () => {
    if (!heap.length) return setErr('The heap is empty.');
    setErr('');
    const r = extract(heap, kind);
    play(r, r.result);
  };
  const doChange = () => {
    const i = Number(idx);
    const v = Number(val);
    if (!Number.isInteger(i) || i < 0 || i >= heap.length) return setErr(`Index must be 0–${heap.length - 1}.`);
    if (!Number.isInteger(v) || v < 0 || v > 999 || (heap.includes(v) && heap[i] !== v)) return setErr('Pick a new value 0–999 that isn’t already in the heap.');
    setErr('');
    const r = changeKey(heap, i, v, kind);
    play(r, r.result);
  };
  const readArr = () => {
    const a = parseNums(arrText);
    if (a.length < 2 || a.length > MAX_N) {
      setErr(`Type 2–${MAX_N} numbers.`);
      return null;
    }
    if (new Set(a).size !== a.length) {
      setErr('Use distinct values so you can follow each one.');
      return null;
    }
    setErr('');
    return a;
  };
  const doBuild = () => {
    const a = readArr();
    if (!a) return;
    const r = buildHeap(a, kind);
    play(r, r.result);
  };
  const doSort = () => {
    const a = readArr();
    if (!a) return;
    const r = heapsort(a, kind);
    p.play(r.steps);
    setHeap(buildHeap(a, kind).result);
  };
  const switchKind = (k2: Kind) => {
    setKind(k2);
    const h = buildHeap(heap, k2).result;
    setHeap(h);
    p.play([{ arr: h, size: h.length, msg: `Rebuilt as a ${k2} heap: ${k2 === 'max' ? 'every parent ≥ its children, max at the root' : 'every parent ≤ its children, min at the root'}.` }]);
    p.setPlaying(false);
  };

  // your turn
  const newCh = (kk = kind) => {
    setCh(makeCh(kk));
    setK(0);
    setWrong(null);
    setNudge('');
    setFinished(false);
    setClean(true);
  };
  useEffect(() => {
    if (tab === 'try') newCh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, kind]);

  const cur = k === 0 ? ch.start : ch.path[k - 1];
  const arrNow = ch.states[Math.min(k, ch.states.length - 1)];
  const finish = () => {
    setFinished(true);
    setScore((s) => ({ right: s.right + (clean ? 1 : 0), total: s.total + 1 }));
  };
  const miss = (m: string, i: number | null) => {
    setNudge(m);
    setWrong(i);
    setClean(false);
  };
  const clickNode = (i: number) => {
    if (finished) return;
    const want = ch.path[k];
    if (want === undefined) return miss(`${arrNow[cur]} is already in a valid spot — press “It stays here”.`, i);
    if (i === want) {
      setK(k + 1);
      setWrong(null);
      setNudge('');
      return;
    }
    const up = want === parent(cur);
    if (i === parent(cur) && !up) return miss(`${arrNow[cur]} can’t go up here: it is ${ch.kind === 'max' ? 'not bigger' : 'not smaller'} than its parent ${arrNow[parent(cur)]}. Look at the children.`, i);
    if ((i === left(cur) || i === right(cur)) && !up) return miss(`Swap with the ${ch.kind === 'max' ? 'larger' : 'smaller'} child — otherwise that child ends up below its own sibling.`, i);
    miss(up ? `${arrNow[cur]} only ever swaps with its parent (index ⌊(${cur} − 1)/2⌋ = ${parent(cur)}) when it moves up.` : `${arrNow[cur]} only swaps with one of its children (indices ${left(cur)} and ${right(cur)}).`, i);
  };
  const stays = () => {
    if (finished) return;
    if (ch.path[k] !== undefined) {
      const w = ch.path[k];
      return miss(w === parent(cur) ? `Not yet: ${arrNow[cur]} beats its parent ${arrNow[w]}.` : `Not yet: child ${arrNow[w]} belongs above ${arrNow[cur]}.`, null);
    }
    finish();
  };

  const tryStep: HeapStep = useMemo(() => ({ arr: arrNow, size: ch.size, msg: '' }), [arrNow, ch.size]);
  const lines = codeLines(tab === 'try' ? ch.kind : kind);

  return (
    <div className="page wide">
      <header className="page-head">
        <h1>Binary Heaps</h1>
        <p className="muted">The same heap drawn as a tree and as the array it really lives in. Watch percolate-up and percolate-down, build-heap, heapsort and change-key, then do the swaps yourself.</p>
      </header>

      <div className="card explain">
        <h3>The big idea</h3>
        <p>
          A binary heap is a <b>priority queue</b>, not a search structure. Two rules: <b>shape</b> — a complete binary tree, so it fits in an array with no gaps (root at 0, children of i at <code>2i+1</code> and <code>2i+2</code>, parent at <code>⌊(i−1)/2⌋</code>); and <b>order</b> — every parent is ≥ its children (max heap) or ≤ (min heap). So the max (or min) is always <code>A[0]</code>, and nothing else is ordered.
        </p>
        <p>
          Every operation first keeps the <b>shape</b> (add at the end / move the last element) and then fixes the <b>order</b> along one path: <b>percolate up</b> when a value might be too big for its parent, <b>percolate down</b> when it might be too small for its children (max heap). One path = height = ⌊log₂ N⌋ → O(log N).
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
          <span className="row inline" style={{ marginLeft: 'auto' }}>
            {(['max', 'min'] as const).map((x) => (
              <button key={x} className={kind === x ? 'chip on' : 'chip'} onClick={() => switchKind(x)}>
                {x} heap
              </button>
            ))}
          </span>
        </div>
        {tab === 'watch' && (
          <>
            <div className="row">
              <label htmlFor="hv">Value:</label>
              <input id="hv" className="keybox" value={val} onChange={(e) => setVal(e.target.value.replace(/[^0-9]/g, ''))} onKeyDown={(e) => e.key === 'Enter' && doInsert()} />
              <button className="primary" onClick={doInsert}>
                insert
              </button>
              <button onClick={doExtract}>extract-{kind}</button>
              <label htmlFor="hi">at index:</label>
              <input id="hi" className="keybox" value={idx} onChange={(e) => setIdx(e.target.value.replace(/[^0-9]/g, ''))} />
              <button onClick={doChange}>change key to value</button>
            </div>
            <div className="row">
              <label htmlFor="ha">Array:</label>
              <input id="ha" className="keys wide" value={arrText} onChange={(e) => setArrText(e.target.value)} />
              <button onClick={doBuild}>▶ build-heap</button>
              <button onClick={doSort}>▶ heapsort</button>
            </div>
            <div className="row">
              <span>Examples:</span>
              {PRESETS.map((x) => (
                <button key={x} className="chip" onClick={() => setArrText(x)}>
                  {x}
                </button>
              ))}
            </div>
            {err && <p className="nudge">{err}</p>}
          </>
        )}
      </div>

      <div className="trav-grid ll-grid">
        <div className="card">
          {tab === 'watch' && step && (
            <>
              <HeapView step={step} />
              <div className="msg">{step.msg}</div>
              <PlayerBar p={p} />
              <p className="muted small legend-list">
                <span className="sw cur" /> being compared <span className="sw mark" /> just swapped <span className="sw ghost" /> final (heapsort) · faded = no longer in the heap (sorted part of the array)
              </p>
            </>
          )}
          {tab === 'try' && (
            <div className="challenge">
              <p className="muted small">score: {score.right} / {score.total} without a nudge</p>
              <b className="big">
                {ch.kind} heap: {ch.title}
              </b>
              <p>
                {k === 0 && ch.title.startsWith('insert') && 'The new value was placed in the next free slot. '}
                {k === 0 && ch.title.startsWith('extract') && `The root was removed and the last element moved to the root. `}
                Click the node that <b>{arrNow[cur]}</b> (index {cur}, ringed) swaps with next, or press <i>It stays here</i>.
              </p>
              <HeapView step={tryStep} onNode={finished ? undefined : clickNode} wrong={wrong} moving={cur} />
              <div className="row">
                {!finished && <button onClick={stays}>✓ It stays here</button>}
                {finished && (
                  <>
                    <span className="good">
                      ✓ Done in {ch.path.length} swap{ch.path.length === 1 ? '' : 's'}. {isHeap(arrNow, ch.kind) ? 'Valid heap.' : ''}
                    </span>
                    <button className="primary" onClick={() => newCh()}>
                      Next →
                    </button>
                  </>
                )}
              </div>
              {nudge && <p className="nudge">✗ {nudge}</p>}
            </div>
          )}
        </div>

        <div className="side">
          <div className="card">
            <h4>Pseudo-code</h4>
            <CodePanel lines={lines} on={tab === 'watch' && step?.line !== undefined ? LINE_MAP[step.line] : undefined} />
          </div>
          <div className="card">
            <h4>O() of everything</h4>
            <table className="rt">
              <tbody>
                {[
                  ['read' + (kind === 'max' ? 'Max' : 'Min') + '()', 'O(1)'],
                  ['insert', 'O(log N)'],
                  ['extract' + (kind === 'max' ? 'Max' : 'Min') + '()', 'O(log N)'],
                  ['increase/decreaseKey(i)', 'O(log N)'],
                  ['buildHeap (heapify)', 'O(N)'],
                  ['heapsort', 'O(N log N)'],
                  ['find(value) / remove(value)', 'O(N)'],
                ].map(([a, b]) => (
                  <tr key={a}>
                    <td>{a}</td>
                    <td className={b === 'O(N)' && a.startsWith('find') ? 'slow' : 'fast'}>{b}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="card">
            <h4>Exam facts</h4>
            <ul className="rules small">
              <li>Max heap: increase-key → up, decrease-key → down (exam Q11). Min heap: the reverse.</li>
              <li>Half the nodes are leaves → average decrease-key at a random index is O(1) (Q13), and buildHeap is O(N).</li>
              <li>The min of a max heap is some leaf (indices ⌊N/2⌋..N−1).</li>
              <li>Only ancestors are ordered relative to a node; siblings/cousins are not (Q15).</li>
              <li>Heapsort ascending uses a max heap; in place, O(1) extra, iterative, not stable (Q14).</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
