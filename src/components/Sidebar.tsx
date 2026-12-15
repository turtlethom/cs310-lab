import { useEffect, useState } from 'react';
import { KIND_LABEL, NAV, type NavItem } from '../nav';

type P = { id: string; title: string; sub: string };

const KEY = 'cs310-nav-open';
const gkey = (s: string, g: string) => `${s} / ${g}`;
const groupOf = (id: string) => {
  for (const s of NAV) for (const g of s.groups) if (g.items.some(([i]) => i === id)) return { s: s.title, g: gkey(s.title, g.title) };
  return null;
};

function load(): Set<string> {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (Array.isArray(v)) return new Set(v);
  } catch {
    /* no storage: use the defaults */
  }
  return new Set([gkey('Final exam', 'Start here'), 'Final exam']);
}

export function Sidebar({ pages, page }: { pages: P[]; page: string }) {
  const byId = new Map(pages.map((p) => [p.id, p]));
  const [open, setOpen] = useState<Set<string>>(load);
  const [q, setQ] = useState('');

  // the section and folder holding the current page are always open
  useEffect(() => {
    const at = groupOf(page);
    if (!at) return;
    setOpen((o) => (o.has(at.s) && o.has(at.g) ? o : new Set([...o, at.s, at.g])));
  }, [page]);
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify([...open]));
    } catch {
      /* ignore */
    }
  }, [open]);
  const toggle = (k: string) => setOpen((o) => (o.has(k) ? new Set([...o].filter((x) => x !== k)) : new Set([...o, k])));

  const link = ([id, kind, label]: NavItem, where?: string) => {
    const p = byId.get(id);
    if (!p) return null;
    const on = id === page;
    return (
      <a key={id} href={`#${id}`} className={on ? 'nav-item on' : 'nav-item'} title={p.sub}>
        <span className={`kind ${kind}`}>{KIND_LABEL[kind]}</span>
        <span className="nav-label">
          {label ?? p.title}
          {where && <small>{where}</small>}
          {on && !where && <small>{p.sub}</small>}
        </span>
      </a>
    );
  };

  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const hits = words.length
    ? NAV.flatMap((s) =>
        s.groups.flatMap((g) =>
          g.items
            .filter(([id, kind, label]) => {
              const p = byId.get(id);
              const text = `${label ?? ''} ${p?.title ?? ''} ${p?.sub ?? ''} ${g.title} ${kind}`.toLowerCase();
              return words.every((w) => text.includes(w));
            })
            .map((it) => link(it, `${s.title === 'Final exam' ? '' : `${s.title} · `}${g.title}`)),
        ),
      )
    : [];

  return (
    <aside className="sidebar">
      <div className="brand">
        CS 310 Study Lab
        <small>Final: cumulative + graphs · Dec 15</small>
      </div>
      <input className="nav-search" type="search" placeholder="Search pages…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search pages" />
      {words.length ? (
        <nav className="nav-hits">{hits.length ? hits : <p className="muted small nav-none">No page matches “{q}”.</p>}</nav>
      ) : (
        NAV.map((s) => {
          const sOpen = open.has(s.title);
          return (
            <nav key={s.title} className="nav-section">
              <button className="nav-sec-head" onClick={() => toggle(s.title)} aria-expanded={sOpen}>
                <span className="caret">{sOpen ? '▾' : '▸'}</span>
                {s.title}
                {s.note && <small>{s.note}</small>}
              </button>
              {sOpen &&
                s.groups.map((g) => {
                  const k = gkey(s.title, g.title);
                  const gOpen = open.has(k);
                  const here = g.items.some(([id]) => id === page);
                  if (g.items.length === 1) return <div key={k} className="nav-group solo">{link(g.items[0])}</div>;
                  return (
                    <div key={k} className="nav-group">
                      <button className={here ? 'nav-g-head here' : 'nav-g-head'} onClick={() => toggle(k)} aria-expanded={gOpen}>
                        <span className="caret">{gOpen ? '▾' : '▸'}</span>
                        {g.title}
                        <span className="count">{g.items.length}</span>
                      </button>
                      {gOpen && <div className="nav-items">{g.items.map((it) => link(it))}</div>}
                    </div>
                  );
                })}
            </nav>
          );
        })
      )}
    </aside>
  );
}
