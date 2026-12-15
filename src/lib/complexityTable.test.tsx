import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { createElement } from 'react';
import { SECTIONS, SORTS } from './complexityTable';
import { ComplexityTablePage } from '../components/ComplexityTablePage';

describe('complexity table', () => {
  it('every row has a worst case and a space entry, and unique names', () => {
    for (const s of SECTIONS) {
      expect(s.storage).toBeTruthy();
      const ops = s.rows.map((r) => r.op);
      expect(new Set(ops).size).toBe(ops.length);
      for (const r of s.rows) expect(r.worst && r.space, `${s.id}: ${r.op}`).toBeTruthy();
    }
    expect(new Set(SECTIONS.map((s) => s.id)).size).toBe(SECTIONS.length);
    for (const s of SORTS) expect(s.best && s.avg && s.worst && s.space).toBeTruthy();
  });
  it('renders every section and sort', () => {
    const html = renderToString(createElement(ComplexityTablePage));
    for (const s of SECTIONS) expect(html).toContain(`ct-${s.id}`);
    for (const s of SORTS) expect(html).toContain(s.name);
    expect(html).not.toMatch(/undefined|NaN/);
  });
});
