import { useEffect, useMemo, useState } from 'react';
import { count, dels, fill, formula, liveInOrder, rehash, run, runs, type HState, type HStep, type Mode } from '../lib/hashAnim';
import { home, prevPrime } from '../lib/hash';
import { distinct, pick, randInt } from '../lib/util';
import { PlayerBar, useStepper } from './Player';

const MODES: { id: Mode; name: string }[] = [
  { id: 'chain', name: 'Chaining' },
  { id: 'linear', name: 'Linear probing' },
  { id: 'quadratic', name: 'Quadratic probing' },
  { id: 'double', name: 'Double hashing' },
];
const SIZES = [7, 11, 13];

const FORMULAS: Record<Mode, string> = {
  chain: 'bucket = h(k) = k mod m; insert at the front of that bucket’s list',
  linear: 'probe i = (h(k) + i) mod m        → h, h+1, h+2, h+3, …',
  quadratic: 'probe i = (h(k) + i²) mod m       → h, h+1, h+4, h+9, …',
  double: 'probe i = (h(k) + i·h₂(k)) mod m,  h₂(k) = R − (k mod R)',
};

// ---------- views ----------
function OpenView({ step, onSlot, wrong, picked }: { step: HStep; onSlot?: (i: number) => void; wrong?: number | null; picked?: number[] }) {
  const { st } = step;
  const trail = picked ?? step.trail ?? [];
  const order = new Map<number, number[]>();
  trail.forEach((j, n) => order.set(j, [...(order.get(j) ?? []), n]));
  const rs = runs(st.cells);
  return (
    <div className="hstrip-wrap">
      <div className="hstrip" style={{ gridTemplateColumns: `repeat(${st.m}, minmax(40px, 56px))` }}>
        {st.cells.map((c, i) => {
          const cls = ['hslot', c === null ? 'nil' : c === 'DEL' ? 'del' : 'key'];
          if (step.cur === i && step.curKind) cls.push(`k-${step.curKind}`);
          else if (trail.includes(i)) cls.push('trail');
          if (wrong === i) cls.push('wrong');
          if (onSlot) cls.push('clickable');
          return (
            <div key={i} className="hcol">
              <div className="hidx2">{i}</div>
              <div className={cls.join(' ')} onClick={onSlot ? () => onSlot(i) : undefined}>
                <span key={String(c)} className="hval">
                  {c === null ? '' : c === 'DEL' ? 'DEL' : c}
                </span>
              </div>
              <div className="horder">{order.get(i)?.map((n) => n + 1).join(',') ?? ''}</div>
            </div>
          );
        })}
      </div>
      {!onSlot && rs.length > 0 && (
        <div className="hruns" style={{ gridTemplateColumns: `repeat(${st.m}, minmax(40px, 56px))` }}>
          {rs.map(([a, b]) => (
            <div key={a} className="hrun" style={{ gridColumn: `${a + 1} / ${b + 2}` }}>
              cluster of {b - a + 1}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ChainView({ step, onSlot, wrong }: { step: HStep; onSlot?: (i: number) => void; wrong?: number | null }) {
  const { st } = step;
  return (
    <div className="hfig chainview">
      {st.chains.map((c, i) => {
        const on = step.cur === i;
        return (
          <div className={`hrow${onSlot ? ' clickable' : ''}`} key={i} onClick={onSlot ? () => onSlot(i) : undefined}>
            <span className="hidx">{i}</span>
            <span className={`hbucket${on ? ` k-${step.curKind}` : ''}${wrong === i ? ' wrong' : ''}`}>{c.length ? '•' : '/'}</span>
            {c.map((k, j) => (
              <span key={`${k}`} className="hchain pop-in">
                <span className="harrow">→</span>
                <span className={`hlink${on && step.node === j ? ` k-${step.curKind}` : ''}`}>{k}</span>
              </span>
            ))}
          </div>
        );
      })}
    </div>
  );
}

function TableView(props: { step: HStep; onSlot?: (i: number) => void; wrong?: number | null; picked?: number[] }) {
  return props.step.st.mode === 'chain' ? <ChainView {...props} /> : <OpenView {...props} />;
}

// ---------- your turn ----------
type Challenge = { st: HState; op: 'insert' | 'find'; key: number; path: number[]; final: string };

function makeChallenge(mode: Mode): Challenge {
  for (;;) {
    const m = pick(SIZES);
    const keys = distinct(randInt(Math.floor(m / 3), Math.floor(m / 2)), 1, 99);
    let st = fill(mode, m, keys);
    if (mode !== 'chain' && Math.random() < 0.6) {
      const live = liveInOrder(st);
      st = run(st, pick(live), 'remove').result;
    }
    const op = Math.random() < 0.6 ? 'insert' : 'find';
    const live = liveInOrder(st);
    const key = op === 'find' && Math.random() < 0.6 && live.length ? pick(live) : distinct(1, 1, 99).find((x) => !live.includes(x))!;
    const r = run(st, key, op);
    const path = mode === 'chain' ? [home(key, m)] : (r.steps[r.steps.length - 1].trail ?? []);
    if (mode !== 'chain' && path.length < 2 && Math.random() < 0.7) continue; // prefer collisions
    const last = r.steps[r.steps.length - 1];
    const final = op === 'insert' ? `${key} goes in ${mode === 'chain' ? 'bucket' : 'slot'} ${last.cur}.` : last.curKind === 'hit' ? `Found ${key}.` : `${key} is not in the table.`;
    return { st, op, key, path, final };
  }
}

export function HashTablePage() {
  const [mode, setMode] = useState<Mode>('linear');
  const [m, setM] = useState(11);
  const [st, setSt] = useState<HState>(() => fill('linear', 11, [25, 47, 14, 36, 3]));
  const p = useStepper<HStep>([{ st, msg: 'Type a key and press Insert, Find or Remove. Or try one of the demos.' }], false);
  const [key, setKey] = useState('58');
  const [err, setErr] = useState('');
  const [tab, setTab] = useState<'watch' | 'try'>('watch');

  // your turn
  const [ch, setCh] = useState<Challenge>(() => makeChallenge('linear'));
  const [picked, setPicked] = useState<number[]>([]);
  const [wrong, setWrong] = useState<number | null>(null);
  const [nudge, setNudge] = useState('');
  const [doneCh, setDoneCh] = useState(false);
  const [score, setScore] = useState({ right: 0, total: 0 });
  const [clean, setClean] = useState(true);

  const step = p.step;
  const shown = step?.st ?? st;

  const reset = (md: Mode, size: number, keys: number[] = []) => {
    const s = fill(md, size, keys);
    setSt(s);
    p.play([{ st: s, msg: keys.length ? `Inserted ${keys.join(', ')} with ${MODES.find((x) => x.id === md)!.name.toLowerCase()}, m = ${size}.` : `Empty table, m = ${size}.` }]);
    p.setPlaying(false);
  };

  const doOp = (op: 'insert' | 'find' | 'remove', k = Number(key)) => {
    if (!Number.isInteger(k) || k < 0 || k > 9999) {
      setErr('Keys are whole numbers 0–9999.');
      return;
    }
    setErr('');
    const r = run(st, k, op);
    setSt(r.result);
    p.play(r.steps);
    setKey(String(randInt(1, 99)));
  };

  const doRehash = () => {
    const r = rehash(st);
    setSt(r.result);
    setM(r.result.m);
    p.play(r.steps);
  };

  const demo = (name: 'cluster' | 'tomb' | 'random' | 'secondary') => {
    if (name === 'cluster') {
      setMode('linear');
      setM(13);
      const s = fill('linear', 13, [27, 28, 40, 29]);
      setSt(s);
      const r = run(s, 53, 'insert');
      setSt(r.result);
      p.play([{ st: s, msg: 'Primary clustering demo (linear probing, m = 13): 27, 28, 40, 29 already formed one run of occupied slots 1–4. Watch where 53 (home 1) ends up: at the end of the run, which makes the run longer.' }, ...r.steps]);
    } else if (name === 'secondary') {
      setMode('quadratic');
      setM(11);
      const s = fill('quadratic', 11, [14, 25]);
      const r = run(s, 36, 'insert');
      setSt(r.result);
      p.play([{ st: s, msg: 'Secondary clustering demo (quadratic, m = 11): 14 and 25 both hash to 3, so 25 already followed 14’s path (3, 4). 36 also hashes to 3 → it follows the exact same probe sequence 3, 4, 7 … Same home ⇒ same path (exam Q3).' }, ...r.steps]);
    } else if (name === 'tomb') {
      setMode('linear');
      setM(11);
      const s0 = fill('linear', 11, [14, 25, 36]);
      const rm = run(s0, 25, 'remove');
      const f = run(rm.result, 36, 'find');
      setSt(f.result);
      p.play([{ st: s0, msg: 'Two-empties demo: 14, 25, 36 all hash to 3, so they sit in slots 3, 4, 5. Now remove(25) and then find(36).' }, ...rm.steps, ...f.steps, { st: f.result, msg: 'If remove had set slot 4 back to empty-from-start, find(36) would have stopped at slot 4 and wrongly said “not found”. That is why there are two kinds of empty.' }]);
    } else {
      const size = m;
      const keys = distinct(Math.floor(size * 0.55), 1, 99);
      reset(mode, size, keys);
    }
  };

  // ---- your turn ----
  const newCh = (md = mode) => {
    setCh(makeChallenge(md));
    setPicked([]);
    setWrong(null);
    setNudge('');
    setDoneCh(false);
    setClean(true);
  };
  useEffect(() => {
    if (tab === 'try') newCh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, mode]);

  const clickTry = (i: number) => {
    if (doneCh) return;
    const want = ch.path[picked.length];
    if (i === want) {
      const next = [...picked, i];
      setPicked(next);
      setWrong(null);
      setNudge('');
      if (next.length === ch.path.length) {
        setDoneCh(true);
        setScore((s) => ({ right: s.right + (clean ? 1 : 0), total: s.total + 1 }));
      }
      return;
    }
    setWrong(i);
    setClean(false);
    const n = picked.length;
    const f = mode === 'chain' ? formula(ch.st, ch.key, 0) : formula(ch.st, ch.key, n);
    const prev = picked.length ? ch.st.cells[picked[picked.length - 1]] : null;
    setNudge(
      n === 0
        ? `Start at the home slot: h(${ch.key}) = ${ch.key} mod ${ch.st.m}.`
        : prev === 'DEL' && ch.op === 'find'
          ? `An empty-after-removal slot doesn’t stop a find. Next probe (i = ${n}): ${f.replace(/= \d+$/, '= ?')}`
          : `Probe i = ${n}: ${f.replace(/= \d+$/, '= ?')}`,
    );
  };

  const lam = count(shown) / shown.m;
  const lamAll = (count(shown) + (shown.mode === 'chain' ? 0 : dels(shown))) / shown.m;
  const R = prevPrime(shown.m);
  const exp = shown.mode === 'chain' ? `≈ 1 + λ = ${(1 + lam).toFixed(2)} nodes looked at` : lamAll < 1 ? `≤ 1/(1 − λ) = ${(1 / (1 - lamAll)).toFixed(2)} probes (uniform hashing)` : '∞ — table is full';

  const tryView: HStep = useMemo(() => ({ st: ch.st, trail: picked, msg: '' }), [ch, picked]);

  return (
    <div className="page wide">
      <header className="page-head">
        <h1>Hash Tables</h1>
        <p className="muted">Watch keys get hashed, collide, and find a home — with chaining and the three open-addressing strategies. See clusters form, empty-from-start vs empty-after-removal slots at work, and rehashing.</p>
      </header>

      <div className="card explain">
        <h3>The big idea</h3>
        <p>
          A hash table stores <b>&lt;key, satellite data&gt;</b> pairs and supports the <b>dictionary operations</b> — insert, find, remove by key — in <b>O(1) on average</b>. A <b>hash function</b> maps a key to an index: <code>h(k) = k mod m</code>. If the keys were small integers we could skip hashing and use the key as the index (<b>direct indexing</b>); hashing squeezes a huge key universe into m slots, so two keys can land on the same slot — a <b>collision</b>.
        </p>
        <ul>
          <li>
            <b>Chaining</b>: each slot is a linked list; colliding keys share it. Load factor λ = N/m can exceed 1.
          </li>
          <li>
            <b>Open addressing</b>: every key lives in the array; on a collision follow a <b>probe sequence</b> to another slot. λ ≤ 1 always, and removal leaves <b>empty-after-removal</b> (DELETE) markers.
          </li>
        </ul>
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
          <span>Strategy:</span>
          {MODES.map((x) => (
            <button
              key={x.id}
              className={mode === x.id ? 'chip on' : 'chip'}
              onClick={() => {
                setMode(x.id);
                if (tab === 'watch') reset(x.id, m, liveInOrder(st));
              }}
            >
              {x.name}
            </button>
          ))}
        </div>
        {tab === 'watch' && (
          <>
            <div className="row">
              <span>Table size m:</span>
              {SIZES.map((s) => (
                <button
                  key={s}
                  className={m === s ? 'chip on' : 'chip'}
                  onClick={() => {
                    setM(s);
                    reset(mode, s, liveInOrder(st));
                  }}
                >
                  {s}
                </button>
              ))}
              <button onClick={() => reset(mode, m)}>Clear</button>
            </div>
            <div className="row">
              <label htmlFor="hkey">Key:</label>
              <input id="hkey" className="keybox" value={key} onChange={(e) => setKey(e.target.value.replace(/[^0-9]/g, ''))} onKeyDown={(e) => e.key === 'Enter' && doOp('insert')} />
              <button className="primary" onClick={() => doOp('insert')}>
                Insert
              </button>
              <button onClick={() => doOp('find')}>Find</button>
              <button onClick={() => doOp('remove')}>Remove</button>
              <button onClick={doRehash}>⤢ Rehash (grow)</button>
            </div>
            <div className="row">
              <span>Demos:</span>
              <button className="chip" onClick={() => demo('random')}>
                Random fill (λ ≈ 0.55)
              </button>
              <button className="chip" onClick={() => demo('cluster')}>
                Primary clustering
              </button>
              <button className="chip" onClick={() => demo('secondary')}>
                Secondary clustering
              </button>
              <button className="chip" onClick={() => demo('tomb')}>
                Why empty-after-removal ≠ empty-from-start
              </button>
            </div>
            {err && <p className="nudge">{err}</p>}
          </>
        )}
      </div>

      <div className="trav-grid">
        <div className="card">
          {tab === 'watch' && step && (
            <>
              {step.formula && <div className="formula">{step.formula}</div>}
              <TableView step={step} />
              <div className="msg">{step.msg}</div>
              <PlayerBar p={p} />
              <p className="muted small legend-list">
                <span className="sw2 nil" /> empty-from-start (NIL) <span className="sw2 del" /> empty-after-removal (DELETE) <span className="sw2 check" /> probed <span className="sw2 write" /> written / found
                {shown.mode !== 'chain' && ' · small numbers under a slot = probe order'}
              </p>
            </>
          )}
          {tab === 'try' && (
            <div className="challenge">
              <p className="muted small">score: {score.right} / {score.total} without a nudge</p>
              <b className="big">
                {ch.op}({ch.key}) — {mode === 'chain' ? 'click the bucket it goes to' : `click every slot ${ch.op === 'insert' ? 'insert' : 'find'} examines, in order`}
              </b>
              <p>
                m = {ch.st.m}, h(k) = k mod {ch.st.m}. {mode !== 'chain' && FORMULAS[mode]}
                {mode === 'double' && ` (R = ${prevPrime(ch.st.m)})`}
              </p>
              <TableView step={tryView} onSlot={doneCh ? undefined : clickTry} wrong={wrong} picked={picked} />
              {nudge && <p className="nudge">✗ {nudge}</p>}
              {doneCh && (
                <div className="row">
                  <span className="good">
                    ✓ {ch.final} {mode !== 'chain' && `Probe sequence: ${ch.path.join(' → ')}.`}
                  </span>
                  <button className="primary" onClick={() => newCh()}>
                    Next →
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="side">
          <div className="card">
            <h4>Load factor</h4>
            <p className="big-num">
              λ = {count(shown)} / {shown.m} = {lam.toFixed(2)}
            </p>
            <div className="meter">
              <div style={{ width: `${Math.min(100, lam * 100)}%`, background: lam > (shown.mode === 'chain' ? 1 : 0.5) ? 'var(--bad)' : 'var(--accent)' }} />
            </div>
            {shown.mode !== 'chain' && dels(shown) > 0 && (
              <p className="small">
                + {dels(shown)} empty-after-removal slot{dels(shown) > 1 ? 's' : ''}: searches see λ ≈ {lamAll.toFixed(2)}
              </p>
            )}
            <p className="small">Expected cost of an unsuccessful find: {exp}</p>
            <p className="small muted">Rule of thumb: rehash when λ &gt; {shown.mode === 'chain' ? '1 (chaining)' : '0.5 (open addressing)'}.</p>
          </div>
          <div className="card">
            <h4>Probe formulas</h4>
            {(Object.keys(FORMULAS) as Mode[]).map((x) => (
              <div key={x} className={`case${x === shown.mode ? ' on' : ''}`}>
                <b>{MODES.find((y) => y.id === x)!.name}</b>
                <div className="mono small">{FORMULAS[x]}</div>
                {x === 'double' && <div className="small muted">here R = {R} (largest prime &lt; m); h₂ is never 0</div>}
              </div>
            ))}
          </div>
          <div className="card">
            <h4>Exam facts</h4>
            <ul className="rules small">
              <li>Hash function: key → index, O(1). Good = deterministic + uniform spread. Bad → everything collides → O(N).</li>
              <li>Prime m stops keys with common factors from piling up.</li>
              <li>Linear → primary clustering. Quadratic → secondary clustering (same home ⇒ same path) and may miss empty slots. Double hashing ≈ uniform hashing.</li>
              <li>find skips empty-after-removal, stops at empty-from-start. insert may reuse either kind of empty.</li>
              <li>Aging: empty-after-removal slots pile up → searches slow down → rehash.</li>
              <li>Rehash: new m ≈ next prime ≥ 2m, re-insert every key (indices change).</li>
              <li>Chaining: avg chain = λ, insert O(1), find O(1 + λ).</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
