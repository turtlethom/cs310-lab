import { useMemo, useState } from 'react';
import { bfs, dfs, dijkstra, type Graph } from '../lib/graph';
import { G_BFS, G_BFS2, G_DFS, G_DFS2, G_DIJ2, G_W } from '../lib/graphExamples';
import { BFS_CODE, DFS_CODE, DIJ_CODE, bfsSteps, dfsSteps, dijkstraSteps, ekey } from '../lib/graphSteps';
import { AlgoPlayer, Checks, Chips, Legend, LiveGraph, T, type Ex, type LegendItem } from './graph/GraphKit';

type Algo = 'bfs' | 'dfs' | 'dij';
type Mode = 'watch' | 'try' | 'classify';

const GRAPHS: Record<string, { ex: Ex; name: string }> = {
  G_BFS: { ex: G_BFS, name: 'study-guide graph (undirected)' },
  G_BFS2: { ex: G_BFS2, name: 'alternative-final graph (undirected)' },
  G_DFS: { ex: G_DFS, name: 'study-guide graph (directed)' },
  G_DFS2: { ex: G_DFS2, name: 'alternative-final graph (directed)' },
  G_W: { ex: G_W, name: 'study-guide weighted (undirected)' },
  G_DIJ2: { ex: G_DIJ2, name: 'alternative-final weighted (directed)' },
};
const FOR: Record<Algo, string[]> = { bfs: ['G_BFS', 'G_BFS2', 'G_DFS'], dfs: ['G_DFS', 'G_DFS2', 'G_BFS'], dij: ['G_W', 'G_DIJ2'] };

const LEG_BFS: LegendItem[] = [
  ['node', 'white', 'white: not seen'],
  ['node', 'gray', 'gray: in the queue'],
  ['node', 'cur', 'being processed'],
  ['node', 'black', 'black: finished'],
  ['edge', 'tree', 'BFS-tree edge'],
  ['edge', 'ok', 'discovers a vertex'],
  ['edge', 'bad', 'already seen, skip'],
];
const LEG_DFS: LegendItem[] = [
  ['node', 'white', 'white'],
  ['node', 'gray', 'gray: on the stack'],
  ['node', 'cur', 'current'],
  ['node', 'black', 'black: finished'],
  ['edge', 'tree', 'tree'],
  ['edge', 'back', 'back (cycle!)'],
  ['edge', 'forward', 'forward'],
  ['edge', 'cross', 'cross'],
];
const LEG_DIJ: LegendItem[] = [
  ['node', 'white', 'dist ∞'],
  ['node', 'gray', 'in heap, tentative dist'],
  ['node', 'cur', 'just extracted'],
  ['node', 'black', 'final'],
  ['edge', 'tree', 'pred edge (shortest-paths tree)'],
  ['edge', 'ok', 'relax succeeds'],
  ['edge', 'bad', 'relax fails'],
];

const inf = (x: number) => (x === Infinity ? '∞' : String(x));

// ------------------------------------------------------------------ your turn: click the order

type Coach = { right: (k: number) => string; wrong: (k: number, v: string, tries: number) => string; tree: (v: string) => string | null; mark?: (v: string) => string };

export function TryOrder({ ex, order, coach, what, done }: { ex: Ex; order: string[]; coach: Coach; what: string; done: string }) {
  const [picked, setPicked] = useState<string[]>([]);
  const [tries, setTries] = useState(0);
  const [wrongV, setWrongV] = useState<string | null>(null);
  const [fb, setFb] = useState<{ cls: string; text: string }>({ cls: 'info', text: `Click the vertices in the order ${what}.` });
  const [misses, setMisses] = useState(0);
  const k = picked.length;
  const finished = k === order.length;

  const click = (v: string) => {
    if (finished) return;
    if (picked.includes(v)) {
      setFb({ cls: 'bad', text: `${v} has already been visited. Each vertex is visited exactly once.` });
      return;
    }
    if (v === order[k]) {
      const next = [...picked, v];
      setPicked(next);
      setTries(0);
      setWrongV(null);
      setFb({ cls: 'ok', text: `✔ ${v}. ${coach.right(k)}${next.length === order.length ? ` 🎉 ${done}` : ''}` });
    } else {
      setTries(tries + 1);
      setMisses(misses + 1);
      setWrongV(v);
      setFb({ cls: 'bad', text: `✘ Not ${v}. ${coach.wrong(k, v, tries + 1)}` });
    }
  };
  const reset = () => {
    setPicked([]);
    setTries(0);
    setWrongV(null);
    setMisses(0);
    setFb({ cls: 'info', text: `Click the vertices in the order ${what}.` });
  };
  const nodes: Record<string, string> = {};
  picked.forEach((v) => (nodes[v] = 'black'));
  if (k) nodes[picked[k - 1]] = 'cur';
  if (wrongV) nodes[wrongV] = 'wrong';
  const edges: Record<string, string> = {};
  for (const v of picked) {
    const e = coach.tree(v);
    if (e) edges[e] = 'tree';
  }
  const marks: Record<string, string> = {};
  if (coach.mark) for (const v of picked) marks[v] = coach.mark(v);
  return (
    <div className="card">
      <div className="lg-stage">
        <LiveGraph ex={ex} nodes={nodes} edges={edges} marks={marks} onNode={click} />
      </div>
      <div className="row">
        <span>
          Your order: <b className="mono">{picked.join(' ') || '—'}</b>
        </span>
        <span className="muted">
          {k} / {order.length} · {misses} miss{misses === 1 ? '' : 'es'}
        </span>
        <button onClick={reset}>↺ Start over</button>
      </div>
      <p className={`lg-feedback ${fb.cls}`}>
        <T s={fb.text} />
      </p>
    </div>
  );
}

export function bfsCoach(g: Graph, s: string): Coach {
  const B = bfs(g, s);
  return {
    right: (k) => {
      const v = B.order[k];
      const found = g.vertices.filter((x) => B.parent[x] === v);
      return `It was at the front of the queue [${B.queueSnapshots[k].join(' ')}]. ${found.length ? `Scanning its neighbors discovers ${found.join(', ')} (alphabetical), which join the back of the queue.` : 'It discovers nothing new.'} Queue now: [${(B.queueSnapshots[k + 1] ?? []).join(' ') || 'empty'}].`;
    },
    wrong: (k, v, tries) => {
      const q = B.queueSnapshots[k];
      const why = !(v in B.dist)
        ? `${v} can’t be reached from ${s} at all.`
        : q.includes(v)
          ? `${v} is in the queue, but not at the front. A vertex that was discovered earlier is ahead of it (FIFO).`
          : `${v} isn’t even in the queue yet. It gets discovered later, when one of its neighbors is dequeued.`;
      return tries >= 2 ? `${why} The queue is [${q.join(' ')}], so the front is ${B.order[k]}.` : `${why} Tip: keep the queue written down. Dequeue from the front, and enqueue new neighbors at the back in alphabetical order.`;
    },
    tree: (v) => (B.parent[v] ? ekey(g.directed, B.parent[v]!, v) : null),
    mark: (v) => `d=${B.dist[v]}`,
  };
}

export function dfsCoach(g: Graph, start: string): Coach {
  const D = dfs(g, start);
  const why = (k: number) => {
    const x = D.order[k];
    const p = D.parent[x];
    if (k === 0) return `DFS starts at ${x}.`;
    if (!p) return `Every vertex reachable so far is finished (black), so the outer loop starts a new tree at the first white vertex: ${x}.`;
    const prev = D.order[k - 1];
    return p === prev
      ? `${x} is the alphabetically first undiscovered neighbor of ${p}, the vertex we just discovered. DFS goes deeper right away.`
      : `The vertices after ${p} on the stack had no white neighbors left, so DFS backtracked (popped) up to ${p}. Its first undiscovered neighbor is ${x}.`;
  };
  return {
    right: why,
    wrong: (k, _v, tries) =>
      tries >= 2
        ? why(k)
        : 'DFS always continues from the most recently discovered vertex that still has an undiscovered neighbor, and takes its alphabetically first undiscovered neighbor. Only when nothing reachable is left does the outer loop pick a new start vertex.',
    tree: (v) => (D.parent[v] ? ekey(g.directed, D.parent[v]!, v) : null),
    mark: (v) => `${D.d[v]}/${D.f[v]}`,
  };
}

export function dijCoach(g: Graph, s: string): Coach {
  const J = dijkstra(g, s);
  const tent = (k: number): Record<string, number> => (k === 0 ? Object.fromEntries(g.vertices.map((v) => [v, v === s ? 0 : Infinity])) : J.rows[k - 1].dist);
  return {
    right: (k) => {
      const r = J.rows[k];
      return `It had the smallest tentative distance (${J.dist[r.u]}), so it is final.${r.relaxed.length ? ` Relaxing its edges improves ${r.relaxed.map((v) => `${v} → ${r.dist[v]}`).join(', ')}.` : ' None of its edges improve anything.'}`;
    },
    wrong: (k, v, tries) => {
      const t = tent(k);
      const done = new Set(J.order.slice(0, k));
      const base = done.has(v)
        ? `${v} is already final.`
        : t[v] === Infinity
          ? `${v} is still at ∞: no finished vertex has an edge to it yet.`
          : `${v}’s best distance so far is ${t[v]}, but another unfinished vertex is closer.`;
      const list = g.vertices.filter((x) => !done.has(x)).map((x) => `${x}:${inf(t[x])}`).join(', ');
      return tries >= 2 ? `${base} Tentative distances now: ${list}. The smallest is ${J.order[k]}.` : `${base} Work out every unfinished vertex’s best distance through the finished ones (dist[u] + w), and take the smallest.`;
    },
    tree: (v) => (J.pred[v] ? ekey(g.directed, J.pred[v]!, v) : null),
    mark: (v) => String(J.dist[v]),
  };
}

// ------------------------------------------------------------------ your turn: classify DFS edges

export function ClassifyEdges({ ex, start }: { ex: Ex; start: string }) {
  const D = useMemo(() => dfs(ex.g, start), [ex, start]);
  const items = D.kinds.filter((k) => k.kind !== 'tree');
  const [ans, setAns] = useState<Record<number, string>>({});
  const tree = Object.fromEntries(D.kinds.filter((k) => k.kind === 'tree').map((k) => [ekey(true, k.u, k.v), 'tree']));
  const explain = (u: string, v: string, kind: string) => {
    const iu = `${u} ${D.d[u]}/${D.f[u]}`;
    const iv = `${v} ${D.d[v]}/${D.f[v]}`;
    if (kind === 'back') return `${iv} contains ${iu}: ${v} is an ancestor of ${u}. When DFS looked at ${u}→${v}, ${v} was gray (still on the stack). Back edge = cycle.`;
    if (kind === 'forward') return `${iu} contains ${iv}: ${v} is a descendant of ${u}, but this edge isn’t a tree edge. ${v} was reached another way and was already black. Forward edge.`;
    return `${iv} and ${iu} don’t overlap: ${v} finished (at ${D.f[v]}) before ${u} was discovered (at ${D.d[u]}). Neither is an ancestor of the other. Cross edge.`;
  };
  const right = items.filter((it, i) => ans[i] === it.kind).length;
  return (
    <div className="card">
      <p>
        DFS has already run (outer loop alphabetical, starting at {start}). The <b>tree edges</b> are highlighted and dis/finish times are under each vertex. Classify every other edge <b>from the times alone</b>.
      </p>
      <div className="lg-stage">
        <LiveGraph ex={ex} edges={tree} marks={Object.fromEntries(ex.g.vertices.map((v) => [v, `${D.d[v]}/${D.f[v]}`]))} />
      </div>
      <table className="ftable" style={{ margin: '8px 0' }}>
        <thead>
          <tr>
            <th>v when DFS looks at u → v</th>
            <th>times</th>
            <th>edge kind</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>white</td>
            <td>(it becomes v’s parent edge)</td>
            <td>tree</td>
          </tr>
          <tr>
            <td>gray</td>
            <td>v.dis &lt; u.dis &lt; u.finish &lt; v.finish (u inside v)</td>
            <td>back</td>
          </tr>
          <tr>
            <td>black</td>
            <td>u.dis &lt; v.dis &lt; v.finish &lt; u.finish (v inside u)</td>
            <td>forward</td>
          </tr>
          <tr>
            <td>black</td>
            <td>v.dis &lt; v.finish &lt; u.dis &lt; u.finish (disjoint)</td>
            <td>cross</td>
          </tr>
        </tbody>
      </table>
      <div className="lg-kinds">
        {items.map((it, i) => (
          <div key={i} style={{ display: 'contents' }}>
            <span className="edgename">
              {it.u} → {it.v}
            </span>
            <span className="row" style={{ margin: 0 }}>
              {(['back', 'forward', 'cross'] as const).map((k) => (
                <button key={k} className={ans[i] === k ? (k === it.kind ? 'chip on' : 'chip wrongchip') : 'chip'} onClick={() => setAns({ ...ans, [i]: k })}>
                  {k}
                </button>
              ))}
            </span>
            <span className={ans[i] === undefined ? 'muted small' : ans[i] === it.kind ? 'small' : 'small bad-text'}>{ans[i] === undefined ? '' : ans[i] === it.kind ? `✔ ${explain(it.u, it.v, it.kind)}` : `✘ Compare the two intervals: ${it.u} ${D.d[it.u]}/${D.f[it.u]} and ${it.v} ${D.d[it.v]}/${D.f[it.v]}. Which one is inside the other, or are they disjoint?`}</span>
          </div>
        ))}
      </div>
      <p className="muted small">
        {right} / {items.length} correct.
      </p>
    </div>
  );
}

// ------------------------------------------------------------------ Dijkstra and negative edges

const NEG: Ex = {
  g: { directed: true, vertices: ['S', 'A', 'B'], edges: [['S', 'A', 2], ['S', 'B', 4], ['B', 'A', -3]] },
  pos: { S: [30, 90], A: [190, 30], B: [190, 160] },
};

function NegativeDemo() {
  return (
    <div className="card">
      <h3>Why negative weights break Dijkstra</h3>
      <div className="lg-two">
        <div className="lg-stage">
          <LiveGraph ex={NEG} nodes={{ S: 'black', A: 'black', B: 'cur' }} edges={{ 'S>A': 'tree', 'B>A': 'bad now' }} marks={{ S: '0', A: '2 (wrong!)', B: '4' }} />
        </div>
        <ol>
          <li>Extract S (0). Relax: A = 2, B = 4.</li>
          <li>
            Extract A (2): it is the smallest, so Dijkstra declares <b>A = 2 final</b>.
          </li>
          <li>Extract B (4). Relax B → A: 4 + (−3) = 1 &lt; 2… but A is already finished and is never looked at again.</li>
          <li>
            The real shortest path is S → B → A = <b>1</b>, and Dijkstra reported 2.
          </li>
        </ol>
      </div>
      <p>
        <T s="The “extracted = final” argument assumed that adding more edges can only make a path *longer*. A negative edge makes a longer-looking route (through B) end up shorter. With negative edges, use Bellman-Ford. (Adding a constant to every weight to make them positive does *not* fix it: that penalizes paths with more edges.)" />
      </p>
    </div>
  );
}

// ------------------------------------------------------------------ page

const CHECKS: Record<Algo, [string, string][]> = {
  bfs: [
    ['If BFS dequeues u before v, what do you know about their distances?', 'dist[u] ≤ dist[v]. The queue always holds at most two neighboring levels (k and k + 1), in order, so vertices leave in nondecreasing distance. Dijkstra has the same property, for weighted distance.'],
    ['Can BFS find shortest paths in a weighted graph?', 'No. It counts *edges*, not weight. Example: A–C with weight 10 versus A–B–C with weights 1 + 1. BFS says C is 1 edge away and picks the direct edge, but the cheapest path is A–B–C with weight 2. For weights you need Dijkstra.'],
    ['Why is BFS O(V + E) and not O(V · E)?', 'Each vertex is enqueued and dequeued once: O(V). When u is dequeued we scan only *its* adjacency list, which costs degree(u). Summed over all vertices, the degrees add up to 2E (undirected) or E (directed), so the total is O(V + E).'],
    ['What changes with an adjacency matrix?', 'Finding u’s neighbors means scanning the whole row: O(V) per vertex, so O(V²) in total, even if the graph has few edges.'],
    ['What goes wrong if you mark a vertex visited when you *dequeue* it instead of when you enqueue it?', 'The same vertex can be enqueued several times, once by each neighbor that sees it while it is still waiting. The answer is still right, but the work blows up and the BFS tree/order questions come out different. Mark it when you *discover* it.'],
  ],
  dfs: [
    ['u has times 2/9 and v has 4/5. How are they related?', 'v’s interval is nested inside u’s, so v is a descendant of u (parenthesis theorem; Exam 4 Q28: u.dis < v.dis < v.finish < u.finish).'],
    ['u = 2/5 and v = 6/9 in a directed graph. Can there be an edge u → v?', 'No. When DFS scanned u’s edges (between times 2 and 5), v was still white (it wasn’t discovered until 6), so u → v would have been a *tree* edge and v would be nested in u. An edge v → u is possible, though: that’s a cross edge.'],
    ['Which edge kind tells you the graph has a cycle?', 'A back edge, which goes to a gray vertex (an ancestor still on the stack). The path down the tree plus the back edge closes the cycle. No back edges ⇔ acyclic (a DAG).'],
    ['Why does an undirected graph only have tree and back edges?', 'Suppose DFS looks at u–v and v is black. Then v finished first, and while v was exploring it must have looked at its edge to u. At that moment u was either white (then u–v became a tree edge) or gray (a back edge). So the edge was already classified from v’s side, and it can never be forward or cross.'],
    ['What data structure does DFS use? And BFS?', 'DFS: a stack, usually the runtime stack through recursion (LIFO, newest first). BFS: a FIFO queue (oldest first). Swapping that one container is literally the difference between them.'],
    ['How do you get a topological order from DFS?', 'Run DFS on a DAG and list the vertices by *decreasing finish time*. A vertex finishes only after everything it points to has finished, so it comes before all of them.'],
  ],
  dij: [
    ['What does “relax edge (u, v)” mean? (Exam 4 Q29)', 'Check whether going through u gives a shorter path to v: if dist[u] + w < dist[v], set dist[v] = dist[u] + w and pred[v] = u (and decrease-key v). Otherwise nothing happens. No edge is ever deleted.'],
    ['If u is extracted before v, what must be true? (Exam 4 Q30)', 'dist(s, u) ≤ dist(s, v). The heap is keyed by distance from the *source*, so extraction order is the order of distance from the source. It says nothing about u and v being neighbors, or about distances to other vertices.'],
    ['How many times can one vertex’s dist go down?', 'Up to once per incoming edge, because each edge (u, v) is relaxed exactly once, right after u is extracted. In the study-guide graph, B goes 4 → 3, D goes 10 → 8, and E goes 12 → 10.'],
    ['Why O((V + E) log V)?', 'V extract-mins and up to E decrease-keys, each O(log V) in a binary heap. With a plain array instead of a heap, extract-min is an O(V) scan → O(V²), which is actually fine for dense graphs.'],
    ['Dijkstra on a graph where every edge weighs 1 is…', 'Exactly BFS. Distances grow by 1 per edge, so the min-heap gives the same order as a FIFO queue.'],
    ['Is Dijkstra’s shortest-paths tree a minimum spanning tree?', 'Not in general. Dijkstra minimizes each vertex’s distance *from the source*. An MST minimizes the *total* weight of the tree. On the study-guide graph, Dijkstra uses D–F (4) but the MST uses E–F (3). See the MST page.'],
  ],
};

export function GraphLearnPage() {
  const [algo, setAlgo] = useState<Algo>('bfs');
  const [gid, setGid] = useState<Record<Algo, string>>({ bfs: 'G_BFS', dfs: 'G_DFS', dij: 'G_W' });
  const [startBy, setStartBy] = useState<Record<string, string>>({});
  const [mode, setMode] = useState<Mode>('watch');
  const ex = GRAPHS[gid[algo]].ex;
  const start = startBy[`${algo}-${gid[algo]}`] ?? ex.g.vertices[0];
  const key = `${algo}-${gid[algo]}-${start}-${mode}`;
  const steps = useMemo(() => (algo === 'bfs' ? bfsSteps(ex.g, start) : algo === 'dfs' ? dfsSteps(ex.g, start) : dijkstraSteps(ex.g, start)), [algo, ex, start]);
  const coach = useMemo(() => (algo === 'bfs' ? bfsCoach(ex.g, start) : algo === 'dfs' ? dfsCoach(ex.g, start) : dijCoach(ex.g, start)), [algo, ex, start]);
  const order = useMemo(() => (algo === 'bfs' ? bfs(ex.g, start).order : algo === 'dfs' ? dfs(ex.g, start).order : dijkstra(ex.g, start).order), [algo, ex, start]);
  const pickAlgo = (a: Algo) => {
    setAlgo(a);
    setMode('watch');
  };

  return (
    <div className="page wide">
      <header className="page-head">
        <h1>Graphs: BFS, DFS and Dijkstra</h1>
        <p className="muted">Step through each algorithm with the queue, stack or heap visible and the reason for every move, then do it yourself by clicking. The MST page (Kruskal, Prim) builds on this one.</p>
      </header>

      <div className="card explain lg-big">
        <h3>Read this first: one skeleton, three algorithms</h3>
        <p>
          A graph is a set of <b>vertices</b> (dots) and <b>edges</b> (lines between them). An edge may have a <b>direction</b> (u → v, one way) and/or a <b>weight</b> (a cost or distance).
        </p>
        <p>BFS, DFS and Dijkstra are the same loop. Each one keeps a collection of vertices that have been <i>discovered but not finished</i> (the frontier):</p>
        <pre className="code">{`put the start vertex in the collection
while the collection is not empty:
    take ONE vertex u out
    for each neighbor v of u:
        if v is new (or now reachable more cheaply): put v in`}</pre>
        <p>The only real difference is which vertex you take out next:</p>
        <table className="ftable">
          <thead>
            <tr>
              <th>algorithm</th>
              <th>collection</th>
              <th>takes out…</th>
              <th>so it spreads…</th>
              <th>and gives you</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>BFS</td>
              <td>FIFO queue</td>
              <td>the oldest</td>
              <td>in rings: 1 edge away, then 2, then 3…</td>
              <td>fewest-edge paths</td>
            </tr>
            <tr>
              <td>DFS</td>
              <td>stack (recursion)</td>
              <td>the newest</td>
              <td>down one path as far as possible, then backs up</td>
              <td>dis/finish times, edge kinds, cycles</td>
            </tr>
            <tr>
              <td>Dijkstra</td>
              <td>min-heap by dist</td>
              <td>the closest (total weight)</td>
              <td>in rings of distance</td>
              <td>cheapest (weighted) paths</td>
            </tr>
            <tr>
              <td>Prim (MST)</td>
              <td>min-heap by edge weight</td>
              <td>the cheapest edge into the tree</td>
              <td>one tree grows</td>
              <td>minimum spanning tree</td>
            </tr>
          </tbody>
        </table>
        <p>
          <b>Colors</b> (used by every trace here): <b>white</b> = not seen yet · <b>gray</b> = discovered, still in the collection (or on the stack) · <b>black</b> = finished. All of them run in O(V + E) with adjacency lists (times log V when there is a heap). <b>Exam convention:</b> neighbors are taken in alphabetical order.
        </p>
      </div>

      <div className="row lg-tabs">
        {(
          [
            ['bfs', 'BFS'],
            ['dfs', 'DFS'],
            ['dij', 'Dijkstra'],
          ] as const
        ).map(([a, name]) => (
          <button key={a} className={algo === a ? 'tab on' : 'tab'} onClick={() => pickAlgo(a)}>
            {name}
          </button>
        ))}
        <a href="#mstlearn" className="muted small" style={{ marginLeft: 'auto' }}>
          → Minimum spanning trees
        </a>
      </div>

      {algo === 'bfs' && (
        <div className="card explain">
          <h3>BFS: the big idea</h3>
          <p>
            <T s="Think of dropping a stone in water. BFS visits the start, then *everything* 1 edge away, then everything 2 edges away, and so on. The FIFO queue is what makes that happen: vertices are served in the order they were discovered, so a whole level is finished before the next one starts." />
          </p>
          <ul>
            <li>
              <T s="Mark (gray) a vertex the moment you *discover* it, so it can’t be enqueued twice." />
            </li>
            <li>
              <T s="dist[v] = dist[u] + 1 and parent[v] = u when v is discovered. The parent edges form the *BFS tree*, and each dist is the fewest number of edges from the start." />
            </li>
            <li>
              <T s="Exam move: write the queue down and update it on every dequeue. Neighbors are enqueued in alphabetical order." />
            </li>
          </ul>
        </div>
      )}
      {algo === 'dfs' && (
        <div className="card explain">
          <h3>DFS: the big idea</h3>
          <p>
            <T s="Think of exploring a maze with one hand on the wall: keep walking into new rooms, and only when you hit a dead end, walk *back* to the last room that still has an unexplored door. The recursion (the runtime stack) is your trail of breadcrumbs back." />
          </p>
          <ul>
            <li>
              <T s="Each vertex gets two timestamps from one shared clock: *dis* when its call starts (it turns gray), and *finish* when its call returns (it turns black)." />
            </li>
            <li>
              <T s="*Parenthesis theorem*: if you write ( at dis and ) at finish, the parentheses nest properly. v is a descendant of u ⇔ v’s interval sits inside u’s. Two unrelated vertices have disjoint intervals. They never partly overlap." />
            </li>
            <li>
              <T s="Edge kinds depend on v’s color when u looks at it: white → *tree*, gray → *back* (a cycle!), black → *forward* (v is inside u’s interval) or *cross* (v finished before u started)." />
            </li>
            <li>
              <T s="The outer loop restarts DFS from every still-white vertex, so the result is a DFS *forest*." />
            </li>
          </ul>
        </div>
      )}
      {algo === 'dij' && (
        <div className="card explain">
          <h3>Dijkstra: the big idea</h3>
          <p>
            <T s="BFS with weights. Every vertex has a *tentative* distance (best found so far, ∞ at first). Repeatedly take the unfinished vertex with the *smallest* tentative distance, declare it final, and use it to try to improve (*relax*) its neighbors." />
          </p>
          <ul>
            <li>
              <T s="*Relax (u, v)*: “is going through u cheaper?” If dist[u] + w < dist[v], update dist[v] and set pred[v] = u." />
            </li>
            <li>
              <T s="*Why is the extracted vertex final?* Everything else still in the heap has a distance at least as big. Any other route would go through one of them and then add edges that weigh ≥ 0, so it can only be longer. This is exactly why weights must be non-negative." />
            </li>
            <li>
              <T s="The pred pointers form the *shortest-paths tree*. To read the path to v, follow pred backwards to the source." />
            </li>
            <li>
              <T s="Vertices come out in order of distance from the source. O((V + E) log V) with a binary heap." />
            </li>
          </ul>
        </div>
      )}

      <div className="card controls">
        <Chips label="Graph:" value={gid[algo]} options={FOR[algo].map((id) => [id, GRAPHS[id].name] as [string, string])} onChange={(id) => setGid({ ...gid, [algo]: id })} />
        <Chips label={algo === 'dfs' ? 'First root:' : 'Start:'} value={start} options={ex.g.vertices.map((v) => [v, v] as [string, string])} onChange={(v) => setStartBy({ ...startBy, [`${algo}-${gid[algo]}`]: v })} />
        <Chips<Mode>
          label="Mode:"
          value={mode}
          options={[['watch', '▶ Watch it'], ['try', '✋ Your turn: click the order'], ...(algo === 'dfs' && ex.g.directed ? [['classify', '✋ Your turn: classify edges'] as [Mode, string]] : [])]}
          onChange={setMode}
        />
      </div>

      {mode === 'watch' && <AlgoPlayer key={key} ex={ex} steps={steps} code={algo === 'bfs' ? BFS_CODE : algo === 'dfs' ? DFS_CODE : DIJ_CODE} legend={algo === 'bfs' ? LEG_BFS : algo === 'dfs' ? LEG_DFS : LEG_DIJ} tableTitle="The Dijkstra table (one row per extraction)" />}
      {mode === 'try' && (
        <TryOrder
          key={key}
          ex={ex}
          order={order}
          coach={coach}
          what={algo === 'bfs' ? `BFS visits (dequeues) them, starting at ${start}` : algo === 'dfs' ? `DFS discovers them (first root ${start}, then the outer loop goes alphabetically)` : `Dijkstra extracts them from the heap, starting at ${start}. Distances appear as vertices are finished`}
          done={algo === 'bfs' ? 'That’s the BFS order. The highlighted edges are the BFS tree.' : algo === 'dfs' ? 'That’s the DFS discovery order, with dis/finish times. Highlighted = tree edges.' : 'That’s the extraction order, nondecreasing in distance. Highlighted = shortest-paths tree.'}
        />
      )}
      {mode === 'classify' && <ClassifyEdges key={key} ex={ex} start={start} />}
      {mode === 'try' && <Legend items={[['node', 'cur', 'last discovered'], ['node', 'black', 'discovered'], ['node', 'wrong', 'wrong pick']]} />}

      {algo === 'dij' && <NegativeDemo />}
      <Checks items={CHECKS[algo]} />
    </div>
  );
}
