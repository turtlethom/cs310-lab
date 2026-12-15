import { useId } from 'react';
import type { MemCell, MemState } from '../lib/types';

// C++ memory as a picture: stack frames (and globals) on the left, heap blocks on the right,
// pointers as arrows. Heap blocks nothing points to are flagged as leaks; pointers into
// deleted blocks are drawn red and dashed (dangling).

const CH = 28; // cell height
const ROW = 36;
const NW = 74; // name column
const FX = 12;
const CW = 52; // heap cell (at least)
const textW = (s?: string) => (s ? s.length * 8.6 + 14 : 0);
const BGAP = 58;
const HROW = 92;

type Box = { x: number; y: number; w: number; h: number; side: 'stack' | 'heap' };

export function reachable(st: MemState): Set<string> {
  const blockOf = new Map<string, string>();
  for (const row of st.heap) for (const b of row) for (const c of b.cells) if (c.id) blockOf.set(c.id, b.id);
  const blocks = new Map(st.heap.flat().map((b) => [b.id, b]));
  const seen = new Set<string>();
  const todo: string[] = [];
  const visit = (to: string | null | undefined) => {
    if (!to) return;
    const bid = blocks.has(to) ? to : blockOf.get(to);
    if (bid && !seen.has(bid)) {
      seen.add(bid);
      todo.push(bid);
    }
  };
  for (const c of [...(st.globals ?? []), ...st.frames.flatMap((f) => f.cells)]) visit(c.to);
  while (todo.length) for (const c of blocks.get(todo.pop()!)!.cells) visit(c.to);
  return seen;
}

/** Heap blocks that are neither deleted nor reachable from any variable. */
export function leaks(st: MemState): string[] {
  const r = reachable(st);
  return st.heap.flat().filter((b) => !b.freed && !r.has(b.id)).map((b) => b.id);
}

export function MemView({ frames, heap, changed = [], globals, still = true }: MemState & { still?: boolean }) {
  const uid = useId().replace(/:/g, '');
  const ch = new Set(changed);
  const pos = new Map<string, Box>();
  const out: JSX.Element[] = [];
  const arrows: JSX.Element[] = [];
  const freed = new Set(heap.flat().filter((b) => b.freed).map((b) => b.id));
  const blockOf = new Map<string, string>();
  for (const row of heap) for (const b of row) for (const c of b.cells) if (c.id) blockOf.set(c.id, b.id);
  const leaked = new Set(leaks({ frames, heap, globals }));
  const VW = Math.max(70, ...[...(globals ?? []), ...frames.flatMap((f) => f.cells)].map((c) => textW(c.val)));
  const FW = NW + VW + 22;
  const HX = FX + FW + 96;
  const cw = (c: MemCell) => Math.max(CW, textW(c.val));

  // ---- left column: globals, then frames in call order ----
  let y = 26;
  const groups = [...(globals?.length ? [{ fn: 'globals (static area)', cells: globals, g: true }] : []), ...frames.map((f) => ({ ...f, g: false }))];
  const srcs: { c: MemCell; box: Box }[] = [];
  groups.forEach((g, gi) => {
    const h = 24 + Math.max(1, g.cells.length) * ROW + 4;
    const top = gi === groups.length - 1 && !g.g;
    out.push(
      <g key={`f${gi}`}>
        <rect x={FX} y={y} width={FW} height={h} rx={8} className={`mem-frame${g.g ? ' glob' : ''}${top ? ' top' : ''}`} />
        <text x={FX + 10} y={y + 16} className="mem-fn">
          {g.fn}
        </text>
      </g>,
    );
    g.cells.forEach((c, i) => {
      const box: Box = { x: FX + NW + 12, y: y + 24 + i * ROW, w: VW, h: CH, side: 'stack' };
      if (c.id) pos.set(c.id, box);
      srcs.push({ c, box });
      out.push(
        <text key={`n${gi}-${i}`} x={FX + NW + 6} y={box.y + 19} textAnchor="end" className="mem-name">
          {c.name}
        </text>,
      );
    });
    if (!g.cells.length)
      out.push(
        <text key={`e${gi}`} x={FX + 10} y={y + 44} className="mem-muted">
          (no variables)
        </text>,
      );
    y += h + 12;
  });
  const leftH = y;

  // ---- heap ----
  let hy = 26;
  let hw = 0;
  heap.forEach((row, ri) => {
    let x = HX;
    row.forEach((b) => {
      const w = b.cells.reduce((t, c) => t + cw(c), 0);
      const by = hy + 30;
      pos.set(b.id, { x, y: by, w, h: CH, side: 'heap' });
      const cls = `mem-block${b.freed ? ' freed' : ''}${leaked.has(b.id) ? ' leak' : ''}${ch.has(b.id) ? ' hl' : ''}`;
      out.push(
        <g key={b.id} className={cls}>
          <text x={x} y={hy + 10} className="mem-title">
            {b.freed ? `${b.title ?? ''} (deleted)` : leaked.has(b.id) ? `${b.title ?? ''} — leaked!` : b.title}
          </text>
          <rect x={x - 3} y={by - 3} width={w + 6} height={CH + 6} rx={5} className="mem-outline" />
        </g>,
      );
      let cx = x;
      b.cells.forEach((c, i) => {
        const box: Box = { x: cx, y: by, w: cw(c), h: CH, side: 'heap' };
        cx += box.w;
        if (c.id) pos.set(c.id, box);
        srcs.push({ c, box });
        if (c.name)
          out.push(
            <text key={`hn${b.id}-${i}`} x={box.x + box.w / 2} y={by - 6} textAnchor="middle" className="mem-cname">
              {c.name}
            </text>,
          );
      });
      x += w + BGAP;
    });
    hw = Math.max(hw, x - BGAP);
    hy += HROW;
    if (ri === heap.length - 1) hy += 0;
  });
  if (!heap.length)
    out.push(
      <text key="noheap" x={HX} y={56} className="mem-muted">
        (nothing allocated)
      </text>,
    );
  const W = Math.max(HX + 150, hw + 30);
  const H = Math.max(leftH, hy + 6, 100);

  // ---- cells and arrows ----
  srcs.forEach(({ c, box }, k) => {
    const isPtr = c.to !== undefined;
    const hl = (c.id && ch.has(c.id)) || false;
    const inFreed = box.side === 'heap' && c.id && freed.has(blockOf.get(c.id) ?? '');
    out.push(
      <rect key={`b${k}`} x={box.x} y={box.y} width={box.w} height={box.h} className={`mem-cell${c.alias ? ' alias' : ''}${hl ? ' hl' : ''}${inFreed ? ' freed' : ''}`} />,
    );
    if (c.alias) {
      out.push(
        <text key={`t${k}`} x={box.x + box.w / 2} y={box.y + 19} textAnchor="middle" className="mem-ref">
          &amp; alias
        </text>,
      );
    } else if (isPtr && c.to === null) {
      out.push(<line key={`t${k}`} x1={box.x + 5} y1={box.y + box.h - 5} x2={box.x + box.w - 5} y2={box.y + 5} className="nullslash" />);
    } else if (!isPtr) {
      out.push(
        <text key={`t${k}`} x={box.x + box.w / 2} y={box.y + 19} textAnchor="middle" className={c.val === '?' ? 'mem-val junk' : 'mem-val'}>
          {c.val ?? ''}
        </text>,
      );
    }
    const target = c.alias ?? c.to;
    if (!target) return;
    const t = pos.get(target);
    if (!t) return;
    const dangling = freed.has(target) || freed.has(blockOf.get(target) ?? '');
    const sx = box.x + box.w / 2;
    const sy = box.y + box.h / 2;
    let d: string;
    if (t.side === 'stack') {
      // loop out to the right of the stack and back into the target's right edge
      const tx = t.x + t.w + 2;
      const ty = t.y + t.h / 2;
      const bulge = 46 + Math.abs(ty - sy) * 0.25;
      d = `M ${sx} ${sy} C ${box.x + box.w + bulge} ${sy} ${tx + bulge} ${ty} ${tx + 6} ${ty}`;
    } else if (!blockOf.has(target) || t.x > sx) {
      // into the left edge of a block, or of a cell to the right
      const tx = t.x - 3;
      const ty = t.y + t.h / 2;
      const dx = Math.max(40, Math.abs(tx - sx) * 0.4);
      d = tx > sx ? `M ${sx} ${sy} C ${sx + dx} ${sy} ${tx - dx} ${ty} ${tx - 4} ${ty}` : `M ${sx} ${sy} C ${sx + 60} ${sy + 60} ${tx - 60} ${ty + 60} ${tx - 4} ${ty}`;
    } else {
      // into the top of a cell (e.g. a pointer to one array element)
      const tx = t.x + t.w / 2;
      const ty = t.y - 3;
      d = `M ${sx} ${sy} C ${sx} ${sy - 50} ${tx} ${ty - 50} ${tx} ${ty - 4}`;
    }
    const cls = `marrow${c.alias ? ' alias' : ''}${dangling ? ' dangling' : ''}${hl ? ' hl' : ''}`;
    const mk = dangling ? 'bad' : hl ? 'hl' : c.alias ? 'alias' : 'n';
    if (!c.alias) out.push(<circle key={`d${k}`} cx={sx} cy={sy} r={3.5} className={`mem-dot${dangling ? ' dangling' : ''}`} />);
    arrows.push(<path key={`a${k}`} d={d} className={cls} markerEnd={`url(#${uid}${mk})`} />);
    if (dangling)
      arrows.push(
        <text key={`dl${k}`} x={sx + 8} y={sy - 8} className="mem-dangle">
          dangling
        </text>,
      );
  });

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width={W} className={`mem-svg${still ? ' still' : ''}`} style={{ maxWidth: '100%' }} role="img" aria-label="memory diagram">
      <defs>
        {['n', 'hl', 'bad', 'alias'].map((k) => (
          <marker key={k} id={`${uid}${k}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" className={`mem-ah ${k}`} />
          </marker>
        ))}
      </defs>
      <text x={FX} y={14} className="mem-head">
        Stack (automatic variables)
      </text>
      <text x={HX} y={14} className="mem-head">
        Heap (new / delete)
      </text>
      <line x1={HX - 44} y1={4} x2={HX - 44} y2={H - 4} className="mem-divider" />
      {out}
      {arrows}
    </svg>
  );
}
