import { useState } from 'react';
import { SECTIONS, SORTS, SORT_FACTS, type Row } from '../lib/complexityTable';
import { T } from './graph/GraphKit';

const match = (q: string, ...parts: (string | undefined)[]) => !q || parts.some((p) => p?.toLowerCase().includes(q));

function Cell({ v, same }: { v: string | undefined; same: string }) {
  return v === undefined ? <td className="mono muted">{same}</td> : <td className="mono">{v}</td>;
}

function RowView({ r }: { r: Row }) {
  return (
    <tr>
      <td>{r.op}</td>
      <Cell v={r.best} same={r.worst} />
      <Cell v={r.avg} same={r.worst} />
      <td className="mono">
        <b>{r.worst}</b>
      </td>
      <td className="mono">{r.space}</td>
      <td className="small">{r.note && <T s={r.note} />}</td>
    </tr>
  );
}

export function ComplexityTablePage() {
  const [q, setQ] = useState('');
  const query = q.trim().toLowerCase();
  const sections = SECTIONS.map((s) => ({ ...s, rows: match(query, s.title) ? s.rows : s.rows.filter((r) => match(query, r.op, r.note)) })).filter((s) => s.rows.length);
  const sorts = SORTS.filter((s) => match(query, 'sorting', s.name, s.note));

  return (
    <div className="page wide">
      <header className="page-head">
        <h1>Every O(): Time & Space</h1>
        <p className="muted">
          Every data-structure method and algorithm in the course, with its best, average and worst time and the extra space it uses. Grey entries match the worst case. For the definition of O() and how to read loops, see the{' '}
          <a href="#bigocheat">Cheat Sheet</a>.
        </p>
        <ul className="small">
          <li>
            <b>Space</b> = the <i>extra</i> memory one call needs beyond the structure itself: a temp array, a queue, or the recursion stack (its maximum depth). <b>Storage</b> = memory for the whole structure.
          </li>
          <li>Best case is the luckiest input of size N (key at the head or root), not a small N. Amortized = averaged over a long sequence of operations.</li>
        </ul>
        <div className="row">
          <input className="nav-search" style={{ maxWidth: 320 }} placeholder="Filter: heap, remove, Dijkstra…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="row">
          {SECTIONS.map((s) => (
            <a key={s.id} className="chip linkchip" href={`#bigotable`} onClick={(e) => (e.preventDefault(), document.getElementById(`ct-${s.id}`)?.scrollIntoView({ behavior: 'smooth' }))}>
              {s.title.replace(/ \(.*$/, '')}
            </a>
          ))}
          <a className="chip linkchip" href="#bigotable" onClick={(e) => (e.preventDefault(), document.getElementById('ct-sorting')?.scrollIntoView({ behavior: 'smooth' }))}>
            Sorting
          </a>
        </div>
      </header>

      {sections.map((s) => (
        <div className="card" key={s.id} id={`ct-${s.id}`}>
          <h3>{s.title}</h3>
          <p className="small">
            <b>Storage:</b> <span className="mono">{s.storage}</span>
            {s.intro && <> · {s.intro}</>}
          </p>
          <div className="lg-table-wrap">
            <table className="ftable">
              <thead>
                <tr>
                  <th>operation</th>
                  <th>best</th>
                  <th>average</th>
                  <th>worst</th>
                  <th>extra space</th>
                  <th>why</th>
                </tr>
              </thead>
              <tbody>
                {s.rows.map((r) => (
                  <RowView key={r.op} r={r} />
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}

      {sorts.length > 0 && (
        <div className="card" id="ct-sorting">
          <h3>Sorting (N items)</h3>
          <div className="lg-table-wrap">
            <table className="ftable">
              <thead>
                <tr>
                  <th>algorithm</th>
                  <th>best</th>
                  <th>average</th>
                  <th>worst</th>
                  <th>extra space</th>
                  <th>stable</th>
                  <th>in place</th>
                  <th>why</th>
                </tr>
              </thead>
              <tbody>
                {sorts.map((s) => (
                  <tr key={s.name}>
                    <td>{s.name}</td>
                    <td className="mono">{s.best}</td>
                    <td className="mono">{s.avg}</td>
                    <td className="mono">
                      <b>{s.worst}</b>
                    </td>
                    <td className="mono">{s.space}</td>
                    <td>{s.stable ? 'yes' : 'no'}</td>
                    <td>{s.inPlace ? 'yes' : 'no'}</td>
                    <td className="small">{s.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="small">
            {SORT_FACTS.map((f) => (
              <li key={f}>
                <T s={f} />
              </li>
            ))}
          </ul>
        </div>
      )}

      {!sections.length && !sorts.length && <p className="muted">Nothing matches “{q}”.</p>}
    </div>
  );
}
