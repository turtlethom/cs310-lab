import { useState } from 'react';
import { codesOf, count, label, parseInput, show, totalBits, type HN } from '../../lib/huffAnim';
import { checkFirst, checkPair, combine, expectedPair, finished, freqFor, heightOf, huffFollowups, isPercent, rootOf, startHuff, type HuffState } from '../../lib/build/huff';
import type { Mcq } from '../../lib/build/quiz';
import { ForestView } from '../HuffmanPage';
import { Chips, DoneBox, Followups, Instruction, ScoreLine, StepLog, useCoach } from './Coach';

type Source = 'q27' | 'table' | 'word';
const SOURCES: { id: Source; label: string }[] = [
  { id: 'q27', label: 'Exam 3 Q27 table' },
  { id: 'table', label: 'Random table' },
  { id: 'word', label: 'A word / phrase' },
];

export function BuildHuffPage() {
  const c = useCoach();
  const [src, setSrc] = useState<Source>('q27');
  const [custom, setCustom] = useState('');
  const [err, setErr] = useState('');
  const [s, setS] = useState<HuffState>(() => startHuff(freqFor('q27')));
  const [sel, setSel] = useState<HN | null>(null);
  const [wrong, setWrong] = useState<string | null>(null);
  const [qs, setQs] = useState<Mcq[]>([]);
  const [isQ27, setIsQ27] = useState(true);

  const begin = (next: HuffState, q27 = false) => {
    c.reset();
    setS(next);
    setSel(null);
    setWrong(null);
    setQs([]);
    setErr('');
    setIsQ27(q27);
  };
  const fresh = (x: Source = src) => begin(startHuff(freqFor(x)), x === 'q27');
  const useCustom = () => {
    const f = parseInput(custom);
    if (!f || f.syms.length < 2) return setErr('Type a word (letters are counted) or a table like “a:5 b:9 c:12”, with at least 2 symbols.');
    if (f.syms.length > 10) return setErr('Keep it to 10 different symbols or fewer so the tree fits.');
    begin(startHuff(f));
  };

  const doMerge = (a: HN, b: HN) => {
    const next = combine(s, a, b);
    setS(next);
    setSel(null);
    setWrong(null);
    if (finished(next)) setQs(huffFollowups(next));
  };

  const click = (n: HN) => {
    if (finished(s)) return;
    const t = rootOf(s.forest, n.id);
    if (!t) return;
    if (sel && t.id === sel.id) {
      setSel(null);
      return;
    }
    if (!sel) {
      const msg = checkFirst(s, t);
      if (msg) {
        c.miss(msg);
        setWrong(t.id);
        return;
      }
      c.clear();
      setWrong(null);
      setSel(t);
      return;
    }
    const msg = checkPair(s, sel, t);
    if (msg) {
      c.miss(msg);
      setWrong(t.id);
      return;
    }
    c.good();
    doMerge(sel, t);
  };

  const hintText = () => {
    const [a, b] = expectedPair(s);
    return `The two smallest roots right now are ${label(a)} and ${label(b)} (weights ${a.w} and ${b.w}). Check the queue strip: it is sorted smallest first.`;
  };
  const showMe = () => {
    const [a, b] = expectedPair(s);
    c.showHint(`Last step: ${hintText()}`);
    doMerge(a, b);
  };

  const f = s.f;
  const n = f.syms.length;
  const done = finished(s);
  const step = n - s.forest.length + 1;
  const pct = isPercent(f);
  const root = s.forest[0];
  const codes = done ? codesOf(root) : {};
  const fixed = Math.max(1, Math.ceil(Math.log2(n)));
  const queue = [...s.forest].sort((x, y) => x.w - y.w || x.seq - y.seq);

  return (
    <div className="page wide">
      <header className="page-head">
        <h1>Build It: Huffman Trees</h1>
        <p className="muted">
          You run the algorithm: at every step, click the two trees that get combined. A subtree you already built is just one item in the queue, weighed by the number in its circle. Smaller one goes left (0).
        </p>
      </header>

      <div className="card controls">
        <Chips
          value={src}
          options={SOURCES}
          onChange={(x) => {
            setSrc(x);
            fresh(x);
          }}
        />
        <div className="row">
          <label htmlFor="hc" className="muted small">
            or your own:
          </label>
          <input id="hc" className="keys" placeholder="mississippi  or  a:5 b:9 c:12" value={custom} onChange={(e) => setCustom(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && useCustom()} />
          <button onClick={useCustom}>Use it</button>
          <button className="primary" onClick={() => fresh()}>
            🎲 New problem
          </button>
        </div>
        {err && <p className="nudge">{err}</p>}
      </div>

      <div className="trav-grid ll-grid">
        <div className="card">
          <p className="build-q">
            {isQ27
              ? 'Suppose a Huffman Tree encodes characters L, M, N, O, P, Q, R, S only, using the following frequencies. Build the whole tree. (Your first merge is exactly the answer to Exam 3 Q27.)'
              : `Build the Huffman tree for these ${pct ? 'frequencies' : 'counts'}. At every step, click the two trees that get combined.`}
          </p>
          <div className="freq-table">
            {f.syms.map((x) => (
              <div key={x} className="ft-col">
                <div className="ft-sym">{show(x)}</div>
                <div className="ft-w">
                  {f.freq[x]}
                  {pct ? '%' : ''}
                </div>
              </div>
            ))}
          </div>

          {!done ? (
            <Instruction c={c} onHint={() => c.showHint(hintText())} onShow={showMe}>
              Merge {step} of {n - 1}: {sel ? `you picked ${label(sel)}. Now click the second tree.` : 'click the first of the two trees to combine (in the queue or in the forest).'}
            </Instruction>
          ) : (
            <DoneBox>
              One tree left: that’s the Huffman tree. {n} leaves, {n - 1} merges. <ScoreLine c={c} />
            </DoneBox>
          )}

          {!done && (
            <div className="hqueue">
              <span className="muted small">priority queue (min-heap), smallest first:</span>
              {queue.map((t) => (
                <button key={t.id} className={['qchip', t.left ? 'sub' : 'leaf', sel?.id === t.id && 'on', wrong === t.id && 'wrong'].filter(Boolean).join(' ')} onClick={() => click(t)}>
                  {t.left ? `subtree ${t.w}` : label(t)}
                </button>
              ))}
            </div>
          )}

          <ForestView forest={s.forest} selected={sel ? [sel.id] : []} wrong={wrong} onNode={done ? undefined : click} bits={done} />

          {done && (
            <>
              <table className="rt code-table">
                <thead>
                  <tr>
                    <th>symbol</th>
                    <th>{pct ? 'freq' : 'count'}</th>
                    <th>code</th>
                    <th>bits</th>
                    <th>{pct ? 'freq × bits' : 'count × bits'}</th>
                  </tr>
                </thead>
                <tbody>
                  {[...f.syms]
                    .sort((a, b) => f.freq[b] - f.freq[a])
                    .map((x) => (
                      <tr key={x}>
                        <td>{show(x)}</td>
                        <td>{f.freq[x]}</td>
                        <td className="mono">{codes[x]}</td>
                        <td>{codes[x].length}</td>
                        <td>{f.freq[x] * codes[x].length}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
              <p className="small">
                Tree height {heightOf(root)}; codes from {Math.min(...f.syms.map((x) => codes[x].length))} to {Math.max(...f.syms.map((x) => codes[x].length))} bits. A fixed-length code for {n} symbols uses {fixed} bits each
                {pct
                  ? `; yours average ${(totalBits(f, codes) / 100).toFixed(2)}.`
                  : `: ${fixed * count(f)} bits for the message, vs ${totalBits(f, codes)} with Huffman.`}{' '}
                That gap is why you want a <b>tall, lopsided</b> tree (Q28): the frequent symbols sit near the top with short codes.
              </p>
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
          <StepLog lines={s.log} />
          <div className="card">
            <h4>How subtrees are made</h4>
            <ul className="rules small">
              <li>Every symbol starts as its own one-node tree in a min priority queue.</li>
              <li>
                Remove the <b>two smallest</b> roots (leaf or subtree, it doesn’t matter), join them under a new node whose weight is the <b>sum</b>, and put it back.
              </li>
              <li>A subtree competes with single letters by its total weight. A subtree of 8 waits behind a letter of 7.</li>
              <li>Ties: either choice is fine. The codes change, but the total bits don’t.</li>
              <li>n symbols → n − 1 merges → n − 1 internal nodes, each with exactly 2 children.</li>
              <li>Left edge = 0, right edge = 1. Read a code from the root down.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
