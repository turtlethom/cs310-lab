import { Fragment, useState } from 'react';
import { mApply, mCheck, mExpected, mergeFollowups, mframe, mTop, startMerge, type MMove, type MState } from '../../lib/build/sort';
import type { Mcq } from '../../lib/build/quiz';
import { distinct, randInt } from '../../lib/util';
import { CodePanel, StackPanel, parseNums } from '../Player';
import { Chips, DoneBox, Followups, Instruction, ScoreLine, StepLog, useCoach } from './Coach';

const CODE = [
  'mergeSort(A, lo, hi):',
  '  if lo >= hi: return          // base case',
  '  mid = ⌊(lo + hi) / 2⌋',
  '  mergeSort(A, lo, mid)',
  '  mergeSort(A, mid + 1, hi)',
  '  merge(A, lo, mid, hi)',
  '',
  'merge: repeatedly copy the smaller',
  '  front of L and R (tie → take L),',
  '  then copy whatever is left over',
];

const CW = 40;
const RH = 54;

/** the classic merge sort picture: one row per recursion depth, each call at its array position */
function CallTree({ s, n }: { s: MState; n: number }) {
  const rows = Math.ceil(Math.log2(n)) + 1;
  const top = mTop(s);
  const onStack = new Set(s.frames.map((f) => `${f.lo}-${f.hi}`));
  return (
    <div className="mtree-wrap">
      <div className="mtree" style={{ width: n * CW, height: rows * RH }}>
        {s.nodes.map((nd) => {
          const key = `${nd.lo}-${nd.hi}`;
          const isTop = top && top.lo === nd.lo && top.hi === nd.hi;
          const cls = ['mnode', nd.done ? 'done' : onStack.has(key) ? 'waiting' : '', isTop && 'top'].filter(Boolean).join(' ');
          return (
            <div key={key} className={cls} style={{ left: nd.lo * CW + 3, top: nd.depth * RH, width: (nd.hi - nd.lo + 1) * CW - 6 }} title={mframe(nd)}>
              {nd.vals.map((v, k) => (
                <span key={k}>{v}</span>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}

type Shape = 'random' | 'dups' | 'sorted' | 'reverse';
function makeArr(shape: Shape, n: number) {
  if (shape === 'dups') return Array.from({ length: n }, () => randInt(1, 5));
  const a = distinct(n, 1, 60);
  if (shape === 'sorted') return a.sort((x, y) => x - y);
  if (shape === 'reverse') return a.sort((x, y) => y - x);
  return a;
}

export function BuildMergePage() {
  const c = useCoach();
  const [shape, setShape] = useState<Shape>('random');
  const [size, setSize] = useState(7);
  const [input, setInput] = useState<number[]>(() => makeArr('random', 7));
  const [s, setS] = useState<MState>(() => startMerge(input));
  const [wrong, setWrong] = useState<string | null>(null);
  const [qs, setQs] = useState<Mcq[]>([]);
  const [custom, setCustom] = useState('');
  const [err, setErr] = useState('');

  const begin = (a: number[]) => {
    c.reset();
    setInput(a);
    setS(startMerge(a));
    setWrong(null);
    setQs([]);
    setErr('');
  };
  const fresh = (sh = shape, n = size) => begin(makeArr(sh, n));
  const useCustom = () => {
    const a = parseNums(custom);
    if (a.length < 3 || a.length > 10) return setErr('Type 3 to 10 whole numbers, e.g. 38 27 43 3 9 82 10.');
    begin(a);
  };

  const commit = (next: MState) => {
    setS(next);
    setWrong(null);
    if (next.phase === 'done') setQs(mergeFollowups(next, input.length));
  };
  const move = (m: MMove) => {
    if (s.phase === 'done') return;
    const msg = mCheck(s, m);
    if (msg) {
      c.miss(msg);
      setWrong(m.t === 'split' ? `g${m.g}` : m.side);
      return;
    }
    c.good();
    commit(mApply(s, m));
  };

  const t = mTop(s);
  const hintText = () => {
    if (s.phase === 'split') {
      const mid = Math.floor((t.lo + t.hi) / 2);
      return `mid = ⌊(${t.lo} + ${t.hi})/2⌋ = ${mid}: left half ${t.lo}..${mid}, right half ${mid + 1}..${t.hi}. Click the gap after index ${mid}.`;
    }
    const a = s.L[s.li];
    const b = s.R[s.ri];
    return a === b ? `Both fronts are ${a}: take the left one (stability).` : `${Math.min(a, b)} is the smaller front, so it goes next (from the ${a < b ? 'left' : 'right'} half).`;
  };
  const showMe = () => {
    c.showHint(`Last step: ${hintText()}`);
    commit(mApply(s, mExpected(s)));
  };

  const line = s.phase === 'split' ? 2 : s.phase === 'merge' ? 7 : undefined;

  return (
    <div className="page wide">
      <header className="page-head">
        <h1>Build It: Merge Sort</h1>
        <p className="muted">
          You drive the recursion: choose where each call splits (mid = ⌊(lo+hi)/2⌋, left half gets lo..mid), then do every merge by picking the smaller front. The picture fills in as calls happen.
        </p>
      </header>

      <div className="card controls">
        <div className="row">
          <Chips
            value={shape}
            options={[
              { id: 'random', label: 'random' },
              { id: 'dups', label: 'with duplicates (stability)' },
              { id: 'sorted', label: 'already sorted' },
              { id: 'reverse', label: 'reverse sorted' },
            ]}
            onChange={(v) => {
              setShape(v);
              fresh(v);
            }}
          />
          <Chips
            value={String(size) as '5' | '7' | '8'}
            options={[
              { id: '5', label: 'N=5' },
              { id: '7', label: 'N=7' },
              { id: '8', label: 'N=8' },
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
          <label htmlFor="mc" className="muted small">
            or your own:
          </label>
          <input id="mc" className="keys" placeholder="38 27 43 3 9 82 10" value={custom} onChange={(e) => setCustom(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && useCustom()} />
          <button onClick={useCustom}>Use it</button>
        </div>
        {err && <p className="nudge">{err}</p>}
      </div>

      <div className="trav-grid ll-grid">
        <div className="card">
          <p className="build-q">Merge sort A = [{input.join(', ')}]. Split every call, then merge every pair of halves yourself.</p>

          {s.phase !== 'done' ? (
            <Instruction c={c} onHint={() => c.showHint(hintText())} onShow={showMe}>
              {s.phase === 'split'
                ? `${mframe(t)} is on top of the stack. Where does it split? Click the gap between the two halves.`
                : `${mframe(t)}: both halves are sorted. Merge them: click the front value that comes next.`}
            </Instruction>
          ) : (
            <DoneBox>
              Sorted: [{s.arr.join(', ')}] with {s.merges} merges. <ScoreLine c={c} />
            </DoneBox>
          )}

          {s.phase === 'split' && (
            <div className="split-row">
              {s.arr.slice(t.lo, t.hi + 1).map((v, k) => (
                <Fragment key={k}>
                  {k > 0 && (
                    <button className={['gap', wrong === `g${t.lo + k}` && 'wrong'].filter(Boolean).join(' ')} onClick={() => move({ t: 'split', g: t.lo + k })} aria-label={`split before index ${t.lo + k}`}>
                      <span />
                    </button>
                  )}
                  <div className="arr-col">
                    <div className="arr-idx">{t.lo + k}</div>
                    <div className="arr-cell">{v}</div>
                  </div>
                </Fragment>
              ))}
            </div>
          )}

          {s.phase === 'merge' && (
            <div className="merge-area">
              {(['L', 'R'] as const).map((side) => {
                const vals = side === 'L' ? s.L : s.R;
                const at = side === 'L' ? s.li : s.ri;
                return (
                  <div key={side} className="mrow">
                    <span className="mlabel">{side === 'L' ? `left ${t.lo}..${t.mid}` : `right ${t.mid! + 1}..${t.hi}`}</span>
                    {vals.map((v, k) => (
                      <button
                        key={k}
                        className={['mcell', k < at && 'taken', k === at && 'front', k === at && wrong === side && 'wrong'].filter(Boolean).join(' ')}
                        disabled={k !== at}
                        onClick={() => move({ t: 'take', side })}
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                );
              })}
              <div className="mrow">
                <span className="mlabel">merged</span>
                {Array.from({ length: t.hi - t.lo + 1 }, (_, k) => (
                  <span key={k} className={['mcell', 'out', k < s.out.length && 'filled'].filter(Boolean).join(' ')}>
                    {s.out[k] ?? ''}
                  </span>
                ))}
              </div>
            </div>
          )}

          <h4 className="mtree-title">Calls so far (one row per depth)</h4>
          <CallTree s={s} n={input.length} />
          <p className="muted small legend-list center">
            <span className="sw mtop" /> top of the stack <span className="sw mwait" /> waiting on the stack <span className="sw ghost" /> returned (sorted)
          </p>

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

        <div className="side">
          <StackPanel frames={s.frames.map(mframe)} />
          <div className="card">
            <h4>Merge sort</h4>
            <CodePanel lines={CODE} on={line} />
          </div>
          <StepLog lines={s.log} />
          <div className="card">
            <h4>The one idea</h4>
            <ul className="rules small">
              <li>Splitting does no real work; all the sorting happens in merge, on the way back up.</li>
              <li>Always the left half first: the stack goes all the way down the left edge before any right half starts.</li>
              <li>Depth is always ⌈log₂ N⌉ + 1, so O(N log N) in every case. Merge needs an O(N) temp array.</li>
              <li>Tie → take from the left half: stable.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
