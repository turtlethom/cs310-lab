import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { FinalGuidePage } from './FinalGuidePage';
import { ClassifyEdges, GraphLearnPage, TryOrder, bfsCoach, dfsCoach, dijCoach } from './GraphLearnPage';
import { Compare, CutDemo, KruskalTry, MstLearnPage, PrimTry } from './MstLearnPage';
import { AlgoPlayer } from './graph/GraphKit';
import { G_BFS, G_BFS2, G_DFS, G_DFS2, G_DIJ2, G_MST2, G_W } from '../lib/graphExamples';
import { bfs, dfs, dijkstra } from '../lib/graph';
import { BFS_CODE, bfsSteps, dfsSteps, dijkstraSteps, kruskalSteps, primSteps } from '../lib/graphSteps';
import { QuestionCard, freshState } from './QuestionCard';
import { PRINTED4 } from '../lib/printed4';
import { FINAL_ALT } from '../lib/final';
import { PRINTED1 } from '../lib/printed1';
import { PRINTED2_FALL } from '../lib/printed2fall';
import { PRINTED3_FALL } from '../lib/printed3fall';

describe('final pages render', () => {
  it('study guide', () => {
    const html = renderToString(<FinalGuidePage />);
    expect(html).toContain('Dijkstra');
    expect(html).not.toContain('NaN');
    expect(html).not.toMatch(/undefined(?! behavior)/);
  });
  it('graphs and MST learn pages', () => {
    for (const el of [<GraphLearnPage key="g" />, <MstLearnPage key="m" />]) {
      const html = renderToString(el);
      expect(html).not.toContain('NaN');
      expect(html).not.toMatch(/undefined/);
    }
    expect(renderToString(<MstLearnPage />)).toContain('cut property');
    const ok = (el: JSX.Element) => {
      const html = renderToString(el);
      expect(html).not.toContain('NaN');
      expect(html).not.toMatch(/undefined/);
    };
    for (const ex of [G_BFS, G_BFS2, G_DFS, G_DFS2, G_W, G_DIJ2, G_MST2])
      for (const s of ex.g.vertices) {
        ok(<TryOrder ex={ex} order={bfs(ex.g, s).order} coach={bfsCoach(ex.g, s)} what="x" done="y" />);
        ok(<TryOrder ex={ex} order={dfs(ex.g, s).order} coach={dfsCoach(ex.g, s)} what="x" done="y" />);
        ok(<TryOrder ex={ex} order={dijkstra(ex.g, s).order} coach={dijCoach(ex.g, s)} what="x" done="y" />);
        if (ex.g.directed) ok(<ClassifyEdges ex={ex} start={s} />);
        for (const steps of [bfsSteps(ex.g, s), dfsSteps(ex.g, s), dijkstraSteps(ex.g, s), ...(ex.g.directed ? [] : [kruskalSteps(ex.g), primSteps(ex.g, s)])])
          for (const st of steps) expect((st.msg + (st.why ?? '')).match(/undefined|NaN/)).toBeNull();
        ok(<AlgoPlayer ex={ex} steps={dijkstraSteps(ex.g, s)} code={BFS_CODE} legend={[]} />);
        if (!ex.g.directed) ok(<PrimTry ex={ex} r={s} />);
      }
    for (const ex of [G_W, G_MST2]) ok(<KruskalTry ex={ex} />);
    ok(<Compare />);
    ok(<CutDemo />);
  });
  it('every question, graded (prompt, figures, worked solution)', () => {
    for (const q of [...PRINTED4, ...FINAL_ALT, ...PRINTED1, ...PRINTED2_FALL, ...PRINTED3_FALL]) {
      const html = renderToString(<QuestionCard q={q} n={1} state={{ ...freshState(), picked: q.answer }} onChange={() => {}} mode="graded" />);
      expect(html, q.id).not.toContain('NaN');
      expect(html, q.id).not.toMatch(/undefined(?! behavior)/);
    }
  });
});

describe('C++ memory page', () => {
  it('renders every program and every step', async () => {
    const { CppMemoryPage } = await import('./CppMemoryPage');
    const { MemView } = await import('./MemView');
    const { MEM_PROGRAMS } = await import('../lib/memAnim');
    expect(renderToString(<CppMemoryPage />)).toContain('Stack');
    for (const p of MEM_PROGRAMS) {
      expect(p.check.answer).toBeLessThan(p.check.options.length);
      for (const s of p.steps) {
        expect(s.line).toBeLessThan(p.code.length);
        const html = renderToString(<MemView {...s.st} />);
        expect(html, `${p.id}: ${s.msg}`).not.toMatch(/NaN|undefined/);
      }
    }
  });
});
