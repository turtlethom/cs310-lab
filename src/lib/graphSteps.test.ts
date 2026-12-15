import { describe, expect, it } from 'vitest';
import { bfs, dfs, dijkstra, kruskal, prim } from './graph';
import { G_BFS, G_BFS2, G_DFS, G_DFS2, G_DIJ2, G_MST2, G_W } from './graphExamples';
import { bfsSteps, crossing, dfsSteps, dijkstraSteps, ekey, kruskalSteps, primSteps } from './graphSteps';

const last = <T,>(xs: T[]) => xs[xs.length - 1];
const clean = (s: string) => !/undefined|NaN/.test(s);

describe('graph step traces match graph.ts', () => {
  for (const [name, ex, s] of [
    ['G_BFS', G_BFS, 'A'],
    ['G_BFS2', G_BFS2, 'A'],
    ['G_DFS (directed)', G_DFS, 'A'],
  ] as const) {
    it(`BFS ${name}`, () => {
      const st = bfsSteps(ex.g, s);
      const want = bfs(ex.g, s);
      expect(last(st).panels[1].items).toEqual(want.order);
      for (const v of Object.keys(want.dist)) expect(last(st).marks[v]).toBe(`d=${want.dist[v]}`);
      const tree = Object.keys(last(st).edges).filter((k) => last(st).edges[k] === 'tree');
      expect(tree.sort()).toEqual(Object.entries(want.parent).filter(([, p]) => p).map(([v, p]) => ekey(ex.g.directed, p!, v)).sort());
      expect(st.every((x) => clean(x.msg + (x.why ?? '')))).toBe(true);
    });
  }

  for (const [name, ex] of [
    ['G_DFS', G_DFS],
    ['G_DFS2', G_DFS2],
    ['G_BFS (undirected)', G_BFS],
  ] as const) {
    it(`DFS ${name}`, () => {
      const st = dfsSteps(ex.g);
      const want = dfs(ex.g);
      for (const v of ex.g.vertices) expect(last(st).marks[v]).toBe(`${want.d[v]}/${want.f[v]}`);
      for (const k of want.kinds) expect(last(st).edges[ekey(ex.g.directed, k.u, k.v)]).toBe(k.kind);
      expect(st.every((x) => clean(x.msg + (x.why ?? '')))).toBe(true);
    });
  }

  for (const [name, ex, s] of [
    ['G_W', G_W, 'A'],
    ['G_DIJ2', G_DIJ2, 'S'],
  ] as const) {
    it(`Dijkstra ${name}`, () => {
      const st = dijkstraSteps(ex.g, s);
      const want = dijkstra(ex.g, s);
      for (const v of ex.g.vertices) expect(last(st).marks[v]).toBe(String(want.dist[v]));
      expect(last(st).panels[1].items.map((x) => x.split(':')[0])).toEqual(want.order);
      expect(last(st).table!.rows.length).toBe(want.rows.length + 1);
      expect(st.every((x) => clean(x.msg + (x.why ?? '')))).toBe(true);
    });
  }

  for (const [name, ex] of [
    ['G_W', G_W],
    ['G_MST2', G_MST2],
  ] as const) {
    it(`Kruskal ${name}`, () => {
      const st = kruskalSteps(ex.g);
      const want = kruskal(ex.g);
      const tree = Object.keys(last(st).edges).filter((k) => last(st).edges[k] === 'tree');
      expect(tree.sort()).toEqual([...want.tree].sort());
      const rows = last(st).table!.rows;
      want.steps.forEach((s, i) => expect(rows[i][2 - 1]).toBe(s.edge.replace('-', '–')));
      want.steps.forEach((s, i) => expect(rows[i][3]).toBe(s.accepted ? 'added' : 'skip: cycle'));
      expect(st.every((x) => clean(x.msg + (x.why ?? '')))).toBe(true);
    });
    it(`Prim ${name}`, () => {
      const st = primSteps(ex.g, 'A');
      const want = prim(ex.g, 'A');
      const tree = last(st).panels[1].items.slice(1);
      expect(tree).toEqual(want.added.map((e) => e.edge.replace('-', '–')));
      expect(last(st).msg).toContain(`total ${want.total}`);
      expect(want.total).toBe(kruskal(ex.g).total);
      expect(st.every((x) => clean(x.msg + (x.why ?? '')))).toBe(true);
    });
  }

  it('crossing edges are the cut', () => {
    const cr = crossing(G_W.g, new Set(['A']));
    expect(cr.map((e) => `${e.u}${e.v}${e.w}`)).toEqual(['AC2', 'AB4']);
  });
});
