// Small graph algorithms used by the final-exam study guide and questions, so every
// traced order, time, distance and tree in the text is computed, not hand-traced.
// Convention everywhere: neighbors are examined in alphabetical order, and ties in a
// priority queue go to the alphabetically first vertex (edge "A-C" before "D-E").

export type Edge = [string, string, number?];
export type Graph = { vertices: string[]; edges: Edge[]; directed: boolean };

/** Neighbors of u, alphabetical, with weights. */
export function adj(g: Graph, u: string): { v: string; w: number }[] {
  const out: { v: string; w: number }[] = [];
  for (const [a, b, w = 1] of g.edges) {
    if (a === u) out.push({ v: b, w });
    else if (!g.directed && b === u) out.push({ v: a, w });
  }
  return out.sort((x, y) => x.v.localeCompare(y.v));
}

export function bfs(g: Graph, s: string) {
  const dist: Record<string, number> = { [s]: 0 };
  const parent: Record<string, string | null> = { [s]: null };
  const order: string[] = [];
  const queueSnapshots: string[][] = [];
  const q = [s];
  while (q.length) {
    queueSnapshots.push([...q]);
    const u = q.shift()!;
    order.push(u);
    for (const { v } of adj(g, u)) {
      if (v in dist) continue;
      dist[v] = dist[u] + 1;
      parent[v] = u;
      q.push(v);
    }
  }
  return { order, dist, parent, queueSnapshots };
}

export type EdgeKind = 'tree' | 'back' | 'forward' | 'cross';

/** DFS over every vertex (outer loop alphabetical), times start at 1. */
export function dfs(g: Graph, start?: string) {
  const color: Record<string, 'white' | 'gray' | 'black'> = {};
  const d: Record<string, number> = {};
  const f: Record<string, number> = {};
  const parent: Record<string, string | null> = {};
  const kinds: { u: string; v: string; kind: EdgeKind }[] = [];
  const order: string[] = [];
  let t = 0;
  for (const v of g.vertices) color[v] = 'white';
  const visit = (u: string) => {
    color[u] = 'gray';
    d[u] = ++t;
    order.push(u);
    for (const { v } of adj(g, u)) {
      if (!g.directed && parent[u] === v && color[v] === 'gray') continue; // the edge we came in on
      if (color[v] === 'white') {
        parent[v] = u;
        kinds.push({ u, v, kind: 'tree' });
        visit(v);
      } else if (color[v] === 'gray') kinds.push({ u, v, kind: 'back' });
      else if (g.directed) kinds.push({ u, v, kind: d[u] < d[v] ? 'forward' : 'cross' });
    }
    color[u] = 'black';
    f[u] = ++t;
  };
  const rest = g.vertices.filter((v) => v !== start).sort();
  for (const v of start ? [start, ...rest] : rest)
    if (color[v] === 'white') {
      parent[v] = null;
      visit(v);
    }
  return { d, f, parent, kinds, order };
}

export function dijkstra(g: Graph, s: string) {
  const dist: Record<string, number> = {};
  const pred: Record<string, string | null> = {};
  for (const v of g.vertices) {
    dist[v] = Infinity;
    pred[v] = null;
  }
  dist[s] = 0;
  const done = new Set<string>();
  const order: string[] = [];
  /** one row per extraction: the vertex removed and every distance after relaxing its edges */
  const rows: { u: string; dist: Record<string, number>; relaxed: string[] }[] = [];
  while (done.size < g.vertices.length) {
    const u = g.vertices
      .filter((v) => !done.has(v) && dist[v] < Infinity)
      .sort((a, b) => dist[a] - dist[b] || a.localeCompare(b))[0];
    if (!u) break;
    done.add(u);
    order.push(u);
    const relaxed: string[] = [];
    for (const { v, w } of adj(g, u)) {
      if (done.has(v)) continue;
      if (dist[u] + w < dist[v]) {
        dist[v] = dist[u] + w;
        pred[v] = u;
        relaxed.push(v);
      }
    }
    rows.push({ u, dist: { ...dist }, relaxed });
  }
  return { dist, pred, order, rows };
}

export function pathTo(pred: Record<string, string | null>, v: string): string[] {
  const p: string[] = [];
  for (let x: string | null = v; x !== null; x = pred[x]) p.unshift(x);
  return p;
}

const ename = (u: string, v: string) => (u < v ? `${u}-${v}` : `${v}-${u}`);

export function kruskal(g: Graph) {
  const sorted = [...g.edges].sort((a, b) => (a[2] ?? 1) - (b[2] ?? 1) || ename(a[0], a[1]).localeCompare(ename(b[0], b[1])));
  const comp: Record<string, string> = Object.fromEntries(g.vertices.map((v) => [v, v]));
  const find = (x: string): string => (comp[x] === x ? x : (comp[x] = find(comp[x])));
  const steps: { edge: string; w: number; accepted: boolean }[] = [];
  const tree: string[] = [];
  let total = 0;
  for (const [u, v, w = 1] of sorted) {
    if (tree.length === g.vertices.length - 1) break;
    const a = find(u);
    const b = find(v);
    const ok = a !== b;
    if (ok) {
      comp[a] = b;
      tree.push(ename(u, v));
      total += w;
    }
    steps.push({ edge: ename(u, v), w, accepted: ok });
  }
  return { steps, tree, total };
}

export function prim(g: Graph, s: string) {
  const inTree = new Set([s]);
  const added: { edge: string; w: number }[] = [];
  let total = 0;
  while (inTree.size < g.vertices.length) {
    let best: { u: string; v: string; w: number } | null = null;
    for (const [a, b, w = 1] of g.edges) {
      const crosses = inTree.has(a) !== inTree.has(b);
      if (!crosses) continue;
      const [u, v] = inTree.has(a) ? [a, b] : [b, a];
      if (!best || w < best.w || (w === best.w && ename(u, v) < ename(best.u, best.v))) best = { u, v, w };
    }
    if (!best) break;
    inTree.add(best.v);
    added.push({ edge: ename(best.u, best.v), w: best.w });
    total += best.w;
  }
  return { added, total };
}

/** Adjacency matrix as rows of 0/1 (or weights). */
export function matrix(g: Graph): number[][] {
  const idx = Object.fromEntries(g.vertices.map((v, i) => [v, i]));
  const m = g.vertices.map(() => g.vertices.map(() => 0));
  for (const [u, v, w = 1] of g.edges) {
    m[idx[u]][idx[v]] = w;
    if (!g.directed) m[idx[v]][idx[u]] = w;
  }
  return m;
}
