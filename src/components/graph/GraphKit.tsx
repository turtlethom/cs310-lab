// Shared pieces of the animated Graphs and MST pages: a graph drawing whose vertices and
// edges take a css class each, a step player around it, and a few small helpers.
import { useId, type ReactNode } from 'react';
import { ekey, type Step } from '../../lib/graphSteps';
import type { Graph } from '../../lib/graph';
import { CodePanel, PlayerBar, useStepper } from '../Player';

export type Ex = { g: Graph; pos: Record<string, [number, number]> };
const R = 18;

const ARROWS: Record<string, string> = {
  base: 'var(--muted)',
  tree: 'var(--accent)',
  ok: 'var(--ok)',
  bad: 'var(--bad)',
  back: 'var(--bad)',
  forward: 'var(--warn)',
  cross: 'var(--muted)',
  cand: 'var(--accent)',
  best: 'var(--hl)',
  dim: 'var(--muted)',
};

export function LiveGraph({
  ex,
  nodes = {},
  edges = {},
  marks = {},
  onNode,
  onEdge,
  scale = 1,
}: {
  ex: Ex;
  nodes?: Record<string, string>;
  edges?: Record<string, string>;
  marks?: Record<string, string>;
  onNode?: (v: string) => void;
  onEdge?: (u: string, v: string) => void;
  scale?: number;
}) {
  const id = useId().replace(/:/g, '');
  const { pos, g } = ex;
  const pts = Object.values(pos);
  const minX = Math.min(...pts.map((p) => p[0])) - R - 30;
  const minY = Math.min(...pts.map((p) => p[1])) - R - 12;
  const W = Math.max(...pts.map((p) => p[0])) - minX + R + 30;
  const H = Math.max(...pts.map((p) => p[1])) - minY + R + 28;
  const has = (u: string, v: string) => g.edges.some(([a, b]) => a === u && b === v);
  const kindOf = (cls: string) => cls.split(' ').find((c) => c in ARROWS) ?? 'base';
  return (
    <svg viewBox={`${minX} ${minY} ${W} ${H}`} width={W * scale} className="lg" style={{ maxWidth: '100%' }} role="img" aria-label="graph">
      <defs>
        {Object.entries(ARROWS).map(([k, c]) => (
          <marker key={k} id={`${id}-${k}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" style={{ fill: c }} />
          </marker>
        ))}
      </defs>
      {g.edges.map(([u, v, w], i) => {
        const [x1, y1] = pos[u];
        const [x2, y2] = pos[v];
        const len = Math.hypot(x2 - x1, y2 - y1) || 1;
        const ux = (x2 - x1) / len;
        const uy = (y2 - y1) / len;
        const off = g.directed && has(v, u) ? 7 : 0;
        const ox = -uy * off;
        const oy = ux * off;
        const cls = edges[ekey(g.directed, u, v)] ?? '';
        const mx = (x1 + x2) / 2 + ox - uy * 12;
        const my = (y1 + y2) / 2 + oy + ux * 12;
        const line = {
          x1: x1 + ux * R + ox,
          y1: y1 + uy * R + oy,
          x2: x2 - ux * (R + (g.directed ? 3 : 0)) + ox,
          y2: y2 - uy * (R + (g.directed ? 3 : 0)) + oy,
        };
        return (
          <g key={i} className={onEdge ? 'lg-click' : undefined} onClick={onEdge ? () => onEdge(u, v) : undefined}>
            <line {...line} className={`edge ${cls}`} markerEnd={g.directed ? `url(#${id}-${kindOf(cls)})` : undefined} />
            {onEdge && <line {...line} className="lg-hit" />}
            {w !== undefined && (
              <text x={mx} y={my + 4} textAnchor="middle" className={`gweight ${cls}`}>
                {w}
              </text>
            )}
          </g>
        );
      })}
      {Object.entries(pos).map(([k, [x, y]]) => (
        <g key={k} className={onNode ? 'lg-click' : undefined} onClick={onNode ? () => onNode(k) : undefined}>
          <circle cx={x} cy={y} r={R} className={`node ${nodes[k] ?? 'white'}`} />
          <text x={x} y={y + 5} textAnchor="middle" className={`node-text ${nodes[k] ?? ''}`}>
            {k}
          </text>
          {marks[k] && (
            <text x={x} y={y + R + 15} textAnchor="middle" className="gmark">
              {marks[k]}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}

export type LegendItem = [kind: 'node' | 'edge', cls: string, label: string];

export function Legend({ items }: { items: LegendItem[] }) {
  return (
    <div className="lg-legend">
      {items.map(([k, cls, label]) => (
        <span key={cls + label}>
          <svg width={k === 'node' ? 18 : 30} height="18">
            {k === 'node' ? <circle cx="9" cy="9" r="7" className={`node ${cls}`} /> : <line x1="2" y1="9" x2="28" y2="9" className={`edge ${cls}`} />}
          </svg>
          {label}
        </span>
      ))}
    </div>
  );
}

/** Markdown-ish *italic* → <i>. */
export function T({ s }: { s: string }) {
  return (
    <>
      {s.split(/(\*[^*]+\*)/).map((p, i) =>
        p.startsWith('*') && p.endsWith('*') ? <i key={i}>{p.slice(1, -1)}</i> : <span key={i}>{p}</span>,
      )}
    </>
  );
}

export function StepTable({ table }: { table: NonNullable<Step['table']> }) {
  return (
    <div className="lg-table-wrap">
      <table className="ftable lg-table">
        <thead>
          <tr>
            {table.head.map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((r, i) => (
            <tr key={i} className={i === table.hot ? 'hot' : r.some((c) => c.startsWith('skip') || c === 'never checked') ? 'faded' : ''}>
              {r.map((c, j) => (
                <td key={j} className={c === 'added' ? 'good' : c.startsWith('skip') ? 'bad-text' : undefined}>
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function PanelsView({ panels }: { panels: Step['panels'] }) {
  return (
    <>
      {panels.map((p) => (
        <div className="lg-panel" key={p.title}>
          <h4>{p.title}</h4>
          <div className="lg-cells">{p.items.length ? p.items.map((x, i) => <span key={i}>{x}</span>) : <span className="muted empty">{p.empty ?? '—'}</span>}</div>
        </div>
      ))}
    </>
  );
}

/** Watch an algorithm: graph + message + table on the left, code + queue/stack on the right. */
export function AlgoPlayer({ ex, steps, code, legend, tableTitle }: { ex: Ex; steps: Step[]; code: string[]; legend: LegendItem[]; tableTitle?: string }) {
  const p = useStepper(steps, false);
  const s = p.step;
  return (
    <div className="trav-grid">
      <div>
        <div className="card">
          <div className="lg-stage">
            <LiveGraph ex={ex} nodes={s.nodes} edges={s.edges} marks={s.marks} />
          </div>
          <Legend items={legend} />
          <PlayerBar p={p} />
          <div className="lg-msg">
            <p>
              <T s={s.msg} />
            </p>
            {s.why && (
              <p className="lg-why">
                <b>Why: </b>
                <T s={s.why} />
              </p>
            )}
          </div>
          <p className="muted small">← → arrow keys step back and forward.</p>
        </div>
        {s.table && (
          <div className="card">
            <h4>{tableTitle ?? 'Table'}</h4>
            <StepTable table={s.table} />
          </div>
        )}
      </div>
      <div className="side">
        <div className="card">
          <h4>Pseudo-code</h4>
          <CodePanel lines={code} on={s.line} />
        </div>
        <div className="card">
          <PanelsView panels={s.panels} />
        </div>
      </div>
    </div>
  );
}

/** Tap-to-reveal concept checks. */
export function Checks({ items }: { items: [q: string, a: ReactNode][] }) {
  return (
    <div className="card">
      <h3>Concept checks</h3>
      <p className="muted small">Answer in your head first, then open it.</p>
      {items.map(([q, a]) => (
        <details key={q} className="lg-check">
          <summary>
            <T s={q} />
          </summary>
          <div>{typeof a === 'string' ? <T s={a} /> : a}</div>
        </details>
      ))}
    </div>
  );
}

export function Chips<V extends string>({ label, value, options, onChange }: { label: string; value: V; options: [V, string][]; onChange: (v: V) => void }) {
  return (
    <div className="row">
      <span>{label}</span>
      {options.map(([v, name]) => (
        <button key={v} className={value === v ? 'chip on' : 'chip'} onClick={() => onChange(v)}>
          {name}
        </button>
      ))}
    </div>
  );
}
