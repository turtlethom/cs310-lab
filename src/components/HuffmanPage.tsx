import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import {
  buildSteps,
  codesOf,
  count,
  decodeSteps,
  encodeSteps,
  fixedBits,
  label,
  leavesOf,
  merge,
  parseInput,
  show,
  totalBits,
  type Freq,
  type HN,
  type HStep,
} from '../lib/huffAnim';
import { choices, pick, randInt, shuffle } from '../lib/util';

const PRESETS = ['L:20 M:10 N:7 O:12 P:6 Q:35 R:2 S:8', 'abracadabra', 'mississippi river', 'a:5 b:9 c:12 d:13 e:16 f:45', 'A:1 B:1 C:2 D:3 E:5'];
const PRESET_NAMES: Record<string, string> = { 'L:20 M:10 N:7 O:12 P:6 Q:35 R:2 S:8': 'Exam 3 Q27 (percentages)' };

const SPEEDS = [
  { name: 'slow', ms: 2800 },
  { name: 'normal', ms: 1700 },
  { name: 'fast', ms: 800 },
];

// ---------- forest drawing ----------
const SLOT = 62;
const ROW = 70;
const TOP = 30;
const X0 = 40;

type P = { x: number; y: number };

function layout(forest: HN[]) {
  const pos = new Map<string, P>();
  const edges: { from: string; to: string; bit: 0 | 1 }[] = [];
  const nodes: HN[] = [];
  let slot = 0;
  let depth = 0;
  for (const t of forest) {
    const go = (n: HN, d: number): number => {
      let x: number;
      if (!n.left) x = X0 + slot++ * SLOT;
      else {
        const lx = go(n.left, d + 1);
        const rx = go(n.right!, d + 1);
        x = (lx + rx) / 2;
        edges.push({ from: n.id, to: n.left.id, bit: 0 }, { from: n.id, to: n.right!.id, bit: 1 });
      }
      depth = Math.max(depth, d);
      pos.set(n.id, { x, y: TOP + d * ROW });
      nodes.push(n);
      return x;
    };
    go(t, 0);
    slot += 0.5;
  }
  return { pos, edges, nodes, w: Math.max(360, X0 * 2 + slot * SLOT), h: TOP + depth * ROW + 50 };
}

type ViewProps = { forest: HN[]; step?: HStep; selected?: string[]; wrong?: string | null; onNode?: (n: HN) => void; bits?: boolean };

export function ForestView({ forest, step, selected = [], wrong, onNode, bits }: ViewProps) {
  const { pos, edges, nodes, w, h } = useMemo(() => layout(forest), [forest]);
  const mark = new Set(step?.mark ?? []);
  const path = new Set(step?.path ?? []);
  const sel = new Set(selected);
  const showBits = bits ?? step?.bits;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width={w} className="huff-svg" style={{ maxWidth: '100%' }}>
      {edges.map((e) => {
        const a = pos.get(e.from)!;
        const b = pos.get(e.to)!;
        const on = path.has(e.from) && path.has(e.to);
        return (
          <g key={e.to}>
            <path className={on ? 'hedge on' : 'hedge'} style={{ d: `path("M ${a.x} ${a.y} L ${b.x} ${b.y}")` } as CSSProperties} />
            {showBits && (
              <text x={(a.x + b.x) / 2 + (e.bit ? 9 : -9)} y={(a.y + b.y) / 2 + 2} textAnchor="middle" className={on ? 'hbit on' : 'hbit'}>
                {e.bit}
              </text>
            )}
          </g>
        );
      })}
      {nodes.map((n) => {
        const p = pos.get(n.id)!;
        const leaf = n.sym !== undefined;
        const lab = label(n);
        const wd = leaf ? Math.max(40, lab.length * 9 + 14) : 0;
        const cls = ['hnode', leaf ? 'leaf' : 'inner', mark.has(n.id) && 'mark', path.has(n.id) && 'path', sel.has(n.id) && 'sel', wrong === n.id && 'wrong', onNode && 'clickable'].filter(Boolean).join(' ');
        return (
          <g key={n.id} className={cls} style={{ transform: `translate(${p.x}px, ${p.y}px)` }} onClick={onNode ? () => onNode(n) : undefined}>
            <g className="pop">
              {leaf ? <rect x={-wd / 2} y={-15} width={wd} height={30} rx={8} /> : <circle r={17} />}
              <text y={5} textAnchor="middle">
                {lab}
              </text>
            </g>
          </g>
        );
      })}
    </svg>
  );
}

function Stream({ s }: { s: NonNullable<HStep['stream']> }) {
  return (
    <div className="stream">
      <div>
        <span className="muted small">bits: </span>
        <span className="mono">
          <span className="used">{s.bits.slice(0, s.used)}</span>
          <span className="rest">{s.bits.slice(s.used)}</span>
        </span>
      </div>
      <div>
        <span className="muted small">symbols: </span>
        <span className="mono out">{[...s.out].map(show).join('') || '…'}</span>
      </div>
    </div>
  );
}

// ---------- your turn ----------
type Stage = 'build' | 'decode' | 'total' | 'done';

function randomFreq(): Freq {
  const syms = shuffle('abcdefgh'.split('')).slice(0, randInt(4, 6)).sort();
  const freq: Record<string, number> = {};
  for (const s of syms) freq[s] = randInt(1, 20);
  return { syms: [...syms].sort((a, b) => freq[a] - freq[b] || a.localeCompare(b)), freq };
}

function rootOf(forest: HN[], id: string): HN | null {
  const has = (n: HN | undefined): boolean => !!n && (n.id === id || has(n.left) || has(n.right));
  return forest.find((t) => has(t)) ?? null;
}

export function HuffmanPage() {
  const [text, setText] = useState(PRESETS[0]);
  const [freq, setFreq] = useState<Freq>(() => parseInput(PRESETS[0])!);
  const built = useMemo(() => buildSteps(freq), [freq]);
  const [steps, setSteps] = useState<HStep[]>(built.steps);
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [word, setWord] = useState('QLR');
  const [bitsIn, setBitsIn] = useState('');
  const [err, setErr] = useState('');
  const [tab, setTab] = useState<'watch' | 'try'>('watch');

  // your-turn state
  const [tf, setTf] = useState<Freq>(randomFreq);
  const [forest, setForest] = useState<HN[]>([]);
  const [seq, setSeq] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [stage, setStage] = useState<Stage>('build');
  const [msg, setMsg] = useState<{ bits: string; used: number; out: string; word: string } | null>(null);
  const [totalOpts, setTotalOpts] = useState<{ options: string[]; answer: number[] }>({ options: [], answer: [] });
  const [nudge, setNudge] = useState('');
  const [wrong, setWrong] = useState<string | null>(null);
  const [score, setScore] = useState({ right: 0, total: 0 });
  const [clean, setClean] = useState(true);

  const step = steps[i];
  const done = i >= steps.length - 1;
  const codesShown = step?.bits ?? false;

  useEffect(() => {
    if (!playing) return;
    if (i >= steps.length - 1) {
      setPlaying(false);
      return;
    }
    const id = setTimeout(() => setI((v) => v + 1), SPEEDS[speed].ms);
    return () => clearTimeout(id);
  }, [playing, i, steps.length, speed]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === 'INPUT' || tab !== 'watch') return;
      if (e.key === 'ArrowRight') setI((v) => Math.min(v + 1, steps.length - 1));
      else if (e.key === 'ArrowLeft') setI((v) => Math.max(v - 1, 0));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [steps.length, tab]);

  const play = (s: HStep[]) => {
    setSteps(s);
    setI(0);
    setPlaying(true);
  };

  const build = (t = text) => {
    const f = parseInput(t);
    if (!f) {
      setErr('Type a message (e.g. abracadabra) or a table like a:5 b:9 c:12.');
      return;
    }
    if (f.syms.length > 12) {
      setErr('Use at most 12 different symbols so the tree fits on screen.');
      return;
    }
    setErr('');
    setFreq(f);
    play(buildSteps(f).steps);
    setWord(Object.keys(f.freq).slice(0, 3).join(''));
  };

  const encode = () => {
    const bad = [...word].filter((c) => built.codes[c] === undefined);
    if (bad.length) {
      setErr(`'${bad[0]}' isn't in this tree. Use only: ${freq.syms.map(show).join(' ')}`);
      return;
    }
    setErr('');
    play(encodeSteps(built.root, built.codes, word));
    setBitsIn(word ? [...word].map((c) => built.codes[c]).join('') : '');
  };
  const decode = () => {
    if (!/^[01]+$/.test(bitsIn)) {
      setErr('Bits must be only 0s and 1s.');
      return;
    }
    setErr('');
    play(decodeSteps(built.root, bitsIn));
  };

  // ---- your turn ----
  const newChallenge = () => {
    const f = randomFreq();
    setTf(f);
    const leaves = leavesOf(f);
    setForest(leaves);
    setSeq(leaves.length);
    setSelected(null);
    setStage('build');
    setMsg(null);
    setNudge('');
    setWrong(null);
    setClean(true);
  };
  useEffect(() => {
    if (tab === 'try') newChallenge();
    else play(built.steps);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  const miss = (m: string, id: string | null = null) => {
    setNudge(m);
    setWrong(id);
    setClean(false);
  };

  const clickTry = (n: HN) => {
    if (stage === 'build') {
      const t = rootOf(forest, n.id)!;
      const sorted = [...forest].sort((a, b) => a.w - b.w);
      if (selected === t.id) {
        setSelected(null);
        return;
      }
      if (!selected) {
        if (t.w > sorted[1].w) {
          miss(`${label(t)} isn't one of the two smallest weights in the queue. Look for the two smallest root weights.`, t.id);
          return;
        }
        setSelected(t.id);
        setNudge('');
        setWrong(null);
        return;
      }
      const first = forest.find((x) => x.id === selected)!;
      const pair = [first.w, t.w].sort((a, b) => a - b);
      if (pair[0] !== sorted[0].w || pair[1] !== sorted[1].w) {
        miss(`${label(first)} and ${label(t)} aren't the two smallest. The two smallest weights right now are ${sorted[0].w} and ${sorted[1].w}.`, t.id);
        return;
      }
      const [a, b] = first.w <= t.w ? [first, t] : [t, first];
      const m = merge(a, b, seq);
      setSeq(seq + 1);
      const next = [m, ...forest.filter((x) => x.id !== a.id && x.id !== b.id)].sort((x, y) => x.w - y.w || x.seq - y.seq);
      setForest(next);
      setSelected(null);
      setNudge('');
      setWrong(null);
      if (next.length === 1) {
        const codes = codesOf(next[0]);
        const w = Array.from({ length: randInt(3, 4) }, () => pick(tf.syms)).join('');
        setMsg({ bits: [...w].map((c) => codes[c]).join(''), used: 0, out: '', word: w });
        setStage('decode');
      }
      return;
    }
    if (stage === 'decode' && msg) {
      if (n.sym === undefined) {
        miss('Click the LEAF where the walk ends: symbols live only at leaves.', n.id);
        return;
      }
      const want = msg.word[msg.out.length];
      const codes = codesOf(forest[0]);
      if (n.sym === want) {
        const nm = { ...msg, used: msg.used + codes[want].length, out: msg.out + want };
        setMsg(nm);
        setNudge('');
        setWrong(null);
        if (nm.out.length === nm.word.length) {
          const t = totalBits(tf, codes);
          const fx = fixedBits(tf);
          setTotalOpts(choices([String(t)], [String(fx), String(t + randInt(2, 6)), String(Math.max(1, t - randInt(2, 6))), String(count(tf))], 4));
          setStage('total');
        }
      } else miss(`Start at the root and follow the next unread bits (${msg.bits.slice(msg.used, msg.used + 4)}…): 0 = left, 1 = right, until you reach a leaf.`, n.id);
    }
  };

  const answerTotal = (o: string) => {
    if (stage !== 'total') return;
    const right = totalOpts.options[totalOpts.answer[0]];
    if (o === right) {
      setScore((s) => ({ right: s.right + (clean ? 1 : 0), total: s.total + 1 }));
      setStage('done');
      setNudge('');
    } else miss('Total bits = Σ frequency × code length (the depth of each leaf), using the frequency table, not the short message you just decoded.');
  };

  const tCodes = stage !== 'build' && forest.length === 1 ? codesOf(forest[0]) : null;
  const tTotal = tCodes ? totalBits(tf, tCodes) : 0;

  const table = (f: Freq, codes: Record<string, string> | null, row?: string) => (
    <table className="rt htable">
      <thead>
        <tr>
          <th>sym</th>
          <th>freq</th>
          <th>code</th>
          <th>bits</th>
        </tr>
      </thead>
      <tbody>
        {[...f.syms]
          .sort((a, b) => f.freq[b] - f.freq[a])
          .map((s) => (
            <tr key={s} className={row === s ? 'on' : ''}>
              <td className="mono">{show(s)}</td>
              <td>{f.freq[s]}</td>
              <td className="mono">{codes ? codes[s] : '?'}</td>
              <td>{codes ? f.freq[s] * codes[s].length : ''}</td>
            </tr>
          ))}
      </tbody>
    </table>
  );

  return (
    <div className="page wide">
      <header className="page-head">
        <h1>Huffman Trees</h1>
        <p className="muted">Watch the greedy algorithm build the tree one merge at a time, read the codes off it, then encode and decode. Then build one yourself.</p>
      </header>

      <div className="card explain">
        <h3>The big idea</h3>
        <p>
          Huffman coding <b>compresses</b> by giving frequent symbols <b>short</b> codes and rare symbols <b>long</b> ones. The algorithm is greedy: put every symbol in a priority queue by frequency, then repeat <b>"take the two smallest, join them under a new node whose weight is their sum, put it back"</b> until one tree is left. Rare symbols get merged early, so they end up <b>deep</b> (long codes); frequent ones stay near the <b>top</b>.
        </p>
        <p>
          A symbol's code is its path from the root: <b>left = 0, right = 1</b>. Symbols live only at <b>leaves</b>, so no code is the start of another (<b>prefix-free</b>). That's why a bit string decodes with no separators. Convention here: the smaller of the two merged trees goes on the left.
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
          <>
            <div className="row">
              <label htmlFor="htext">Message or frequency table:</label>
              <input id="htext" className="keys wide" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && build()} />
              <button className="primary" onClick={() => build()}>
                ▶ Build the tree
              </button>
            </div>
            <div className="row">
              <span>Examples:</span>
              {PRESETS.map((p) => (
                <button key={p} className="chip" onClick={() => (setText(p), build(p))}>
                  {PRESET_NAMES[p] ?? p}
                </button>
              ))}
            </div>
            <div className="row">
              <label htmlFor="hword">Encode:</label>
              <input id="hword" className="keybox" value={word} onChange={(e) => setWord(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && encode()} />
              <button onClick={encode}>▶ Encode</button>
              <label htmlFor="hbits">Decode:</label>
              <input id="hbits" className="keybox wide" value={bitsIn} placeholder="e.g. 0101" onChange={(e) => setBitsIn(e.target.value.replace(/[^01]/g, ''))} onKeyDown={(e) => e.key === 'Enter' && decode()} />
              <button onClick={decode}>▶ Decode</button>
            </div>
            {err && <p className="nudge">{err}</p>}
          </>
        )}
      </div>

      <div className="trav-grid">
        <div className="card">
          {tab === 'watch' && step && (
            <>
              <ForestView forest={step.forest} step={step} />
              {step.stream && <Stream s={step.stream} />}
              <div className="msg">{step.msg}</div>
              <div className="row player">
                <button onClick={() => setI((v) => Math.max(v - 1, 0))} disabled={i === 0}>
                  ◀ Back
                </button>
                <button className="primary" onClick={() => (done ? (setI(0), setPlaying(true)) : setPlaying((p) => !p))}>
                  {playing ? '⏸ Pause' : done ? '↺ Replay' : '▶ Play'}
                </button>
                <button onClick={() => setI((v) => Math.min(v + 1, steps.length - 1))} disabled={done}>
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
            </>
          )}

          {tab === 'try' && (
            <>
              <div className="challenge">
                <p className="muted small">score: {score.right} / {score.total} trees without a nudge</p>
                {stage === 'build' && (
                  <>
                    <b className="big">Build the Huffman tree: click the two trees to merge next</b>
                    <p>
                      Frequencies: {tf.syms.map((s) => `${s}:${tf.freq[s]}`).join(', ')}. The queue is drawn smallest first. Click one tree, then another{selected ? ` (selected: ${label(forest.find((x) => x.id === selected)!)})` : ''}.
                    </p>
                  </>
                )}
                {stage === 'decode' && msg && (
                  <>
                    <b className="big">Now decode with your tree: click the leaf for the next symbol</b>
                    <Stream s={msg} />
                  </>
                )}
                {stage === 'total' && (
                  <>
                    <b className="big">Decoded "{msg?.word}" ✓. How many bits would the whole message take?</b>
                    <p>(Every symbol, with the frequencies from the table.)</p>
                    <div className="row">
                      {totalOpts.options.map((o) => (
                        <button key={o} onClick={() => answerTotal(o)}>
                          {o}
                        </button>
                      ))}
                    </div>
                  </>
                )}
                {stage === 'done' && (
                  <div className="row">
                    <span className="good">
                      ✓ {tTotal} bits = {tf.syms.map((s) => `${tf.freq[s]}·${tCodes![s].length}`).join(' + ')}. Fixed-length would take {fixedBits(tf)}.
                    </span>
                    <button className="primary" onClick={newChallenge}>
                      Another tree →
                    </button>
                  </div>
                )}
                {nudge && <p className="nudge">✗ {nudge}</p>}
              </div>
              <ForestView forest={forest} selected={selected ? [selected] : []} wrong={wrong} onNode={stage === 'build' || stage === 'decode' ? clickTry : undefined} bits={stage !== 'build'} />
            </>
          )}
        </div>

        <div className="side">
          <div className="card">
            <h4>Code table</h4>
            {tab === 'watch' ? table(freq, codesShown ? built.codes : null, step?.row) : table(tf, stage === 'total' || stage === 'done' ? tCodes : null)}
            {tab === 'watch' && codesShown && (
              <p className="small">
                Huffman: <b>{totalBits(freq, built.codes)}</b> bits · fixed-length: <b>{fixedBits(freq)}</b> bits
              </p>
            )}
          </div>
          {tab === 'watch' && step && step.forest.length > 1 && (
            <div className="card">
              <h4>Priority queue (smallest first)</h4>
              <div className="qline">
                {step.forest.map((t) => (
                  <span key={t.id} className={`outbox on${step.mark?.includes(t.id) ? ' hlbox' : ''}`}>
                    {label(t)}
                  </span>
                ))}
              </div>
            </div>
          )}
          <div className="card">
            <h4>Exam facts</h4>
            <ul className="rules small">
              <li>n symbols → n − 1 merges → n − 1 internal nodes.</li>
              <li>Every internal node has 2 children (a full tree).</li>
              <li>Code length = depth of the leaf.</li>
              <li>Total bits = Σ freq × depth = sum of internal weights.</li>
              <li>Ties can give different trees, but the same total bits.</li>
              <li>The decoder needs the tree (or the frequencies).</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
