// The example graphs drawn in the final-exam guide and questions, with their layouts.
import type { Figure } from './types';
import type { Graph } from './graph';

type GraphFig = Extract<Figure, { kind: 'graph' }>;
type Ex = { g: Graph; pos: Record<string, [number, number]> };

export const fig = (ex: Ex, extra: Partial<GraphFig> = {}): GraphFig => ({
  kind: 'graph',
  nodes: ex.pos,
  edges: ex.g.edges as [string, string, number?][],
  directed: ex.g.directed,
  ...extra,
});

/** Study guide: undirected, unweighted — BFS and DFS. */
export const G_BFS: Ex = {
  g: {
    directed: false,
    vertices: 'ABCDEFGH'.split(''),
    edges: [['A', 'B'], ['A', 'C'], ['B', 'D'], ['C', 'D'], ['C', 'E'], ['D', 'F'], ['E', 'F'], ['E', 'G'], ['F', 'H'], ['G', 'H']],
  },
  pos: { A: [30, 110], B: [120, 40], C: [120, 180], D: [220, 40], E: [220, 180], F: [320, 40], G: [320, 180], H: [410, 110] },
};

/** Study guide: directed — DFS times and all four edge kinds. */
export const G_DFS: Ex = {
  g: {
    directed: true,
    vertices: 'ABCDEF'.split(''),
    edges: [['A', 'B'], ['A', 'C'], ['A', 'D'], ['B', 'C'], ['C', 'A'], ['D', 'C'], ['E', 'D'], ['E', 'F'], ['F', 'E']],
  },
  pos: { A: [40, 40], B: [170, 40], C: [170, 160], D: [40, 160], E: [40, 280], F: [170, 280] },
};

/** Study guide: undirected, weighted — Dijkstra from A, Kruskal, Prim. */
export const G_W: Ex = {
  g: {
    directed: false,
    vertices: 'ABCDEF'.split(''),
    edges: [['A', 'B', 4], ['A', 'C', 2], ['B', 'C', 1], ['B', 'D', 5], ['C', 'D', 8], ['C', 'E', 10], ['D', 'E', 2], ['D', 'F', 4], ['E', 'F', 3]],
  },
  pos: { A: [30, 110], B: [140, 30], C: [140, 190], D: [270, 30], E: [270, 190], F: [380, 110] },
};

/** Alternative final: directed, weighted — Dijkstra from S. */
export const G_DIJ2: Ex = {
  g: {
    directed: true,
    vertices: ['S', 'A', 'B', 'C', 'D', 'E'],
    edges: [['S', 'A', 10], ['S', 'B', 3], ['B', 'A', 4], ['A', 'C', 2], ['B', 'C', 8], ['B', 'D', 2], ['D', 'C', 5], ['C', 'E', 1], ['D', 'E', 7]],
  },
  pos: { S: [30, 110], A: [150, 30], B: [150, 190], C: [280, 30], D: [280, 190], E: [400, 110] },
};

/** Alternative final: undirected, unweighted — BFS / DFS. */
export const G_BFS2: Ex = {
  g: {
    directed: false,
    vertices: 'ABCDEFG'.split(''),
    edges: [['A', 'B'], ['A', 'D'], ['B', 'C'], ['B', 'E'], ['C', 'F'], ['D', 'E'], ['E', 'F'], ['E', 'G'], ['F', 'G']],
  },
  pos: { A: [30, 40], B: [150, 40], C: [270, 40], D: [30, 160], E: [150, 160], F: [270, 160], G: [210, 260] },
};

/** Alternative final: directed — DFS edge classification. */
export const G_DFS2: Ex = {
  g: {
    directed: true,
    vertices: ['P', 'Q', 'R', 'S', 'T', 'U'],
    edges: [['P', 'Q'], ['P', 'R'], ['P', 'S'], ['Q', 'R'], ['R', 'P'], ['S', 'R'], ['T', 'S'], ['T', 'U'], ['U', 'T']],
  },
  pos: { P: [40, 40], Q: [170, 40], R: [170, 160], S: [40, 160], T: [40, 280], U: [170, 280] },
};

/** Alternative final: undirected, weighted — MST. */
export const G_MST2: Ex = {
  g: {
    directed: false,
    vertices: 'ABCDEFG'.split(''),
    edges: [['A', 'B', 7], ['A', 'D', 5], ['B', 'C', 8], ['B', 'D', 9], ['B', 'E', 7], ['C', 'E', 5], ['D', 'E', 15], ['D', 'F', 6], ['E', 'F', 8], ['E', 'G', 9], ['F', 'G', 11]],
  },
  pos: { A: [30, 40], B: [160, 40], C: [290, 40], D: [30, 170], E: [190, 170], F: [90, 280], G: [290, 280] },
};
