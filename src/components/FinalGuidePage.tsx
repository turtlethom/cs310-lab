import { Guide, type Section } from './StudyGuidePage';
import { bfs, dfs, dijkstra, kruskal, matrix, prim, adj } from '../lib/graph';
import { fig, G_BFS, G_DFS, G_W } from '../lib/graphExamples';
import { build, remove } from '../lib/bst';
import type { TreeNode } from '../lib/types';

const n = (key: number | string, left: TreeNode | null = null, right: TreeNode | null = null): TreeNode => ({ key, left, right });
const inf = (x: number) => (x === Infinity ? '∞' : String(x));

const B = bfs(G_BFS.g, 'A');
const D = dfs(G_DFS.g);
const DJ = dijkstra(G_W.g, 'A');
const KR = kruskal(G_W.g);
const PR = prim(G_W.g, 'A');
const M = matrix(G_W.g);
/** the vertex set of Prim's tree after each added edge */
const PRIM_TREES = PR.added.reduce<string[][]>((acc, e) => {
  const prev = acc.length ? acc[acc.length - 1] : ['A'];
  const added = e.edge.split('-').find((v) => !prev.includes(v))!;
  return [...acc, [...prev, added]];
}, []);
const treeEdges = (k: { u: string; v: string; kind: string }[]) => k.filter((x) => x.kind === 'tree').map((x) => `${x.u}-${x.v}`);

const SECTIONS: Section[] = [
  {
    id: 'plan',
    title: 'The final at a glance',
    intro: 'Tuesday Dec 15, 10:25am, up to 120 minutes. Cumulative: everything from Exams 1–3 plus graphs. The Spring 2026 final (the sample) had 33 multiple-choice / select-all questions worth 100 points.',
    items: [
      {
        q: 'Where did the points go on the sample final?',
        a: [
          'Big-O 16 (4 questions at 4 pts — the most per question!), C++ 20, graphs & MST 20, lists 13, hashing 10, heaps & heapsort 10, BSTs 11.',
          'Graphs, BSTs and heaps together are about 40% of the exam, which is why they get the most room below. Self-balancing trees (AVL, red-black) were on your Exam 3 but not on the sample final — expect maybe a question.',
        ],
        fig: {
          kind: 'table',
          head: ['topic', 'sample Qs', 'points'],
          rows: [
            ['C++ (Exam 1)', '1–7', '20'],
            ['Lists', '8–10, 19', '13'],
            ['BSTs', '11–14', '11'],
            ['Big-O', '15–18', '16'],
            ['Hash tables', '20–23', '10'],
            ['Heaps / heapsort', '24–26', '10'],
            ['Graphs: representation, DFS, Dijkstra', '27–30', '11'],
            ['MST: Kruskal / Prim', '31–33', '9'],
          ],
        },
        links: [['Exam 4 sample', 'final4'], ['Alternative final', 'finalalt'], ['Your Exam 1', 'exam1fall'], ['Your Exam 2', 'exam2fall'], ['Your Exam 3', 'exam3fall']],
      },
      {
        q: 'Suggested order for the next two days',
        a: [
          '1. Read the Graphs section below slowly, and redo each trace on paper (BFS queue, DFS times, the Dijkstra table, Kruskal’s edge list). 2. Read Trees. 3. Take the Exam 4 sample in Practice mode; read every worked solution, even for ones you got right. 4. Take the Alternative Final as a timed mock exam. 5. Use “only missed” to redo what you got wrong, and come back to the matching section here.',
          'Patterns from your graded exams worth remembering: on select-all questions, judge each option by itself (Exam 3 had many select-all heap/hash items); watch absolute words like *always*, *must*, *never* (Exam 4 Q18, Exam 3 Q11-D, Q14-C); and “which constructor / which function is called” questions hinge on whether a *new* object is being created.',
        ],
      },
    ],
  },

  // =================================== GRAPHS ===================================
  {
    id: 'graphs',
    title: 'Graphs: the words',
    intro: 'Topic list: terminology, adjacency list vs matrix, BFS vs DFS (coloring, edge kinds), Dijkstra (relax, min heap, dist + pred), MST (Kruskal, Prim). If graphs feel slippery, that’s usually the vocabulary — start here.',
    items: [
      {
        q: 'Vertex, edge, directed, weighted …',
        a: [
          'A graph G = (V, E) is a set of *vertices* (nodes) and *edges* (pairs of vertices). V is the number of vertices, E the number of edges.',
          '*Undirected*: edge {u, v} goes both ways (a road). *Directed*: edge (u, v) or u → v goes one way (a one-way street, a link on a web page).',
          '*Weighted*: every edge has a number (distance, cost, time). *Unweighted*: every edge counts as 1.',
          '*Adjacent / neighbors*: u and v are adjacent if there’s an edge between them. *Degree*: number of edges at a vertex (directed: in-degree and out-degree).',
          '*Path*: a sequence of vertices joined by edges. *Cycle*: a path that starts and ends at the same vertex. *Acyclic*: no cycles. *DAG*: directed acyclic graph.',
          '*Connected* (undirected): there’s a path between every pair. A *tree* is a connected acyclic graph — it always has exactly V − 1 edges.',
          '*Sparse*: few edges, E = O(V) (road maps). *Dense*: E close to the maximum, V(V − 1)/2 undirected or V(V − 1) directed.',
        ],
        fig: fig(G_W, { caption: 'Undirected, weighted, connected, has cycles (e.g. A–B–C–A). V = 6, E = 9. Used for Dijkstra and MST below.' }),
      },
      {
        q: 'Adjacency matrix vs adjacency list — which, when, and what it costs',
        a: [
          '*Matrix*: a V × V array, M[u][v] = 1 (or the weight) if there’s an edge u → v, else 0. Undirected → symmetric.',
          '*List*: an array of V lists; list u holds every neighbor of u (with weights). An undirected edge appears twice (in u’s list and v’s list); a directed edge once.',
          'Rule of thumb: matrix for *dense* graphs or when you constantly ask “is there an edge u–v?” (Exam 4 Q27). List for *sparse* graphs and for traversals (BFS, DFS, Dijkstra, Prim) — which is most real graphs.',
        ],
        figs: [
          {
            kind: 'table',
            head: ['', 'adjacency matrix', 'adjacency list'],
            rows: [
              ['space', 'O(V²)', 'O(V + E)'],
              ['is (u, v) an edge?', 'O(1)', 'O(degree(u))'],
              ['visit all neighbors of u', 'O(V)', 'O(degree(u))'],
              ['visit every edge (BFS/DFS)', 'O(V²)', 'O(V + E)'],
              ['add an edge', 'O(1)', 'O(1) (at the front)'],
            ],
          },
          { kind: 'table', head: ['', ...G_W.g.vertices], rows: G_W.g.vertices.map((v, i) => [v, ...M[i].map(String)]), caption: 'The weighted graph above as a matrix (0 = no edge).' },
          { kind: 'table', head: ['vertex', 'adjacency list (neighbor:weight)'], rows: G_W.g.vertices.map((v) => [v, adj(G_W.g, v).map((x) => `${x.v}:${x.w}`).join(' → ')]), caption: '…and as adjacency lists: 18 list nodes = 2 × 9 edges.' },
        ],
      },
    ],
  },
  {
    id: 'traversal',
    title: 'Graphs: BFS and DFS',
    items: [
      {
        q: 'Breadth-first search (BFS): how it works',
        a: [
          'Goal: visit everything reachable from a source s, closest first. Data structure: a FIFO *queue*.',
          '1) Mark s discovered, enqueue s. 2) While the queue isn’t empty: u = dequeue(); for each neighbor v of u: if v is undiscovered, mark it, set parent[v] = u and dist[v] = dist[u] + 1, enqueue v.',
          'Each vertex is enqueued once and each adjacency list is scanned once → O(V + E) with lists (O(V²) with a matrix).',
          'What it gives you: dist[v] = fewest edges from s, and the parent pointers form a BFS tree of *a* shortest path to every vertex (unweighted shortest paths). It does *not* handle weights — that’s Dijkstra.',
          'Why mark (color) vertices? So nothing is enqueued twice and cycles can’t cause infinite loops.',
        ],
        figs: [
          fig(G_BFS, { highlight: Object.entries(B.parent).filter(([, p]) => p).map(([v, p]) => `${p}-${v}`), marks: Object.fromEntries(G_BFS.g.vertices.map((v) => [v, `d=${B.dist[v]}`])), caption: 'BFS from A (neighbors alphabetical). Highlighted = BFS tree; d = distance in edges.' }),
          { kind: 'table', head: ['dequeue', 'newly discovered', 'queue afterwards'], rows: B.order.map((u, i) => [u, G_BFS.g.vertices.filter((v) => B.parent[v] === u).join(', ') || '—', (B.queueSnapshots[i + 1] ?? []).join(' ') || '(empty)']), caption: `Visit order ${B.order.join(' ')} — level by level: A | B C | D E | F G | H.` },
        ],
      },
      {
        q: 'Depth-first search (DFS): how it works',
        a: [
          'Goal: go as deep as possible, back up only when stuck. Data structure: a LIFO *stack* — usually the runtime stack, through recursion.',
          'Colors: *white* = undiscovered, *gray* = discovered, its call is still running (on the stack), *black* = finished (all its descendants done).',
          'visit(u): color u gray, u.dis = ++time; for each neighbor v: if v is white, parent[v] = u, visit(v). Then color u black, u.finish = ++time. The outer loop calls visit on every still-white vertex, so DFS covers the whole graph (a DFS *forest*).',
          'O(V + E) with lists, like BFS.',
          '*Parenthesis theorem*: v is a descendant of u ⇔ u.dis < v.dis < v.finish < u.finish (v’s interval nested inside u’s). Unrelated vertices have disjoint intervals. (Exam 4 Q28.)',
          'Uses: cycle detection (back edge ⇔ cycle), topological sort of a DAG (sort by decreasing finish time), connected components, path finding.',
        ],
        fig: fig(G_DFS, { highlight: treeEdges(D.kinds), marks: Object.fromEntries(G_DFS.g.vertices.map((v) => [v, `${D.d[v]}/${D.f[v]}`])), caption: 'DFS on a directed graph, outer loop and neighbors alphabetical. dis/finish under each vertex; highlighted = tree edges.' }),
      },
      {
        q: 'Tree, back, forward and cross edges (DFS)',
        a: [
          'Every edge u → v is classified at the moment DFS looks at it from u, by v’s color:',
          '*Tree* edge: v is white → DFS goes to v through this edge.',
          '*Back* edge: v is gray → v is an ancestor of u still on the stack. A back edge means a *cycle*.',
          '*Forward* edge: v is black and is a descendant of u (u.dis < v.dis) — a shortcut to a descendant reached another way.',
          '*Cross* edge: v is black and *not* a descendant (v.dis < u.dis): it points into a branch that’s already finished.',
          'Undirected graphs only have tree and back edges.',
        ],
        fig: {
          kind: 'table',
          head: ['edge', 'kind', 'why (times)'],
          rows: D.kinds.map((k) => [
            `${k.u} → ${k.v}`,
            k.kind,
            k.kind === 'tree'
              ? `${k.v} was white; discovered from ${k.u}`
              : k.kind === 'back'
                ? `${k.v} (${D.d[k.v]}/${D.f[k.v]}) is gray — ancestor of ${k.u} → cycle`
                : k.kind === 'forward'
                  ? `${k.v} ${D.d[k.v]}/${D.f[k.v]} nested in ${k.u} ${D.d[k.u]}/${D.f[k.u]}, already black`
                  : `${k.v} ${D.d[k.v]}/${D.f[k.v]} finished before ${k.u} ${D.d[k.u]}/${D.f[k.u]} started`,
          ]),
          caption: 'Every edge of the graph above, in the order DFS examines it.',
        },
      },
      {
        q: 'BFS vs DFS side by side',
        a: [],
        fig: {
          kind: 'table',
          head: ['', 'BFS', 'DFS'],
          rows: [
            ['structure', 'FIFO queue', 'LIFO stack / recursion'],
            ['order', 'level by level (wide)', 'one path as deep as possible'],
            ['time', 'O(V + E)', 'O(V + E)'],
            ['gives', 'fewest-edge distances, BFS tree', 'dis/finish times, edge kinds, DFS forest'],
            ['used for', 'unweighted shortest paths', 'cycles, topological sort, components'],
          ],
        },
        links: [['Alternative final (BFS/DFS questions)', 'finalalt']],
      },
    ],
  },
  {
    id: 'dijkstra',
    title: 'Graphs: shortest paths and Dijkstra',
    items: [
      {
        q: 'Which shortest-path problem?',
        a: [
          '*Single-source*: from one source s to every vertex (Dijkstra; BFS if unweighted; Bellman-Ford if negative weights). *Single-pair*: s to one t (just run single-source and stop early). *All-pairs*: every u to every v (run Dijkstra from every vertex, or Floyd-Warshall).',
          'The course focuses on Dijkstra.',
        ],
      },
      {
        q: 'Dijkstra’s algorithm, step by step',
        a: [
          'Setup: dist[s] = 0, dist[v] = ∞ for every other v, pred[v] = none. Put all vertices in a *min* priority queue (binary min heap) keyed by dist.',
          'Loop: u = extract-min (the closest vertex not yet finished). Its dist is now final. For each edge u → v with weight w, *relax* it: if dist[u] + w < dist[v], set dist[v] = dist[u] + w, pred[v] = u, and decrease-key v in the heap.',
          'Vertices come out of the heap in nondecreasing order of distance from s (Exam 4 Q30).',
          'Output: dist[v] = length of the shortest path; pred[v] = the vertex before v on it. The pred pointers form the *shortest-paths tree*; read a path by following pred backwards from v to s.',
          'Time with adjacency lists + binary heap: O((V + E) log V) — V extract-mins and up to E decrease-keys, each O(log V).',
          'Requires non-negative weights: an extracted vertex is never revisited, so a negative edge found later could have shortened it.',
        ],
        figs: [
          { kind: 'table', head: ['extract', ...G_W.g.vertices, 'relaxed (improved)'], rows: [['(start)', '0', '∞', '∞', '∞', '∞', '∞', '—'], ...DJ.rows.map((r) => [`${r.u} (${DJ.dist[r.u]})`, ...G_W.g.vertices.map((v) => inf(r.dist[v])), r.relaxed.join(', ') || 'none'])], caption: 'Dijkstra from A on the weighted graph. Each row: the vertex extracted and all distances after relaxing its edges.' },
          fig(G_W, { highlight: G_W.g.vertices.filter((v) => DJ.pred[v]).map((v) => `${DJ.pred[v]}-${v}`), marks: Object.fromEntries(G_W.g.vertices.map((v) => [v, `${DJ.dist[v]}`])), hot: ['A'], caption: `Final distances, and the shortest-paths tree (pred edges). Path to F: follow pred F←D←B←C←A.` }),
        ],
        links: [['Alternative final (Dijkstra questions)', 'finalalt']],
      },
      {
        q: 'Read the table like this (the parts people miss)',
        a: [
          'Row C: B drops from 4 to 3 — going A → C → B (2 + 1) beats the direct edge A → B (4). That’s a successful relax, so pred[B] changes from A to C.',
          'Row B: D drops from 10 (via C) to 8 (via B). Row D: E drops from 12 to 10, F gets 12.',
          'Row E: E → F would give 10 + 3 = 13, which is not < 12 → the relax *fails* and nothing changes. Failed relaxations are normal.',
          'Once a vertex is extracted its number never changes again.',
        ],
      },
    ],
  },
  {
    id: 'mst',
    title: 'Graphs: minimum spanning trees',
    items: [
      {
        q: 'The problem',
        a: [
          'Given a connected, undirected, weighted graph, choose a subset of edges that connects *all* vertices, has no cycles (so it’s a tree with exactly V − 1 edges), and has the smallest possible total weight.',
          'Think “cheapest way to wire every house into one network”. There is no source vertex and no notion of distance from a source — that’s the difference from Dijkstra.',
          'If all weights are distinct, the MST is unique. With ties there may be several MSTs with the same total (Exam 4 Q32).',
        ],
      },
      {
        q: 'Kruskal: sort all edges, keep the ones that don’t make a cycle',
        a: [
          'Sort edges by weight. Start with every vertex in its own component (a forest of V single-vertex trees). For each edge in order: if its ends are in different components, add it and merge the two components (union-find); otherwise reject it (it would make a cycle). Stop after V − 1 edges (Exam 4 Q31).',
          'Mid-run it’s a *forest* that gradually merges into one tree (Exam 4 Q33). Time O(E log E) for the sort.',
        ],
        figs: [
          { kind: 'table', head: ['step', 'edge', 'weight', 'result'], rows: KR.steps.map((s, i) => [String(i + 1), s.edge, String(s.w), s.accepted ? 'add' : 'reject — ends already connected']), caption: `Kruskal on the weighted graph: ${KR.tree.length} edges, total ${KR.total}. C–D (8) and C–E (10) never need checking.` },
          fig(G_W, { highlight: KR.tree, caption: `MST, total ${KR.total}.` }),
        ],
      },
      {
        q: 'Prim: grow one tree from a start vertex',
        a: [
          'Start with any vertex in the tree. Repeatedly add the cheapest edge that has exactly one end in the tree (it “leaves” the tree), until all V vertices are in. With a min heap of vertices keyed by their cheapest connecting edge: O((V + E) log V) — it looks a lot like Dijkstra, but the key is the *edge weight*, not the distance from the start.',
          'Mid-run it’s always *one connected tree*.',
        ],
        fig: { kind: 'table', head: ['step', 'edge added', 'weight', 'tree now'], rows: PR.added.map((e, i) => [String(i + 1), e.edge, String(e.w), PRIM_TREES[i].join(', ')]), caption: `Prim from A: same total ${PR.total}.` },
      },
      {
        q: 'MST vs shortest-path tree — not the same thing',
        a: [
          'Compare the two highlighted trees: Dijkstra’s tree uses D–F (F is 12 from A that way) while the MST uses E–F (cheaper overall). The MST minimizes the *sum of all edges*; the shortest-path tree minimizes *each vertex’s distance from the source*.',
        ],
      },
    ],
  },

  // =================================== TREES ===================================
  {
    id: 'treewords',
    title: 'Trees: vocabulary and shapes',
    intro: 'Most tree questions are definition checks. Learn the pictures.',
    items: [
      {
        q: 'Root, leaf, parent, child, ancestor, depth, height …',
        a: [
          '*Root*: the top node (no parent). *Leaf*: no children. *Internal node*: has at least one child. *Siblings*: same parent.',
          '*Ancestor* of v: any node on the path from the root to v (parent, grandparent, …). *Descendant*: the reverse. *Subtree* of v: v and all its descendants.',
          '*Depth* of a node = number of edges from the root (root depth 0). *Level* = all nodes at the same depth.',
          '*Height* of a tree = longest root-to-leaf path. Exam 3 used edges (one node = height 0); some questions count nodes — each question states it.',
          '*Binary tree*: every node has at most 2 children (left, right).',
        ],
        fig: { kind: 'tree', root: build([40, 20, 60, 10, 30, 50]), caption: 'Root 40. Leaves 10, 30, 50. 60 is the parent of 50 and an ancestor of it; 20 and 60 are siblings. Depth of 50 = 2; height = 2 edges.' },
      },
      {
        q: 'Full, complete, perfect, balanced',
        a: [
          '*Full*: every node has 0 or 2 children (never exactly 1).',
          '*Complete*: every level is completely filled except possibly the last, and the last is filled from the left with no gaps. (Exactly the shape a heap has; stored in an array with no holes.)',
          '*Perfect*: every internal node has 2 children and all leaves are at the same depth: 2^(h+1) − 1 nodes.',
          '*Balanced*: for every node, the heights of its left and right subtrees differ by at most 1 (AVL definition). Balanced ⇒ height O(log N).',
          'Implications (Exam 3 Q6): perfect ⇒ complete ⇒ balanced; perfect ⇒ full. Complete does *not* imply full, and balanced does *not* imply complete.',
        ],
        figs: [
          { kind: 'tree', root: build([40, 20, 60, 10, 30, 50, 70]), caption: 'Perfect (and so also full, complete, balanced).' },
          { kind: 'tree', root: build([40, 20, 60, 10, 30, 50]), caption: 'Complete and balanced, not full (60 has one child), not perfect.' },
          { kind: 'tree', root: build([40, 20, 60, 50, 70]), caption: 'Full and balanced, not complete (the last level has a gap on the left).' },
          { kind: 'tree', root: build([10, 20, 30]), caption: 'None of them: a “stick” (what sorted inserts make).' },
        ],
      },
      {
        q: 'Trees in arrays (heaps, complete trees)',
        a: [
          'Store the nodes level by level, left to right. Root at index 0: left(i) = 2i + 1, right(i) = 2i + 2, parent(i) = ⌊(i − 1)/2⌋. Root at index 1: left 2i, right 2i + 1, parent ⌊i/2⌋.',
          'Node i is a leaf ⇔ 2i + 1 ≥ N (Exam 3 Q7). A root-to-leaf path in a 0-based array goes i → 2i+1 or 2i+2 each step (Exam 3 Q10: 0, 1, 4, 9, 20, 41 ✔).',
          'Linked representation: each node holds the key and left/right pointers (`struct Node { int key; Node *left, *right; };`). Arrays only make sense for complete trees; otherwise there are holes.',
        ],
        fig: { kind: 'array', cells: [40, 20, 60, 10, 30, 50], marks: { 0: 'root', 1: 'L of 0', 2: 'R of 0', 5: 'L of 2' }, caption: 'The complete tree above in an array (root at 0). 50 at index 5: parent ⌊4/2⌋ = 2 (60) ✔.' },
        links: [['Array-tree drill', 'arraytree']],
      },
    ],
  },
  {
    id: 'bst',
    title: 'Trees: binary search trees',
    items: [
      {
        q: 'The BST property (and the trap)',
        a: [
          'For *every* node: all keys in its left subtree are smaller, all keys in its right subtree are larger. Checking only each node’s children is not enough (Exam 4 Q11). An inorder traversal of a BST is sorted.',
        ],
        fig: { kind: 'tree', root: n(10, n(5, null, n(15)), n(20)), highlight: [15], caption: 'Not a BST: 15 is a correct right child of 5, but it sits in 10’s left subtree.' },
      },
      {
        q: 'find, insert, remove (3 cases)',
        a: [
          '*find(k)*: start at the root; k < node → go left, k > node → go right, equal → found, null → not there.',
          '*insert(k)*: do a find; put the new node at the null where the search fell off. New keys are always leaves.',
          '*remove(k)*: (1) leaf → just delete it. (2) one child → the child takes its place. (3) two children → copy in the inorder *successor* (go right once, then left as far as possible) — or predecessor — and then remove that node, which has at most one child.',
          'Every operation walks one root-to-leaf path → O(h). Balanced: h = O(log N). Degenerate (sorted inserts): h = N − 1 → O(N).',
          'Search-path questions (Exam 4 Q13): carry a (low, high) window; each step going left sets high, going right sets low; a key outside the window is impossible.',
        ],
        figs: [
          { kind: 'tree', root: build([50, 30, 70, 20, 40, 60, 80, 65]), highlight: [50, 70, 60], caption: 'remove(50), two children: successor = 60 (right to 70, then left to 60).' },
          { kind: 'tree', root: remove(build([50, 30, 70, 20, 40, 60, 80, 65]), 50, 'successor'), highlight: [60, 65], caption: '60 copied into the root; old 60 removed (case 2: its child 65 moves up).' },
        ],
        links: [['BST Insert & Remove (animated)', 'bstops'], ['Trees drill', 'trees']],
      },
      {
        q: 'Traversals',
        a: [
          '*Preorder*: node, left, right (root first). *Inorder*: left, node, right (sorted, for a BST). *Postorder*: left, right, node (root last). *Level order*: by depth, with a queue (that’s BFS on a tree).',
          'Walk-around trick: trace around the outside of the tree counter-clockwise starting left of the root; print a node when you pass its left side (pre), its bottom (in), or its right side (post).',
          '*BST sort*: insert all N keys, then inorder. O(N log N) on average, O(N²) worst (sorted input).',
        ],
        fig: { kind: 'tree', root: build([50, 30, 70, 20, 40, 60, 80]), caption: 'Pre: 50 30 20 40 70 60 80 · In: 20 30 40 50 60 70 80 · Post: 20 40 30 60 80 70 50 · Level: 50 30 70 20 40 60 80' },
        links: [['Tree Traversals (animated)', 'traversals']],
      },
    ],
  },
  {
    id: 'avl',
    title: 'Trees: self-balancing (AVL and red-black)',
    intro: 'Was a section on your Exam 3 (Andhare). Point: keep the height O(log N) after *every* insert and remove, so find/insert/remove are O(log N) worst case.',
    items: [
      {
        q: 'AVL trees and rotations',
        a: [
          'Balance factor BF(node) = height(left) − height(right). AVL rule: BF ∈ {−1, 0, +1} at every node. After an insert/remove, walk back up; the first node with |BF| = 2 is fixed by rotation.',
          '*LL* (left child is left-heavy too, signs match +2/+1): one *right* rotation at the node. *RR* (−2/−1): one *left* rotation. *LR* (+2 with a left child of −1, a zig-zag): left-rotate the child, then right-rotate the node. *RL*: the mirror.',
          'Insert: fixing the lowest unbalanced node is enough. Delete: the subtree can get shorter, so rebalancing may continue up to the root (Exam 3 Q3).',
          'Minimum nodes for height h (single node = height 0): N(h) = N(h − 1) + N(h − 2) + 1 → 1, 2, 4, 7, 12, 20 … (Exam 3 Q2: height 4 → 12).',
        ],
        figs: [
          { kind: 'tree', root: n(30, n(20, n(10))), caption: 'LL: insert 30, 20, 10 → BF(30) = +2, BF(20) = +1 → single right rotation at 30…' },
          { kind: 'tree', root: n(20, n(10), n(30)), caption: '…gives 20 at the root. (LR, e.g. 30, 10, 20, needs two rotations to reach the same shape.)' },
          { kind: 'tree', root: n(30, n(20, n(10), n(25)), n(40)), caption: 'Exam 3 Q1: delete 40 → BF(30) = +2 and BF(20) = 0 → a single right rotation at 30 fixes it; 20 becomes the root.' },
        ],
      },
      {
        q: 'Red-black trees',
        a: [
          'Rules: every node is red or black; the root is black; NIL leaves are black; a red node has black children (no red-red); every path from a node down to its NIL leaves has the same number of black nodes (black-height).',
          'Consequence: the longest path is at most twice the shortest → height ≤ 2·log₂(N + 1) → O(log N) operations.',
          'Insert: new node is red. If its parent is red, fix up: red uncle → recolor (parent and uncle black, grandparent red, continue up); black uncle → rotation(s) + recolor. Root forced black at the end (Exam 3 Q5).',
          'Delete: removing a black node breaks black-height → “double black” fix-up, which may propagate up and use both recoloring and rotations (Exam 3 Q6).',
        ],
      },
    ],
  },
  {
    id: 'heaps',
    title: 'Trees: binary heaps and Huffman trees',
    items: [
      {
        q: 'Heap rules and operations',
        a: [
          'Shape: complete binary tree, stored in an array. Order: max heap — every parent ≥ its children (so the max is A[0]); min heap — the reverse. Nothing is promised between siblings or between left and right subtrees (Exam 3 Q1).',
          'insert: put at A[N], *percolate up*. extract-max: move A[N−1] to A[0], *percolate down* (swap with the larger child). readMax: A[0]. All O(log N) except readMax O(1).',
          'Change a key at a known index (max heap): increase → percolate up; decrease → percolate down. Min heap: the opposite. O(log N) (Exam 4 Q24–25).',
          'Build-heap (heapify): percolate down at i = ⌊N/2⌋ − 1, …, 1, 0 (index − 1 each time) → O(N). Find/remove an arbitrary value: O(N).',
          'Heapsort: build a max heap, then N times swap A[0] with the end of the heap and percolate down → ascending, in place, O(N log N), iterative.',
        ],
        fig: { kind: 'heap', arr: [90, 70, 80, 40, 60, 50, 30], caption: 'Max heap as a tree and as its array.' },
        links: [['Binary Heaps (animated)', 'heapanim'], ['Build: Heaps', 'buildheap']],
      },
      {
        q: 'Huffman trees',
        a: [
          'Purpose: produce a variable-length, prefix-free code so frequent characters get short codes — compression, not a container. Build: put every character in a min priority queue by frequency; repeatedly remove the two smallest, merge them under a new node whose weight is their sum, and put it back. Codes: 0 = left, 1 = right on the root-to-leaf path.',
          'Total bits = Σ frequency × code length. A tall, lopsided tree (very uneven frequencies) compresses the most; a balanced one is no better than fixed-length (Exam 3 Q22).',
        ],
        links: [['Huffman Trees (animated)', 'huffanim']],
      },
    ],
  },

  // =================================== EARLIER MATERIAL ===================================
  {
    id: 'cpp',
    title: 'C++ (Exam 1 material)',
    intro: '20 points on the sample final. Your Exam 1 key is the best model for these.',
    items: [
      {
        q: 'Files, g++, make',
        a: [
          '.cpp: source code (function bodies). .h: class definitions and signatures, wrapped in an include guard. .o: object code (compiled, not yet linked — not human-readable). Executable: linked machine code. Makefile: rules for building. You can read .cpp, .h and Makefiles (Exam 1 Q1).',
          '*Compiling*: `g++ -c X.cpp` → X.o. *Linking*: `g++ a.o b.o -o prog` joins .o files into an executable. g++ reads source code, produces object or executable code (Exam 1 Q2).',
          'Makefile line: `target: dependencies` and the next line (tab!) is the rule to run. make rebuilds a target only if a dependency is newer → faster builds, and one simple command (Exam 1 Q3). List every header a .cpp includes, *including through other headers* (Exam 4 Q7).',
          'Include guards `#ifndef X_H / #define X_H / … / #endif` stop a header from being compiled twice in one .cpp. tar bundles many files into one; gzip compresses one file.',
        ],
      },
      {
        q: 'Parameters and const',
        a: [
          '`void f(T x)` — by value: a copy; changes don’t reach the caller; slow for big objects. `void f(T &x)` — by reference: an alias; changes reach the caller; fast. `void f(const T &x)` — const reference: fast and read-only (best for big objects you don’t change).',
          'A function *signature* (return type, name, parameter types) tells you how many parameters and whether each is copied or referenced — not what the function does or its O() (Exam 1 Q6).',
          '`int size() const;` — a const *member function*: may not change the object’s data members. Different from a const reference parameter.',
          'Streams: `cout << x` (insertion, output), `cin >> x` (extraction, input).',
        ],
        fig: { kind: 'table', head: ['call f(i) where i = 3, body sets x = 9', 'i afterwards'], rows: [['void f(int x)', '3'], ['void f(int &x)', '9'], ['void f(const int &x)', 'compile error (x is read-only)']] },
      },
      {
        q: 'Pointers, arrays, new/delete',
        a: [
          '`int *p;` (declaration: p is a pointer). `*p` (expression: the value p points to). `&x` (address of x). In a parameter list, `&` means reference. The meaning of * and & depends on context (Exam 1 Q17).',
          'Calling a member through a pointer: `p->play(s)` or `(*p).play(s)` (Exam 1 Q12).',
          'Pointer arithmetic counts elements: `p + 1` moves sizeof(T) bytes (Exam 1 Q18). An array name acts as a pointer to element 0; `p[i] == *(p + i)`.',
          '`int *a = new int[16];` … `delete [] a;`. `Node *n = new Node;` … `delete n;`. Every new is deleted *exactly once* (Exam 1 Q14). Only heap memory is deleted (Exam 1 Q20).',
        ],
      },
      {
        q: 'Classes, constructors, Rule of Three',
        a: [
          'Class = the type; object = an instance. Default constructor `Mouse()`, value constructor `Mouse(int)`, copy constructor `Mouse(const Mouse &)`. The destructor `~Mouse()` runs when a stack object goes out of scope, at program end for globals, and on `delete` for heap objects.',
          'Which one runs? `Mouse a;` default · `Mouse a(5);` value · `Mouse a(b);` and `Mouse a = b;` copy constructor · `a = b;` (a already exists) copy assignment operator · `Mouse *p;` nothing.',
          'Rule of Three: a class that owns heap memory needs a destructor (delete it), a copy constructor (deep copy) and `T &operator=(const T &)` (check self-assignment, delete old, deep copy, `return *this;`) (Exam 1 Q21–22). Without them you get shallow copies sharing nodes (Exam 4 Q9).',
          'Binary operator as a member function takes *one* explicit parameter (the left operand is `this`) (Exam 1 Q10).',
        ],
      },
    ],
  },
  {
    id: 'lists',
    title: 'Lists and Big-O',
    items: [
      {
        q: 'List runtimes',
        a: [
          'Stack (LIFO): push/pop/peek at one end, O(1). Queue (FIFO): enqueue at the back, dequeue at the front, O(1) with head and tail. find(value) is O(N) in any list. Binary search needs a sorted *array* (Exam 4 Q8).',
          'Singly linked with tail: removeFromBack is O(N) — you need the node before the tail. Doubly linked with tail: everything at both ends O(1) (Exam 4 Q19).',
          'Dummy head node: no special case for the front/empty list. Delete-given-pointer trick: copy the next node’s data in, then delete the next node (Exam 4 Q10).',
        ],
        fig: {
          kind: 'table',
          head: ['operation', 'singly (head only)', 'singly (head + tail)', 'doubly (head + tail)', 'array (dynamic)'],
          rows: [
            ['add front', 'O(1)', 'O(1)', 'O(1)', 'O(N)'],
            ['add back', 'O(N)', 'O(1)', 'O(1)', 'O(1) amortized'],
            ['remove front', 'O(1)', 'O(1)', 'O(1)', 'O(N)'],
            ['remove back', 'O(N)', 'O(N)', 'O(1)', 'O(1)'],
            ['find by value', 'O(N)', 'O(N)', 'O(N)', 'O(N) (O(log N) if sorted)'],
            ['get i-th', 'O(N)', 'O(N)', 'O(N)', 'O(1)'],
          ],
        },
        links: [['Linked Lists (animated)', 'listanim']],
      },
      {
        q: 'Big-O: definition and loop patterns',
        a: [
          'f(N) is O(g(N)) if there are constants c > 0 and n₀ such that f(N) ≤ c·g(N) for all N ≥ n₀. It’s an *upper* bound: anything that grows at least as fast also works (O(N³) code is also O(N⁴) — not tight). Drop constants and lower-order terms for the tight bound.',
          'Best / average / worst case are about *which input* of size N you get, not about the bound. Best case of a search is usually O(1) (key at the root or front — Exam 4 Q14).',
          '“Always” must hold for every algorithm fitting the description; “might sometimes” needs one example; O() never compares two algorithms at one specific N (Exam 4 Q18).',
          'Growth: 1 < log N < N < N log N < N² < N³ < 2ᴺ.',
        ],
        fig: {
          kind: 'table',
          head: ['loop shape', 'O()'],
          rows: [
            ['for i < N: O(1) work', 'N'],
            ['for i < N: for j < N', 'N²'],
            ['for i < N: for j < i', 'N² (½N²)'],
            ['for (i = 1; i < N; i *= 2)', 'log N'],
            ['for (i = N; i > 0; i /= 2): for j < N', 'N log N'],
            ['for (i = 1; i <= N; i *= 2): for j <= i', 'N (1 + 2 + 4 + … + N < 2N)'],
            ['for i, for j, if (i == j) for k < N', 'N² (the if runs N² times; the k loop only N times)'],
          ],
        },
        links: [['Big-O drill', 'bigo']],
      },
    ],
  },
  {
    id: 'hashsort',
    title: 'Hash tables and sorting (short version)',
    intro: 'Full detail is in the Exam 3 Study Guide; these are the facts the final tested.',
    items: [
      {
        q: 'Hash tables',
        a: [
          'h(key) → index, O(1); usually k mod m with m prime. Dictionary operations insert/find/remove: O(1) average, O(N) worst (Exam 4 Q23).',
          'Chaining: λ = N/m can exceed 1; insert at the front O(1); unsuccessful search Θ(1 + α) (Exam 4 Q21). Open addressing: λ < 1 always (Exam 4 Q20); linear (primary clustering), quadratic (secondary clustering, may skip slots), double hashing (closest to uniform).',
          'Removal in open addressing leaves an empty-after-removal (DELETE) marker; marking it plain empty breaks the probe chain (Exam 4 Q22). Find skips DELETE, stops at empty-from-start. Too many tombstones → rehash.',
          'Rehash when λ gets too high: new table (~2× and prime), recompute every key’s hash (Exam 3 Q18).',
        ],
        links: [['Exam 3 Study Guide', 'guide3'], ['Hash Tables (animated)', 'hashanim']],
      },
      {
        q: 'Sorting summary',
        a: ['Merge sort always splits in half; its final merge is O(N) (Exam 3 Q23, Q25). Partition (quicksort) is the easy in-place one (Q26). Counting sort needs a limited range of integer keys (Q27).'],
        fig: {
          kind: 'table',
          head: ['sort', 'best', 'average', 'worst', 'extra space', 'stable'],
          rows: [
            ['merge sort', 'N log N', 'N log N', 'N log N', 'O(N)', 'yes'],
            ['quicksort', 'N log N', 'N log N', 'N²', 'O(log N) stack', 'no'],
            ['heapsort', 'N log N', 'N log N', 'N log N', 'O(1)', 'no'],
            ['counting sort', 'N + k', 'N + k', 'N + k', 'O(N + k)', 'yes'],
            ['BST sort', 'N log N', 'N log N', 'N²', 'O(N)', '—'],
            ['bubble / insertion', 'N', 'N²', 'N²', 'O(1)', 'yes'],
          ],
        },
        links: [['Sorting (animated)', 'sortanim']],
      },
    ],
  },
];

export function FinalGuidePage() {
  return (
    <Guide
      title="Final Exam Study Guide"
      blurb="Cumulative: Exams 1–3 plus graphs. Graphs and trees get the most space, with every trace worked out on a small example (neighbors in alphabetical order). The references like “Exam 4 Q27” point to the sample final; “Exam 1/3 Qn” to your graded exams."
      sections={SECTIONS}
    />
  );
}
