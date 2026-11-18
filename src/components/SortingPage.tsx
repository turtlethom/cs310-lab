import { useMemo, useState } from 'react';
import { countingSortTrace, mergeSortTrace, quickSortTrace, type SortStep } from '../lib/sort';
import { distinct, randInt, shuffle } from '../lib/util';
import { CodePanel, parseNums, PlayerBar, StackPanel, useStepper } from './Player';

type Algo = 'merge' | 'quick' | 'counting';

const CODE: Record<Algo, string[]> = {
  merge: [
    'mergeSort(A, lo, hi): if lo >= hi: return',
    '  mid = (lo+hi)/2; mergeSort(A, lo, mid)',
    '  mergeSort(A, mid+1, hi)',
    '  merge(A, lo, mid, hi)  // halves → temp',
    '  copy temp into A[lo..hi]; return',
  ],
  quick: [
    'quickSort(A, lo, hi): if lo >= hi: return',
    '  p = partition(A, lo, hi): pivot = A[hi]',
    '    for j: if A[j] ≤ pivot: swap A[++i], A[j]',
    '    swap A[i+1], A[hi]; return i + 1',
    '  quickSort(A, lo, p − 1)',
    '  quickSort(A, p + 1, hi)',
  ],
  counting: ['C[0..k] = 0', 'for j = 0..n−1:   C[A[j]]++', 'for i = 1..k:     C[i] += C[i−1]', 'for j = n−1..0:   B[−−C[A[j]]] = A[j]'],
};

const NAMES: Record<Algo, string> = { merge: 'Merge sort', quick: 'Quicksort', counting: 'Counting sort' };

const CELL = 46;

function trace(algo: Algo, a: number[]): SortStep[] {
  if (algo === 'merge') return mergeSortTrace(a).steps;
  if (algo === 'quick') return quickSortTrace(a).steps;
  return countingSortTrace(a).steps;
}

// ---------- array ----------
function ArrayRow({ step, algo }: { step: SortStep; algo: Algo }) {
  const [lo, hi] = step.range ?? [0, step.arr.length - 1];
  const hl = new Set(step.hl ?? []);
  const done = new Set(step.done ?? []);
  return (
    <div className="sarr">
      {step.arr.map((v, i) => {
        const out = step.range && (i < lo || i > hi);
        const cls = ['scell', out && 'out', hl.has(i) && 'hl', done.has(i) && 'done', step.pivot === i && 'pivot', algo === 'quick' && step.bound !== undefined && i >= lo && i <= step.bound && 'le'].filter(Boolean).join(' ');
        return (
          <div key={i} className="arr-col" style={{ width: CELL }}>
            <div className="arr-idx">{i}</div>
            <div className={cls}>{v}</div>
            <div className="arr-mark">
              {step.pivot === i ? 'pivot' : ''}
              {step.split === i ? '│ right' : ''}
              {algo === 'quick' && step.bound === i ? 'i' : ''}
              {algo === 'quick' && step.bound !== undefined && step.bound === lo - 1 && i === lo ? '(i = ' + (lo - 1) + ')' : ''}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ---------- recursion tree, built from the stack frames seen so far ----------
type Frame = { label: string; lo: number; hi: number; depth: number; first: number; last: number };

function frames(steps: SortStep[]): Frame[] {
  const map = new Map<string, Frame>();
  steps.forEach((s, idx) => {
    s.stack.forEach((f, d) => {
      const key = `${d}:${f}`;
      const m = /\((-?\d+), (-?\d+)\)/.exec(f)!;
      const e = map.get(key);
      if (!e) map.set(key, { label: f, lo: Number(m[1]), hi: Number(m[2]), depth: d, first: idx, last: idx });
      else e.last = idx;
    });
  });
  return [...map.values()];
}

function RecTree({ steps, i }: { steps: SortStep[]; i: number }) {
  const fs = useMemo(() => frames(steps), [steps]);
  const n = steps[0].arr.length;
  const cur = steps[i];
  const onStack = new Set(cur.stack.map((f, d) => `${d}:${f}`));
  const seen = fs.filter((f) => f.first <= i);
  const maxD = Math.max(0, ...fs.map((f) => f.depth));
  return (
    <div className="rtree" style={{ width: n * CELL, height: (maxD + 1) * 46 }}>
      {seen.map((f) => {
        const key = `${f.depth}:${f.label}`;
        const active = onStack.has(key);
        const top = cur.stack.length - 1 === f.depth && active;
        const empty = f.hi < f.lo;
        const snap = active ? cur.arr : steps[Math.min(f.last, steps.length - 1)].arr;
        const vals = empty ? '∅' : snap.slice(f.lo, f.hi + 1).join(' ');
        return (
          <div
            key={key}
            className={`rbox${active ? ' active' : ' done'}${top ? ' top' : ''}${empty ? ' empty' : ''}`}
            style={{ left: f.lo * CELL + 2, width: empty ? 26 : (f.hi - f.lo + 1) * CELL - 4, top: f.depth * 46 }}
            title={f.label}
          >
            <span className="rvals">{vals}</span>
          </div>
        );
      })}
    </div>
  );
}

// ---------- counting sort view ----------
function CountView({ step }: { step: SortStep }) {
  const hl = new Set(step.hl ?? []);
  return (
    <div className="cview">
      <div className="clabel">A (input)</div>
      <div className="sarr">
        {step.arr.map((v, i) => (
          <div key={i} className="arr-col" style={{ width: CELL }}>
            <div className="arr-idx">{i}</div>
            <div className={`scell${hl.has(i) ? ' hl' : ''}`}>{v}</div>
          </div>
        ))}
      </div>
      <div className="clabel">C (counts, indexed by key value)</div>
      <div className="sarr">
        {(step.counts ?? []).map((v, i) => (
          <div key={i} className="arr-col" style={{ width: CELL }}>
            <div className="arr-idx">{i}</div>
            <div className={`scell count${step.countHl === i ? ' hl' : ''}`}>{v}</div>
          </div>
        ))}
      </div>
      <div className="clabel">B (output)</div>
      <div className="sarr">
        {(step.out ?? []).map((v, i) => (
          <div key={i} className="arr-col" style={{ width: CELL }}>
            <div className="arr-idx">{i}</div>
            <div className={`scell${v === null ? ' blank' : ''}${step.outHl === i ? ' hl' : ''}`}>{v ?? ''}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

const PRESETS: Record<Algo, { name: string; arr: () => number[] }[]> = {
  merge: [
    { name: 'random 8', arr: () => distinct(8, 1, 99) },
    { name: '38 27 43 3 9 82 10', arr: () => [38, 27, 43, 3, 9, 82, 10] },
    { name: 'already sorted', arr: () => [10, 20, 30, 40, 50, 60, 70, 80] },
  ],
  quick: [
    { name: 'random 8', arr: () => distinct(8, 1, 99) },
    { name: 'CLRS 2 8 7 1 3 5 6 4', arr: () => [2, 8, 7, 1, 3, 5, 6, 4] },
    { name: 'sorted (worst case!)', arr: () => [10, 20, 30, 40, 50, 60, 70] },
    { name: 'reverse sorted', arr: () => [70, 60, 50, 40, 30, 20, 10] },
  ],
  counting: [
    { name: 'CLRS 2 5 3 0 2 3 0 3', arr: () => [2, 5, 3, 0, 2, 3, 0, 3] },
    { name: 'random, keys 0..6', arr: () => Array.from({ length: 9 }, () => randInt(0, 6)) },
    { name: 'many duplicates', arr: () => shuffle([1, 1, 1, 4, 4, 0, 2, 2]) },
  ],
};

export function SortingPage() {
  const [algo, setAlgo] = useState<Algo>('merge');
  const [text, setText] = useState('38 27 43 3 9 82 10');
  const [err, setErr] = useState('');
  const p = useStepper<SortStep>(trace('merge', [38, 27, 43, 3, 9, 82, 10]), false);
  const step = p.step;

  const start = (a: Algo, arr: number[]) => {
    if (arr.length < 2 || arr.length > 12) return setErr('Use 2–12 numbers so everything fits.');
    if (a === 'counting' && (arr.some((x) => x < 0 || x > 12) || arr.length < 2)) return setErr('Counting sort here needs small keys 0–12 (that is the whole point: k must be small).');
    if (arr.some((x) => x < 0 || x > 999)) return setErr('Use whole numbers 0–999.');
    setErr('');
    setText(arr.join(' '));
    p.play(trace(a, arr));
  };
  const pickAlgo = (a: Algo) => {
    setAlgo(a);
    start(a, PRESETS[a][a === 'counting' ? 0 : 1].arr());
  };

  return (
    <div className="page wide">
      <header className="page-head">
        <h1>Sorting: Merge, Quick &amp; Counting</h1>
        <p className="muted">Watch each algorithm run with its runtime stack: every recursive call is a frame that is pushed, waits, and is popped. The recursion tree grows as calls are made.</p>
      </header>

      <div className="card explain">
        <h3>The big idea</h3>
        <ul>
          <li>
            <b>Merge sort</b>: split in the middle (easy), sort each half recursively, then <b>merge</b> the two sorted halves (the real work happens <i>after</i> the calls return). Always log N levels → O(N log N); needs an O(N) temp array; stable.
          </li>
          <li>
            <b>Quicksort</b>: <b>partition</b> around a pivot first (the real work happens <i>before</i> the calls), which puts the pivot in its final spot, then sort each side. Good pivots → O(N log N); bad pivots (sorted input with pivot = last) → N levels, O(N²) time and O(N) stack. In place, not stable.
          </li>
          <li>
            <b>Counting sort</b>: no comparisons. Count each key, prefix-sum the counts into positions, place keys right to left (stable). O(N + k) for keys 0..k.
          </li>
        </ul>
      </div>

      <div className="card controls">
        <div className="tabs">
          {(Object.keys(NAMES) as Algo[]).map((a) => (
            <button key={a} className={algo === a ? 'tab on' : 'tab'} onClick={() => pickAlgo(a)}>
              {NAMES[a]}
            </button>
          ))}
        </div>
        <div className="row">
          <label htmlFor="sarr">Array:</label>
          <input id="sarr" className="keys wide" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && start(algo, parseNums(text))} />
          <button className="primary" onClick={() => start(algo, parseNums(text))}>
            ▶ Run {NAMES[algo].toLowerCase()}
          </button>
        </div>
        <div className="row">
          <span>Examples:</span>
          {PRESETS[algo].map((x) => (
            <button key={x.name} className="chip" onClick={() => start(algo, x.arr())}>
              {x.name}
            </button>
          ))}
        </div>
        {err && <p className="nudge">{err}</p>}
      </div>

      <div className="trav-grid ll-grid">
        <div className="card">
          {step && (
            <>
              {algo === 'counting' ? (
                <CountView step={step} />
              ) : (
                <>
                  <ArrayRow step={step} algo={algo} />
                  <h4 className="small muted" style={{ marginTop: 10 }}>
                    Recursion tree so far — each box is one call (blue = still on the stack, ringed = running now, grey = returned)
                  </h4>
                  <div className="rtree-wrap">
                    <RecTree steps={p.steps} i={p.i} />
                  </div>
                </>
              )}
              <div className="msg">{step.msg}</div>
              <PlayerBar p={p} />
            </>
          )}
        </div>
        <div className="side">
          {algo !== 'counting' && step && <StackPanel frames={step.stack} />}
          <div className="card">
            <h4>Pseudo-code</h4>
            <CodePanel lines={CODE[algo]} on={step?.line} />
          </div>
          <div className="card">
            <h4>Compare</h4>
            <table className="rt">
              <thead>
                <tr>
                  <th />
                  <th>avg</th>
                  <th>worst</th>
                  <th>extra</th>
                  <th>stable</th>
                </tr>
              </thead>
              <tbody>
                <tr className={algo === 'merge' ? 'on' : ''}>
                  <td>merge</td>
                  <td>N log N</td>
                  <td>N log N</td>
                  <td>O(N)</td>
                  <td>yes</td>
                </tr>
                <tr className={algo === 'quick' ? 'on' : ''}>
                  <td>quick</td>
                  <td>N log N</td>
                  <td className="slow">N²</td>
                  <td>O(log N) stack</td>
                  <td>no</td>
                </tr>
                <tr>
                  <td>heap</td>
                  <td>N log N</td>
                  <td>N log N</td>
                  <td>O(1)</td>
                  <td>no</td>
                </tr>
                <tr className={algo === 'counting' ? 'on' : ''}>
                  <td>counting</td>
                  <td>N + k</td>
                  <td>N + k</td>
                  <td>O(N + k)</td>
                  <td>yes</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div className="card">
            <h4>Exam facts</h4>
            <ul className="rules small">
              {algo === 'merge' && (
                <>
                  <li>Stack depth ⌈log₂ N⌉ + 1: the stack is always one root-to-node path of the recursion tree.</li>
                  <li>Merges happen in postorder: left subtree, right subtree, then this call.</li>
                </>
              )}
              {algo === 'quick' && (
                <>
                  <li>After partition the pivot never moves again.</li>
                  <li>Sorted input + last-element pivot → a chain of N frames (try the preset). Fix: median-of-three / random pivot; recurse on the smaller side first.</li>
                </>
              )}
              {algo === 'counting' && (
                <>
                  <li>After prefix sums, C[v] = number of keys ≤ v.</li>
                  <li>Not a comparison sort, so the Ω(N log N) bound doesn’t apply. Bad when k ≫ N.</li>
                </>
              )}
              <li>Comparison sorts: Ω(N log N) worst case.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
