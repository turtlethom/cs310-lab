import { useEffect, useState } from 'react';
import {
  back,
  contents,
  dequeueSteps,
  emptyState,
  enqueueSteps,
  front,
  isFull,
  live,
  randomState,
  resizeSteps,
  type Conv,
  type CState,
  type CStep,
} from '../lib/circAnim';
import { pick } from '../lib/util';

const SPEEDS = [
  { name: 'slow', ms: 2600 },
  { name: 'normal', ms: 1600 },
  { name: 'fast', ms: 750 },
];

const backName = (c: Conv) => (c === 'count' ? 'next' : 'rear');

// ---------- ring picture ----------
const C = 170;
const R1 = 132;
const R0 = 80;

function wedge(i: number, cap: number) {
  const a = (k: number) => ((k * 360) / cap - 90) * (Math.PI / 180);
  const a0 = a(i - 0.5);
  const a1 = a(i + 0.5);
  const p = (r: number, t: number) => `${C + r * Math.cos(t)} ${C + r * Math.sin(t)}`;
  const big = 360 / cap > 180 ? 1 : 0;
  return `M ${p(R0, a0)} L ${p(R1, a0)} A ${R1} ${R1} 0 ${big} 1 ${p(R1, a1)} L ${p(R0, a1)} A ${R0} ${R0} 0 ${big} 0 ${p(R0, a0)} Z`;
}

const at = (i: number, cap: number, r: number) => {
  const t = ((i * 360) / cap - 90) * (Math.PI / 180);
  return { x: C + r * Math.cos(t), y: C + r * Math.sin(t) };
};

type ViewProps = {
  st: CState;
  conv: Conv;
  step?: CStep;
  hideBack?: boolean;
  hideLive?: boolean;
  onSlot?: (i: number) => void;
  wrong?: number | null;
};

function cellClass(st: CState, i: number, step: CStep | undefined, hideLive: boolean | undefined, wrong: number | null | undefined) {
  const isLive = live(st).includes(i);
  const cls = ['cslot'];
  if (st.cells[i] === null) cls.push('empty');
  else if (hideLive) cls.push('unknown');
  else cls.push(isLive ? 'live' : 'stale');
  if (step?.hl?.includes(i)) cls.push(`hl-${step.hlKind ?? 'check'}`);
  if (wrong === i) cls.push('wrong');
  return cls.join(' ');
}

function Pointer({ angle, len, label, cls }: { angle: number; len: number; label: string; cls: string }) {
  return (
    <g transform={`translate(${C} ${C})`}>
      <g className={`ptr ${cls}`} style={{ transform: `rotate(${angle}deg)` }}>
        <line x1={0} y1={-12} x2={0} y2={-len + 8} />
        <path d={`M -6 ${-len + 10} L 0 ${-len} L 6 ${-len + 10} Z`} />
        <g transform={`translate(0 ${-len / 2 - 4})`}>
          <g className="ptr-label" style={{ transform: `rotate(${-angle}deg)` }}>
            <rect x={-label.length * 4 - 6} y={-10} width={label.length * 8 + 12} height={20} rx={10} />
            <text y={4} textAnchor="middle">
              {label}
            </text>
          </g>
        </g>
      </g>
    </g>
  );
}

function Ring({ st, conv, step, hideBack, hideLive, onSlot, wrong }: ViewProps) {
  const deg = 360 / st.cap;
  return (
    <svg viewBox={`0 0 ${2 * C} ${2 * C}`} width={2 * C} className="ring" style={{ maxWidth: '100%' }}>
      {st.cells.map((v, i) => {
        const m = at(i, st.cap, (R0 + R1) / 2);
        const lab = at(i, st.cap, R1 + 16);
        return (
          <g key={i} onClick={onSlot ? () => onSlot(i) : undefined} className={onSlot ? 'clickable' : undefined}>
            <path d={wedge(i, st.cap)} className={cellClass(st, i, step, hideLive, wrong)} />
            <text x={m.x} y={m.y + 6} textAnchor="middle" className="cval">
              {v ?? ''}
            </text>
            <text x={lab.x} y={lab.y + 4} textAnchor="middle" className="cidx">
              {i}
            </text>
          </g>
        );
      })}
      <circle cx={C} cy={C} r={8} className="hub" />
      {!hideBack && <Pointer angle={(st.head + st.count) * deg} len={R0 - 30} label={backName(conv)} cls="ptr-back" />}
      <Pointer angle={st.head * deg} len={R0 - 2} label="front" cls="ptr-front" />
    </svg>
  );
}

const W = 52;

function Strip({ st, conv, step, hideBack, hideLive, onSlot, wrong, title, cells }: ViewProps & { title?: string; cells?: (number | null)[] }) {
  const cs = cells ?? st.cells;
  return (
    <div className="strip">
      {title && <div className="muted small">{title}</div>}
      <div className="strip-row" style={{ width: cs.length * W }}>
        {cs.map((v, i) => (
          <div key={i} className="strip-col" style={{ width: W }} onClick={onSlot ? () => onSlot(i) : undefined}>
            <div className="cidx">{i}</div>
            <div className={cells ? `cslot ${v === null ? 'empty' : 'live'}${step?.resize && i === step.resize.copied - 1 ? ' hl-write' : ''}` : cellClass(st, i, step, hideLive, wrong) + (onSlot ? ' clickable' : '')}>{v ?? ''}</div>
          </div>
        ))}
      </div>
      {!cells && (
        <div className="strip-marks" style={{ width: cs.length * W }}>
          <div className="mark front" style={{ transform: `translateX(${front(st) * W}px)`, width: W }}>
            ▲ front
          </div>
          {!hideBack && (
            <div className="mark back" style={{ transform: `translateX(${back(st) * W}px)`, width: W }}>
              ▲ {backName(conv)}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ---------- your turn ----------
type Challenge =
  | { kind: 'enq'; x: number; answer: number }
  | { kind: 'deq'; answer: number }
  | { kind: 'size'; answer: number }
  | { kind: 'full'; answer: boolean };

function makeChallenge(conv: Conv): { st: CState; ch: Challenge } {
  const kinds: Challenge['kind'][] = conv === 'count' ? ['enq', 'enq', 'deq'] : ['enq', 'deq', 'size', 'full'];
  const kind = pick(kinds);
  for (;;) {
    const st = randomState(conv, kind === 'full' && Math.random() < 0.6);
    const f = front(st);
    const b = back(st);
    // prefer states where the answer wraps around
    const wraps = kind === 'enq' ? (conv === 'count' ? f + st.count >= st.cap : b === st.cap - 1) : kind === 'deq' ? f === st.cap - 1 : f > b;
    if (!wraps && Math.random() < 0.65) continue;
    if (kind === 'enq') {
      if (isFull(st, conv)) continue;
      const x = Math.max(0, ...st.cells.map((v) => v ?? 0)) + 3;
      return { st, ch: { kind, x, answer: conv === 'count' ? b : (b + 1) % st.cap } };
    }
    if (kind === 'deq') {
      if (!st.count) continue;
      return { st, ch: { kind, answer: (f + 1) % st.cap } };
    }
    if (kind === 'size') return { st, ch: { kind, answer: st.count } };
    return { st, ch: { kind, answer: isFull(st, conv) } };
  }
}

export function CircularPage() {
  const [conv, setConv] = useState<Conv>('count');
  const [cap, setCap] = useState(8);
  const [start, setStart] = useState(5);
  const [st, setSt] = useState<CState>(() => emptyState(8, 5));
  const [steps, setSteps] = useState<CStep[]>([]);
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [val, setVal] = useState(10);
  const [autoResize, setAutoResize] = useState(false);
  const [tab, setTab] = useState<'watch' | 'try'>('watch');
  const [ch, setCh] = useState<Challenge | null>(null);
  const [solved, setSolved] = useState(false);
  const [nudge, setNudge] = useState('');
  const [wrong, setWrong] = useState<number | null>(null);
  const [score, setScore] = useState({ right: 0, total: 0, clean: true });

  const step = steps.length ? steps[i] : undefined;
  const shown = step ? step.s : st;
  const done = !steps.length || i >= steps.length - 1;

  const run = (all: CStep[], result: CState, from = 0) => {
    setSteps(all);
    setSt(result);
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

  const reset = (c = cap, s = start) => {
    setSt(emptyState(c, Math.min(s, c - 1)));
    setSteps([]);
    setPlaying(false);
    setVal(10);
  };

  const enq = () => {
    const r = enqueueSteps(st, val, conv, autoResize);
    if (r.result !== st) setVal((v) => v + 1);
    run(r.steps, r.result);
  };
  const deq = () => {
    const r = dequeueSteps(st, conv);
    run(r.steps, r.result);
  };
  const resize = () => {
    const r = resizeSteps(st, conv);
    run(r.steps, r.result);
  };

  /** Fill up, dequeue a few, enqueue again so the indices wrap. */
  const demo = () => {
    let s = emptyState(cap, Math.min(start, cap - 1));
    let v = 10;
    const all: CStep[] = [];
    const max = conv === 'count' ? cap : cap - 1;
    const plan: ('E' | 'D')[] = [...Array(Math.max(1, max - 2)).fill('E'), 'D', 'D', 'D', 'E', 'E', 'E', 'D'];
    for (const op of plan) {
      const r = op === 'E' ? enqueueSteps(s, v++, conv, false) : dequeueSteps(s, conv);
      const label = op === 'E' ? `enqueue(${v - 1})` : 'dequeue()';
      all.push(...r.steps.map((x) => ({ ...x, msg: x.msg.startsWith(label) ? x.msg : `${label}: ${x.msg}` })));
      s = r.result;
    }
    setVal(v);
    run(all, s);
  };

  // ---- your turn ----
  const next = () => {
    const { st: s, ch: c } = makeChallenge(conv);
    setSt(s);
    setCh(c);
    setSteps([]);
    setPlaying(false);
    setSolved(false);
    setNudge('');
    setWrong(null);
    setScore((x) => ({ ...x, clean: true }));
  };
  useEffect(() => {
    if (tab === 'try') next();
    else {
      setCh(null);
      reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, conv]);

  const right = (then: () => void) => {
    setScore((x) => ({ right: x.right + (x.clean ? 1 : 0), total: x.total + 1, clean: true }));
    setSolved(true);
    setNudge('');
    setWrong(null);
    then();
  };
  const miss = (msg: string, w: number | null = null) => {
    setNudge(msg);
    setWrong(w);
    setScore((x) => ({ ...x, clean: false }));
  };

  const f = front(st);
  const b = back(st);

  const onSlot = (idx: number) => {
    if (!ch || solved) return;
    if (ch.kind === 'enq') {
      if (idx === ch.answer) {
        const r = enqueueSteps(st, ch.x, conv, false);
        right(() => run(r.steps, r.result, 1));
      } else
        miss(
          conv === 'count'
            ? `The new value goes at (front + count) % CAP. Here front = ${f} and count = ${st.count}.`
            : `rear moves forward one slot: (rear + 1) % CAP, with rear = ${b} and CAP = ${st.cap}. After index ${st.cap - 1} comes 0.`,
          idx,
        );
    } else if (ch.kind === 'deq') {
      if (idx === ch.answer) {
        const r = dequeueSteps(st, conv);
        right(() => run(r.steps, r.result, 1));
      } else miss(`dequeue moves front forward one slot: (front + 1) % CAP, with front = ${f} and CAP = ${st.cap}.`, idx);
    }
  };

  const answerSize = (n: number) => {
    if (!ch || ch.kind !== 'size' || solved) return;
    if (n === ch.answer) right(() => setSteps([{ s: st, hl: live(st), hlKind: 'check', formula: `size = (rear − front + CAP) % CAP = (${b} − ${f} + ${st.cap}) % ${st.cap} = ${st.count}`, msg: `Right! The coloured slots are the queue. The other numbers are stale values left by earlier dequeues.` }]));
    else miss('size = (rear − front + CAP) % CAP. Values left behind by dequeue don\'t count. Only front and rear tell you where the queue is.');
  };
  const answerFull = (yes: boolean) => {
    if (!ch || ch.kind !== 'full' || solved) return;
    if (yes === ch.answer)
      right(() =>
        setSteps([
          {
            s: st,
            hl: [b],
            hlKind: 'check',
            formula: `(rear + 1) % CAP == front?  →  (${b} + 1) % ${st.cap} = ${(b + 1) % st.cap} ${ch.answer ? '==' : '≠'} ${f}`,
            msg: ch.answer ? 'Full: the only free slot is the one we always leave empty (at rear).' : `Not full: ${st.cap - 1 - st.count} more value(s) fit (one slot always stays empty).`,
          },
        ]),
      );
    else miss('With one slot always left empty, the queue is full when (rear + 1) % CAP == front, not when front == rear (that means empty).');
  };

  const prompt =
    ch &&
    (ch.kind === 'enq'
      ? conv === 'count'
        ? `enqueue(${ch.x}): click the slot where ${ch.x} will be stored. (count = ${st.count})`
        : `enqueue(${ch.x}): after it, where will rear point? Click that slot.`
      : ch.kind === 'deq'
        ? 'dequeue(): afterwards, where will front point? Click that slot.'
        : ch.kind === 'size'
          ? `How many elements are in the queue? (front = ${f}, rear = ${b})`
          : 'Is the queue full?');

  const hideBack = tab === 'try' && !solved && ch?.kind === 'enq' && conv === 'count';
  const hideLive = tab === 'try' && !solved && ch?.kind === 'size';
  const clickable = tab === 'try' && !solved && (ch?.kind === 'enq' || ch?.kind === 'deq') ? onSlot : undefined;

  return (
    <div className="page wide">
      <header className="page-head">
        <h1>Circular Arrays</h1>
        <p className="muted">Watch a queue move around a circular array (ring and plain array side by side), then predict where front and rear go.</p>
      </header>

      <div className="card explain">
        <h3>The big idea</h3>
        <p>
          A queue adds at the back and removes at the front. In a plain array, removing from index 0 means <b>shifting everything left</b>: O(N). A circular array never shifts. <b>front</b> just moves forward, and when an index runs past the end it <b>wraps around to 0</b>. That's all{' '}
          <code>% CAP</code> does: <code>(7 + 1) % 8 = 0</code>. Picture the array bent into a ring, so index CAP−1 sits right next to index 0. Both enqueue and dequeue are <b>O(1)</b>.
        </p>
        <p>
          The one tricky part is telling <b>full</b> from <b>empty</b>. There are two common fixes, and you can switch between them below. Either <b>keep a count</b>, or keep <b>front</b> and <b>rear</b> and always <b>leave one slot empty</b>.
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
        <div className="row">
          <span>Convention:</span>
          <button className={conv === 'count' ? 'chip on' : 'chip'} onClick={() => (setConv('count'), reset())}>
            front + count
          </button>
          <button className={conv === 'slot' ? 'chip on' : 'chip'} onClick={() => (setConv('slot'), reset())}>
            front + rear (one empty slot)
          </button>
        </div>
        <div className="convbox small">
          {conv === 'count' ? (
            <>
              <b>front</b> = index of the first element, <b>count</b> = number of elements. Next free slot = <code>(front + count) % CAP</code>. Empty ⇔ <code>count == 0</code>. Full ⇔ <code>count == CAP</code>. All CAP slots are usable.
            </>
          ) : (
            <>
              <b>front</b> = index of the first element, <b>rear</b> = index one past the last element (the next free slot). Empty ⇔ <code>front == rear</code>. Full ⇔ <code>(rear + 1) % CAP == front</code>, so only CAP − 1 slots are usable. Size ={' '}
              <code>(rear − front + CAP) % CAP</code>.
            </>
          )}
        </div>
        {tab === 'watch' && (
          <>
            <div className="row">
              <span>CAP:</span>
              {[5, 6, 7, 8, 10].map((c) => (
                <button key={c} className={cap === c ? 'chip on' : 'chip'} onClick={() => (setCap(c), reset(c, start))}>
                  {c}
                </button>
              ))}
              <span>Start front at index:</span>
              {[0, 3, 5].map((s) => (
                <button key={s} className={start === s ? 'chip on' : 'chip'} onClick={() => (setStart(s), reset(cap, s))}>
                  {s}
                </button>
              ))}
              <button className="ghost" onClick={() => reset()}>
                ↺ Empty queue
              </button>
            </div>
            <div className="row">
              <label htmlFor="cval">Value:</label>
              <input id="cval" className="keybox" type="number" value={val} onChange={(e) => setVal(Number(e.target.value))} />
              <button className="primary" onClick={enq}>
                enqueue({val})
              </button>
              <button className="primary" onClick={deq}>
                dequeue()
              </button>
              <button onClick={resize} disabled={!st.count}>
                Resize (double)
              </button>
              <label className="row inline">
                <input type="checkbox" checked={autoResize} onChange={(e) => setAutoResize(e.target.checked)} /> resize when full
              </label>
              <button onClick={demo}>▶ Demo: fill, dequeue, wrap around</button>
            </div>
          </>
        )}
      </div>

      <div className="trav-grid">
        <div className="card">
          {tab === 'try' && ch && (
            <div className="challenge">
              <div className="row">
                <b className="big">{prompt}</b>
              </div>
              <p className="muted small">score: {score.right} / {score.total} without a nudge</p>
              {ch.kind === 'size' && !solved && (
                <div className="row">
                  {Array.from({ length: st.cap }, (_, n) => (
                    <button key={n} onClick={() => answerSize(n)}>
                      {n}
                    </button>
                  ))}
                </div>
              )}
              {ch.kind === 'full' && !solved && (
                <div className="row">
                  <button onClick={() => answerFull(true)}>Yes, full</button>
                  <button onClick={() => answerFull(false)}>No, there's room</button>
                </div>
              )}
              {nudge && <p className="nudge">✗ {nudge}</p>}
            </div>
          )}

          {step?.resize ? (
            <div className="resize">
              <Strip st={step.s} conv={conv} step={step} title={`old array (CAP ${step.s.cap})`} />
              <Strip st={step.s} conv={conv} step={step} title={`new array (CAP ${step.resize.cells.length})`} cells={step.resize.cells} />
            </div>
          ) : (
            <div className="circ-views">
              <Ring key={shown.cap} st={shown} conv={conv} step={step} hideBack={hideBack} hideLive={hideLive} onSlot={clickable} wrong={wrong} />
              <Strip key={`s${shown.cap}`} st={shown} conv={conv} step={step} hideBack={hideBack} hideLive={hideLive} onSlot={clickable} wrong={wrong} />
            </div>
          )}

          {step?.formula && <div className={step.fail ? 'formula fail' : 'formula'}>{step.formula}</div>}
          {(tab === 'watch' || solved) && <div className="msg">{step ? step.msg : 'Press enqueue or dequeue, or run the demo.'}</div>}

          {steps.length > 1 && (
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
          {tab === 'try' && solved && (
            <div className="row">
              <span className="good">✓ Correct</span>
              <button className="primary" onClick={next}>
                Next challenge →
              </button>
            </div>
          )}
        </div>

        <div className="side">
          <div className="card">
            <h4>Queue, front → back</h4>
            <div className="qline">{hideLive ? <span className="muted">(hidden, work it out from front and rear)</span> : contents(shown).length ? contents(shown).map((v, k) => <span key={k} className="outbox on">{v}</span>) : <span className="muted">(empty)</span>}</div>
            {!hideLive && (
              <p className="muted small">
                front = {front(shown)}
                {conv === 'count' ? `, count = ${shown.count}` : `, rear = ${back(shown)}`}, CAP = {shown.cap}
                {isFull(shown, conv) ? ' (full)' : shown.count === 0 ? ' (empty)' : ''}
              </p>
            )}
          </div>
          <div className="card">
            <h4>Formulas</h4>
            <ul className="rules">
              <li>
                forward one: <code>(i + 1) % CAP</code>
              </li>
              <li>
                back one: <code>(i − 1 + CAP) % CAP</code>
              </li>
              <li>
                k-th element: <code>arr[(front + k) % CAP]</code>
              </li>
              {conv === 'count' ? (
                <li>
                  next free: <code>(front + count) % CAP</code>
                </li>
              ) : (
                <li>
                  size: <code>(rear − front + CAP) % CAP</code>
                </li>
              )}
            </ul>
          </div>
          <div className="card">
            <h4>Legend</h4>
            <p className="small legend-list">
              <span className="sw qlive" /> in the queue <span className="sw qstale" /> stale (old, not in queue) <span className="sw qwrite" /> written <span className="sw qread" /> read
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
