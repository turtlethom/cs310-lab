import { useId } from 'react';
import type { Figure, Key, OpenCell, TreeNode } from '../lib/types';
import type { LState } from '../lib/listAnim';
import { ListView } from './ListView';
import { MemView } from './MemView';

type Placed = { n: TreeNode; x: number; y: number; w: number };

const labelOf = (n: TreeNode) => n.label ?? String(n.key);

export function TreeFigure({ root, highlight = [], caption, edgeLabels }: { root: TreeNode | null; highlight?: Key[]; caption?: string; edgeLabels?: boolean }) {
  if (!root) return <div className="figure muted">(empty tree)</div>;
  const placed: Placed[] = [];
  let col = 0;
  let maxDepth = 0;
  const slot = Math.max(40, ...collect(root).map((n) => labelOf(n).length * 8 + 16));
  // x = inorder position, y = depth
  const walk = (n: TreeNode | null, d: number) => {
    if (!n) return;
    const p: Placed = { n, x: 0, y: d, w: Math.max(34, labelOf(n).length * 8 + 14) };
    walk(n.left, d + 1);
    p.x = col++;
    maxDepth = Math.max(maxDepth, d);
    placed.push(p);
    walk(n.right, d + 1);
  };
  walk(root, 0);
  const pos = new Map<TreeNode, Placed>(placed.map((p) => [p.n, p]));
  const X = (c: number) => 20 + slot / 2 + c * slot;
  const Y = (d: number) => 26 + d * 62;
  const W = 40 + col * slot;
  const H = 52 + maxDepth * 62;
  const hl = new Set(highlight.map(String));
  const edges: JSX.Element[] = [];
  for (const p of placed) {
    for (const [c, s] of [
      [p.n.left, 0],
      [p.n.right, 1],
    ] as const) {
      if (!c) continue;
      const q = pos.get(c)!;
      const on = hl.has(String(p.n.key)) && hl.has(String(c.key));
      edges.push(
        <g key={`e-${String(p.n.key)}-${s}`}>
          <line x1={X(p.x)} y1={Y(p.y)} x2={X(q.x)} y2={Y(q.y)} className={on ? 'edge on' : 'edge'} />
          {edgeLabels && (
            <text x={(X(p.x) + X(q.x)) / 2 + (s ? 8 : -8)} y={(Y(p.y) + Y(q.y)) / 2} className="edge-label" textAnchor="middle">
              {s}
            </text>
          )}
        </g>,
      );
    }
  }
  return (
    <figure className="figure">
      <svg viewBox={`0 0 ${W} ${H}`} width={W} style={{ maxWidth: '100%' }} role="img" aria-label={caption ?? 'tree'}>
        {edges}
        {placed.map((p) => {
          const on = hl.has(String(p.n.key));
          const leaf = !p.n.left && !p.n.right;
          return (
            <g key={`n-${String(p.n.key)}`}>
              <rect x={X(p.x) - p.w / 2} y={Y(p.y) - 16} width={p.w} height={32} rx={16} className={`node${on ? ' on' : ''}${edgeLabels && leaf ? ' leaf' : ''}`} />
              <text x={X(p.x)} y={Y(p.y) + 5} textAnchor="middle" className="node-text">
                {labelOf(p.n)}
              </text>
            </g>
          );
        })}
      </svg>
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}

function collect(t: TreeNode | null): TreeNode[] {
  return t ? [t, ...collect(t.left), ...collect(t.right)] : [];
}

export function ArrayFigure({ cells, marks = {}, caption }: { cells: (Key | null)[]; marks?: Record<number, string>; caption?: string }) {
  return (
    <figure className="figure">
      <div className="arr">
        {cells.map((c, i) => (
          <div className="arr-col" key={i}>
            <div className="arr-idx">{i}</div>
            <div className={`arr-cell${c === null ? ' empty' : ''}`}>{c === null ? '' : c}</div>
            <div className="arr-mark">{marks[i] ?? ''}</div>
          </div>
        ))}
      </div>
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}

export function TableFigure({ head, rows, caption }: { head?: string[]; rows: string[][]; caption?: string }) {
  return (
    <figure className="figure">
      <table className="ftable">
        {head && (
          <thead>
            <tr>
              {head.map((h, i) => (
                <th key={i}>{h}</th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) => (
                <td key={j}>{c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}

export function HashFigure({ chains, cells, highlight = [], caption }: { chains?: Key[][]; cells?: OpenCell[]; highlight?: number[]; caption?: string }) {
  const n = chains ? chains.length : cells!.length;
  return (
    <figure className="figure">
      <div className="hfig">
        {Array.from({ length: n }, (_, i) => {
          const hl = highlight.includes(i);
          if (chains)
            return (
              <div className="hrow" key={i}>
                <span className="hidx">{i}</span>
                <span className={`hbucket${hl ? ' on' : ''}`}>{chains[i].length ? '•' : '/'}</span>
                {chains[i].map((k, j) => (
                  <span key={j} className="hchain">
                    <span className="harrow">→</span>
                    <span className="hlink">{k}</span>
                  </span>
                ))}
              </div>
            );
          const c = cells![i];
          return (
            <div className="hrow" key={i}>
              <span className="hidx">{i}</span>
              <span className={`hcell${c === null ? ' nil' : c === 'DEL' ? ' del' : ''}${hl ? ' on' : ''}`}>{c === null ? '' : c === 'DEL' ? 'DEL' : c}</span>
            </div>
          );
        })}
      </div>
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}

/** A heap as a tree (key = index, so equal values are fine) above its array. */
export function heapTree(arr: number[], i = 0): TreeNode | null {
  if (i >= arr.length) return null;
  return { key: i, label: String(arr[i]), left: heapTree(arr, 2 * i + 1), right: heapTree(arr, 2 * i + 2) };
}

export function HeapFigure({ arr, highlight = [], caption }: { arr: number[]; highlight?: number[]; caption?: string }) {
  return (
    <div>
      <TreeFigure root={heapTree(arr)} highlight={highlight} />
      <ArrayFigure cells={arr} marks={Object.fromEntries(highlight.map((h) => [h, '▲']))} caption={caption} />
    </div>
  );
}

const R = 17;

/** A small graph: circles at fixed positions, straight edges, arrows when directed, weights at the middle. */
export function GraphFigure({ nodes, edges, directed, highlight = [], hot = [], marks = {}, caption }: Extract<Figure, { kind: 'graph' }>) {
  const id = useId().replace(/:/g, '');
  const pts = Object.values(nodes);
  const minX = Math.min(...pts.map((p) => p[0])) - R - 8;
  const minY = Math.min(...pts.map((p) => p[1])) - R - 8;
  const W = Math.max(...pts.map((p) => p[0])) - minX + R + 8;
  const H = Math.max(...pts.map((p) => p[1])) - minY + R + (Object.keys(marks).length ? 24 : 8);
  const on = new Set(highlight.map((e) => e.split('-').sort().join('-')));
  const hotSet = new Set(hot);
  const has = (u: string, v: string) => edges.some(([a, b]) => a === u && b === v);
  return (
    <figure className="figure">
      <svg viewBox={`${minX} ${minY} ${W} ${H}`} width={W} style={{ maxWidth: '100%' }} role="img" aria-label={caption ?? 'graph'}>
        <defs>
          {['n', 'on'].map((k) => (
            <marker key={k} id={`${id}-${k}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0,0 L10,5 L0,10 z" style={{ fill: k === 'on' ? 'var(--hl)' : 'var(--muted)' }} />
            </marker>
          ))}
        </defs>
        {edges.map(([u, v, w], i) => {
          const [x1, y1] = nodes[u];
          const [x2, y2] = nodes[v];
          const len = Math.hypot(x2 - x1, y2 - y1) || 1;
          const ux = (x2 - x1) / len;
          const uy = (y2 - y1) / len;
          // two directed edges u→v and v→u: push each to its own side
          const off = directed && has(v, u) ? 6 : 0;
          const ox = -uy * off;
          const oy = ux * off;
          const lit = on.has([u, v].sort().join('-'));
          const mx = (x1 + x2) / 2 + ox - uy * 11;
          const my = (y1 + y2) / 2 + oy + ux * 11;
          return (
            <g key={i}>
              <line
                x1={x1 + ux * R + ox}
                y1={y1 + uy * R + oy}
                x2={x2 - ux * (R + (directed ? 2 : 0)) + ox}
                y2={y2 - uy * (R + (directed ? 2 : 0)) + oy}
                className={lit ? 'edge on' : 'edge'}
                markerEnd={directed ? `url(#${id}-${lit ? 'on' : 'n'})` : undefined}
              />
              {w !== undefined && (
                <text x={mx} y={my + 4} textAnchor="middle" className="gweight">
                  {w}
                </text>
              )}
            </g>
          );
        })}
        {Object.entries(nodes).map(([k, [x, y]]) => (
          <g key={k}>
            <circle cx={x} cy={y} r={R} className={`node${hotSet.has(k) ? ' on' : ''}`} />
            <text x={x} y={y + 5} textAnchor="middle" className="node-text">
              {k}
            </text>
            {marks[k] && (
              <text x={x} y={y + R + 14} textAnchor="middle" className="gmark">
                {marks[k]}
              </text>
            )}
          </g>
        ))}
      </svg>
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}

/** A still linked list: indices in the figure become node ids 1, 2, … */
export function ListFigure({ nodes, head, tail = null, doubly, hasTail, vars = {}, changed = [], caption }: Extract<Figure, { kind: 'list' }>) {
  const id = (i: number | null | undefined) => (i === null || i === undefined ? null : i + 1);
  const st: LState = {
    nodes: Object.fromEntries(nodes.map((n, i) => [i + 1, { id: i + 1, val: n.val, next: id(n.next), prev: id(n.prev), low: n.low, doomed: n.doomed }])),
    order: nodes.map((_, i) => i + 1),
    head: id(head),
    tail: id(tail),
    vars: Object.fromEntries(Object.entries(vars).map(([k, v]) => [k, id(v)])),
  };
  const ch = changed.map((c) => c.replace(/:(\d+)$/, (_, d) => `:${Number(d) + 1}`));
  return (
    <figure className="figure">
      <ListView st={st} f={{ doubly: !!doubly, tail: !!hasTail || tail !== null, dummy: false }} changed={ch} still />
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}

export function FigureView({ f }: { f: Figure }) {
  switch (f.kind) {
    case 'tree':
      return <TreeFigure {...f} />;
    case 'array':
      return <ArrayFigure {...f} />;
    case 'table':
      return <TableFigure {...f} />;
    case 'hash':
      return <HashFigure {...f} />;
    case 'heap':
      return <HeapFigure {...f} />;
    case 'graph':
      return <GraphFigure {...f} />;
    case 'list':
      return <ListFigure {...f} />;
    case 'mem':
      return (
        <figure className="figure">
          <MemView frames={f.frames} heap={f.heap} changed={f.changed} globals={f.globals} />
          {f.caption && <figcaption>{f.caption}</figcaption>}
        </figure>
      );
  }
}
