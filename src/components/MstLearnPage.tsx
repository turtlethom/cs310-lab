import { useMemo, useState } from 'react';
import { dijkstra, kruskal, prim } from '../lib/graph';
import { G_MST2, G_W } from '../lib/graphExamples';
import { KRUSKAL_CODE, PRIM_CODE, crossing, ekey, kruskalSteps, primSteps, weightOf } from '../lib/graphSteps';
import { AlgoPlayer, Checks, Chips, Legend, LiveGraph, StepTable, T, type Ex, type LegendItem } from './graph/GraphKit';
import { CodePanel } from './Player';

type Tab = 'kruskal' | 'prim' | 'compare';
const GRAPHS: Record<string, { ex: Ex; name: string }> = {
  G_W: { ex: G_W, name: 'study-guide graph (6 vertices)' },
  G_MST2: { ex: G_MST2, name: 'alternative-final graph (7 vertices, ties)' },
};
const en = (u: string, v: string) => (u < v ? `${u}–${v}` : `${v}–${u}`);
const k = (u: string, v: string) => ekey(false, u, v);
const set = (xs: Iterable<string>) => `{${[...xs].sort().join(', ')}}`;

const LEG_K: LegendItem[] = [
  ['node', 'white', 'alone (its own tree)'],
  ['node', 'g0', 'same color = same tree'],
  ['node', 'g1', ''],
  ['edge', 'tree', 'MST edge'],
  ['edge', 'ok', 'added now'],
  ['edge', 'bad', 'skipped: cycle'],
];
const LEG_P: LegendItem[] = [
  ['node', 'intree', 'in the tree T'],
  ['node', 'cur', 'just added'],
  ['edge', 'tree', 'MST edge'],
  ['edge', 'cand', 'crosses the cut'],
  ['edge', 'best', 'cheapest crossing'],
  ['edge', 'dim', 'inside T (cycle)'],
];

// ------------------------------------------------------------------ spanning-tree pictures

function WhatIsIt() {
  const mst = kruskal(G_W.g);
  const pics: { edges: string[]; title: string; text: string; ok?: boolean }[] = [
    { edges: ['A-C', 'B-C', 'B-D', 'D-E'], title: '✘ not spanning', text: 'F is left out. A spanning tree must reach every vertex.' },
    { edges: ['A-B', 'A-C', 'B-C', 'D-E', 'E-F'], title: '✘ has a cycle', text: 'A–B–C–A is a cycle, so one of those edges is wasted. With only 5 edges, the two halves can’t be joined.' },
    { edges: ['A-B', 'B-D', 'D-F', 'E-F', 'C-E'], title: '✔ spanning tree, but not minimum', text: `Connects everything, no cycle, 5 = V − 1 edges. Total ${weightOf(G_W.g, ['A-B', 'B-D', 'D-F', 'E-F', 'C-E'])}.` },
    { edges: mst.tree, title: '✔ minimum spanning tree', text: `Also a spanning tree, with the smallest possible total: ${mst.total}.`, ok: true },
  ];
  return (
    <div className="card explain lg-big">
      <h3>Read this first: what an MST is</h3>
      <p>
        <T s="Start with a *connected, undirected, weighted* graph. A *spanning tree* is a set of its edges that (1) reaches every vertex, (2) has no cycle, and so (3) has exactly *V − 1 edges*. A *minimum* spanning tree (MST) is a spanning tree whose total edge weight is as small as possible." />
      </p>
      <p>
        <T s="Picture it as wiring houses into one network with the least cable. There is *no start vertex* and *no distance from anywhere*: only the sum of the chosen edges counts." />
      </p>
      <div className="lg-two">
        {pics.map((p) => (
          <div key={p.title} className="figure">
            <LiveGraph ex={G_W} edges={Object.fromEntries(p.edges.map((e) => [e, p.ok ? 'ok' : 'tree']))} scale={0.8} />
            <figcaption>
              <b>{p.title}</b>. {p.text}
            </figcaption>
          </div>
        ))}
      </div>
      <p>
        <T s="Why exactly V − 1 edges? Start with V separate vertices. Each edge that doesn’t make a cycle joins two separate pieces into one, so the number of pieces drops by 1. You need V − 1 such joins to get down to one piece. One more edge would join two vertices that are already connected, which is a cycle." />
      </p>
    </div>
  );
}

// ------------------------------------------------------------------ the cut property

export function CutDemo() {
  const [gid, setGid] = useState('G_W');
  const ex = GRAPHS[gid].ex;
  const [S, setS] = useState<Set<string>>(new Set(['A']));
  const [showMst, setShowMst] = useState(false);
  const mst = useMemo(() => new Set(kruskal(ex.g).tree), [ex]);
  const toggle = (v: string) => {
    const n = new Set(S);
    if (n.has(v)) n.delete(v);
    else n.add(v);
    setS(n);
  };
  const cr = crossing(ex.g, S);
  const min = cr.length ? cr[0].w : 0;
  const lightest = cr.filter((e) => e.w === min);
  const nodes = Object.fromEntries(ex.g.vertices.map((v) => [v, S.has(v) ? 'side' : 'white']));
  const edges: Record<string, string> = {};
  if (showMst) for (const e of mst) edges[e] = 'tree';
  for (const e of cr) edges[k(e.u, e.v)] = e.w === min ? 'best' : 'cand';
  const mstCross = cr.filter((e) => mst.has(k(e.u, e.v)));
  const rest = ex.g.vertices.filter((v) => !S.has(v));
  return (
    <div className="card">
      <h3>Why greedy works, part 1: the cut property</h3>
      <p>
        <T s="A *cut* splits the vertices into two groups. Click vertices to move them between the blue group S and the white group. The edges that *cross* the cut (one end on each side) are dashed, and the cheapest crossing edge is orange." />
      </p>
      <Chips label="Graph:" value={gid} options={Object.entries(GRAPHS).map(([id, g]) => [id, g.name] as [string, string])} onChange={(id) => (setGid(id), setS(new Set(['A'])))} />
      <div className="lg-two">
        <div className="lg-stage">
          <LiveGraph ex={ex} nodes={nodes} edges={edges} onNode={toggle} />
        </div>
        <div>
          <p>
            <b>S</b> = {set(S)} · <b>other side</b> = {set(rest)}
          </p>
          {cr.length ? (
            <>
              <p>
                Crossing edges: {cr.map((e) => `${en(e.u, e.v)} (${e.w})`).join(', ')}.
              </p>
              <p>
                Cheapest: <b>{lightest.map((e) => `${en(e.u, e.v)} (${e.w})`).join(' and ')}</b>
                {lightest.length > 1 ? ' (a tie)' : ''}.
              </p>
              <p className="lg-feedback ok">
                {lightest.length === 1
                  ? mst.has(k(lightest[0].u, lightest[0].v))
                    ? `✔ ${en(lightest[0].u, lightest[0].v)} is in the MST. It has to be: it is the unique cheapest edge across this cut.`
                    : '…'
                  : `With a tie, at least one of the cheapest edges is in every MST. This MST uses ${mstCross.filter((e) => e.w === min).map((e) => en(e.u, e.v)).join(', ')}.`}{' '}
                The MST crosses this cut using {mstCross.map((e) => `${en(e.u, e.v)} (${e.w})`).join(', ')}.
              </p>
            </>
          ) : (
            <p className="muted">Put at least one vertex on each side.</p>
          )}
          <label className="row">
            <input type="checkbox" checked={showMst} onChange={(e) => setShowMst(e.target.checked)} /> show the MST (blue)
          </label>
          <button onClick={() => setS(new Set())}>clear S</button>
        </div>
      </div>
      <div className="lg-msg">
        <p>
          <b>Cut property:</b> for <i>any</i> cut, the cheapest edge crossing it belongs to a minimum spanning tree.
        </p>
        <p className="lg-why">
          <b>Why: </b>
          <T s="Take any spanning tree that does *not* use the cheapest crossing edge e = x–y. That tree still connects x to y, and since x and y are on opposite sides, its path from x to y has to cross the cut somewhere, using some other crossing edge f. f weighs at least as much as e (e is the cheapest). Swap them: add e and remove f. The result is still connected, still has V − 1 edges, and weighs the same or less. So there is always an MST that uses e." />
        </p>
        <p className="lg-why">
          <b>Why this matters: </b>
          <T s="Both MST algorithms are this one rule applied over and over. Prim’s cut is always *(the tree so far) vs (everything else)*. Kruskal’s cut is *(the tree containing u) vs (everything else)*. Each time they add the cheapest edge across a cut, so every edge they add is safe." />
        </p>
      </div>
    </div>
  );
}

function CycleProperty() {
  return (
    <div className="card">
      <h3>Why greedy works, part 2: the cycle property</h3>
      <div className="lg-two">
        <div className="lg-stage">
          <LiveGraph ex={G_W} edges={{ 'C-D': 'cand', 'D-E': 'cand', 'C-E': 'bad now' }} nodes={{ C: 'side', D: 'side', E: 'side' }} scale={0.9} />
        </div>
        <div>
          <p>
            <T s="*Cycle property:* the heaviest edge on any cycle is not needed (with distinct weights it is in *no* MST)." />
          </p>
          <p>
            <T s="Cycle C–D–E–C: C–D 8, D–E 2, C–E 10. Drop C–E (10) and C and E are still connected through D. Any tree that used C–E could swap it for C–D or D–E, whichever one reconnects the two halves, and come out cheaper." />
          </p>
          <p>
            <T s="This is Kruskal’s *skip* rule. When Kruskal reaches an edge whose ends are already connected, every edge on that path was added earlier, so each weighs ≤ this one. It is the heaviest edge on the cycle, so it gets thrown away." />
          </p>
          <p className="muted small">
            <T s="The opposite is not true: the heaviest edge in the whole *graph* can be in the MST, if it is the only way to reach some vertex (it lies on no cycle)." />
          </p>
        </div>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ Kruskal: your turn

export function KruskalTry({ ex }: { ex: Ex }) {
  const steps = useMemo(() => kruskalSteps(ex.g), [ex]);
  const decide = useMemo(() => steps.map((s, i) => (s.table?.hot !== undefined ? i : -1)).filter((i) => i >= 0), [steps]);
  const stopIdx = steps.findIndex((s) => s.msg.includes('so stop'));
  const [n, setN] = useState(0); // decisions made
  const [stopAsked, setStopAsked] = useState(false);
  const [fb, setFb] = useState<{ cls: string; text: string }>({ cls: 'info', text: 'Edges are sorted, cheapest first. For the highlighted edge: add it, or skip it because it would make a cycle?' });
  const [misses, setMisses] = useState(0);
  const atStop = n === decide.length && stopIdx >= 0 && !stopAsked;
  const finished = n === decide.length && (stopIdx < 0 || stopAsked);
  const si = n < decide.length ? decide[n] : -1;
  const prev = si >= 0 ? steps[si - 1] : steps[steps.length - 1];
  const cur = si >= 0 ? steps[si] : null;
  const row = cur ? cur.table!.rows[cur.table!.hot!] : null;
  const shown = useMemo(() => {
    if (!cur) return prev;
    const e = row![1].split('–');
    const edges: Record<string, string> = {};
    for (const [id, c] of Object.entries(prev.edges)) if (c === 'tree' || c === 'ok now') edges[id] = 'tree';
    edges[k(e[0], e[1])] = 'best now';
    const tbl = { ...prev.table!, hot: cur.table!.hot };
    return { ...prev, edges, table: tbl };
  }, [cur, prev, row]);

  const answer = (add: boolean) => {
    if (!cur || !row) return;
    const shouldAdd = row[3] === 'added';
    const [u, v] = row[1].split('–');
    if (add === shouldAdd) {
      setFb({ cls: 'ok', text: `✔ ${cur.msg}` });
      setN(n + 1);
    } else {
      setMisses(misses + 1);
      setFb({
        cls: 'bad',
        text: add
          ? `✘ Look at the colors: ${u} and ${v} are already in the same tree. Can you walk from ${u} to ${v} along blue MST edges? If you can, this edge would close a cycle.`
          : `✘ ${u} and ${v} are in different trees (different colors, or one of them is still alone). An edge between two different trees can never close a cycle, and since it is the cheapest edge left, it is safe.`,
      });
    }
  };
  const stopAnswer = (stop: boolean) => {
    if (stop) {
      setStopAsked(true);
      setFb({ cls: 'ok', text: `✔ ${steps[stopIdx].msg}` });
    } else {
      setMisses(misses + 1);
      setFb({ cls: 'bad', text: `✘ How many edges does any spanning tree on ${ex.g.vertices.length} vertices have? Once you have that many, every vertex is in one tree, and every remaining edge would close a cycle (Exam 4 Q31).` });
    }
  };
  const reset = () => {
    setN(0);
    setStopAsked(false);
    setMisses(0);
    setFb({ cls: 'info', text: 'Edges are sorted, cheapest first. For the highlighted edge: add it, or skip it because it would make a cycle?' });
  };
  const view = finished ? steps[steps.length - 1] : shown;
  return (
    <div className="trav-grid">
      <div className="card">
        <div className="lg-stage">
          <LiveGraph ex={ex} nodes={view.nodes} edges={view.edges} />
        </div>
        <Legend items={LEG_K} />
        {cur && (
          <div className="row">
            <b>
              {row![1]} ({row![2]}):
            </b>
            <button className="primary" onClick={() => answer(true)}>
              ✚ Add it
            </button>
            <button onClick={() => answer(false)}>✘ Skip it (cycle)</button>
          </div>
        )}
        {atStop && (
          <div className="row">
            <b>The MST has {ex.g.vertices.length - 1} edges. Now what?</b>
            <button className="primary" onClick={() => stopAnswer(true)}>
              Stop
            </button>
            <button onClick={() => stopAnswer(false)}>Keep checking the remaining edges</button>
          </div>
        )}
        <p className={`lg-feedback ${fb.cls}`}>
          <T s={fb.text} />
        </p>
        {finished && <p className="good">🎉 Done: MST total {kruskal(ex.g).total}.</p>}
        <div className="row">
          <span className="muted">
            {misses} miss{misses === 1 ? '' : 'es'}
          </span>
          <button onClick={reset}>↺ Start over</button>
        </div>
      </div>
      <div className="side">
        <div className="card">
          <h4>Sorted edges</h4>
          <StepTable table={view.table!} />
        </div>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ Prim: your turn

export function PrimTry({ ex, r }: { ex: Ex; r: string }) {
  const [T_, setT] = useState<Set<string>>(new Set([r]));
  const [tree, setTree] = useState<string[]>([]);
  const [fb, setFb] = useState<{ cls: string; text: string }>({ cls: 'info', text: `The tree starts as {${r}}. Click the edge Prim adds next.` });
  const [misses, setMisses] = useState(0);
  const [tries, setTries] = useState(0);
  const [hint, setHint] = useState(false);
  const total = weightOf(ex.g, tree);
  const done = T_.size === ex.g.vertices.length;
  const cr = crossing(ex.g, T_);
  const click = (a: string, b: string) => {
    if (done) return;
    const id = k(a, b);
    const w = ex.g.edges.find(([x, y]) => k(x, y) === id)![2] ?? 1;
    const e = en(a, b);
    const miss = (text: string) => {
      setMisses(misses + 1);
      setTries(tries + 1);
      setFb({ cls: 'bad', text: tries + 1 >= 2 ? `${text} The cheapest edge leaving the tree is ${en(cr[0].u, cr[0].v)} (${cr[0].w}).` : text });
    };
    if (tree.includes(id)) return setFb({ cls: 'info', text: `${e} is already in the tree.` });
    if (T_.has(a) && T_.has(b)) return miss(`✘ ${a} and ${b} are both already in the tree, so ${e} would close a cycle.`);
    if (!T_.has(a) && !T_.has(b)) return miss(`✘ Neither ${a} nor ${b} is in the tree yet. Prim grows ONE tree, so the edge must have exactly one end in T = ${set(T_)}. (Grabbing the cheapest edge anywhere is Kruskal’s rule.)`);
    if (w > cr[0].w) return miss(`✘ ${e} (${w}) does leave the tree, but there is a cheaper edge leaving it.`);
    const v = T_.has(a) ? b : a;
    const nT = new Set(T_).add(v);
    const ties = cr.filter((x) => x.w === w).length > 1;
    setT(nT);
    setTree([...tree, id]);
    setTries(0);
    setFb({
      cls: 'ok',
      text: `✔ ${e} (${w}) is the cheapest edge crossing the cut ${set(T_)} | rest${ties ? ' (tied with another, and either is fine)' : ''}. ${v} joins: T = ${set(nT)}.${nT.size === ex.g.vertices.length ? ` 🎉 All ${nT.size} vertices, total ${total + w}. Kruskal’s total is ${kruskal(ex.g).total}: the same, as it must be.` : ''}`,
    });
  };
  const nodes = Object.fromEntries(ex.g.vertices.map((v) => [v, T_.has(v) ? 'intree' : 'white']));
  const edges: Record<string, string> = {};
  for (const [a, b] of ex.g.edges) if (T_.has(a) && T_.has(b)) edges[k(a, b)] = 'dim';
  if (hint) for (const e of cr) edges[k(e.u, e.v)] = 'cand';
  for (const e of tree) edges[e] = 'tree';
  return (
    <div className="card">
      <div className="lg-stage">
        <LiveGraph ex={ex} nodes={nodes} edges={edges} onEdge={click} />
      </div>
      <Legend items={[['node', 'intree', 'in T'], ['edge', 'tree', 'your MST edges'], ['edge', 'cand', 'crossing (hint)'], ['edge', 'dim', 'inside T']]} />
      <p className={`lg-feedback ${fb.cls}`}>
        <T s={fb.text} />
      </p>
      <div className="row">
        <span>
          T = {set(T_)} · total {total}
        </span>
        <label>
          <input type="checkbox" checked={hint} onChange={(e) => setHint(e.target.checked)} /> show the crossing edges
        </label>
        <span className="muted">
          {misses} miss{misses === 1 ? '' : 'es'}
        </span>
        <button
          onClick={() => {
            setT(new Set([r]));
            setTree([]);
            setMisses(0);
            setTries(0);
            setFb({ cls: 'info', text: `The tree starts as {${r}}. Click the edge Prim adds next.` });
          }}
        >
          ↺ Start over
        </button>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ compare

export function Compare() {
  const mst = kruskal(G_W.g);
  const dj = dijkstra(G_W.g, 'A');
  const spt = G_W.g.vertices.filter((v) => dj.pred[v]).map((v) => k(dj.pred[v]!, v));
  const sptW = weightOf(G_W.g, spt);
  const pr = prim(G_W.g, 'A');
  const inMst = dijkstra({ ...G_W.g, edges: G_W.g.edges.filter(([a, b]) => mst.tree.includes(k(a, b))) }, 'A').dist;
  return (
    <>
      <div className="card">
        <h3>Kruskal vs Prim</h3>
        <table className="ftable">
          <thead>
            <tr>
              <th></th>
              <th>Kruskal</th>
              <th>Prim</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>rule</td>
              <td>cheapest edge anywhere that joins two different trees</td>
              <td>cheapest edge leaving the one tree</td>
            </tr>
            <tr>
              <td>mid-run (Exam 4 Q33)</td>
              <td>a forest of trees that merge</td>
              <td>one connected tree that grows</td>
            </tr>
            <tr>
              <td>start vertex?</td>
              <td>no</td>
              <td>yes (any one; same total)</td>
            </tr>
            <tr>
              <td>data structures</td>
              <td>sorted edge list + union-find</td>
              <td>min-heap (priority queue)</td>
            </tr>
            <tr>
              <td>time</td>
              <td>O(E log E) = O(E log V), for the sort</td>
              <td>O((V + E) log V) with a binary heap; O(V²) with an array/matrix</td>
            </tr>
            <tr>
              <td>stops when</td>
              <td>V − 1 edges added (Exam 4 Q31)</td>
              <td>all V vertices are in the tree</td>
            </tr>
            <tr>
              <td>good for</td>
              <td>sparse graphs, edges given as a list</td>
              <td>dense graphs</td>
            </tr>
            <tr>
              <td>ties</td>
              <td colSpan={2}>
                <T s="May pick different edges, but always the same total. With all weights distinct the MST is unique, and both find it (Exam 4 Q32)." />
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div className="card">
        <h3>Prim vs Dijkstra: nearly the same code, different key</h3>
        <p>
          <T s="Both keep a min-heap of the vertices outside a growing set, extract the smallest, then update its neighbors. The only difference is what the key means:" />
        </p>
        <div className="lg-two">
          <div>
            <h4>Prim (key = cheapest edge into the tree)</h4>
            <CodePanel lines={['u = Q.extractMin()', 'for each edge (u, v), weight w:', '  if v in Q and w < v.key:', '    v.key = w', '    v.parent = u']} on={3} />
          </div>
          <div>
            <h4>Dijkstra (key = total distance from s)</h4>
            <CodePanel lines={['u = Q.extractMin()', 'for each edge (u, v), weight w:', '  if u.dist + w < v.dist:', '    v.dist = u.dist + w', '    v.pred = u']} on={3} />
          </div>
        </div>
        <p>
          <T s="Prim asks “how cheap is it to attach v to the tree?”. Dijkstra asks “how far is v from s?”. That one change gives two different trees:" />
        </p>
        <div className="lg-two">
          <div className="figure">
            <LiveGraph ex={G_W} edges={Object.fromEntries(mst.tree.map((e) => [e, 'tree']))} marks={{ A: 'start' }} />
            <figcaption>
              <b>MST</b> (Kruskal or Prim from A, order {pr.added.map((e) => e.edge).join(', ')}): total weight <b>{mst.total}</b>. F is attached by E–F (3).
            </figcaption>
          </div>
          <div className="figure">
            <LiveGraph ex={G_W} edges={Object.fromEntries(spt.map((e) => [e, 'ok']))} marks={Object.fromEntries(G_W.g.vertices.map((v) => [v, `d=${dj.dist[v]}`]))} />
            <figcaption>
              <b>Dijkstra’s shortest-paths tree from A</b>: total weight <b>{sptW}</b>, more than the MST. But F is at distance {dj.dist.F} via D–F, while in the MST the path A→F costs {inMst.F}.
            </figcaption>
          </div>
        </div>
        <p>
          <T s="The MST minimizes the *sum of all its edges*. The shortest-paths tree minimizes *each vertex’s distance from s*. Neither is better: they answer different questions." />
        </p>
      </div>
      <div className="card explain">
        <h3>Facts that make good exam questions</h3>
        <ul>
          <li>
            <T s="All weights distinct ⇒ exactly one MST. Ties ⇒ maybe several MSTs, all with the same total." />
          </li>
          <li>
            <T s="Add the same constant c to every weight: the MST stays the same (every spanning tree has V − 1 edges, so every total goes up by (V − 1)c). Shortest paths *can* change, because paths with more edges get penalized more." />
          </li>
          <li>
            <T s="Negative weights are fine for MST algorithms: they only compare weights and never add them up along a path. (They break Dijkstra.)" />
          </li>
          <li>
            <T s="The cheapest edge in the graph is always in an MST (cut property, with a cut that separates its two ends). The most expensive edge can be in the MST too, if it is a bridge." />
          </li>
          <li>
            <T s="A disconnected graph has no spanning tree. Kruskal then gives a minimum spanning *forest*, and Prim only spans the start vertex’s component." />
          </li>
          <li>
            <T s="MST is defined for *undirected* graphs. Kruskal and Prim don’t work on directed graphs." />
          </li>
        </ul>
      </div>
    </>
  );
}

// ------------------------------------------------------------------ page

const CHECKS: [string, string][] = [
  ['A connected weighted graph has 8 vertices and 14 edges. When can Kruskal safely stop? (Exam 4 Q31)', 'After adding 7 = V − 1 edges. Every spanning tree on 8 vertices has 7 edges, and an 8th edge would always close a cycle. Not "after checking all 14 edges" (that works but isn’t needed), and not "after the first rejection" (rejections happen early).'],
  ['Kruskal and Prim return different edge sets with the same total. What does that mean? (Exam 4 Q32)', 'The graph has more than one MST, which is only possible when some weights tie. Neither algorithm made a mistake.'],
  ['Kruskal vs Prim halfway through: what does each look like? (Exam 4 Q33)', 'Kruskal: a forest of several trees that gradually merge. Prim: one connected tree that grows by one vertex at a time. Neither one computes distances or needs a shortest-path tree.'],
  ['How does Kruskal know an edge would make a cycle?', 'Its two ends are already in the same tree (same component). Union-find answers that: FIND(u) == FIND(v) means they are connected, so skip the edge. UNION merges two trees when an edge is added. Both are nearly O(1).'],
  ['Is the cheapest edge in the graph always in the MST?', 'Yes (or, with a tie, in some MST). Take a cut with one of its endpoints on each side: it is the cheapest edge crossing that cut. Kruskal’s very first step adds it.'],
  ['Can the most expensive edge be in the MST?', 'Yes, if it is the only connection to some part of the graph (a bridge). The cycle property only throws out the heaviest edge *on a cycle*.'],
  ['Does Prim’s start vertex change the answer?', 'Not the total weight. With ties it may change which edges are chosen; with distinct weights you get the same unique MST, just in a different order.'],
  ['Add 5 to every edge weight. Does the MST change? Does a shortest path change?', 'The MST doesn’t change: every spanning tree has V − 1 edges, so every total rises by 5(V − 1) and the ranking stays the same. A shortest path can change: a 3-edge path gains 15, but a 1-edge path only gains 5.'],
  ['Why is an MST not the same as Dijkstra’s shortest-paths tree?', 'An MST minimizes the total weight of the tree. The SPT minimizes each vertex’s distance from the source. On the study-guide graph, the MST attaches F with E–F (3), while the SPT uses D–F (4), because F is closer to A that way (12 vs 13).'],
  ['Time complexity of Kruskal? Of Prim?', 'Kruskal: O(E log E), dominated by sorting the edges (log E = O(log V), so also O(E log V)). Prim with a binary heap: O((V + E) log V) = O(E log V) for a connected graph. Prim with an adjacency matrix and a plain array: O(V²).'],
];

export function MstLearnPage() {
  const [tab, setTab] = useState<Tab>('kruskal');
  const [gid, setGid] = useState('G_W');
  const [mode, setMode] = useState<'watch' | 'try'>('watch');
  const [root, setRoot] = useState('A');
  const ex = GRAPHS[gid].ex;
  const kSteps = useMemo(() => kruskalSteps(ex.g), [ex]);
  const pSteps = useMemo(() => primSteps(ex.g, root), [ex, root]);
  const key = `${tab}-${gid}-${root}-${mode}`;
  return (
    <div className="page wide">
      <header className="page-head">
        <h1>Minimum Spanning Trees: Kruskal and Prim</h1>
        <p className="muted">What an MST is, why the greedy choice is always safe (the cut and cycle properties), each algorithm step by step with the reason for every edge, then do both yourself. Last: how MSTs differ from Dijkstra.</p>
      </header>

      <WhatIsIt />
      <CutDemo />
      <CycleProperty />

      <div className="row lg-tabs">
        {(
          [
            ['kruskal', 'Kruskal'],
            ['prim', 'Prim'],
            ['compare', 'Compare: Kruskal vs Prim vs Dijkstra'],
          ] as const
        ).map(([t, name]) => (
          <button key={t} className={tab === t ? 'tab on' : 'tab'} onClick={() => setTab(t)}>
            {name}
          </button>
        ))}
        <a href="#graphlearn" className="muted small" style={{ marginLeft: 'auto' }}>
          ← BFS, DFS, Dijkstra
        </a>
      </div>

      {tab === 'kruskal' && (
        <div className="card explain">
          <h3>Kruskal: the big idea</h3>
          <p>
            <T s="Sort every edge from cheapest to most expensive and go down the list. Take an edge unless it would make a cycle. That’s it." />
          </p>
          <ul>
            <li>
              <T s="Every vertex starts as its own little tree, so the start is a *forest* of V trees. Each added edge merges two trees into one. After V − 1 additions only one tree is left." />
            </li>
            <li>
              <T s="“Would it make a cycle?” is the same question as “are both ends already in the same tree?”. Union-find answers it: FIND(u) = FIND(v) → skip." />
            </li>
            <li>
              <T s="Why is a taken edge safe? It is the cheapest edge leaving its endpoint’s tree (all cheaper ones were already handled), so the cut property applies. Why is a skipped edge useless? It is the heaviest edge on the cycle it would close (cycle property)." />
            </li>
          </ul>
        </div>
      )}
      {tab === 'prim' && (
        <div className="card explain">
          <h3>Prim: the big idea</h3>
          <p>
            <T s="Grow one tree outward from a start vertex. At every step, look at all edges that leave the tree (exactly one end inside) and add the cheapest one, along with the new vertex it reaches." />
          </p>
          <ul>
            <li>
              <T s="The tree vs everything else is a cut, and Prim takes the cheapest crossing edge, which is the cut property directly. It stays one connected tree the whole time." />
            </li>
            <li>
              <T s="Edges with both ends already inside the tree are ignored, since adding one would close a cycle." />
            </li>
            <li>
              <T s="Heap version: each outside vertex has a *key* = the weight of its cheapest edge to the tree (∞ if none). Extract the minimum key, then lower the keys of its neighbors. The “key …” labels in the animation are exactly these." />
            </li>
          </ul>
        </div>
      )}

      {tab !== 'compare' && (
        <div className="card controls">
          <Chips label="Graph:" value={gid} options={Object.entries(GRAPHS).map(([id, g]) => [id, g.name] as [string, string])} onChange={setGid} />
          {tab === 'prim' && <Chips label="Start:" value={root} options={ex.g.vertices.map((v) => [v, v] as [string, string])} onChange={setRoot} />}
          <Chips
            label="Mode:"
            value={mode}
            options={[
              ['watch', '▶ Watch it'],
              ['try', tab === 'kruskal' ? '✋ Your turn: add or skip' : '✋ Your turn: click the edges'],
            ]}
            onChange={setMode}
          />
        </div>
      )}

      {tab === 'kruskal' && mode === 'watch' && <AlgoPlayer key={key} ex={ex} steps={kSteps} code={KRUSKAL_CODE} legend={LEG_K} tableTitle="Edges in sorted order" />}
      {tab === 'kruskal' && mode === 'try' && <KruskalTry key={key} ex={ex} />}
      {tab === 'prim' && mode === 'watch' && <AlgoPlayer key={key} ex={ex} steps={pSteps} code={PRIM_CODE} legend={LEG_P} />}
      {tab === 'prim' && mode === 'try' && <PrimTry key={key} ex={ex} r={root} />}
      {tab === 'compare' && <Compare />}

      <Checks items={CHECKS} />
    </div>
  );
}
