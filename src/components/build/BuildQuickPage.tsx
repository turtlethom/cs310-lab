import { useState } from 'react';
import { pivotOf, pivotSpot, qApply, qCheck, qExpected, qframe, quickFollowups, startQuick, type QMove, type QState } from '../../lib/build/sort';
import type { Mcq } from '../../lib/build/quiz';
import { distinct, randInt } from '../../lib/util';
import { CodePanel, StackPanel, parseNums } from '../Player';
import { Chips, DoneBox, Followups, Instruction, ScoreLine, StepLog, useCoach } from './Coach';

const CODE = [
  'quickSort(A, lo, hi):',
  '  if lo >= hi: return          // base case',
  '  p = partition(A, lo, hi)',
  '  quickSort(A, lo, p - 1)',
  '  quickSort(A, p + 1, hi)',
  '',
  'partition(A, lo, hi):',
  '  pivot = A[hi]; i = lo - 1',
  '  for j = lo to hi - 1:',
  '    if A[j] <= pivot:',
  '      i++; swap(A[i], A[j])',
  '  swap(A[i + 1], A[hi])',
  '  return i + 1',
];

type Shape = 'random' | 'dups' | 'sorted' | 'reverse';
const SHAPES: { id: Shape; label: string }[] = [
  { id: 'random', label: 'random' },
  { id: 'dups', label: 'with duplicates' },
  { id: 'sorted', label: 'already sorted (worst case!)' },
  { id: 'reverse', label: 'reverse sorted' },
];

function makeArr(shape: Shape, n: number) {
  if (shape === 'dups') return Array.from({ length: n }, () => randInt(1, 6));
  const a = distinct(n, 1, 60);
  if (shape === 'sorted') return a.sort((x, y) => x - y);
  if (shape === 'reverse') return a.sort((x, y) => y - x);
  return a;
}

function QuickRow({ s, onCell, wrong, clickable }: { s: QState; onCell: (k: number) => void; wrong: number | null; clickable: boolean }) {
  const active = s.phase !== 'done';
  const { lo, hi, i, j } = s;
  const done = new Set(s.done);
  return (
    <div className="sarr qrow">
      {s.arr.map((v, k) => {
        const inRange = active && k >= lo && k <= hi;
        const region = !inRange ? '' : k === hi && s.phase !== 'place' ? 'pivot' : k <= i ? 'le' : k < j ? 'gt' : k === j && s.phase === 'scan' ? 'cur' : k < hi ? 'unseen' : 'pivot';
        const cls = ['scell', active && !inRange && !done.has(k) && 'out', done.has(k) && 'done', region, wrong === k && 'wrongcell', clickable && inRange && 'clickable'].filter(Boolean).join(' ');
        const marks: string[] = [];
        if (inRange && k === i) marks.push('i');
        if (inRange && s.phase === 'scan' && k === j) marks.push('j');
        if (inRange && k === hi && s.phase !== 'done') marks.push('pivot');
        return (
          <div key={k} className="arr-col" style={{ width: 46 }}>
            <div className="arr-idx">{k}</div>
            <div className={cls} onClick={clickable && inRange ? () => onCell(k) : undefined}>
              {v}
            </div>
            <div className="arr-mark">{marks.join(' ')}</div>
          </div>
        );
      })}
    </div>
  );
}

export function BuildQuickPage() {
  const c = useCoach();
  const [shape, setShape] = useState<Shape>('random');
  const [size, setSize] = useState(7);
  const [once, setOnce] = useState(true);
  const [predict, setPredict] = useState(true);
  const [custom, setCustom] = useState('');
  const [input, setInput] = useState<number[]>(() => makeArr('random', 7));
  const [s, setS] = useState<QState>(() => startQuick(input, { predict: true, once: true }));
  const [wrong, setWrong] = useState<number | null>(null);
  const [qs, setQs] = useState<Mcq[]>([]);
  const [err, setErr] = useState('');

  const begin = (a: number[], o = once, p = predict) => {
    c.reset();
    setInput(a);
    setS(startQuick(a, { predict: p, once: o }));
    setWrong(null);
    setQs([]);
    setErr('');
  };
  const fresh = (sh = shape, n = size, o = once, p = predict) => begin(makeArr(sh, n), o, p);
  const useCustom = () => {
    const a = parseNums(custom);
    if (a.length < 3 || a.length > 12) return setErr('Type 3 to 12 whole numbers, e.g. 2 8 7 1 3 5 6 4.');
    begin(a);
  };

  const commit = (next: QState) => {
    setS(next);
    setWrong(null);
    if (next.phase === 'done') setQs(quickFollowups(next, input.length));
  };
  const move = (m: QMove) => {
    if (s.phase === 'done') return;
    const msg = qCheck(s, m);
    if (msg) {
      c.miss(msg);
      setWrong(m.t === 'predict' || m.t === 'place' ? m.k : null);
      return;
    }
    c.good();
    commit(qApply(s, m));
  };

  const p = s.phase === 'done' ? 0 : pivotOf(s);
  const hintText = () => {
    if (s.phase === 'predict') {
      const le = s.arr.slice(s.lo, s.hi).filter((x) => x <= p);
      return `Values in A[${s.lo}..${s.hi - 1}] that are ≤ ${p}: ${le.length ? le.join(', ') : 'none'} → ${le.length} of them, so the pivot lands at ${s.lo} + ${le.length} = index ${pivotSpot(s)}.`;
    }
    if (s.phase === 'scan') {
      const v = s.arr[s.j];
      return v <= p ? `${v} ≤ ${p}: it joins the left part. i goes from ${s.i} to ${s.i + 1}, then swap A[${s.i + 1}] and A[${s.j}].` : `${v} > ${p}: leave it. Only j moves on.`;
    }
    return `i = ${s.i}, so the pivot goes to A[i + 1] = A[${s.i + 1}] (swap it with ${s.arr[s.i + 1]}).`;
  };
  const showMe = () => {
    c.showHint(`Last step: ${hintText()}`);
    commit(qApply(s, qExpected(s)));
  };

  const line = s.phase === 'predict' ? 7 : s.phase === 'scan' ? 9 : s.phase === 'place' ? 11 : undefined;
  const instr = (() => {
    if (s.phase === 'predict') return `partition(${s.lo}, ${s.hi}), pivot = A[${s.hi}] = ${p}. Before you start: predict where ${p} will end up. Click that cell.`;
    if (s.phase === 'scan') return `j = ${s.j}: compare A[${s.j}] = ${s.arr[s.j]} with the pivot ${p}. What happens?`;
    if (s.phase === 'place') return `j reached the pivot. Where does the pivot ${p} go? Click that cell.`;
    return '';
  })();
  const stack = s.frames.map(qframe);

  return (
    <div className="page wide">
      <header className="page-head">
        <h1>Build It: Quicksort</h1>
        <p className="muted">
          You are the partition loop. Pivot = the last element (Lomuto, as in CLRS). The array is split into four zones; watch them grow as you decide each element’s fate.
        </p>
      </header>

      <div className="card controls">
        <div className="row">
          <Chips
            value={once ? 'once' : 'full'}
            options={[
              { id: 'once', label: 'First partition only' },
              { id: 'full', label: 'Whole quicksort' },
            ]}
            onChange={(v) => {
              setOnce(v === 'once');
              begin(input, v === 'once');
            }}
          />
          <label className="row inline small">
            <input
              type="checkbox"
              checked={predict}
              onChange={(e) => {
                setPredict(e.target.checked);
                begin(input, once, e.target.checked);
              }}
            />
            predict where each pivot lands first
          </label>
        </div>
        <div className="row">
          <Chips
            value={shape}
            options={SHAPES}
            onChange={(v) => {
              setShape(v);
              fresh(v);
            }}
          />
          <Chips
            value={String(size) as '5' | '7' | '9'}
            options={[
              { id: '5', label: 'N=5' },
              { id: '7', label: 'N=7' },
              { id: '9', label: 'N=9' },
            ]}
            onChange={(v) => {
              setSize(Number(v));
              fresh(shape, Number(v));
            }}
          />
          <button className="primary" onClick={() => fresh()}>
            🎲 New array
          </button>
        </div>
        <div className="row">
          <label htmlFor="qc" className="muted small">
            or your own:
          </label>
          <input id="qc" className="keys" placeholder="2 8 7 1 3 5 6 4" value={custom} onChange={(e) => setCustom(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && useCustom()} />
          <button onClick={useCustom}>Use it</button>
        </div>
        {err && <p className="nudge">{err}</p>}
      </div>

      <div className="trav-grid ll-grid">
        <div className="card">
          <p className="build-q">
            {once ? `What does A = [${input.join(', ')}] look like after the first call to partition(0, ${input.length - 1})? Build it step by step.` : `Quicksort A = [${input.join(', ')}] all the way, one partition at a time.`}
          </p>
          {s.phase !== 'done' ? (
            <Instruction
              c={c}
              onHint={() => c.showHint(hintText())}
              onShow={showMe}
              actions={
                s.phase === 'scan' ? (
                  <>
                    <button className="zone-btn le" onClick={() => move({ t: 'le' })}>
                      ≤ pivot: i++, swap it into the left zone
                    </button>
                    <button className="zone-btn gt" onClick={() => move({ t: 'gt' })}>
                      &gt; pivot: leave it, j moves on
                    </button>
                  </>
                ) : null
              }
            >
              {instr}
            </Instruction>
          ) : (
            <DoneBox>
              {once ? `After the first partition: [${s.arr.join(', ')}]. The pivot ${s.arr[s.done[0]]} is final at index ${s.done[0]}.` : `Sorted: [${s.arr.join(', ')}]. ${s.parts} partitions, max stack depth ${s.maxDepth}.`} <ScoreLine c={c} />
            </DoneBox>
          )}

          <QuickRow s={s} onCell={(k) => move({ t: s.phase === 'predict' ? 'predict' : 'place', k } as QMove)} wrong={wrong} clickable={s.phase === 'predict' || s.phase === 'place'} />

          <p className="muted small legend-list center">
            <span className="sw zle" /> ≤ pivot (lo..i) <span className="sw zgt" /> &gt; pivot (i+1..j−1) <span className="sw zcur" /> A[j], deciding now <span className="sw zun" /> not looked at yet <span className="sw zpiv" /> pivot <span className="sw ghost" /> final
          </p>
          {s.phase !== 'done' && s.i < s.lo && <p className="muted small center">i = {s.i}: the ≤ zone is still empty (i sits just before lo).</p>}

          {s.phase === 'done' && (
            <>
              <Followups qs={qs} />
              <div className="row">
                <button className="primary" onClick={() => fresh()}>
                  Next problem →
                </button>
                {once && (
                  <button
                    onClick={() => {
                      setOnce(false);
                      begin(input, false);
                    }}
                  >
                    Now sort this array all the way →
                  </button>
                )}
              </div>
            </>
          )}
        </div>

        <div className="side">
          <StackPanel frames={stack} />
          <div className="card">
            <h4>Lomuto partition</h4>
            <CodePanel lines={CODE} on={line} />
          </div>
          <StepLog lines={s.log} />
          <div className="card">
            <h4>The one idea</h4>
            <ul className="rules small">
              <li>Partition puts the pivot where it belongs: right after every value ≤ it. That spot is final.</li>
              <li>
                Invariant: A[lo..i] ≤ pivot, A[i+1..j−1] &gt; pivot. A small value found at j swaps with the <i>first big one</i> (A[i+1]).
              </li>
              <li>The work happens <b>before</b> the recursive calls (merge sort is the opposite).</li>
              <li>Good pivots split in half: O(N log N), stack ≈ log N. Sorted input + last-element pivot: O(N²), stack ≈ N.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
