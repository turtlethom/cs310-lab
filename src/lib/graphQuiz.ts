// Graphs & MST quiz: every question is asked about a freshly generated graph, so the
// traces can't be memorized. Question kinds follow Exam 4 Q27–33 and the alternative
// final: representation, BFS/DFS orders, DFS times and edge kinds, Dijkstra (order,
// distance, path, how often a distance drops, a table entry), Kruskal (k-th edge, first
// rejection), Prim's order, MST weight and edges, the cut property, MST vs shortest-path
// tree, plus a bank of concept questions. Answers come from graph.ts.
import { adj, bfs, dfs, dijkstra, kruskal, matrix, pathTo, prim, type Edge, type Graph } from './graph';
import type { Figure, Question } from './types';
import { LETTERS, pick, randInt, shuffle, uid } from './util';

type Pos = Record<string, [number, number]>;
export type Ex = { g: Graph; pos: Pos };

// ============================== random graphs ==============================

const TEMPLATES: { pos: Pos; cand: [string, string][] }[] = [
  {
    pos: { A: [30, 110], B: [140, 30], C: [140, 190], D: [270, 30], E: [270, 190], F: [380, 110] },
    cand: [['A', 'B'], ['A', 'C'], ['B', 'C'], ['B', 'D'], ['C', 'E'], ['D', 'E'], ['D', 'F'], ['E', 'F'], ['C', 'D']],
  },
  {
    pos: { A: [30, 40], B: [160, 40], C: [290, 40], D: [30, 170], E: [190, 170], F: [90, 280], G: [290, 280] },
    cand: [['A', 'B'], ['A', 'D'], ['B', 'C'], ['B', 'D'], ['B', 'E'], ['C', 'E'], ['D', 'E'], ['D', 'F'], ['E', 'F'], ['E', 'G'], ['F', 'G']],
  },
  {
    pos: { A: [30, 40], B: [150, 40], C: [270, 40], D: [30, 160], E: [150, 160], F: [270, 160], G: [210, 260] },
    cand: [['A', 'B'], ['A', 'D'], ['B', 'C'], ['B', 'E'], ['C', 'F'], ['D', 'E'], ['E', 'F'], ['E', 'G'], ['F', 'G'], ['A', 'E'], ['C', 'E']],
  },
  {
    pos: { A: [30, 110], B: [120, 40], C: [120, 180], D: [220, 40], E: [220, 180], F: [320, 40], G: [320, 180], H: [410, 110] },
    cand: [['A', 'B'], ['A', 'C'], ['B', 'D'], ['C', 'D'], ['C', 'E'], ['D', 'F'], ['E', 'F'], ['E', 'G'], ['F', 'H'], ['G', 'H'], ['B', 'C'], ['D', 'E'], ['F', 'G']],
  },
];

/** A connected graph on a template: a random spanning tree plus about half the other edges. */
function randomShape(maxV = 8) {
  const t = pick(TEMPLATES.filter((x) => Object.keys(x.pos).length <= maxV));
  const V = Object.keys(t.pos).sort();
  const comp: Record<string, string> = Object.fromEntries(V.map((v) => [v, v]));
  const find = (x: string): string => (comp[x] === x ? x : (comp[x] = find(comp[x])));
  const tree: [string, string][] = [];
  const rest: [string, string][] = [];
  for (const [a, b] of shuffle(t.cand)) {
    if (find(a) !== find(b)) {
      comp[find(a)] = find(b);
      tree.push([a, b]);
    } else rest.push([a, b]);
  }
  const extra = rest.filter(() => Math.random() < 0.6);
  return { V, pos: t.pos, tree, edges: [...tree, ...extra].sort((x, y) => (x[0] + x[1]).localeCompare(y[0] + y[1])) };
}

export function undirected(weighted: boolean): Ex {
  const s = randomShape();
  const ws = shuffle(Array.from({ length: 20 }, (_, i) => i + 1));
  const edges: Edge[] = s.edges.map(([a, b], i) => (weighted ? [a, b, ws[i]] : [a, b]));
  return { g: { directed: false, vertices: s.V, edges }, pos: s.pos };
}

/** Directed; spanning-tree edges point away from A so every vertex is reachable from A. */
export function directed(weighted: boolean): Ex {
  const s = randomShape();
  const ws = shuffle(Array.from({ length: 15 }, (_, i) => i + 1));
  const order: Record<string, number> = { A: 0 };
  const q = ['A'];
  while (q.length) {
    const u = q.shift()!;
    for (const [a, b] of s.tree) {
      const v = a === u ? b : b === u ? a : null;
      if (v && !(v in order)) {
        order[v] = order[u] + 1;
        q.push(v);
      }
    }
  }
  const inTree = new Set(s.tree.map(([a, b]) => a + b));
  const edges: Edge[] = s.edges.map(([a, b], i) => {
    const [u, v] = inTree.has(a + b) ? (order[a] < order[b] ? [a, b] : [b, a]) : Math.random() < 0.5 ? [a, b] : [b, a];
    return weighted ? [u, v, ws[i % ws.length]] : [u, v];
  });
  return { g: { directed: true, vertices: s.V, edges }, pos: s.pos };
}

// ============================== helpers ==============================

export const gfig = (ex: Ex, extra: Partial<Extract<Figure, { kind: 'graph' }>> = {}): Figure => ({ kind: 'graph', nodes: ex.pos, edges: ex.g.edges as [string, string, number?][], directed: ex.g.directed, ...extra });
const dash = (e: string) => e.replace('-', '–');
const arrow = (p: string[]) => p.join(' → ');
const W = (g: Graph, u: string, v: string) => {
  const e = g.edges.find(([a, b]) => (a === u && b === v) || (!g.directed && a === v && b === u));
  return e ? (e[2] ?? 1) : Infinity;
};
const ekey = (u: string, v: string) => (u < v ? `${u}-${v}` : `${v}-${u}`);

/** Four distinct options: the right one, then the candidates, then perturbations of the right one. */
function four(right: string, cands: string[], perturb: () => string): string[] {
  const out = [right];
  for (const c of cands) if (out.length < 4 && c && !out.includes(c)) out.push(c);
  for (let k = 0; out.length < 4 && k < 200; k++) {
    const c = perturb();
    if (!out.includes(c)) out.push(c);
  }
  return shuffle(out);
}
/** swap two random elements (not the first) of an order */
const swapOrder = (o: string[]) => () => {
  const a = [...o];
  const i = randInt(1, a.length - 1);
  const j = randInt(1, a.length - 1);
  [a[i], a[j]] = [a[j], a[i]];
  return a.join(' ');
};
const numPerturb = (x: number) => () => String(Math.max(1, x + pick([-3, -2, -1, 1, 2, 3, 4])));

type QP = Omit<Question, 'id' | 'topic' | 'answer'> & { right: string[] };
function Q({ right, ...p }: QP): Question {
  return { ...p, id: uid('graphs'), topic: 'graphs', answer: right.map((r) => p.options.indexOf(r)).sort((a, b) => a - b) };
}
const ans = (options: string[], right: string[]) =>
  right
    .map((r) => options.indexOf(r))
    .sort((a, b) => a - b)
    .map((i) => `${LETTERS[i]}`)
    .join(', ') + ` — ${right.join('; ')}`;

// ============================== representation ==============================

export function reprQuestions(ex: Ex = undirected(Math.random() < 0.5)): Question[] {
  const { g } = ex;
  const M = matrix(g);
  const x = pick(g.vertices);
  const i = g.vertices.indexOf(x);
  const row = M[i].join(' ');
  const lead = `For the next 2 questions, consider the ${g.edges[0][2] !== undefined ? 'weighted' : 'unweighted'}, undirected graph below (V = ${g.vertices.length}, E = ${g.edges.length}).`;
  const rowOpts = four(row, [M[i].map((w) => (w ? 1 : 0)).reverse().join(' '), M[(i + 1) % M.length].join(' ')], () => M[i].map((w) => (Math.random() < 0.25 ? (w ? 0 : g.edges[0][2] !== undefined ? randInt(1, 20) : 1) : w)).join(' '));
  const nodes = 2 * g.edges.length;
  const nOpts = four(String(nodes), [String(g.edges.length), String(g.vertices.length * g.vertices.length), String(g.vertices.length + g.edges.length)], numPerturb(nodes));
  return [
    Q({
      points: 2,
      multi: false,
      lead,
      prompt: `In the adjacency matrix (rows and columns in the order ${g.vertices.join(', ')}; 0 = no edge${g.edges[0][2] !== undefined ? ', otherwise the weight' : ', 1 = edge'}), what is row ${x}?`,
      figure: gfig(ex),
      options: rowOpts,
      right: [row],
      hint: `Row ${x} has one entry per vertex, in order. Put a nonzero entry under each neighbor of ${x}.`,
      solution: {
        why: 'M[u][v] is nonzero exactly when there is an edge u–v. An undirected graph’s matrix is symmetric.',
        figures: [{ kind: 'table', head: ['', ...g.vertices], rows: g.vertices.map((v, k) => [v, ...M[k].map(String)]) }],
        steps: [`Neighbors of ${x}: ${adj(g, x).map((n) => (n.w !== 1 || g.edges[0][2] !== undefined ? `${n.v} (${n.w})` : n.v)).join(', ')}.`, `Row ${x}: ${row}.`],
        answer: ans(rowOpts, [row]),
        next: 'Matrix: O(V²) space, O(1) edge check, O(V) to list neighbors.',
      },
    }),
    Q({
      points: 2,
      multi: false,
      lead,
      prompt: 'If this graph is stored as adjacency lists, how many list nodes are there in total (over all the lists)?',
      figure: gfig(ex),
      options: nOpts,
      right: [String(nodes)],
      hint: 'In an undirected graph, in how many lists does each edge appear?',
      solution: {
        why: 'Each undirected edge u–v appears twice: v in u’s list and u in v’s list. (A directed edge appears once.) So lists use O(V + E) space.',
        steps: [`E = ${g.edges.length} → 2 × ${g.edges.length} = ${nodes} list nodes, plus ${g.vertices.length} list heads.`],
        answer: ans(nOpts, [String(nodes)]),
        next: 'Sum of degrees = 2E.',
      },
    }),
  ];
}

// ============================== BFS / DFS (undirected) ==============================

export function traversalQuestions(ex: Ex = undirected(false)): Question[] {
  const { g } = ex;
  const B = bfs(g, 'A');
  const D = dfs(g, 'A');
  const lead = 'For the next 4 questions, traverse the undirected graph below starting at A. Whenever there is a choice, neighbors are visited in alphabetical order.';
  const bfsO = B.order.join(' ');
  const dfsO = D.order.join(' ');
  const revB = (() => {
    const gg = { ...g, vertices: g.vertices };
    const order: string[] = [];
    const seen = new Set(['A']);
    const q = ['A'];
    while (q.length) {
      const u = q.shift()!;
      order.push(u);
      for (const { v } of adj(gg, u).reverse()) if (!seen.has(v)) (seen.add(v), q.push(v));
    }
    return order.join(' ');
  })();
  const bOpts = four(bfsO, [dfsO, revB], swapOrder(B.order));
  const dOpts = four(dfsO, [bfsO], swapOrder(D.order));
  const maxD = Math.max(...Object.values(B.dist));
  const k = randInt(1, Math.max(1, maxD));
  const atK = g.vertices.filter((v) => B.dist[v] === k);
  const notK = g.vertices.filter((v) => v !== 'A' && B.dist[v] !== k);
  const distOpts = shuffle([...atK, ...shuffle(notK).slice(0, Math.max(2, 5 - atK.length))]).sort();
  const x = pick(g.vertices.filter((v) => v !== 'A'));
  const par = B.parent[x]!;
  const nbrs = adj(g, x).map((n) => n.v);
  const pOpts = four(par, [...nbrs, D.parent[x] ?? ''], () => pick(g.vertices.filter((v) => v !== x)));
  const bfsTable: Figure = { kind: 'table', head: ['dequeue', 'discovers', 'queue after'], rows: B.order.map((u, i) => [u, g.vertices.filter((v) => B.parent[v] === u).join(', ') || '—', (B.queueSnapshots[i + 1] ?? []).join(' ') || '(empty)']) };
  const bfsTree = gfig(ex, { highlight: g.vertices.filter((v) => B.parent[v]).map((v) => `${B.parent[v]}-${v}`), marks: Object.fromEntries(g.vertices.map((v) => [v, `d=${B.dist[v]}`])) });
  return [
    Q({
      points: 3,
      multi: false,
      lead,
      prompt: 'In what order does breadth-first search (BFS) visit (dequeue) the vertices?',
      figure: gfig(ex),
      options: bOpts,
      right: [bfsO],
      hint: 'Keep a FIFO queue. Dequeue from the front; enqueue each undiscovered neighbor at the back, alphabetically.',
      solution: {
        why: 'BFS serves vertices in the order they were discovered, so it finishes each distance level before the next one.',
        figures: [bfsTable, bfsTree],
        steps: [`Order: ${bfsO}.`, ...(bOpts.includes(dfsO) && dfsO !== bfsO ? [`${dfsO} is the DFS order (it goes deep instead of level by level).`] : [])],
        answer: ans(bOpts, [bfsO]),
        next: 'Write the queue down after every dequeue.',
      },
    }),
    Q({
      points: 3,
      multi: false,
      lead,
      prompt: 'In what order does depth-first search (DFS) discover the vertices?',
      figure: gfig(ex),
      options: dOpts,
      right: [dfsO],
      hint: 'From the current vertex, go to its alphabetically first undiscovered neighbor. Back up only when none is left.',
      solution: {
        why: 'DFS (recursion = a stack) always continues from the most recently discovered vertex that still has an undiscovered neighbor.',
        figures: [gfig(ex, { highlight: g.vertices.filter((v) => D.parent[v]).map((v) => `${D.parent[v]}-${v}`), marks: Object.fromEntries(g.vertices.map((v) => [v, `${D.d[v]}/${D.f[v]}`])), caption: 'DFS tree and dis/finish times.' })],
        steps: D.order.slice(1).map((v) => `${v} from ${D.parent[v]}${D.parent[v] !== D.order[D.order.indexOf(v) - 1] ? ` (backtracked to ${D.parent[v]})` : ''}.`),
        answer: ans(dOpts, [dfsO]),
        next: 'BFS = queue (wide). DFS = stack (deep).',
      },
    }),
    Q({
      points: 3,
      multi: true,
      lead,
      prompt: `Which vertices are exactly ${k} edge${k > 1 ? 's' : ''} away from A (i.e. have BFS distance ${k})? Select all that apply.`,
      figure: gfig(ex),
      options: distOpts,
      right: atK,
      hint: 'BFS distances: A = 0; each newly discovered vertex gets its discoverer’s distance + 1.',
      solution: {
        why: 'BFS distance = fewest edges from the start. Equivalently, the BFS level.',
        figures: [bfsTree],
        steps: [`Distance ${k}: ${atK.join(', ')}.`, ...distOpts.filter((v) => !atK.includes(v)).map((v) => `${v}: distance ${B.dist[v]}.`)],
        answer: ans(distOpts, atK),
        next: 'Distances come straight from the BFS tree levels.',
      },
    }),
    Q({
      points: 2,
      multi: false,
      lead,
      prompt: `In the BFS tree from A, what is the parent of ${x}?`,
      figure: gfig(ex),
      options: pOpts,
      right: [par],
      hint: `Which vertex was dequeued when ${x} was first discovered?`,
      solution: {
        why: 'parent[v] is set once, when v is discovered: it is the vertex being processed at that moment.',
        figures: [bfsTree],
        steps: [`${x} is discovered while processing ${par} (the first of ${x}’s neighbors to be dequeued).`],
        answer: ans(pOpts, [par]),
        next: 'The first neighbor to be dequeued becomes the parent, not the alphabetically first neighbor.',
      },
    }),
  ];
}

// ============================== DFS (directed): times and edge kinds ==============================

export function dfsDirectedQuestions(): Question[] {
  let ex = directed(false);
  let D = dfs(ex.g);
  for (let k = 0; k < 40; k++) {
    const kinds = new Set(D.kinds.filter((x) => x.kind !== 'tree').map((x) => x.kind));
    if (kinds.size >= 2) break;
    ex = directed(false);
    D = dfs(ex.g);
  }
  const { g } = ex;
  const lead = 'For the next 3 questions, run DFS on the directed graph below. The outer loop and every adjacency list go in alphabetical order, and time starts at 1.';
  const x = pick(g.vertices.filter((v) => v !== 'A'));
  const tf = `${D.d[x]}/${D.f[x]}`;
  const others = g.vertices.filter((v) => v !== x).map((v) => `${D.d[v]}/${D.f[v]}`);
  const tOpts = four(tf, [`${D.d[x]}/${D.d[x] + 1}`, `${D.f[x]}/${D.d[x]}`, ...others], () => `${D.d[x] + randInt(-1, 1)}/${D.f[x] + randInt(-2, 2)}`);
  const nonTree = D.kinds.filter((k) => k.kind !== 'tree');
  const e = pick(nonTree.length ? nonTree : D.kinds);
  const kindOpts = ['tree edge', 'back edge', 'forward edge', 'cross edge'];
  const kr = `${e.kind} edge`;
  const backs = D.kinds.filter((k) => k.kind === 'back').map((k) => `${k.u} → ${k.v}`);
  const cycOpts = ['Yes', 'No'];
  const times: Figure = gfig(ex, { highlight: D.kinds.filter((k) => k.kind === 'tree').map((k) => `${k.u}-${k.v}`), marks: Object.fromEntries(g.vertices.map((v) => [v, `${D.d[v]}/${D.f[v]}`])), caption: 'dis/finish times; highlighted = tree edges.' });
  const kindTable: Figure = { kind: 'table', head: ['edge', 'kind'], rows: D.kinds.map((k) => [`${k.u} → ${k.v}`, k.kind]) };
  return [
    Q({
      points: 3,
      multi: false,
      lead,
      prompt: `What are the discovery and finishing times of ${x} (written dis/finish)?`,
      figure: gfig(ex),
      options: tOpts,
      right: [tf],
      hint: 'One clock: +1 when a vertex turns gray (discovered) and +1 when it turns black (finished, after all its descendants).',
      solution: {
        why: 'time increments on every discovery and every finish. A vertex finishes only after every vertex discovered inside its call has finished.',
        figures: [times],
        steps: D.order.map((v) => `${v}: ${D.d[v]}/${D.f[v]}${D.parent[v] ? ` (from ${D.parent[v]})` : ' (new root)'}`),
        answer: ans(tOpts, [tf]),
        next: 'Parenthesis theorem: intervals nest (descendant) or are disjoint, never partly overlap.',
      },
    }),
    Q({
      points: 3,
      multi: false,
      lead,
      prompt: `How does this DFS classify the edge ${e.u} → ${e.v}?`,
      figure: gfig(ex),
      options: kindOpts,
      right: [kr],
      hint: `Compare the intervals ${e.u} and ${e.v}. Was ${e.v} white, gray or black when DFS looked at the edge from ${e.u}?`,
      solution: {
        why: 'white → tree; gray (an ancestor still on the stack) → back; black and nested inside u’s interval → forward; black and finished before u started → cross.',
        figures: [times, kindTable],
        steps: [`${e.u} ${D.d[e.u]}/${D.f[e.u]}, ${e.v} ${D.d[e.v]}/${D.f[e.v]}.`, e.kind === 'tree' ? `${e.v} was white → tree edge.` : e.kind === 'back' ? `${e.u}’s interval is inside ${e.v}’s: ${e.v} is an ancestor, still gray → back edge.` : e.kind === 'forward' ? `${e.v}’s interval is inside ${e.u}’s, but ${e.v} was reached another way → forward edge.` : `${e.v} finished (${D.f[e.v]}) before ${e.u} was discovered (${D.d[e.u]}) → cross edge.`],
        answer: ans(kindOpts, [kr]),
        next: 'Back edge ⇔ cycle. Undirected graphs only have tree and back edges.',
      },
    }),
    Q({
      points: 2,
      multi: false,
      lead,
      prompt: 'Does this directed graph contain a cycle?',
      figure: gfig(ex),
      options: cycOpts,
      right: [backs.length ? 'Yes' : 'No'],
      hint: 'A directed graph has a cycle exactly when DFS finds a back edge.',
      solution: {
        why: 'A back edge u → v goes to an ancestor v, and the tree path v ⇝ u plus that edge is a cycle. With no back edges, the graph is a DAG.',
        figures: [times, kindTable],
        steps: [backs.length ? `Back edge${backs.length > 1 ? 's' : ''}: ${backs.join(', ')} → cycle.` : 'No back edges → no cycle (a DAG).'],
        answer: ans(cycOpts, [backs.length ? 'Yes' : 'No']),
        next: 'Cycle detection = DFS + look for gray targets.',
      },
    }),
  ];
}

// ============================== Dijkstra ==============================

function shortestCount(g: Graph, dist: Record<string, number>) {
  const ways: Record<string, number> = {};
  for (const v of [...g.vertices].sort((a, b) => dist[a] - dist[b])) {
    ways[v] = v === 'A' ? 1 : 0;
    for (const u of g.vertices) if (u !== v && dist[u] + W(g, u, v) === dist[v]) ways[v] += ways[u];
  }
  return ways;
}

export function dijkstraQuestions(): Question[] {
  let ex = directed(true);
  let J = dijkstra(ex.g, 'A');
  const drops = (j: typeof J) => {
    const c: Record<string, number> = {};
    for (const r of j.rows) for (const v of r.relaxed) c[v] = (c[v] ?? 0) + 1;
    return c;
  };
  let C = drops(J);
  for (let k = 0; k < 60 && !Object.values(C).some((n) => n >= 2); k++) {
    ex = directed(true);
    J = dijkstra(ex.g, 'A');
    C = drops(J);
  }
  const { g } = ex;
  const V = g.vertices;
  const lead = 'For the next 5 questions, run Dijkstra’s algorithm from source A on the directed, weighted graph below. The priority queue is a min heap keyed by distance; ties go to the alphabetically first vertex.';
  const inf = (x: number) => (x === Infinity ? '∞' : String(x));
  const table: Figure = { kind: 'table', head: ['extract', ...V], rows: [['(start)', ...V.map((v) => (v === 'A' ? '0' : '∞'))], ...J.rows.map((r) => [`${r.u} (${J.dist[r.u]})`, ...V.map((v) => inf(r.dist[v]))])], caption: 'Distances after each extraction and its relaxations.' };
  const spt = gfig(ex, { highlight: V.filter((v) => J.pred[v]).map((v) => `${J.pred[v]}-${v}`), marks: Object.fromEntries(V.map((v) => [v, inf(J.dist[v])])), caption: 'Final distances; highlighted = shortest-paths tree.' });
  const steps = J.rows.map((r) => `Extract ${r.u} (${J.dist[r.u]})${r.relaxed.length ? `: improve ${r.relaxed.map((v) => `${v} → ${r.dist[v]}`).join(', ')}` : ': nothing improves'}.`);

  // 1. order
  const order = J.order.join(' ');
  const hops = bfs(g, 'A').order.join(' ');
  const oOpts = four(order, [hops], swapOrder(J.order));
  // 2. distance + path to a vertex with a unique shortest path of ≥ 2 edges
  const ways = shortestCount(g, J.dist);
  const cands = V.filter((v) => v !== 'A' && ways[v] === 1 && pathTo(J.pred, v).length >= 3);
  const t = pick(cands.length ? cands : V.filter((v) => v !== 'A'));
  const P = pathTo(J.pred, t);
  const pathStr = (p: string[]) => `${p.reduce((s, x, i) => (i ? s + W(g, p[i - 1], x) : 0), 0)}, ${arrow(p)}`;
  const right = pathStr(P);
  const bp = bfs(g, 'A');
  const fewHops = pathTo(bp.parent, t);
  const greedy = (() => {
    const p = ['A'];
    while (p[p.length - 1] !== t && p.length < V.length) {
      const nx = adj(g, p[p.length - 1]).filter((n) => !p.includes(n.v)).sort((a, b) => a.w - b.w)[0];
      if (!nx) break;
      p.push(nx.v);
    }
    return p[p.length - 1] === t ? p : null;
  })();
  const weightOfPath = (p: string[]) => p.reduce((s, x, i) => (i ? s + W(g, p[i - 1], x) : 0), 0);
  const simple: string[][] = [];
  const walk = (p: string[]) => {
    if (simple.length > 300) return;
    const u = p[p.length - 1];
    if (u === t) return void simple.push(p);
    for (const { v } of adj(g, u)) if (!p.includes(v)) walk([...p, v]);
  };
  walk(['A']);
  const others = shuffle(simple.filter((p) => weightOfPath(p) !== J.dist[t])).sort((a, b) => weightOfPath(a) - weightOfPath(b));
  const alts = [fewHops, greedy, ...others.slice(0, 3)].filter((p): p is string[] => !!p && p.join() !== P.join() && weightOfPath(p) !== J.dist[t]).map(pathStr);
  const pOpts = four(right, alts, () => `${J.dist[t] + pick([1, 2, 3, -1])}, ${arrow(P)}`);
  // 3. how many times does dist drop
  const most = V.filter((v) => v !== 'A').sort((a, b) => (C[b] ?? 0) - (C[a] ?? 0) || a.localeCompare(b));
  const y = pick(most.filter((v) => (C[v] ?? 0) === (C[most[0]] ?? 0)));
  const cy = C[y] ?? 0;
  const cOpts = ['0', '1', '2', '3', '4'].filter((s) => s !== '0' || cy === 0).slice(0, 4);
  if (!cOpts.includes(String(cy))) cOpts[3] = String(cy);
  // 4. table entry after the k-th extraction
  const kx = randInt(1, Math.max(1, J.rows.length - 2));
  const row = J.rows[kx - 1];
  const z = pick(V.filter((v) => !J.order.slice(0, kx).includes(v)));
  const zr = inf(row.dist[z]);
  const zOpts = four(zr, [inf(J.dist[z]), '∞', String(W(g, 'A', z) === Infinity ? '' : W(g, 'A', z))], () => (row.dist[z] === Infinity ? String(randInt(3, 30)) : numPerturb(row.dist[z])()));
  // 5. relaxation: which statement describes a specific relax
  const rx = J.rows.find((r) => r.relaxed.some((v) => (C[v] ?? 0) >= 2) && J.rows.indexOf(r) > 0) ?? J.rows.find((r, i) => i > 0 && r.relaxed.length) ?? J.rows[0];
  const rv = rx.relaxed.find((v) => (C[v] ?? 0) >= 2) ?? rx.relaxed[0];
  const before = J.rows[J.rows.indexOf(rx) - 1]?.dist[rv] ?? Infinity;
  const relaxText = `dist[${rv}] changes from ${inf(before)} to ${rx.dist[rv]} and pred[${rv}] becomes ${rx.u}`;
  const rOpts = shuffle([relaxText, `dist[${rv}] stays ${inf(before)} because ${rv} was already reached`, `the edge ${rx.u} → ${rv} is removed from the graph`, `${rv} is extracted from the priority queue immediately`]);
  return [
    Q({ points: 3, multi: false, lead, prompt: 'In what order are the vertices removed (extracted) from the priority queue?', figure: gfig(ex), options: oOpts, right: [order], hint: 'Each round: extract the smallest tentative distance, then relax its outgoing edges. Keep a table.', solution: { why: 'Vertices leave the min-heap in nondecreasing order of their final distance from A (Exam 4 Q30).', figures: [table], steps, answer: ans(oOpts, [order]), next: hops !== order ? `${hops} is the BFS order (fewest edges), which ignores weights.` : 'Write the table row by row.' } }),
    Q({ points: 3, multi: false, lead, prompt: `What is the shortest distance from A to ${t}, and what is the shortest path?`, figure: gfig(ex), options: pOpts, right: [right], hint: `Follow pred[] back from ${t} to A.`, solution: { why: 'pred[v] records the last edge of v’s best path; following it back to the source gives the path.', figures: [spt], steps: [...steps, `pred chain: ${[...P].reverse().join(' ← ')} → ${right}.`, ...alts.map((a) => `${a}: not the shortest.`)], answer: ans(pOpts, [right]), next: 'Fewest edges ≠ least weight, and taking the cheapest edge at each step (greedy walk) is not Dijkstra.' } }),
    Q({ points: 3, multi: false, lead, prompt: `Counting the first time it gets a finite value, how many times does the distance stored for ${y} decrease during the algorithm?`, figure: gfig(ex), options: cOpts, right: [String(cy)], hint: `Look at ${y}’s column in the Dijkstra table and count every change.`, solution: { why: 'dist[v] decreases each time a relax into v succeeds. Every edge is relaxed once, when its tail is extracted.', figures: [table], steps: J.rows.filter((r) => r.relaxed.includes(y)).map((r) => `Extracting ${r.u}: dist[${y}] → ${r.dist[y]}.`), answer: ans(cOpts, [String(cy)]), next: 'A decrease = a successful relax.' } }),
    Q({ points: 3, multi: false, lead, prompt: `Right after the ${['first', 'second', 'third', 'fourth', 'fifth', 'sixth'][kx - 1]} vertex has been extracted and its edges relaxed, what is the tentative distance of ${z}?`, figure: gfig(ex), options: zOpts, right: [zr], hint: 'Do the table only up to that row. Values only drop when a relax succeeds.', solution: { why: 'Before a vertex is extracted its distance is tentative: the best found so far through the vertices extracted until then.', figures: [table], steps: [...steps.slice(0, kx), `So after ${kx} extraction${kx > 1 ? 's' : ''}, dist[${z}] = ${zr}${zr !== inf(J.dist[z]) ? ` (its final value, ${J.dist[z]}, comes later)` : ''}.`], answer: ans(zOpts, [zr]), next: 'Read the exact row the question asks about.' } }),
    Q({ points: 2, multi: false, lead, prompt: `When ${rx.u} is extracted, what happens when the edge ${rx.u} → ${rv} is relaxed?`, figure: gfig(ex), options: rOpts, right: [relaxText], hint: `Compare dist[${rx.u}] + w(${rx.u}, ${rv}) with ${rv}’s current distance.`, solution: { why: 'Relax(u, v): if dist[u] + w < dist[v], update dist[v] and pred[v] = u (and decrease-key). Edges are never removed (Exam 4 Q29).', figures: [table], steps: [`dist[${rx.u}] + w = ${J.dist[rx.u]} + ${W(g, rx.u, rv)} = ${rx.dist[rv]} < ${inf(before)} → improve.`], answer: ans(rOpts, [relaxText]), next: 'Relax = “is going through u shorter?”' } }),
  ];
}

// ============================== MST ==============================

export function mstQuestions(): Question[] {
  const ex = undirected(true);
  const { g } = ex;
  const K = kruskal(g);
  const start = pick(g.vertices);
  const P = prim(g, start);
  const J = dijkstra(g, 'A');
  const mstSet = new Set(K.tree);
  const lead = 'For the next 6 questions, find a minimum spanning tree of the undirected, weighted graph below. (All weights are different, so the MST is unique.)';
  const mstFig = gfig(ex, { highlight: K.tree, caption: `The MST: total ${K.total}.` });
  const krTable: Figure = { kind: 'table', head: ['edge', 'weight', 'result'], rows: K.steps.map((s) => [dash(s.edge), String(s.w), s.accepted ? 'add' : 'reject (cycle)']) };
  // total
  const sptEdges = g.vertices.filter((v) => J.pred[v]).map((v) => ekey(J.pred[v]!, v));
  const sptW = sptEdges.reduce((s, e) => s + W(g, ...(e.split('-') as [string, string])), 0);
  const cheapest = [...g.edges].map((e) => e[2]!).sort((a, b) => a - b).slice(0, g.vertices.length - 1).reduce((a, b) => a + b, 0);
  const tOpts = four(String(K.total), [String(sptW), String(cheapest)], numPerturb(K.total));
  // k-th Kruskal edge
  const kk = randInt(2, K.tree.length);
  const kth = dash(K.tree[kk - 1]);
  const kOpts = four(kth, [dash(K.tree[kk - 2]), ...K.steps.filter((s) => !s.accepted).map((s) => dash(s.edge)), K.tree[kk] ? dash(K.tree[kk]) : ''], () => dash(ekey(...(pick(g.edges).slice(0, 2) as [string, string]))));
  // first rejection
  const rej = K.steps.find((s) => !s.accepted);
  // prim order
  const primV = [start];
  for (const e of P.added) primV.push(e.edge.split('-').find((v) => !primV.includes(v))!);
  const primO = primV.join(' ');
  const dijFrom = dijkstra(g, start).order.join(' ');
  const pOpts = four(primO, [dijFrom], swapOrder(primV));
  // which edges are in the MST
  const inE = shuffle(K.tree).slice(0, randInt(2, 3));
  const outE = shuffle(g.edges.map(([a, b]) => ekey(a, b)).filter((e) => !mstSet.has(e))).slice(0, 5 - inE.length);
  const eOpts = shuffle([...inE, ...outE]).map(dash);
  // cut property
  let S: Set<string> = new Set();
  let cross: { e: string; w: number }[] = [];
  for (let k = 0; k < 50; k++) {
    S = new Set(shuffle(g.vertices).slice(0, randInt(2, g.vertices.length - 2)));
    cross = g.edges.filter(([a, b]) => S.has(a) !== S.has(b)).map(([a, b, w]) => ({ e: ekey(a, b), w: w! })).sort((x, y) => x.w - y.w);
    if (cross.length >= 3) break;
  }
  const cutRight = dash(cross[0].e);
  const globalMin = [...g.edges].sort((a, b) => a[2]! - b[2]!)[0];
  const cOpts = four(cutRight, [...cross.slice(1).map((c) => dash(c.e)), dash(ekey(globalMin[0], globalMin[1]))], () => dash(ekey(...(pick(g.edges).slice(0, 2) as [string, string]))));
  const qs: Question[] = [
    Q({ points: 3, multi: false, lead, prompt: 'What is the total weight of the minimum spanning tree?', figure: gfig(ex), options: tOpts, right: [String(K.total)], hint: 'Kruskal: take edges cheapest first, skipping any that would close a cycle, until you have V − 1.', solution: { why: `A spanning tree on ${g.vertices.length} vertices has ${g.vertices.length - 1} edges. Kruskal adds the cheapest edges that don’t make a cycle.`, figures: [krTable, mstFig], steps: [`MST edges: ${K.tree.map(dash).join(', ')} → ${K.total}.`, ...(String(sptW) !== String(K.total) ? [`${sptW} is the weight of Dijkstra’s shortest-paths tree from A, which is a different tree.`] : []), ...(cheapest !== K.total ? [`${cheapest} = the ${g.vertices.length - 1} cheapest edges, but they contain a cycle.`] : [])], answer: ans(tOpts, [String(K.total)]), next: 'Count your edges: V − 1.' } }),
    Q({ points: 3, multi: false, lead, prompt: `Kruskal’s algorithm sorts the edges by weight. Which edge is the ${['', '', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh'][kk]} edge *added* to the tree?`, figure: gfig(ex), options: kOpts, right: [kth], hint: 'Go down the sorted list; rejected edges (cycles) don’t count as added.', solution: { why: 'Kruskal adds an edge only if its ends are in different trees (FIND(u) ≠ FIND(v)).', figures: [krTable], steps: [`Added in order: ${K.tree.map(dash).join(', ')}.`, `Number ${kk}: ${kth}.`], answer: ans(kOpts, [kth]), next: 'Added ≠ examined: skip the rejected ones when counting.' } }),
    Q({ points: 3, multi: false, lead, prompt: `Prim’s algorithm starts at ${start}. In what order are the vertices added to the tree?`, figure: gfig(ex), options: pOpts, right: [primO], hint: 'Each step: the cheapest edge with exactly one end in the tree.', solution: { why: 'Prim grows one tree, always adding the cheapest edge that crosses from the tree to the rest.', figures: [{ kind: 'table', head: ['step', 'edge', 'weight', 'vertex added'], rows: P.added.map((e, i) => [String(i + 1), dash(e.edge), String(e.w), primV[i + 1]]) }, mstFig], steps: [`Order: ${primO}.`, ...(dijFrom !== primO ? [`${dijFrom} is Dijkstra’s order from ${start}. Prim’s key is the edge weight, not the distance from the start.`] : [])], answer: ans(pOpts, [primO]), next: 'Prim = cheapest crossing edge; Dijkstra = smallest total distance.' } }),
    Q({ points: 3, multi: true, lead, prompt: 'Which of the following edges are in the minimum spanning tree? Select all that apply.', figure: gfig(ex), options: eOpts, right: inE.map(dash), hint: 'Find the MST first (Kruskal is fastest by hand), then check each edge.', solution: { why: 'An edge is in the (unique) MST iff it is not the heaviest edge on some cycle.', figures: [krTable, mstFig], steps: eOpts.map((e) => `${e}: ${mstSet.has(e.replace('–', '-')) ? 'in the MST ✔' : 'not in the MST'}`), answer: ans(eOpts, inE.map(dash)), next: 'Cycle property: the heaviest edge on a cycle is never in the MST.' } }),
    Q({ points: 3, multi: false, lead, prompt: `Split the vertices into S = {${[...S].sort().join(', ')}} and the rest. Which edge must be in the MST because of this cut?`, figure: gfig(ex, { hot: [...S] }), options: cOpts, right: [cutRight], hint: 'Only edges with one end in S and one end outside cross the cut. The cut property picks one of them.', solution: { why: 'Cut property: the cheapest edge crossing any cut belongs to the MST.', figures: [gfig(ex, { hot: [...S], highlight: [cross[0].e], caption: 'S is highlighted; the cheapest crossing edge is highlighted.' })], steps: [`Crossing edges: ${cross.map((c) => `${dash(c.e)} (${c.w})`).join(', ')}.`, `Cheapest: ${cutRight}.`, ...(cOpts.includes(dash(ekey(globalMin[0], globalMin[1]))) && dash(ekey(globalMin[0], globalMin[1])) !== cutRight ? [`${dash(ekey(globalMin[0], globalMin[1]))} is the cheapest edge overall, but it doesn’t cross this cut.`] : [])], answer: ans(cOpts, [cutRight]), next: 'Prim is this rule with S = the tree so far.' } }),
  ];
  if (rej) {
    const rOpts = four(dash(rej.edge), K.steps.filter((s) => s.accepted).map((s) => dash(s.edge)), () => dash(ekey(...(pick(g.edges).slice(0, 2) as [string, string]))));
    qs.push(Q({ points: 3, multi: false, lead, prompt: 'Which edge is the first one Kruskal’s algorithm *rejects* (because it would form a cycle)?', figure: gfig(ex), options: rOpts, right: [dash(rej.edge)], hint: 'Go down the sorted list and track the components. The first edge whose ends are already connected is rejected.', solution: { why: 'An edge is rejected when FIND(u) = FIND(v): u and v are already in the same tree, so the edge would close a cycle.', figures: [krTable], steps: K.steps.slice(0, K.steps.indexOf(rej) + 1).map((s) => `${dash(s.edge)} (${s.w}): ${s.accepted ? 'add' : 'reject: its ends are already connected'}`), answer: ans(rOpts, [dash(rej.edge)]), next: 'Rejections can happen long before the tree is complete (Exam 4 Q31 D is wrong).' } }));
  }
  const onlySpt = sptEdges.filter((e) => !mstSet.has(e));
  if (onlySpt.length) {
    const r = dash(onlySpt[0]);
    const sOpts = four(r, K.tree.map(dash), () => dash(ekey(...(pick(g.edges).slice(0, 2) as [string, string]))));
    qs.push(Q({ points: 3, multi: false, lead, prompt: 'Run Dijkstra from A on the same graph. Which edge is in Dijkstra’s shortest-paths tree but *not* in the MST?', figure: gfig(ex), options: sOpts, right: [r], hint: 'Build both trees. The MST minimizes the total; the shortest-paths tree minimizes each distance from A.', solution: { why: 'The two trees answer different questions, so they often differ.', figures: [mstFig, gfig(ex, { highlight: sptEdges, marks: Object.fromEntries(g.vertices.map((v) => [v, String(J.dist[v])])), caption: `Shortest-paths tree from A (total ${sptW}).` })], steps: [`Shortest-paths tree: ${sptEdges.map(dash).join(', ')}.`, `MST: ${K.tree.map(dash).join(', ')}.`, `In the shortest-paths tree only: ${onlySpt.map(dash).join(', ')}.`], answer: ans(sOpts, [r]), next: 'MST ≠ shortest-paths tree.' } }));
  }
  return qs.map((q) => ({ ...q, lead: q.lead?.replace('next 6 questions', `next ${qs.length} questions`) }));
}

// ============================== concept bank ==============================

type C = { p: string; right: string[]; wrong: string[]; why: string; hint: string };
const CONCEPTS: C[] = [
  { p: 'Which representation is usually better when an algorithm frequently needs to check whether an edge exists between two vertices u and v?', right: ['Adjacency matrix'], wrong: ['Adjacency list', 'Stack', 'Queue'], why: 'M[u][v] answers in O(1). A list takes O(degree(u)) (Exam 4 Q27).', hint: 'Which one is a single array lookup?' },
  { p: 'Which representation uses less space for a sparse graph (E much smaller than V²)?', right: ['Adjacency lists: O(V + E)'], wrong: ['Adjacency matrix: O(V²)', 'Both use O(V²)', 'Both use O(E)'], why: 'Lists store only the edges that exist; a matrix stores all V² cells.', hint: 'Which one stores the non-edges too?' },
  { p: 'In DFS, vertex v is a descendant of u in the DFS tree. Which is true?', right: ['u.dis < v.dis < v.finish < u.finish'], wrong: ['v.dis < u.dis < u.finish < v.finish', 'u.dis < u.finish < v.dis < v.finish', 'v.dis < v.finish < u.dis < u.finish'], why: 'Parenthesis theorem: a descendant’s interval nests inside its ancestor’s (Exam 4 Q28).', hint: 'Can u finish while a descendant is still running?' },
  { p: 'Relaxation of the edge (u, v) in Dijkstra’s algorithm means:', right: ['Checking whether going through u gives a shorter path to v, and updating dist[v] and pred[v] if so'], wrong: ['Deleting edge (u, v) if it is not useful', 'Marking both u and v as visited', 'Sorting all edges by weight'], why: 'if dist[u] + w < dist[v]: dist[v] = dist[u] + w, pred[v] = u (Exam 4 Q29).', hint: 'Relax = try a shortcut.' },
  { p: 'If Dijkstra’s algorithm extracts u before v from the priority queue, then:', right: ['dist(source, u) ≤ dist(source, v)'], wrong: ['u is closer to every vertex than v', 'u and v must be adjacent', 'u has fewer outgoing edges than v'], why: 'The min-heap is keyed by distance from the source, so extraction order = nondecreasing distance (Exam 4 Q30).', hint: 'What is the heap keyed by?' },
  { p: 'Why does Dijkstra’s algorithm require non-negative edge weights?', right: ['An extracted vertex’s distance is treated as final; a negative edge found later could still shorten it'], wrong: ['The priority queue cannot store negative numbers', 'Negative weights make BFS faster', 'It doesn’t; Dijkstra handles negative weights'], why: 'The “extracted = final” argument assumes extending a path never makes it shorter. Use Bellman-Ford for negative weights.', hint: 'What does Dijkstra assume once a vertex leaves the heap?' },
  { p: 'A connected weighted graph has 8 vertices and 14 edges. When can Kruskal’s algorithm safely stop?', right: ['After adding 7 edges to the MST'], wrong: ['After checking all 14 edges', 'After adding 8 edges to the MST', 'After rejecting the first cycle-forming edge'], why: 'Every spanning tree has V − 1 edges (Exam 4 Q31).', hint: 'How many edges does a tree on V vertices have?' },
  { p: 'Kruskal and Prim return different edge sets with the same total weight. What is most accurate?', right: ['The graph has multiple MSTs'], wrong: ['One algorithm made a mistake', 'The graph has no MST', 'Prim is incorrect when weights repeat'], why: 'With tied weights there can be several MSTs of equal weight (Exam 4 Q32).', hint: 'Can two different trees both be minimum?' },
  { p: 'Which best compares the intermediate structures of Kruskal’s and Prim’s algorithms?', right: ['Kruskal keeps a forest that gradually merges; Prim keeps one growing connected tree'], wrong: ['Kruskal keeps one tree; Prim keeps many components', 'Both always keep a shortest-path tree', 'Both need a source vertex and compute distances'], why: 'Kruskal adds the cheapest edge anywhere that joins two trees; Prim adds the cheapest edge leaving its tree (Exam 4 Q33).', hint: 'Where does each one pick its next edge from?' },
  { p: 'What data structure does BFS use to decide which vertex to process next?', right: ['A FIFO queue'], wrong: ['A LIFO stack', 'A min-heap keyed by distance', 'A hash table'], why: 'Oldest discovered first → level by level.', hint: 'Level by level = first in, first out.' },
  { p: 'What data structure does a recursive DFS rely on?', right: ['The runtime (call) stack'], wrong: ['A FIFO queue', 'A min-heap', 'An adjacency matrix'], why: 'Each VISIT call is a stack frame; returning = backtracking.', hint: 'Recursion uses which structure?' },
  { p: 'Which DFS edge type shows that a directed graph has a cycle?', right: ['Back edge'], wrong: ['Tree edge', 'Forward edge', 'Cross edge'], why: 'A back edge goes to a gray ancestor still on the stack: tree path + back edge = cycle.', hint: 'Which edge points to a vertex still on the stack?' },
  { p: 'In an undirected graph, which edge types can DFS produce?', right: ['Only tree and back edges'], wrong: ['Tree, back, forward and cross edges', 'Only tree edges', 'Only tree and cross edges'], why: 'An edge to a black vertex was already classified from the other side when it was gray.', hint: 'Could an edge reach an already-finished vertex without that vertex having seen it first?' },
  { p: 'BFS on an unweighted graph from s computes:', right: ['The fewest number of edges from s to every reachable vertex'], wrong: ['The minimum spanning tree', 'The cheapest weighted path to every vertex', 'A topological order'], why: 'BFS distances are levels = edge counts.', hint: 'What does each level of BFS represent?' },
  { p: 'Time complexity of BFS or DFS with adjacency lists?', right: ['O(V + E)'], wrong: ['O(V²)', 'O(V · E)', 'O(E log V)'], why: 'Each vertex once, each list once (degrees sum to 2E).', hint: 'Sum of all list lengths?' },
  { p: 'Time complexity of Dijkstra with adjacency lists and a binary min-heap?', right: ['O((V + E) log V)'], wrong: ['O(V + E)', 'O(V²)', 'O(E log E) for sorting the edges'], why: 'V extract-mins and up to E decrease-keys, each O(log V).', hint: 'Count heap operations.' },
  { p: 'What dominates the running time of Kruskal’s algorithm?', right: ['Sorting the edges: O(E log E)'], wrong: ['The union-find operations: O(V²)', 'Building a min-heap of vertices: O(V)', 'Running BFS from every vertex'], why: 'Union-find is nearly O(1) per operation; the sort is O(E log E).', hint: 'What does Kruskal do before looking at any edge?' },
  { p: 'How does Kruskal’s algorithm decide that an edge (u, v) would create a cycle?', right: ['FIND(u) = FIND(v): u and v are already in the same component'], wrong: ['v has already been visited by BFS', 'The edge is heavier than the previous one', 'u and v are adjacent in the adjacency matrix'], why: 'Union-find tracks which tree each vertex is in.', hint: 'Same tree already?' },
  { p: 'Prim’s algorithm and Dijkstra’s algorithm look alike. What is the key difference?', right: ['Prim’s key for v is the cheapest single edge connecting v to the tree; Dijkstra’s is the total distance from the source'], wrong: ['Prim uses a queue and Dijkstra uses a stack', 'Prim only works on directed graphs', 'There is no difference; they give the same tree'], why: 'Prim: key[v] = w(u, v). Dijkstra: dist[v] = dist[u] + w(u, v).', hint: 'What number is stored in the heap for v?' },
  { p: 'Every edge weight in a connected graph is increased by 5. Which statement is true?', right: ['The MST stays the same, but a shortest path may change'], wrong: ['The MST may change, but shortest paths stay the same', 'Both stay the same', 'Both always change'], why: 'Every spanning tree has V − 1 edges, so all totals rise equally. Paths with more edges gain more.', hint: 'Do all spanning trees have the same number of edges? Do all paths?' },
  { p: 'Is the minimum spanning tree the same as Dijkstra’s shortest-paths tree?', right: ['Not in general: the MST minimizes total weight; the shortest-paths tree minimizes each distance from the source'], wrong: ['Yes, always', 'Yes, if all weights are positive', 'Only for directed graphs'], why: 'Different objectives give different trees.', hint: 'What does each one minimize?' },
  { p: 'Which edge is always in the MST of a connected graph with distinct weights?', right: ['The cheapest edge in the whole graph'], wrong: ['The most expensive edge', 'Every edge touching the start vertex', 'The edge with the largest weight on the longest path'], why: 'It is the cheapest edge crossing a cut that separates its endpoints; Kruskal adds it first.', hint: 'What does Kruskal add first?' },
  { p: 'With all edge weights distinct, how many MSTs can a connected graph have?', right: ['Exactly one'], wrong: ['Exactly V − 1', 'At least two', 'It depends on the start vertex'], why: 'Distinct weights ⇒ the MST is unique.', hint: 'Ties are what allow several.' },
  { p: 'Which property justifies Kruskal skipping an edge whose ends are already connected?', right: ['Cycle property: the heaviest edge on a cycle is not needed in an MST'], wrong: ['Cut property: the cheapest crossing edge is in the MST', 'Parenthesis theorem', 'Triangle inequality'], why: 'Edges added earlier weigh less, so the skipped edge is the heaviest on the cycle it would close.', hint: 'The skipped edge would close what?' },
  { p: 'How do you get a topological order of a DAG from DFS?', right: ['List the vertices by decreasing finish time'], wrong: ['List the vertices by increasing discovery time', 'Use the BFS order', 'Sort the vertices alphabetically'], why: 'A vertex finishes only after everything it points to has finished.', hint: 'Which vertex finishes last?' },
];

export function conceptQuestion(c: C = pick(CONCEPTS)): Question {
  const options = shuffle([...c.right, ...c.wrong]);
  return Q({
    points: 2,
    multi: c.right.length > 1,
    prompt: c.p,
    options,
    right: c.right,
    hint: c.hint,
    solution: { why: c.why, steps: [`Correct: ${c.right.join('; ')}.`], answer: ans(options, c.right), next: 'Re-read the Graphs / MST Learn pages for the why.' },
  });
}

// ============================== assembling ==============================

/** One quiz: about 30 questions, each group on its own new graph. */
export function graphQuiz(): Question[] {
  return [...reprQuestions(), ...traversalQuestions(), ...dfsDirectedQuestions(), ...dijkstraQuestions(), ...mstQuestions(), ...shuffle(CONCEPTS).slice(0, 8).map((c) => conceptQuestion(c))];
}

/** Endless drill: one question at a time, each on a new graph. */
export function graphGenerator() {
  const groups: (() => Question[])[] = [reprQuestions, traversalQuestions, dfsDirectedQuestions, dijkstraQuestions, mstQuestions, mstQuestions, dijkstraQuestions];
  return (): Question => {
    if (Math.random() < 0.25) return conceptQuestion();
    const q = pick(pick(groups)());
    return { ...q, lead: q.lead?.replace(/^For the next \d+ questions, /, '').replace(/^./, (c) => c.toUpperCase()) };
  };
}
