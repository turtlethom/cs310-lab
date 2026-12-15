// Step-by-step traces of BFS, DFS, Dijkstra, Kruskal and Prim for the animated
// "Graphs" and "Minimum Spanning Trees" Learn pages. Same conventions as graph.ts
// (neighbors alphabetical, ties to the alphabetically first), and graphSteps.test.ts
// checks every trace against graph.ts.
import { adj, type Graph } from './graph';

/** Edge id used by the drawing: "u>v" if directed, "u-v" (sorted) if undirected. */
export const ekey = (directed: boolean, u: string, v: string) => (directed ? `${u}>${v}` : u < v ? `${u}-${v}` : `${v}-${u}`);
const ename = (u: string, v: string) => (u < v ? `${u}–${v}` : `${v}–${u}`);
const inf = (x: number) => (x === Infinity ? '∞' : String(x));
const set = (xs: Iterable<string>) => `{${[...xs].sort().join(', ')}}`;

export type Panel = { title: string; items: string[]; empty?: string; note?: string };
export type Step = {
  /** highlighted pseudo-code line */
  line: number;
  /** what happens in this step */
  msg: string;
  /** the idea behind it */
  why?: string;
  /** css class per vertex (white, gray, black, cur, intree, g0…g4) */
  nodes: Record<string, string>;
  /** css class per edge id (tree, ok, bad, back, forward, cross, cand, best, dim, now) */
  edges: Record<string, string>;
  marks: Record<string, string>;
  panels: Panel[];
  table?: { head: string[]; rows: string[][]; hot?: number };
};

// ============================== BFS ==============================

export const BFS_CODE = [
  'BFS(G, s):',
  '  color s gray; s.dist = 0; Q.enqueue(s)',
  '  while Q is not empty:',
  '    u = Q.dequeue()',
  '    for each neighbor v of u:     // alphabetical',
  '      if v is white:',
  '        color v gray; v.dist = u.dist + 1',
  '        v.parent = u; Q.enqueue(v)',
  '    color u black                 // u is finished',
];

export function bfsSteps(g: Graph, s: string): Step[] {
  const color: Record<string, string> = Object.fromEntries(g.vertices.map((v) => [v, 'white']));
  const dist: Record<string, number> = {};
  const tree = new Set<string>();
  const order: string[] = [];
  const q: string[] = [];
  const steps: Step[] = [];
  const snap = (line: number, msg: string, why?: string, cur?: string, look?: [string, string, string]) => {
    const nodes = { ...color };
    if (cur) nodes[cur] = 'cur';
    const edges: Record<string, string> = {};
    for (const e of tree) edges[e] = 'tree';
    if (look) edges[ekey(g.directed, look[0], look[1])] = `${look[2]} now`;
    steps.push({
      line,
      msg,
      why,
      nodes,
      edges,
      marks: Object.fromEntries(Object.entries(dist).map(([v, d]) => [v, `d=${d}`])),
      panels: [
        { title: 'Queue (front → back)', items: [...q], empty: '(empty)' },
        { title: 'Visit (dequeue) order', items: [...order], empty: '—' },
      ],
    });
  };

  color[s] = 'gray';
  dist[s] = 0;
  q.push(s);
  snap(1, `Start at ${s}: color it gray (discovered), set its distance to 0, and put it in the queue.`, 'White = not seen yet. Gray = discovered, waiting in the queue. Black = finished (all its neighbors looked at).');
  while (q.length) {
    const u = q.shift()!;
    order.push(u);
    snap(
      3,
      `Dequeue ${u} (distance ${dist[u]}). It is at the front of the queue: the oldest discovered vertex still waiting.`,
      'FIFO is the whole trick. Every vertex at distance k is enqueued before any vertex at distance k + 1, so BFS finishes a whole level before it starts the next one.',
      u,
    );
    for (const { v } of adj(g, u)) {
      if (color[v] === 'white') {
        color[v] = 'gray';
        dist[v] = dist[u] + 1;
        tree.add(ekey(g.directed, u, v));
        q.push(v);
        snap(
          7,
          `${u}${g.directed ? '→' : '–'}${v}: ${v} is white → discover it. ${v}.dist = ${dist[u]} + 1 = ${dist[v]}, parent = ${u}, enqueue ${v}.`,
          `${ename(u, v)} becomes a BFS-tree edge. ${v}'s distance is already final: no later vertex is closer to ${s} than ${u}, so nothing could find ${v} with fewer edges.`,
          u,
          [u, v, 'ok'],
        );
      } else {
        snap(
          5,
          `${u}${g.directed ? '→' : '–'}${v}: ${v} is already ${color[v] === 'gray' ? 'gray (waiting in the queue)' : color[v] === 'cur' ? 'being processed' : 'black (finished)'} → skip it.`,
          'Vertices are marked when they are *discovered*, not when they are dequeued. That stops a vertex from being enqueued twice, and stops cycles from looping forever.',
          u,
          [u, v, 'bad'],
        );
      }
    }
    color[u] = 'black';
    snap(8, `${u} is finished: all of its neighbors have been looked at. Color it black.`);
  }
  const missed = g.vertices.filter((v) => !(v in dist));
  snap(
    2,
    `The queue is empty, so BFS is done. Visit order: ${order.join(' ')}.${missed.length ? ` ${missed.join(', ')} ${missed.length > 1 ? 'are' : 'is'} not reachable from ${s}, so ${missed.length > 1 ? 'they stay' : 'it stays'} white.` : ''}`,
    'The highlighted edges are the BFS tree. Each d is the fewest edges from the source, so BFS solves shortest paths when there are no weights. Each vertex is enqueued once and each adjacency list is scanned once: O(V + E).',
  );
  return steps;
}

// ============================== DFS ==============================

export const DFS_CODE = [
  'DFS(G):',
  '  for each vertex u (alphabetical):',
  '    if u is white: VISIT(u)',
  'VISIT(u):',
  '  color u gray; u.dis = ++time',
  '  for each neighbor v of u:',
  '    if v is white: v.parent = u; VISIT(v)   // tree edge',
  '    else: classify u→v: back / forward / cross',
  '  color u black; u.finish = ++time',
];

export function dfsSteps(g: Graph, start?: string): Step[] {
  const color: Record<string, string> = Object.fromEntries(g.vertices.map((v) => [v, 'white']));
  const d: Record<string, number> = {};
  const f: Record<string, number> = {};
  const parent: Record<string, string | null> = {};
  const kinds: Record<string, string> = {};
  const stack: string[] = [];
  const order: string[] = [];
  const steps: Step[] = [];
  let t = 0;
  const arrow = g.directed ? '→' : '–';
  const snap = (line: number, msg: string, why?: string, cur?: string, look?: [string, string, string]) => {
    const nodes = { ...color };
    if (cur) nodes[cur] = 'cur';
    const edges: Record<string, string> = { ...kinds };
    if (look) edges[ekey(g.directed, look[0], look[1])] = `${look[2]} now`;
    steps.push({
      line,
      msg,
      why,
      nodes,
      edges,
      marks: Object.fromEntries(Object.keys(d).map((v) => [v, `${d[v]}/${f[v] ?? ''}`])),
      panels: [
        { title: 'Call stack (top first)', items: [...stack].reverse().map((x) => `VISIT(${x})`), empty: '(empty)' },
        { title: 'Discovery order', items: [...order], empty: '—' },
        { title: 'time', items: [String(t)] },
      ],
    });
  };
  const visit = (u: string) => {
    color[u] = 'gray';
    d[u] = ++t;
    order.push(u);
    stack.push(u);
    snap(4, `Discover ${u} at time ${t}: color it gray and push VISIT(${u}) on the stack.`, 'Gray = its call is still running (it is on the stack). The number under a vertex is dis/finish.', u);
    for (const { v } of adj(g, u)) {
      const k = ekey(g.directed, u, v);
      if (!g.directed && parent[u] === v && color[v] === 'gray') {
        snap(5, `${u}–${v}: that is the edge we just came down from ${v}, so skip it.`, 'In an undirected graph every edge is in both lists. Going back up to the parent is not a cycle.', u, [u, v, 'tree']);
        continue;
      }
      if (color[v] === 'white') {
        parent[v] = u;
        kinds[k] = 'tree';
        snap(6, `${u}${arrow}${v}: ${v} is white → tree edge. Go deeper into ${v} right away.`, `DFS does not finish ${u}'s other neighbors first. It dives into ${v} and comes back to ${u} later. That is the "depth" in depth-first.`, u, [u, v, 'tree']);
        visit(v);
        snap(5, `VISIT(${v}) returned, so we are back in ${u}. Continue with ${u}'s next neighbor.`, `This is the backtracking: popping the stack brings us back to the deepest vertex that may still have white neighbors.`, u);
      } else if (color[v] === 'gray') {
        kinds[k] = 'back';
        const cyc = [...stack.slice(stack.indexOf(v)), v];
        snap(
          7,
          `${u}${arrow}${v}: ${v} is gray, so it is still on the stack: an ancestor of ${u}. This is a back edge, so there is a cycle: ${cyc.join(' → ')}.`,
          'Back edge ⇔ cycle. Gray = an ancestor, because only the vertices on the current root-to-u path are gray.',
          u,
          [u, v, 'back'],
        );
      } else if (g.directed) {
        const fw = d[u] < d[v];
        kinds[k] = fw ? 'forward' : 'cross';
        snap(
          7,
          fw
            ? `${u}→${v}: ${v} is black and was discovered after ${u} (${d[u]} < ${d[v]}). It is a descendant of ${u} that is already finished, so this is a forward edge.`
            : `${u}→${v}: ${v} is black and was discovered before ${u} (${d[v]} < ${d[u]}). It is in a branch that is already finished, so this is a cross edge.`,
          fw ? `Forward edge = a shortcut to a descendant reached another way. Times nest: ${u} ${d[u]}/… contains ${v} ${d[v]}/${f[v]}.` : `Cross edge = neither ancestor nor descendant. Times are disjoint: ${v} ${d[v]}/${f[v]} ended before ${u} started at ${d[u]}.`,
          u,
          [u, v, fw ? 'forward' : 'cross'],
        );
      } else {
        snap(7, `${u}–${v}: ${v} is black. This edge was already classified from ${v}'s side, as a back edge.`, 'Undirected graphs only have tree and back edges.', u, [u, v, kinds[k] ?? 'back']);
      }
    }
    color[u] = 'black';
    f[u] = ++t;
    stack.pop();
    snap(
      8,
      `${u} has no more neighbors: finish it at time ${t}, color it black and pop it off the stack.`,
      `Parenthesis rule: every vertex discovered between ${u}.dis = ${d[u]} and ${u}.finish = ${t} is a descendant of ${u}, and its own dis/finish interval lies inside ${d[u]}/${t}.`,
    );
  };
  const rest = g.vertices.filter((v) => v !== start).sort();
  let first = true;
  for (const v of start ? [start, ...rest] : rest) {
    if (color[v] !== 'white') continue;
    if (first) snap(1, `Outer loop: every vertex starts white. Start a DFS tree at ${v}.`, 'The outer loop is what makes DFS cover the whole graph, even the parts that can’t be reached from the first vertex.');
    else snap(2, `Back in the outer loop: ${v} is still white, so start a new DFS tree at ${v}.`, 'That is why DFS gives a *forest*: vertices not reachable from earlier roots start their own tree.');
    first = false;
    parent[v] = null;
    visit(v);
  }
  snap(1, `Every vertex is black, so DFS is done. Discovery order: ${order.join(' ')}.`, 'O(V + E): each vertex is visited once and each adjacency list is scanned once. Back edges = cycles; sorting by decreasing finish time gives a topological order (for a DAG).');
  return steps;
}

// ============================== Dijkstra ==============================

export const DIJ_CODE = [
  'DIJKSTRA(G, s):',
  '  for each v: v.dist = ∞; v.pred = nil',
  '  s.dist = 0; Q = min-heap of all vertices by dist',
  '  while Q is not empty:',
  '    u = Q.extractMin()        // u.dist is now final',
  '    for each edge (u, v) with weight w:',
  '      if u.dist + w < v.dist:  // RELAX',
  '        v.dist = u.dist + w; v.pred = u',
  '        Q.decreaseKey(v, v.dist)',
];

export function dijkstraSteps(g: Graph, s: string): Step[] {
  const V = g.vertices;
  const dist: Record<string, number> = Object.fromEntries(V.map((v) => [v, Infinity]));
  const pred: Record<string, string | null> = Object.fromEntries(V.map((v) => [v, null]));
  dist[s] = 0;
  const done = new Set<string>();
  const order: string[] = [];
  const rows: string[][] = [['(start)', ...V.map((v) => inf(dist[v])), '—']];
  const steps: Step[] = [];
  const arrow = g.directed ? '→' : '–';
  const snap = (line: number, msg: string, why?: string, cur?: string, look?: [string, string, string]) => {
    const nodes: Record<string, string> = {};
    for (const v of V) nodes[v] = done.has(v) ? 'black' : dist[v] < Infinity ? 'gray' : 'white';
    if (cur) nodes[cur] = 'cur';
    const edges: Record<string, string> = {};
    for (const v of V) if (pred[v]) edges[ekey(g.directed, pred[v]!, v)] = 'tree';
    if (look) edges[ekey(g.directed, look[0], look[1])] = `${look[2]} now`;
    const pq = V.filter((v) => !done.has(v)).sort((a, b) => dist[a] - dist[b] || a.localeCompare(b));
    steps.push({
      line,
      msg,
      why,
      nodes,
      edges,
      marks: Object.fromEntries(V.map((v) => [v, inf(dist[v])])),
      panels: [
        { title: 'Min-priority queue (smallest first)', items: pq.map((v) => `${v}:${inf(dist[v])}`), empty: '(empty)' },
        { title: 'Finished (extraction order)', items: order.map((v) => `${v}:${dist[v]}`), empty: '—' },
      ],
      table: { head: ['extract', ...V, 'improved'], rows: rows.map((r) => [...r]), hot: rows.length - 1 },
    });
  };
  snap(2, `Start: ${s}.dist = 0, every other vertex ∞, no preds. Every vertex goes into a min-heap keyed by dist.`, 'dist[v] is the best distance found *so far* (a tentative distance). It only goes down, and becomes final when v leaves the heap.');
  while (true) {
    const u = V.filter((v) => !done.has(v) && dist[v] < Infinity).sort((a, b) => dist[a] - dist[b] || a.localeCompare(b))[0];
    if (!u) break;
    done.add(u);
    order.push(u);
    const others = V.filter((v) => !done.has(v) && dist[v] < Infinity);
    snap(
      4,
      `Extract-min → ${u} (dist ${dist[u]}). It has the smallest tentative distance, so ${u}.dist = ${dist[u]} is final.`,
      others.length
        ? `Why is it final? Every other vertex still in the heap has dist ≥ ${dist[u]} (${others.map((v) => `${v}:${dist[v]}`).join(', ')}). Any other route to ${u} would have to pass through one of them and then add edges that weigh ≥ 0, so it can’t come out below ${dist[u]}. A negative edge breaks exactly this argument.`
        : `Nothing else in the heap has a finite distance, so nothing can beat ${dist[u]}.`,
      u,
    );
    const improved: string[] = [];
    for (const { v, w } of adj(g, u)) {
      if (done.has(v)) {
        snap(5, `${u}${arrow}${v}: ${v} is already finished, so skip it.`, 'A finished vertex never changes again.', u, [u, v, 'dim']);
        continue;
      }
      const nd = dist[u] + w;
      if (nd < dist[v]) {
        const old = dist[v];
        const op = pred[v];
        dist[v] = nd;
        pred[v] = u;
        improved.push(v);
        snap(
          7,
          `Relax ${u}${arrow}${v}: ${dist[u]} + ${w} = ${nd} < ${inf(old)} → improve it. ${v}.dist = ${nd}, ${v}.pred = ${u}, decrease-key.`,
          old === Infinity ? `This is the first path found to ${v}.` : `${v} had ${old} (via ${op}). Going through ${u} is shorter, so its pred switches from ${op} to ${u}, and the old pred edge is no longer in the tree.`,
          u,
          [u, v, 'ok'],
        );
      } else {
        snap(6, `Relax ${u}${arrow}${v}: ${dist[u]} + ${w} = ${nd}, which is not < ${dist[v]} → no change.`, `A failed relax is normal: ${v} already has a path that is at least as short.`, u, [u, v, 'bad']);
      }
    }
    rows.push([`${u} (${dist[u]})`, ...V.map((v) => inf(dist[v])), improved.join(', ') || 'none']);
    snap(5, `Done with ${u}'s edges. This row of the table: the distances after extracting ${u}.`, 'Reading a Dijkstra table: one row per extraction; a number goes down only when a relax succeeds; a vertex’s number is frozen once it has been extracted.', u);
  }
  const missed = V.filter((v) => dist[v] === Infinity);
  snap(
    3,
    `The heap is empty${missed.length ? ` (${missed.join(', ')} unreachable, still ∞)` : ''}. Final distances: ${V.map((v) => `${v}=${inf(dist[v])}`).join(', ')}.`,
    `The highlighted pred edges form the shortest-paths tree. To read a path, follow pred backwards to ${s}, e.g. ${(() => {
      const far = [...order].reverse()[0];
      const p: string[] = [];
      for (let x: string | null = far; x !== null; x = pred[x]) p.unshift(x);
      return `${far}: ${p.join(' → ')} (${dist[far]})`;
    })()}. Time with a binary heap: O((V + E) log V).`,
  );
  return steps;
}

// ============================== Kruskal ==============================

export const KRUSKAL_CODE = [
  'KRUSKAL(G):',
  '  sort the edges by weight, smallest first',
  '  make every vertex its own tree     // union-find',
  '  for each edge (u, v) in sorted order:',
  '    if FIND(u) ≠ FIND(v):            // different trees',
  '      add (u, v) to the MST; UNION(u, v)',
  '    else: skip it                    // would make a cycle',
  '    stop once the MST has V − 1 edges',
];

export const GROUPS = 5;

/** path between a and b using only the given undirected edges */
function forestPath(edges: [string, string][], a: string, b: string): string[] | null {
  const prev: Record<string, string | null> = { [a]: null };
  const q = [a];
  while (q.length) {
    const x = q.shift()!;
    if (x === b) break;
    for (const [p, r] of edges)
      for (const [y, z] of [
        [p, r],
        [r, p],
      ])
        if (y === x && !(z in prev)) {
          prev[z] = x;
          q.push(z);
        }
  }
  if (!(b in prev)) return null;
  const path: string[] = [];
  for (let x: string | null = b; x !== null; x = prev[x]) path.unshift(x);
  return path;
}

export function kruskalSteps(g: Graph): Step[] {
  const V = g.vertices;
  const sorted = [...g.edges].map(([u, v, w = 1]) => ({ u, v, w })).sort((a, b) => a.w - b.w || ename(a.u, a.v).localeCompare(ename(b.u, b.v)));
  const label: Record<string, string> = Object.fromEntries(V.map((v) => [v, v]));
  const colorOf: Record<string, number> = {};
  let nextColor = 0;
  const status: string[] = sorted.map(() => 'waiting');
  const tree: [string, string][] = [];
  let total = 0;
  const steps: Step[] = [];
  const comps = () => {
    const m: Record<string, string[]> = {};
    for (const v of V) (m[label[v]] ??= []).push(v);
    return Object.values(m).sort((a, b) => b.length - a.length || a[0].localeCompare(b[0]));
  };
  const members = (x: string) => V.filter((v) => label[v] === label[x]);
  const snap = (line: number, msg: string, why?: string, hot?: number) => {
    const nodes: Record<string, string> = {};
    for (const v of V) nodes[v] = label[v] in colorOf ? `g${colorOf[label[v]] % GROUPS}` : 'white';
    const edges: Record<string, string> = {};
    for (const [a, b] of tree) edges[ekey(false, a, b)] = 'tree';
    if (hot !== undefined) {
      const e = sorted[hot];
      edges[ekey(false, e.u, e.v)] = `${status[hot] === 'added' ? 'ok' : 'bad'} now`;
    }
    steps.push({
      line,
      msg,
      why,
      nodes,
      edges,
      marks: {},
      panels: [
        { title: `Trees right now (${comps().length})`, items: comps().map((c) => set(c)) },
        { title: `MST edges (${tree.length} of ${V.length - 1}), total ${total}`, items: tree.map(([a, b]) => ename(a, b)), empty: '—' },
      ],
      table: { head: ['#', 'edge', 'weight', 'result'], rows: sorted.map((e, i) => [String(i + 1), ename(e.u, e.v), String(e.w), status[i]]), hot },
    });
  };
  snap(1, `Sort all ${sorted.length} edges by weight (the table). Every vertex starts as its own one-vertex tree: ${V.length} trees.`, 'Kruskal never cares where an edge is in the graph. It only asks one thing about each edge, cheapest first: does it join two *different* trees?');
  for (let i = 0; i < sorted.length; i++) {
    if (tree.length === V.length - 1) {
      for (let j = i; j < sorted.length; j++) status[j] = 'never checked';
      snap(7, `The MST already has ${tree.length} = V − 1 edges, so stop. The remaining ${sorted.length - i} edge${sorted.length - i > 1 ? 's are' : ' is'} never checked. Total weight ${total}.`, 'A spanning tree on V vertices always has exactly V − 1 edges. Once you have them, everything is one tree, and any further edge would close a cycle.');
      return steps;
    }
    const { u, v, w } = sorted[i];
    if (label[u] !== label[v]) {
      const A = members(u);
      const B = members(v);
      status[i] = 'added';
      tree.push([u, v]);
      total += w;
      const [lu, lv] = [label[u], label[v]];
      const keep = lu in colorOf ? lu : lv in colorOf ? lv : lu;
      if (!(keep in colorOf)) colorOf[keep] = nextColor++;
      for (const x of V) if (label[x] === lu || label[x] === lv) label[x] = keep;
      snap(
        5,
        `${ename(u, v)} (${w}): ${u} is in ${set(A)} and ${v} is in ${set(B)}. They are different trees, so this edge can’t close a cycle. Add it and merge them into ${set([...A, ...B])}.`,
        `Why is it safe? Every edge lighter than ${w} has already been dealt with, so ${ename(u, v)} is the cheapest edge leaving ${set(A)}. That is the cut property: the cheapest edge crossing any split of the vertices belongs to a minimum spanning tree.`,
        i,
      );
    } else {
      status[i] = 'skip: cycle';
      const p = forestPath(tree, u, v)!;
      snap(
        6,
        `${ename(u, v)} (${w}): ${u} and ${v} are already in the same tree, joined by ${p.join('–')}. Adding it would close the cycle ${[...p, u].join('–')}. Skip it.`,
        `Cycle property: every other edge on that cycle was added earlier, so it weighs ≤ ${w}. ${ename(u, v)} is the heaviest edge on the cycle, and the heaviest edge on a cycle is never needed.`,
        i,
      );
    }
  }
  snap(7, `All edges checked: ${tree.length} edges, total ${total}.`, tree.length < V.length - 1 ? 'Fewer than V − 1 edges: the graph was not connected, so this is a minimum spanning *forest*.' : undefined);
  return steps;
}

// ============================== Prim ==============================

export const PRIM_CODE = [
  'PRIM(G, r):',
  '  T = {r}',
  '  while T does not have all V vertices:',
  '    look at every edge with exactly one end in T   // the cut',
  '    pick the cheapest one, (u, v) with u in T',
  '    add v and the edge (u, v) to T',
];

/** cheapest edge connecting each outside vertex to T ("key" in the heap version) */
export function primKeys(g: Graph, T: Set<string>) {
  const key: Record<string, number> = {};
  const via: Record<string, string> = {};
  for (const v of g.vertices) if (!T.has(v)) key[v] = Infinity;
  for (const [a, b, w = 1] of g.edges) {
    if (T.has(a) === T.has(b)) continue;
    const [i, o] = T.has(a) ? [a, b] : [b, a];
    if (w < key[o] || (w === key[o] && i < via[o])) {
      key[o] = w;
      via[o] = i;
    }
  }
  return { key, via };
}

/** edges with exactly one end in T, cheapest first (ties alphabetical) */
export function crossing(g: Graph, T: Set<string>) {
  return g.edges
    .filter(([a, b]) => T.has(a) !== T.has(b))
    .map(([a, b, w = 1]) => (T.has(a) ? { u: a, v: b, w } : { u: b, v: a, w }))
    .sort((x, y) => x.w - y.w || ename(x.u, x.v).localeCompare(ename(y.u, y.v)));
}

export function primSteps(g: Graph, r: string): Step[] {
  const T = new Set([r]);
  const tree: [string, string][] = [];
  let total = 0;
  const steps: Step[] = [];
  const snap = (line: number, msg: string, why: string | undefined, cand: boolean, cur?: string) => {
    const nodes: Record<string, string> = {};
    for (const v of g.vertices) nodes[v] = T.has(v) ? 'intree' : 'white';
    if (cur) nodes[cur] = 'cur';
    const edges: Record<string, string> = {};
    for (const [a, b] of g.edges) if (T.has(a) && T.has(b)) edges[ekey(false, a, b)] = 'dim';
    for (const [a, b] of tree) edges[ekey(false, a, b)] = 'tree';
    const cr = crossing(g, T);
    if (cand) {
      cr.forEach((e, i) => (edges[ekey(false, e.u, e.v)] = i === 0 ? 'best now' : 'cand'));
    }
    const { key, via } = primKeys(g, T);
    steps.push({
      line,
      msg,
      why,
      nodes,
      edges,
      marks: Object.fromEntries(Object.entries(key).map(([v, k]) => [v, k === Infinity ? 'key ∞' : `key ${k} (${via[v]})`])),
      panels: [
        { title: 'Edges crossing the cut (cheapest first)', items: cr.map((e) => `${ename(e.u, e.v)}:${e.w}`), empty: '(none)' },
        { title: `Tree T (${T.size} of ${g.vertices.length}), total ${total}`, items: [set(T), ...tree.map(([a, b]) => ename(a, b))] },
      ],
    });
  };
  snap(1, `Start the tree with ${r}. T = {${r}}.`, `The key under each outside vertex is the cheapest edge connecting it to T (∞ = no edge to T yet). The heap version of Prim keeps exactly these keys in a min-heap.`, false);
  while (T.size < g.vertices.length) {
    const cr = crossing(g, T);
    if (!cr.length) break;
    const best = cr[0];
    const ties = cr.filter((e) => e.w === best.w).slice(1);
    const inside = g.edges.filter(([a, b]) => T.has(a) && T.has(b) && !tree.some(([x, y]) => ename(x, y) === ename(a, b)));
    snap(
      3,
      `The cut: T = ${set(T)} versus everything else. ${cr.length} edge${cr.length > 1 ? 's cross' : ' crosses'} it: ${cr.map((e) => `${ename(e.u, e.v)} (${e.w})`).join(', ')}. The cheapest is ${ename(best.u, best.v)} (${best.w}).${ties.length ? ` (It ties with ${ties.map((e) => ename(e.u, e.v)).join(', ')}; take the alphabetically first. Either choice gives an MST of the same weight.)` : ''}`,
      `Cut property: the cheapest edge crossing a cut is safe to add.${inside.length ? ` Edges with both ends already in T (${inside.map(([a, b]) => ename(a, b)).join(', ')}) are faded out: adding one would close a cycle.` : ''}`,
      true,
    );
    T.add(best.v);
    tree.push([best.u, best.v]);
    total += best.w;
    const { key } = primKeys(g, T);
    const nb = g.vertices.filter((x) => !T.has(x) && g.edges.some(([a, b]) => (a === best.v && b === x) || (b === best.v && a === x)));
    snap(
      5,
      `Add ${best.v} with the edge ${ename(best.u, best.v)}. T = ${set(T)}, total ${total}.`,
      nb.length ? `${best.v} is in the tree now, so its neighbors outside T may get a cheaper key: ${nb.map((x) => `${x} → ${inf(key[x])}`).join(', ')}. (Unlike Dijkstra, the key is just the edge weight, not a distance from ${r}.)` : T.size === g.vertices.length ? undefined : `${best.v} has no neighbors outside T, so no keys change.`,
      false,
      best.v,
    );
  }
  snap(2, `T has all ${g.vertices.length} vertices: ${tree.length} edges, total ${total}. That is the MST.`, 'Prim keeps one connected tree the whole time and grows it one vertex at a time. Starting from a different vertex can change the order (and, with ties, which edges), but never the total weight.', false);
  return steps;
}

/** total weight of a set of undirected edges ("A-B") */
export const weightOf = (g: Graph, keys: Iterable<string>) => {
  const s = new Set(keys);
  return g.edges.reduce((t, [a, b, w = 1]) => t + (s.has(ekey(false, a, b)) ? w : 0), 0);
};
