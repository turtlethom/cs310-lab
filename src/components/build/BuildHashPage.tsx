import { useState } from 'react';
import { home, h2, type Method } from '../../lib/hash';
import { EAR, EFS, curFormula, curOp, curSlot, hApply, hCheck, hExpected, hashFollowups, makeHashTask, methodName, type HBState, type HMove } from '../../lib/build/hash';
import type { Mcq } from '../../lib/build/quiz';
import { Chips, DoneBox, Followups, Instruction, ScoreLine, StepLog, useCoach } from './Coach';

function Table({ s, wrong }: { s: HBState; wrong: boolean }) {
  const cur = s.done ? -1 : curSlot(s);
  return (
    <div className="bh-table">
      {s.cells.map((c, j) => {
        const order = s.trail.indexOf(j);
        const cls = ['bh-cell', c === null ? 'efs' : c === 'DEL' ? 'ear' : 'key', j === cur && 'cur', j === cur && wrong && 'wrong', order >= 0 && 'seen'].filter(Boolean).join(' ');
        return (
          <div key={j} className="bh-col">
            <div className="arr-idx">{j}</div>
            <div className={cls}>
              {c === null ? <span className="bh-tag">empty</span> : c === 'DEL' ? <span className="bh-tag">DEL</span> : c}
            </div>
            <div className="bh-order">{order >= 0 ? `#${order + 1}` : j === cur ? `#${s.trail.length + 1}` : ''}</div>
          </div>
        );
      })}
    </div>
  );
}

const OPNAME = { insert: 'insert', find: 'find', remove: 'remove' } as const;

export function BuildHashPage() {
  const c = useCoach();
  const [method, setMethod] = useState<Method>('linear');
  const [m, setM] = useState(11);
  const [s, setS] = useState<HBState>(() => makeHashTask('linear', 11));
  const [wrong, setWrong] = useState(false);
  const [qs, setQs] = useState<Mcq[]>([]);

  const fresh = (me = method, mm = m) => {
    c.reset();
    setS(makeHashTask(me, mm));
    setWrong(false);
    setQs([]);
  };
  const commit = (next: HBState) => {
    setS(next);
    setWrong(false);
    if (next.done) setQs(hashFollowups(next));
  };
  const move = (mv: HMove) => {
    if (s.done) return;
    const msg = hCheck(s, mv);
    if (msg) {
      c.miss(msg);
      setWrong(true);
      return;
    }
    c.good();
    commit(hApply(s, mv));
  };

  const op = curOp(s);
  const j = curSlot(s);
  const cell = s.cells[j];
  const hintText = () => {
    const e = hExpected(s);
    const desc = cell === null ? EFS : cell === 'DEL' ? EAR : `holding ${cell}`;
    const what: Record<HMove, string> = {
      next: 'keep probing',
      found: 'found it',
      notfound: `stop: not in the table (${EFS} ends a search)`,
      here: 'put the key here (insert reuses either kind of empty slot)',
      markDel: `found it: mark the slot ${EAR} (DEL)`,
      markNil: '',
    };
    return `Slot ${j} is ${desc} → ${what[e]}.`;
  };
  const showMe = () => {
    c.showHint(`Last step: ${hintText()}`);
    commit(hApply(s, hExpected(s)));
  };

  const R = s.R;
  const conv =
    s.method === 'linear' ? '(h(k) + i) mod m' : s.method === 'quadratic' ? '(h(k) + i²) mod m' : `(h(k) + i·h₂(k)) mod m, h₂(k) = ${R} − (k mod ${R})`;

  const buttons =
    op.op === 'insert' ? (
      <>
        <button onClick={() => move('next')}>Keep probing →</button>
        <button className="bh-btn write" onClick={() => move('here')}>
          Put {op.key} here
        </button>
      </>
    ) : (
      <>
        <button onClick={() => move('next')}>Keep probing →</button>
        {op.op === 'find' ? (
          <button className="bh-btn write" onClick={() => move('found')}>
            Found it ✓
          </button>
        ) : (
          <>
            <button className="bh-btn ear" onClick={() => move('markDel')}>
              Found: make it {EAR}
            </button>
            <button className="bh-btn efs" onClick={() => move('markNil')}>
              Found: make it {EFS}
            </button>
          </>
        )}
        <button className="bh-btn stop" onClick={() => move('notfound')}>
          Stop: not in the table
        </button>
      </>
    );

  return (
    <div className="page wide">
      <header className="page-head">
        <h1>Build It: Hash Tables (the two empties)</h1>
        <p className="muted">
          Open addressing has two kinds of empty slot: <b>{EFS}</b> (NIL: nothing was ever stored there) and <b>{EAR}</b> (DELETE, a tombstone: a key used to be there). Every operation below lands on one of the rules. At each probe, you decide what happens.
        </p>
      </header>

      <div className="card controls">
        <div className="row">
          <Chips
            value={method}
            options={[
              { id: 'linear', label: 'linear probing' },
              { id: 'quadratic', label: 'quadratic probing' },
              { id: 'double', label: 'double hashing' },
            ]}
            onChange={(v) => {
              setMethod(v);
              fresh(v);
            }}
          />
          <Chips
            value={String(m) as '11' | '13'}
            options={[
              { id: '11', label: 'm = 11' },
              { id: '13', label: 'm = 13' },
            ]}
            onChange={(v) => {
              setM(Number(v));
              fresh(method, Number(v));
            }}
          />
          <button className="primary" onClick={() => fresh()}>
            🎲 New table
          </button>
        </div>
      </div>

      <div className="trav-grid ll-grid">
        <div className="card">
          <p className="build-q">
            m = {s.m}, h(k) = k mod {s.m}, {methodName(s.method)}: probe i = {conv}. The table was built by inserting {s.built.join(', ')}. Now run the operations on the right, in order.
          </p>
          {!s.done ? (
            <Instruction c={c} onHint={() => c.showHint(hintText())} onShow={showMe} actions={buttons}>
              <b>
                {OPNAME[op.op]}({op.key})
              </b>{' '}
              — probe i = {s.i}: {curFormula(s)}
              {s.i === 0 && (
                <span className="muted">
                  {' '}
                  (h({op.key}) = {op.key} mod {s.m} = {home(op.key, s.m)}
                  {s.method === 'double' ? `, h₂ = ${R} − (${op.key} mod ${R}) = ${h2(op.key, R)}` : ''})
                </span>
              )}
              . Slot {j} is {cell === null ? EFS : cell === 'DEL' ? EAR : `holding ${cell}`}. What happens?
            </Instruction>
          ) : (
            <DoneBox>
              All four operations done. <ScoreLine c={c} />
            </DoneBox>
          )}

          <Table s={s} wrong={wrong} />
          <p className="muted small legend-list center">
            <span className="sw bh-efs" /> {EFS} (NIL) <span className="sw bh-ear" /> {EAR} (DELETE / tombstone) <span className="sw bh-cur" /> probing now · #n = probe order
          </p>

          {s.done && (
            <>
              <Followups qs={qs} />
              <div className="row">
                <button className="primary" onClick={() => fresh()}>
                  Next table →
                </button>
              </div>
            </>
          )}
        </div>

        <div className="side">
          <div className="card">
            <h4>Operations</h4>
            <ol className="bh-ops">
              {s.ops.map((o, k) => {
                const r = s.results[k];
                return (
                  <li key={k} className={!s.done && k === s.k ? 'on' : r ? 'done' : ''}>
                    <span className="mono">
                      {o.op}({o.key})
                    </span>
                    {r && <span className="muted small"> → {o.op === 'insert' ? `slot ${r.at}` : r.at >= 0 ? (o.op === 'remove' ? `slot ${r.at} is now DEL` : `slot ${r.at}`) : 'not found'}, {r.probes} probe{r.probes === 1 ? '' : 's'}</span>}
                  </li>
                );
              })}
            </ol>
          </div>
          <div className="card">
            <h4>The rules</h4>
            <table className="rt bh-rules">
              <thead>
                <tr>
                  <th />
                  <th>{EFS}</th>
                  <th>{EAR}</th>
                  <th>other key</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>
                    <b>find</b>
                  </td>
                  <td>stop: not found</td>
                  <td>keep going</td>
                  <td>keep going</td>
                </tr>
                <tr>
                  <td>
                    <b>remove</b>
                  </td>
                  <td>stop: not found</td>
                  <td>keep going</td>
                  <td>keep going (if it’s the key: mark it {EAR})</td>
                </tr>
                <tr>
                  <td>
                    <b>insert</b>
                  </td>
                  <td>put it here</td>
                  <td>put it here (reuse)</td>
                  <td>keep going</td>
                </tr>
              </tbody>
            </table>
            <ul className="rules small">
              <li>
                Why two empties? If remove left {EFS}, any key that had probed past that slot would become unfindable.
              </li>
              <li>
                Aging: {EAR} slots pile up, {EFS} slots get rare, and unsuccessful searches get long. Rehash re-inserts the live keys into a fresh table, so the tombstones are gone.
              </li>
              <li>
                A careful insert first makes sure the key isn’t already in the table (that check runs until {EFS}), but the key still goes into the <i>first</i> empty slot of either kind on its path.
              </li>
              <li>Chaining needs none of this: remove just unlinks the node.</li>
            </ul>
          </div>
          <StepLog lines={s.log} />
        </div>
      </div>
    </div>
  );
}
