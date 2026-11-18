import type { Figure, Key, OpenCell, TreeNode } from '../lib/types';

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
  }
}
