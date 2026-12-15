import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { createElement } from 'react';
import { NAV } from './nav';
import { PAGES } from './App';
import { Sidebar } from './components/Sidebar';

describe('sidebar', () => {
  const ids = NAV.flatMap((s) => s.groups.flatMap((g) => g.items.map(([id]) => id)));
  it('lists every page exactly once', () => {
    expect(new Set(ids).size).toBe(ids.length);
    expect([...ids].sort()).toEqual(PAGES.map((p) => p.id).sort());
  });
  it('renders', () => {
    const html = renderToString(createElement(Sidebar, { pages: PAGES, page: 'listcppquiz' }));
    expect(html).toContain('Final exam');
    expect(html).not.toMatch(/undefined|NaN/);
  });
});
