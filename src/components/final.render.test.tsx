import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { FinalGuidePage } from './FinalGuidePage';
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
  it('every question, graded (prompt, figures, worked solution)', () => {
    for (const q of [...PRINTED4, ...FINAL_ALT, ...PRINTED1, ...PRINTED2_FALL, ...PRINTED3_FALL]) {
      const html = renderToString(<QuestionCard q={q} n={1} state={{ ...freshState(), picked: q.answer }} onChange={() => {}} mode="graded" />);
      expect(html, q.id).not.toContain('NaN');
      expect(html, q.id).not.toMatch(/undefined(?! behavior)/);
    }
  });
});
