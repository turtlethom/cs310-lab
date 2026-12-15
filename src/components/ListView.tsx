import { useId, type CSSProperties } from 'react';
import type { Flavor, LState } from '../lib/listAnim';

// ---------- drawing ----------
const H = 46;
const DW = 54;
const FW = 28;
const GAP = 58;
const X0 = 34;
const Y = 112;
const LOWY = 232;

const nodeW = (f: Flavor) => (f.doubly ? 2 * FW + DW : DW + FW);

type ViewProps = {
  st: LState;
  f: Flavor;
  changed?: string[];
  selected?: number | null;
  onNode?: (id: number) => void;
  /** a still picture for a question: plain `d` attributes, height fitted to what is drawn */
  still?: boolean;
};

export function ListView({ st, f, changed = [], selected, onNode, still }: ViewProps) {
  const uid = useId().replace(/:/g, '');
  const M = (k: string) => (still ? `url(#${uid}${k})` : `url(#${k})`);
  // animated paths use the CSS `d` property so they can transition; still ones use the attribute
  const dp = (d: string) => (still ? { d } : { style: { d: `path("${d}")` } as CSSProperties });
  const W = nodeW(f);
  const ch = new Set(changed);
  const idx = (id: number) => st.order.indexOf(id);
  const X = (id: number) => X0 + idx(id) * (W + GAP);
  const Yof = (id: number) => (st.nodes[id]?.low ? LOWY : Y);
  const width = Math.max(420, X0 * 2 + st.order.length * (W + GAP));
  const anyLow = st.order.some((id) => st.nodes[id]?.low);
  const anyVar = Object.values(st.vars).some((v) => v !== null && st.nodes[v]);
  const height = still ? (anyLow ? LOWY + H + (anyVar ? 64 : 12) : Y + H + (anyVar ? 64 : 40)) : 350;
  const ids = st.order.filter((id) => st.nodes[id]);

  const nextPath = (a: number, b: number) => {
    const sx = X(a) + W - FW / 2;
    const sy = Yof(a) + H * 0.38;
    const tx = X(b);
    const ty = Yof(b) + H * 0.38;
    const diff = idx(b) - idx(a);
    if (diff === 1 && sy === ty) return `M ${sx} ${sy} C ${sx + 25} ${sy} ${tx - 25} ${ty} ${tx - 2} ${ty}`;
    if (sy !== ty) return `M ${sx} ${sy} C ${sx + 40} ${sy} ${tx - 40} ${ty} ${tx - 2} ${ty}`;
    const lift = 50 + 14 * Math.abs(diff - 1);
    return `M ${sx} ${sy} C ${sx + 30} ${sy - lift} ${tx - 30} ${ty - lift} ${tx - 2} ${ty}`;
  };
  const prevPath = (a: number, b: number) => {
    const sx = X(a) + FW / 2;
    const sy = Yof(a) + H * 0.7;
    const tx = X(b) + W;
    const ty = Yof(b) + H * 0.7;
    const diff = idx(a) - idx(b);
    if (diff === 1 && sy === ty) return `M ${sx} ${sy} C ${sx - 25} ${sy} ${tx + 25} ${ty} ${tx + 2} ${ty}`;
    if (sy !== ty) return `M ${sx} ${sy} C ${sx - 40} ${sy} ${tx + 40} ${ty} ${tx + 2} ${ty}`;
    const drop = 50 + 14 * Math.abs(diff - 1);
    return `M ${sx} ${sy} C ${sx - 30} ${sy + drop} ${tx + 30} ${ty + drop} ${tx + 2} ${ty}`;
  };

  // head / tail labels
  const both = st.head !== null && st.head === st.tail;
  const topLabel = (name: 'head' | 'tail', target: number | null, shift: number) => {
    const on = ch.has(name);
    if (target === null || !st.nodes[target])
      return (
        <g key={name} className={`plabel top${on ? ' hl' : ''}`} style={{ transform: `translate(${X0 + (name === 'tail' ? 150 : 0)}px, 0px)` }}>
          <rect x={0} y={10} width={44} height={22} rx={6} />
          <text x={22} y={25} textAnchor="middle">
            {name}
          </text>
          <text x={52} y={25} className="nulltext">
            = nullptr
          </text>
        </g>
      );
    const cx = X(target) + W / 2 + shift;
    return (
      <g key={name}>
        <path className={`parrow${on ? ' hl' : ''}`} {...dp(`M ${cx} 32 C ${cx} 60 ${cx} 70 ${cx} ${Yof(target) - 3}`)} markerEnd={on ? M('ah-hl') : M('ah')} />
        <g className={`plabel top${on ? ' hl' : ''}`} style={{ transform: `translate(${cx - 22}px, 0px)` }}>
          <rect x={0} y={10} width={44} height={22} rx={6} />
          <text x={22} y={25} textAnchor="middle">
            {name}
          </text>
        </g>
      </g>
    );
  };

  // local variables below their node
  const vars = Object.entries(st.vars).filter(([, v]) => v !== null && st.nodes[v]) as [string, number][];
  const byNode = new Map<number, string[]>();
  for (const [k, v] of vars) byNode.set(v, [...(byNode.get(v) ?? []), k]);

  return (
    <svg viewBox={`0 0 ${width} ${height}`} width={width} className={still ? 'll-svg still' : 'll-svg'} style={{ maxWidth: '100%' }}>
      <defs>
        <marker id={still ? uid + 'ah' : 'ah'} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" className="ah" />
        </marker>
        <marker id={still ? uid + 'ah-hl' : 'ah-hl'} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" className="ah hl" />
        </marker>
        <marker id={still ? uid + 'ah-prev' : 'ah-prev'} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" className="ah prev" />
        </marker>
      </defs>
      {topLabel('head', st.head, both ? -16 : 0)}
      {f.tail && topLabel('tail', st.tail, both ? 16 : 0)}

      {ids.map((id) => {
        const n = st.nodes[id];
        const out: JSX.Element[] = [];
        if (n.next !== null && st.nodes[n.next]) {
          const on = ch.has(`next:${id}`);
          out.push(<path key={`n${id}`} className={`larrow${on ? ' hl' : ''}`} {...dp(nextPath(id, n.next))} markerEnd={on ? M('ah-hl') : M('ah')} />);
        }
        if (f.doubly && n.prev !== null && st.nodes[n.prev]) {
          const on = ch.has(`prev:${id}`);
          out.push(<path key={`p${id}`} className={`larrow prev${on ? ' hl' : ''}`} {...dp(prevPath(id, n.prev))} markerEnd={on ? M('ah-hl') : M('ah-prev')} />);
        }
        return out;
      })}

      {ids.map((id) => {
        const n = st.nodes[id];
        const x = X(id);
        const y = Yof(id);
        const dx = f.doubly ? FW : 0;
        return (
          <g
            key={id}
            className={`lnode${n.doomed ? ' doomed' : ''}${n.low && !n.doomed ? ' fresh' : ''}${n.val === 'dummy' ? ' dummy' : ''}${selected === id ? ' sel' : ''}${onNode && n.val !== 'dummy' ? ' clickable' : ''}`}
            style={{ transform: `translate(${x}px, ${y}px)` }}
            onClick={onNode && n.val !== 'dummy' ? () => onNode(id) : undefined}
          >
            <g className="pop">
              {f.doubly && (
                <g>
                  <rect x={0} y={0} width={FW} height={H} className={`field${ch.has(`prev:${id}`) ? ' hl' : ''}`} />
                  {n.prev === null && <line x1={4} y1={H - 6} x2={FW - 4} y2={6} className="nullslash" />}
                  {n.prev !== null && <circle cx={FW / 2} cy={H * 0.7} r={3} className="dot prev" />}
                </g>
              )}
              <rect x={dx} y={0} width={DW} height={H} className={`field data${ch.has(`data:${id}`) ? ' hl' : ''}`} />
              <text x={dx + DW / 2} y={H / 2 + 6} textAnchor="middle" className={n.val === 'dummy' ? 'dtext' : 'vtext'}>
                {n.val === 'dummy' ? 'dummy' : n.val}
              </text>
              <rect x={dx + DW} y={0} width={FW} height={H} className={`field${ch.has(`next:${id}`) ? ' hl' : ''}`} />
              {n.next === null && <line x1={dx + DW + 4} y1={H - 6} x2={dx + DW + FW - 4} y2={6} className="nullslash" />}
              {n.next !== null && <circle cx={dx + DW + FW / 2} cy={H * 0.38} r={3} className="dot" />}
            </g>
          </g>
        );
      })}

      {[...byNode.entries()].flatMap(([id, names]) =>
        names.map((name, j) => {
          const cx = X(id) + W / 2 + (j - (names.length - 1) / 2) * 50;
          const ny = Yof(id) + H;
          const ly = ny + 34;
          const on = ch.has(`var:${name}`);
          return (
            <g key={`v-${name}`}>
              <path className={`parrow var${on ? ' hl' : ''}`} {...dp(`M ${cx} ${ly} C ${cx} ${ly - 12} ${X(id) + W / 2} ${ny + 14} ${X(id) + W / 2} ${ny + 3}`)} markerEnd={on ? M('ah-hl') : M('ah')} />
              <g className={`plabel var${on ? ' hl' : ''}`} style={{ transform: `translate(${cx - 22}px, ${ly}px)` }}>
                <rect x={0} y={0} width={44} height={22} rx={11} />
                <text x={22} y={15} textAnchor="middle">
                  {name}
                </text>
              </g>
            </g>
          );
        }),
      )}
    </svg>
  );
}

