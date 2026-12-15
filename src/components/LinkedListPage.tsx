import { useEffect, useMemo, useState } from 'react';
import { ListView } from './ListView';
import {
  deleteGiven,
  find,
  flavorText,
  insertAfter,
  makeList,
  OP_TEXT,
  parsonsChallenges,
  popBack,
  popFront,
  pushBack,
  pushFront,
  remove,
  runtimes,
  values,
  type Flavor,
  type LState,
  type LStep,
  type Op,
  type Parsons,
  type Run,
} from '../lib/listAnim';
import { distinct, pick, randInt, shuffle } from '../lib/util';

const SPEEDS = [
  { name: 'slow', ms: 2600 },
  { name: 'normal', ms: 1600 },
  { name: 'fast', ms: 750 },
];

// ---------- your turn ----------
type Challenge =
  | { kind: 'order'; p: Parsons; pool: { k: string; t: string }[]; placed: { k: string; t: string }[] }
  | { kind: 'runtime'; f: Flavor; op: Op; vals: number[]; answer: 'O(1)' | 'O(N)' };

const RT_HINT: Partial<Record<Op, string>> = {
  push_back: 'To add at the back you need the last node. Can you reach it without walking? Only a tail pointer gives you that.',
  pop_back: "To remove the last node you need the node BEFORE it (it becomes the new last node). A tail pointer gets you the last node, but can you step back from there? Only prev pointers allow that.",
  push_front: 'Everything happens right at the head. Does anything need walking?',
  pop_front: 'Everything happens right at the head. Does anything need walking?',
  find: 'In the worst case, where is the value you are looking for?',
};

const RT_OPS: Op[] = ['push_back', 'push_back', 'pop_back', 'pop_back', 'pop_front', 'push_front', 'find'];

function makeChallenge(prev?: Challenge | null): Challenge {
  const vals = distinct(randInt(4, 5), 1, 40);
  if (!prev || prev.kind === 'runtime' || Math.random() < 0.3) {
    const p = pick(parsonsChallenges(randInt(41, 99), vals));
    return { kind: 'order', p, pool: shuffle(p.lines), placed: [] };
  }
  const f: Flavor = { doubly: Math.random() < 0.5, tail: Math.random() < 0.6, dummy: Math.random() < 0.3 };
  const op = pick(RT_OPS);
  return { kind: 'runtime', f, op, vals, answer: runtimes(f)[op] };
}

function withGiven(st: LState, p: Parsons): LState {
  if (!p.given) return st;
  const id = Object.values(st.nodes).find((n) => n.val === p.given!.val)!.id;
  return { ...st, vars: { [p.given.name]: id } };
}

export function LinkedListPage() {
  const [f, setF] = useState<Flavor>({ doubly: false, tail: true, dummy: false });
  const [st, setSt] = useState<LState>(() => makeList([12, 7, 25], { doubly: false, tail: true, dummy: false }));
  const [run, setRun] = useState<Run | null>(null);
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [x, setX] = useState(30);
  const [sel, setSel] = useState<number | null>(null);
  const [lastOp, setLastOp] = useState<Op | null>(null);
  const [tab, setTab] = useState<'watch' | 'try'>('watch');
  const [ch, setCh] = useState<Challenge | null>(null);
  const [solved, setSolved] = useState(false);
  const [nudge, setNudge] = useState('');
  const [score, setScore] = useState({ right: 0, total: 0, clean: true });

  const step: LStep | undefined = run ? run.steps[i] : undefined;
  const shown = step ? step.st : st;
  const done = !run || i >= run.steps.length - 1;
  const rt = useMemo(() => runtimes(f), [f]);

  const start = (r: Run, op: Op | null) => {
    setRun(r);
    setSt(r.result);
    setI(0);
    setPlaying(true);
    setLastOp(op);
    setSel(null);
  };

  useEffect(() => {
    if (!playing || !run) return;
    if (i >= run.steps.length - 1) {
      setPlaying(false);
      return;
    }
    const id = setTimeout(() => setI((v) => v + 1), SPEEDS[speed].ms);
    return () => clearTimeout(id);
  }, [playing, i, run, speed]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === 'INPUT' || !run) return;
      if (e.key === 'ArrowRight') setI((v) => Math.min(v + 1, run.steps.length - 1));
      else if (e.key === 'ArrowLeft') setI((v) => Math.max(v - 1, 0));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [run]);

  const rebuild = (vals: number[], fl = f) => {
    setSt(makeList(vals, fl));
    setRun(null);
    setPlaying(false);
    setSel(null);
    setLastOp(null);
  };
  const setFlavor = (fl: Flavor) => {
    setF(fl);
    rebuild(values(st), fl);
  };

  const selVal = sel !== null && st.nodes[sel] ? (st.nodes[sel].val as number) : null;
  const vals = values(st);

  // ---- your turn ----
  const next = (prev?: Challenge | null) => {
    const c = makeChallenge(prev);
    setCh(c);
    setSolved(false);
    setNudge('');
    setRun(null);
    setPlaying(false);
    setScore((s) => ({ ...s, clean: true }));
    if (c.kind === 'order') {
      setF(c.p.flavor);
      setSt(withGiven(makeList(c.p.vals, c.p.flavor), c.p));
    } else {
      setF(c.f);
      setSt(makeList(c.vals, c.f));
    }
  };
  useEffect(() => {
    if (tab === 'try') next();
    else {
      setCh(null);
      setSolved(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  const win = () => {
    setScore((s) => ({ right: s.right + (s.clean ? 1 : 0), total: s.total + 1, clean: true }));
    setSolved(true);
    setNudge('');
  };
  const miss = (msg: string) => {
    setNudge(msg);
    setScore((s) => ({ ...s, clean: false }));
  };

  const place = (line: { k: string; t: string }) => {
    if (!ch || ch.kind !== 'order' || solved) return;
    const have = new Set(ch.placed.map((l) => l.k));
    const missing = ch.p.before.find(([a, b]) => b === line.k && !have.has(a));
    if (missing) {
      const a = ch.p.lines.find((l) => l.k === missing[0])!;
      miss(`Not yet: "${a.t}" has to come before "${line.t}". ${missing[2]}`);
      return;
    }
    const placed = [...ch.placed, line];
    const pool = ch.pool.filter((l) => l.k !== line.k);
    setNudge('');
    setCh({ ...ch, placed, pool });
    if (!pool.length) {
      win();
      start(ch.p.run(makeList(ch.p.vals, ch.p.flavor)), null);
    }
  };

  const answerRt = (a: 'O(1)' | 'O(N)') => {
    if (!ch || ch.kind !== 'runtime' || solved) return;
    if (a !== ch.answer) {
      miss(RT_HINT[ch.op] ?? 'Think about whether the operation has to walk the list.');
      return;
    }
    win();
    const base = makeList(ch.vals, ch.f);
    const r =
      ch.op === 'push_back'
        ? pushBack(base, ch.f, 77)
        : ch.op === 'pop_back'
          ? popBack(base, ch.f)
          : ch.op === 'pop_front'
            ? popFront(base, ch.f)
            : ch.op === 'push_front'
              ? pushFront(base, ch.f, 77)
              : find(base, ch.f, ch.vals[ch.vals.length - 1]);
    start(r, ch.op);
  };

  const flavorRow = (
    <div className="row">
      <span>List:</span>
      <button className={!f.doubly ? 'chip on' : 'chip'} onClick={() => setFlavor({ ...f, doubly: false })}>
        singly linked
      </button>
      <button className={f.doubly ? 'chip on' : 'chip'} onClick={() => setFlavor({ ...f, doubly: true })}>
        doubly linked
      </button>
      <label className="row inline">
        <input type="checkbox" checked={f.tail} onChange={(e) => setFlavor({ ...f, tail: e.target.checked })} /> tail pointer
      </label>
      <label className="row inline">
        <input type="checkbox" checked={f.dummy} onChange={(e) => setFlavor({ ...f, dummy: e.target.checked })} /> dummy head node
      </label>
    </div>
  );

  return (
    <div className="page wide">
      <header className="page-head">
        <h1>Linked Lists</h1>
        <p className="muted">Watch every pointer change in insert, remove, find and traversal, with the C++ running beside it. Then put the pointer statements in the right order yourself.</p>
      </header>

      <div className="card explain">
        <h3>The big idea</h3>
        <p>
          A linked list is a chain of <b>nodes</b>. Each node holds its <b>data</b> and a <b>next</b> pointer to the node after it (a slash means <code>nullptr</code>, the end). A <b>doubly</b> linked node also has a <b>prev</b> pointer back. The list object only stores{' '}
          <b>head</b> (and maybe <b>tail</b>). To reach anything else you have to <b>walk</b>, following next pointers one hop at a time. That walking is what makes some operations O(N).
        </p>
        <p>
          Almost every bug comes from <b>doing pointer assignments in the wrong order</b>: if you overwrite the only pointer to part of the list, that part is lost. The rule of thumb is to set up the <b>new node's</b> pointers first, then change the pointers that are <b>already in the list</b>.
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
            {flavorRow}
            <div className="row">
              <label htmlFor="lx">x =</label>
              <input id="lx" className="keybox" type="number" value={x} onChange={(e) => setX(Number(e.target.value))} />
              <button className="primary" onClick={() => (start(pushFront(st, f, x), 'push_front'), setX(x + 1))}>
                push_front(x)
              </button>
              <button className="primary" onClick={() => (start(pushBack(st, f, x), 'push_back'), setX(x + 1))}>
                push_back(x)
              </button>
              <button className="primary" onClick={() => start(popFront(st, f), 'pop_front')}>
                pop_front()
              </button>
              <button className="primary" onClick={() => start(popBack(st, f), 'pop_back')}>
                pop_back()
              </button>
              <button onClick={() => start(find(st, f, x), 'find')}>find(x)</button>
              <button onClick={() => start(remove(st, f, x), 'remove')}>remove(x)</button>
            </div>
            <div className="row">
              <span className="muted small">Click a node to select it, then:</span>
              <button disabled={selVal === null} onClick={() => (start(insertAfter(st, f, selVal!, x), 'insert_after'), setX(x + 1))}>
                insert x after {selVal ?? '…'}
              </button>
              <button disabled={selVal === null} onClick={() => start(deleteGiven(st, f, selVal!), 'delete_given')}>
                delete {selVal ?? '…'} (given a pointer to it)
              </button>
            </div>
            <div className="row">
              <span>Start from:</span>
              <button className="chip" onClick={() => rebuild([12, 7, 25])}>
                12 → 7 → 25
              </button>
              <button className="chip" onClick={() => rebuild([5, 18, 3, 40, 9])}>
                5 nodes
              </button>
              <button className="chip" onClick={() => rebuild([8])}>
                1 node
              </button>
              <button className="chip" onClick={() => rebuild([])}>
                empty
              </button>
              <button className="chip" onClick={() => rebuild(distinct(randInt(3, 6), 1, 50))}>
                🎲 random
              </button>
            </div>
          </>
        )}
      </div>

      <div className="trav-grid ll-grid">
        <div className="card">
          {tab === 'try' && ch && (
            <div className="challenge">
              <p className="muted small">score: {score.right} / {score.total} without a nudge</p>
              {ch.kind === 'order' ? (
                <>
                  <b className="big">Put the statements in order: {ch.p.title}</b>
                  <p>{ch.p.context}</p>
                  <div className="parsons">
                    <div>
                      <div className="muted small">click the next line to run:</div>
                      {ch.pool.map((l) => (
                        <button key={l.k} className="codebtn" onClick={() => place(l)} disabled={solved}>
                          {l.t}
                        </button>
                      ))}
                      {!ch.pool.length && <div className="muted small">(all placed)</div>}
                    </div>
                    <div>
                      <div className="muted small">your code:</div>
                      <pre className="code placed">
                        {ch.placed.length ? ch.placed.map((l, j) => <div key={l.k}>{`${j + 1}. ${l.t}`}</div>) : <span className="muted">(empty)</span>}
                      </pre>
                      {!solved && ch.placed.length > 0 && (
                        <button className="ghost" onClick={() => setCh({ ...ch, pool: shuffle(ch.p.lines), placed: [] })}>
                          ↺ start over
                        </button>
                      )}
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <b className="big">What is the worst-case runtime?</b>
                  <p>
                    <b>{OP_TEXT[ch.op]}</b> in a <b>{flavorText(ch.f)}</b> (shown below).
                  </p>
                  {!solved && (
                    <div className="row">
                      <button onClick={() => answerRt('O(1)')}>O(1)</button>
                      <button onClick={() => answerRt('O(N)')}>O(N)</button>
                    </div>
                  )}
                </>
              )}
              {nudge && <p className="nudge">✗ {nudge}</p>}
            </div>
          )}

          <ListView st={shown} f={f} changed={step?.changed} selected={sel} onNode={tab === 'watch' ? (id) => setSel(id === sel ? null : id) : undefined} />

          {(tab === 'watch' || solved) && <div className="msg">{step ? step.msg : 'Pick an operation above. Changed pointers flash orange.'}</div>}

          {run && (
            <div className="row player">
              <button onClick={() => setI((v) => Math.max(v - 1, 0))} disabled={i === 0}>
                ◀ Back
              </button>
              <button className="primary" onClick={() => (done ? (setI(0), setPlaying(true)) : setPlaying((p) => !p))}>
                {playing ? '⏸ Pause' : done ? '↺ Replay' : '▶ Play'}
              </button>
              <button onClick={() => setI((v) => Math.min(v + 1, run.steps.length - 1))} disabled={done}>
                Step ▶
              </button>
              <span className="muted">
                step {i + 1} / {run.steps.length}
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
              <span className="good">✓ {ch?.kind === 'runtime' ? `Right: ${ch.answer}. Watch why above.` : 'Correct order! Watch it run above.'}</span>
              <button className="primary" onClick={() => next(ch)}>
                Next challenge →
              </button>
            </div>
          )}
          <p className="muted small">
            List: {vals.length ? vals.join(' → ') : '(empty)'} · {flavorText(f)}
          </p>
        </div>

        <div className="side">
          <div className="card">
            <h4>The code {run && step && step.hops > 0 && <span className="hops">hops: {step.hops}</span>}</h4>
            {run ? (
              <pre className="code trav-code">
                {run.code.map((l, j) => (
                  <div key={j} className={step && j === step.line ? 'cl on' : 'cl'}>
                    {l}
                  </div>
                ))}
              </pre>
            ) : (
              <p className="muted small">Run an operation to see its code here.</p>
            )}
          </div>
          <div className="card">
            <h4>Pointers</h4>
            <div className="vars">
              <div>
                head → {shown.head === null ? 'nullptr' : shown.nodes[shown.head]?.val ?? '?'}
              </div>
              {f.tail && <div>tail → {shown.tail === null ? 'nullptr' : shown.nodes[shown.tail]?.val ?? '?'}</div>}
              {Object.entries(shown.vars).map(([k, v]) => (
                <div key={k}>
                  {k} → {v === null ? 'nullptr' : shown.nodes[v]?.val ?? '?'}
                </div>
              ))}
            </div>
          </div>
          <div className="card">
            <h4>Worst-case runtimes for this list</h4>
            <table className="rt">
              <tbody>
                {(Object.keys(rt) as Op[]).map((op) => (
                  <tr key={op} className={lastOp === op ? 'on' : ''}>
                    <td>{OP_TEXT[op].split(':')[0].replace(' (search + link)', '')}</td>
                    <td className={rt[op] === 'O(1)' ? 'fast' : 'slow'}>{tab === 'try' && ch?.kind === 'runtime' && !solved ? '?' : rt[op]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="muted small">A dummy node never changes a runtime. It removes special cases (empty list, first node) from the code.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
