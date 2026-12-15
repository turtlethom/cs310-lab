// Linked-list pointer code, run for real. A tiny interpreter for the statements CS 310 writes
// (`Node* p = head->next;`, `p->next = n;`, `delete p;`, `p->data = q->data;` …) drives three
// question generators: trace the code, pick the code that does a job, and predict a traversal.
// Wrong options come from mutated code that is run too, so a distractor is never secretly right.
import type { Figure, Question } from '../types';
import { choices, distinct, LETTERS, pick, randInt, shuffle, uid } from '../util';

type LN = { val: number; next: number | null; prev: number | null; freed?: boolean; fresh?: boolean };
export type World = {
  nodes: LN[];
  head: number | null;
  tail: number | null;
  vars: Record<string, number | null>;
  ints: Record<string, number>;
  doubly: boolean;
  hasTail: boolean;
  changed: string[];
};

export class ListError extends Error {}

export function makeWorld(vals: number[], doubly = false, hasTail = false): World {
  const nodes = vals.map((val, i) => ({ val, next: i + 1 < vals.length ? i + 1 : null, prev: doubly && i > 0 ? i - 1 : null }));
  return { nodes, head: vals.length ? 0 : null, tail: hasTail && vals.length ? vals.length - 1 : null, vars: {}, ints: {}, doubly, hasTail, changed: [] };
}

const clone = (w: World): World => JSON.parse(JSON.stringify(w));

/** Follow `base->next->prev…`; throws on nullptr or a deleted node. */
function evalPtr(w: World, expr: string): number | null {
  const parts = expr.trim().split('->').map((s) => s.trim());
  let cur: number | null;
  const base = parts[0];
  if (base === 'nullptr') cur = null;
  else if (base === 'head') cur = w.head;
  else if (base === 'tail') cur = w.tail;
  else if (base in w.vars) cur = w.vars[base];
  else throw new ListError(`unknown pointer ${base}`);
  for (const f of parts.slice(1)) {
    if (cur === null) throw new ListError(`nullptr dereference in ${expr}`);
    const n = w.nodes[cur];
    if (n.freed) throw new ListError(`use after delete in ${expr}`);
    if (f === 'next') cur = n.next;
    else if (f === 'prev') {
      if (!w.doubly) throw new ListError('no prev in a singly linked list');
      cur = n.prev;
    } else throw new ListError(`bad field ${f}`);
  }
  return cur;
}

function evalInt(w: World, expr: string): number {
  const e = expr.trim();
  if (/^-?\d+$/.test(e)) return Number(e);
  if (e in w.ints) return w.ints[e];
  const m = e.match(/^(.*)->data$/);
  if (!m) throw new ListError(`bad int ${e}`);
  const p = evalPtr(w, m[1]);
  if (p === null) throw new ListError(`nullptr dereference in ${e}`);
  if (w.nodes[p].freed) throw new ListError(`use after delete in ${e}`);
  return w.nodes[p].val;
}

/** Run one statement on w (mutates). */
export function exec(w: World, line: string) {
  const s = line.trim().replace(/;$/, '');
  w.changed = [];
  let m: RegExpMatchArray | null;
  if ((m = s.match(/^Node\* (\w+) = new Node\((-?\d+)\)$/))) {
    w.nodes.push({ val: Number(m[2]), next: null, prev: null, fresh: true });
    w.vars[m[1]] = w.nodes.length - 1;
    w.changed = [`var:${m[1]}`];
    return;
  }
  if ((m = s.match(/^Node\* (\w+) = (.+)$/))) {
    w.vars[m[1]] = evalPtr(w, m[2]);
    w.changed = [`var:${m[1]}`];
    return;
  }
  if ((m = s.match(/^int (\w+) = (.+)$/))) {
    w.ints[m[1]] = evalInt(w, m[2]);
    return;
  }
  if ((m = s.match(/^delete (.+)$/))) {
    const p = evalPtr(w, m[1]);
    if (p === null) return; // delete nullptr is a no-op
    if (w.nodes[p].freed) throw new ListError('double delete');
    w.nodes[p].freed = true;
    return;
  }
  if ((m = s.match(/^(.+?) = (.+)$/))) {
    const [lhs, rhs] = [m[1].trim(), m[2].trim()];
    const field = lhs.match(/^(.*)->(next|prev|data)$/);
    if (field) {
      const p = evalPtr(w, field[1]);
      if (p === null) throw new ListError(`nullptr dereference in ${lhs}`);
      if (w.nodes[p].freed) throw new ListError(`use after delete in ${lhs}`);
      if (field[2] === 'data') {
        w.nodes[p].val = evalInt(w, rhs);
        w.changed = [`data:${p}`];
      } else {
        if (field[2] === 'prev' && !w.doubly) throw new ListError('no prev');
        w.nodes[p][field[2] as 'next' | 'prev'] = evalPtr(w, rhs);
        w.changed = [`${field[2]}:${p}`];
      }
      return;
    }
    if (lhs === 'head' || lhs === 'tail') {
      w[lhs] = evalPtr(w, rhs);
      w.changed = [lhs];
      return;
    }
    if (lhs in w.ints) {
      w.ints[lhs] = evalInt(w, rhs);
      return;
    }
    if (lhs in w.vars) {
      w.vars[lhs] = evalPtr(w, rhs);
      w.changed = [`var:${lhs}`];
      return;
    }
  }
  throw new ListError(`cannot run: ${line}`);
}

export function run(w0: World, lines: string[]): World {
  const w = clone(w0);
  for (const l of lines) exec(w, l);
  return w;
}

/** Indices reached from head, in order; `loop` = a node repeated. */
export function walk(w: World): { idx: number[]; loop: boolean } {
  const idx: number[] = [];
  const seen = new Set<number>();
  let p = w.head;
  while (p !== null) {
    if (seen.has(p)) return { idx, loop: true };
    seen.add(p);
    idx.push(p);
    p = w.nodes[p].next;
  }
  return { idx, loop: false };
}

/** How the list reads from head: "head → 3 → 7 → nullptr". */
export function reading(w: World): string {
  const { idx, loop } = walk(w);
  if (!idx.length) return 'head → nullptr (empty list)';
  const vals = idx.map((i) => (w.nodes[i].freed ? `${w.nodes[i].val} (deleted!)` : String(w.nodes[i].val)));
  if (loop) {
    const back = w.nodes[idx[idx.length - 1]].next!;
    return `head → ${vals.join(' → ')} → back to ${w.nodes[back].val} … (loops forever)`;
  }
  return `head → ${vals.join(' → ')} → nullptr`;
}

/** Forward reading, plus the backward one through prev for doubly linked lists. */
function signature(w: World): string {
  let s = reading(w);
  if (w.doubly) {
    const back: number[] = [];
    let p: number | null = w.tail ?? walk(w).idx.slice(-1)[0] ?? null;
    const seen = new Set<number>();
    while (p !== null && !seen.has(p)) {
      seen.add(p);
      back.push(w.nodes[p].val);
      p = w.nodes[p].prev;
    }
    s += ` | back: ${back.join(',')}${p !== null ? ' loop' : ''}`;
  }
  const lk = leaked(w);
  if (lk.length) s += ` | leaks ${lk.map((i) => w.nodes[i].val).join(',')}`;
  if (w.hasTail) s += ` | tail ${w.tail === null ? 'null' : w.nodes[w.tail].val}${w.tail !== null && w.nodes[w.tail].next !== null ? ' (tail->next not null!)' : ''}`;
  return s;
}

/** Allocated nodes no pointer reaches any more. */
export function leaked(w: World): number[] {
  const seen = new Set<number>();
  const todo = [w.head, w.tail, ...Object.values(w.vars)].filter((x): x is number => x !== null);
  while (todo.length) {
    const p = todo.pop()!;
    if (seen.has(p)) continue;
    seen.add(p);
    for (const q of [w.nodes[p].next, w.nodes[p].prev]) if (q !== null) todo.push(q);
  }
  return w.nodes.map((_, i) => i).filter((i) => !seen.has(i) && !w.nodes[i].freed);
}

/** A still picture: list nodes in reading order, everything else dropped below. */
export function figureOf(w: World, caption?: string, opts: { vars?: boolean; changed?: string[] } = {}): Figure {
  const { idx } = walk(w);
  const order = [...idx, ...w.nodes.map((_, i) => i).filter((i) => !idx.includes(i))];
  const at = (i: number | null) => (i === null ? null : order.indexOf(i));
  const inList = new Set(idx);
  return {
    kind: 'list',
    nodes: order.map((i) => {
      const n = w.nodes[i];
      return { val: n.val, next: at(n.next), prev: w.doubly ? at(n.prev) : null, low: !inList.has(i), doomed: !!n.freed };
    }),
    head: at(w.head),
    tail: at(w.tail),
    hasTail: w.hasTail,
    doubly: w.doubly,
    vars: opts.vars === false ? {} : Object.fromEntries(Object.entries(w.vars).map(([k, v]) => [k, at(v)])),
    changed: (opts.changed ?? []).map((c) => c.replace(/:(\d+)$/, (_, d) => `:${at(Number(d))}`)),
    caption,
  };
}

const nameOf = (w: World, p: number | null) => (p === null ? 'nullptr' : `node ${w.nodes[p].val}`);

/** One line per statement: what it changed, in words. */
export function explain(w0: World, lines: string[]): string[] {
  const w = clone(w0);
  const out: string[] = [];
  for (const l of lines) {
    const oldVals = w.nodes.map((n) => n.val);
    const pos = walk(w).idx;
    try {
      exec(w, l);
    } catch (e) {
      out.push(`${l.trim()}  → ✗ ${(e as Error).message} — undefined behavior / crash.`);
      break;
    }
    const c = w.changed[0];
    let what = '';
    if (/^delete /.test(l.trim())) what = `${nameOf(w, evalPtr(w, l.trim().slice(7).replace(/;$/, '')))}'s memory is freed (the pointer still holds its old address).`;
    else if (/new Node/.test(l)) what = `a new node ${w.nodes[w.nodes.length - 1].val} is allocated; ${c.slice(4)} points to it.`;
    else if (!c) what = `t = ${Object.values(w.ints).slice(-1)[0]}.`;
    else if (c.startsWith('var:')) what = `${c.slice(4)} → ${nameOf(w, w.vars[c.slice(4)])}.`;
    else if (c === 'head' || c === 'tail') what = `${c} → ${nameOf(w, w[c])}.`;
    else {
      const [f, i] = c.split(':');
      const n = w.nodes[Number(i)];
      const k = pos.indexOf(Number(i));
      const where = k === 0 ? 'the first node' : k > 0 ? `node #${k + 1}` : 'that node';
      what = f === 'data' ? `${where}'s data: ${oldVals[Number(i)]} → ${n.val}.` : `node ${n.val}'s ${f} → ${nameOf(w, n[f as 'next' | 'prev'])}.`;
    }
    out.push(`${l.trim()}  → ${what}`);
  }
  return out;
}

// ---------- mutations: plausible slips, each run for real ----------
function mutants(lines: string[]): string[][] {
  const out: string[][] = [];
  lines.forEach((l, i) => {
    const rep = (nl: string) => out.push(lines.map((x, j) => (j === i ? nl : x)));
    // one more / one fewer ->next on the right-hand side
    const m = l.match(/^(.*= )(.+?)(;)$/);
    if (m && !/new Node|int /.test(l)) {
      const rhs = m[2];
      if (/->next$/.test(rhs)) rep(`${m[1]}${rhs.replace(/->next$/, '')}${m[3]}`);
      if (rhs !== 'nullptr' && !/->data/.test(rhs) && !/^\d/.test(rhs)) rep(`${m[1]}${rhs}->next${m[3]}`);
    }
    if (i + 1 < lines.length) out.push(lines.map((x, j) => (j === i ? lines[i + 1] : j === i + 1 ? lines[i] : x)));
    if (!/^Node\*|^int /.test(l.trim())) out.push(lines.filter((_, j) => j !== i));
  });
  return out;
}

const tryRun = (w: World, lines: string[]) => {
  try {
    return run(w, lines);
  } catch {
    return null;
  }
};

// ---------- scenarios ----------
type Scenario = { lines: string[]; goal: string; world: World; what: string; next: string };

function scenario(kind?: string): Scenario {
  const n = randInt(4, 5);
  const vals = distinct(n, 2, 60);
  const K = randInt(61, 99);
  const k = randInt(0, n - 3); // walk k steps (so p, p->next, p->next->next all exist)
  const walkTo = (v = 'p') => [`Node* ${v} = head;`, ...Array(k).fill(`${v} = ${v}->next;`)];
  const at = vals[k];
  const kinds = ['removeAfter', 'removeAfterDelete', 'insertAfter', 'badInsert', 'swapFirst', 'frontToBack', 'swapData', 'pushFront', 'insertDoubly', 'removeDoubly'];
  const kk = kind ?? pick(kinds);
  switch (kk) {
    case 'removeAfter':
      return { world: makeWorld(vals), lines: [...walkTo(), 'p->next = p->next->next;'], goal: `unlink the node after ${at}`, what: 'Walk p to a node, then make it skip its successor. The skipped node is still allocated but nothing points to it: a memory leak.', next: 'To remove the node after p: save it, relink around it, then delete it.' };
    case 'removeAfterDelete':
      return { world: makeWorld(vals), lines: [...walkTo(), 'Node* doomed = p->next;', 'p->next = doomed->next;', 'delete doomed;'], goal: `remove (and free) the node after ${at}`, what: 'Save the node to remove, relink around it, then delete it — the leak-free pattern.', next: 'Save → relink → delete. Never read a node after deleting it.' };
    case 'insertAfter':
      return { world: makeWorld(vals), lines: [`Node* n = new Node(${K});`, ...walkTo(), 'n->next = p->next;', 'p->next = n;'], goal: `insert ${K} right after ${at}`, what: 'The new node first points at p’s old successor, then p points at the new node. Order matters.', next: 'Set the new node’s own pointer first; overwrite p->next last.' };
    case 'badInsert':
      return { world: makeWorld(vals), lines: [`Node* n = new Node(${K});`, ...walkTo(), 'p->next = n;', 'n->next = p->next;'], goal: `(buggy) insert ${K} after ${at}`, what: 'p->next is overwritten first, so `n->next = p->next` makes n point to itself. Everything after the new node is lost, and walking the list loops forever.', next: 'Overwrite p->next last; it is the only way to reach the rest of the list.' };
    case 'swapFirst':
      return { world: makeWorld(vals), lines: ['Node* p = head;', 'Node* q = head->next;', 'p->next = q->next;', 'q->next = p;', 'head = q;'], goal: 'swap the first two nodes', what: 'Relink so the second node comes first: the old first node takes over the second’s next, the second points back at the first, then head moves.', next: 'Draw the boxes and move one arrow per line.' };
    case 'frontToBack': {
      const w = makeWorld(vals, false, true);
      return { world: w, lines: ['Node* p = head;', 'head = head->next;', 'p->next = nullptr;', 'tail->next = p;', 'tail = p;'], goal: 'move the first node to the back', what: 'Detach the first node (head moves on, its next is cleared), hang it after tail, then move tail.', next: 'With a tail pointer, appending is O(1): tail->next = n; tail = n;' };
    }
    case 'swapData': {
      const j = Math.min(n - 1, k + 2);
      return { world: makeWorld(vals), lines: [...walkTo(), `Node* q = p${'->next'.repeat(j - k)};`, 'int t = p->data;', 'p->data = q->data;', 'q->data = t;'], goal: `swap the values ${at} and ${vals[j]}`, what: 'Only data moves; every next pointer stays the same.', next: 'Swapping data is easier than relinking nodes, when allowed.' };
    }
    case 'pushFront':
      return { world: makeWorld(vals), lines: [`Node* n = new Node(${K});`, 'n->next = head;', 'head = n;', 'head->next = head->next->next;'], goal: `push ${K} on the front, then unlink the old front`, what: 'The first three lines are push_front. The last line makes the new front skip the old one, which leaks.', next: 'push_front: n->next = head; head = n;' };
    case 'insertDoubly': {
      const w = makeWorld(vals, true, true);
      return { world: w, lines: [`Node* n = new Node(${K});`, ...walkTo(), 'n->prev = p;', 'n->next = p->next;', 'p->next->prev = n;', 'p->next = n;'], goal: `insert ${K} right after ${at} (doubly linked)`, what: 'Four pointers change: n’s two, the old successor’s prev, and p’s next — p->next last, because it is how we reach the old successor.', next: 'Doubly insert: n’s pointers → old next’s prev → p->next.' };
    }
    default: {
      const w = makeWorld(vals, true, true);
      const kk2 = Math.max(1, k);
      return { world: w, lines: ['Node* p = head;', ...Array(kk2).fill('p = p->next;'), 'p->prev->next = p->next;', 'p->next->prev = p->prev;', 'delete p;'], goal: `remove ${vals[kk2]} (doubly linked)`, what: 'The neighbors point at each other, then p is deleted. O(1) with prev pointers.', next: 'Doubly remove: p->prev->next = p->next; p->next->prev = p->prev; delete p;' };
    }
  }
}

const flavor = (w: World) => `${w.doubly ? 'doubly' : 'singly'} linked list${w.hasTail ? ' with head and tail pointers' : ''}`;

/** Trace the code: how does the list read from head afterwards? */
export function traceQuestion(): Question {
  for (;;) {
    const sc = scenario();
    const after = tryRun(sc.world, sc.lines);
    if (!after) continue;
    const right = reading(after);
    const wrong = new Set<string>();
    for (const m of shuffle(mutants(sc.lines))) {
      const r = tryRun(sc.world, m);
      if (r) wrong.add(reading(r));
    }
    wrong.add(reading(sc.world));
    wrong.delete(right);
    if (wrong.size < 3) continue;
    const { options, answer } = choices([right], [...wrong], 4);
    const lk = leaked(after);
    const steps = explain(sc.world, sc.lines);
    if (lk.length) steps.push(`Leaked (allocated, unreachable, never deleted): ${lk.map((i) => after.nodes[i].val).join(', ')}.`);
    return {
      id: uid('lists'),
      topic: 'lists',
      points: 4,
      prompt: `The ${flavor(sc.world)} below runs this code. Afterwards, how does the list read, following next pointers from head?`,
      code: sc.lines.join('\n'),
      figure: figureOf(sc.world, 'before'),
      multi: false,
      options,
      answer,
      hint: 'Draw the boxes and change one arrow per line. A line that overwrites a pointer you still need loses that part of the list.',
      solution: {
        why: sc.what,
        steps,
        answer: right,
        next: sc.next,
        figures: [figureOf(after, 'after (variables shown; nodes dropped below are no longer in the list)', { changed: after.changed })],
      },
    };
  }
}

/** Which code does the job shown in the before / after pictures? */
export function whichCodeQuestion(): Question {
  for (;;) {
    const sc = scenario(pick(['removeAfterDelete', 'insertAfter', 'swapFirst', 'frontToBack', 'insertDoubly', 'removeDoubly']));
    const after = tryRun(sc.world, sc.lines);
    if (!after) continue;
    const sig = signature(after);
    const bad: string[] = [];
    const why: string[] = [];
    for (const m of shuffle(mutants(sc.lines))) {
      const code = m.join('\n');
      if (bad.includes(code) || m.join('|') === sc.lines.join('|')) continue;
      let r: World | null = null;
      let err = '';
      try {
        r = run(sc.world, m);
      } catch (e) {
        err = (e as Error).message;
      }
      if (r && signature(r) === sig) continue; // also correct: not a distractor
      bad.push(code);
      const lk = r ? leaked(r).filter((i) => !leaked(after).includes(i)) : [];
      why.push(
        err
          ? `crashes: ${err}`
          : reading(r!) !== reading(after)
            ? `gives ${reading(r!)}`
            : lk.length
              ? `reads right but leaks node ${lk.map((i) => r!.nodes[i].val).join(', ')}`
              : 'leaves a prev or tail pointer wrong',
      );
      if (bad.length === 3) break;
    }
    if (bad.length < 3) continue;
    const right = sc.lines.join('\n');
    const { options, answer } = choices([right], bad, 4);
    return {
      id: uid('lists'),
      topic: 'lists',
      points: 4,
      prompt: `Which code turns the first ${flavor(sc.world)} into the second, to ${sc.goal}? (Nodes that are deleted are drawn red.)`,
      figure: figureOf(sc.world, 'before', { vars: false }),
      figures: [figureOf({ ...after, vars: {} }, 'after', { vars: false })],
      multi: false,
      options,
      answer,
      hint: 'Run each option on the picture, one arrow at a time. Watch for a pointer being overwritten before its old value is used.',
      solution: {
        why: sc.what,
        steps: [...explain(sc.world, sc.lines), ...bad.map((b, i) => `Option ${LETTERS[options.indexOf(b)]} ${why[i]}.`)],
        answer: 'the code shown in the steps',
        next: sc.next,
      },
    };
  }
}

// ---------- traversal functions ----------
type Trav = { code: string; out: (v: number[]) => string; alts: ((v: number[]) => string)[]; why: string };

const TRAVS: Trav[] = [
  {
    code: 'Node* p = head;\nwhile (p->next != nullptr) {\n    cout << p->data << " ";\n    p = p->next;\n}',
    out: (v) => v.slice(0, -1).join(' '),
    alts: [(v) => v.join(' '), (v) => v.slice(1).join(' '), (v) => v.slice(0, -2).join(' ')],
    why: 'The loop stops when p is the *last* node (its next is nullptr), before printing it. So every value but the last prints.',
  },
  {
    code: 'Node* p = head;\nwhile (p != nullptr && p->next != nullptr) {\n    cout << p->data << " ";\n    p = p->next->next;\n}',
    out: (v) => v.filter((_, i) => i % 2 === 0 && i + 1 < v.length).join(' '),
    alts: [(v) => v.filter((_, i) => i % 2 === 0).join(' '), (v) => v.filter((_, i) => i % 2 === 1).join(' '), (v) => v.join(' ')],
    why: 'p jumps two nodes at a time, printing positions 0, 2, 4, … — but only while p has a next. With an odd count, the last node is skipped.',
  },
  {
    code: 'void show(Node* p) {\n    if (p == nullptr) return;\n    show(p->next);\n    cout << p->data << " ";\n}\n// called as show(head);',
    out: (v) => [...v].reverse().join(' '),
    alts: [(v) => v.join(' '), (v) => [...v].reverse().slice(1).join(' '), (v) => v.slice(1).join(' ')],
    why: 'The recursive call comes first, so nothing prints until the end is reached; values print as the calls return: last to first.',
  },
  {
    code: 'int f(Node* p) {\n    if (p == nullptr) return 0;\n    return p->data + f(p->next);\n}\n// cout << f(head);',
    out: (v) => String(v.reduce((a, b) => a + b, 0)),
    alts: [(v) => String(v.slice(1).reduce((a, b) => a + b, 0)), (v) => String(v.slice(0, -1).reduce((a, b) => a + b, 0)), (v) => String(v.length)],
    why: 'f adds each node’s data to the sum of the rest; the empty list adds 0. So it is the sum of every value.',
  },
  {
    code: 'Node* slow = head;\nNode* fast = head;\nwhile (fast != nullptr && fast->next != nullptr) {\n    slow = slow->next;\n    fast = fast->next->next;\n}\ncout << slow->data;',
    out: (v) => String(v[Math.floor(v.length / 2)]),
    alts: [(v) => String(v[Math.floor((v.length - 1) / 2)]), (v) => String(v[v.length - 1]), (v) => String(v[0])],
    why: 'fast moves two nodes per step and slow one, so when fast falls off the end, slow is at the middle (index ⌊N/2⌋).',
  },
  {
    code: 'int c = 0;\nfor (Node* p = head; p != nullptr; p = p->next)\n    if (p->next != nullptr && p->data < p->next->data)\n        c++;\ncout << c;',
    out: (v) => String(v.slice(0, -1).filter((x, i) => x < v[i + 1]).length),
    alts: [(v) => String(v.slice(0, -1).filter((x, i) => x > v[i + 1]).length), (v) => String(v.length - 1), (v) => String(v.slice(0, -1).filter((x, i) => x < v[i + 1]).length + 1)],
    why: 'Each node is compared with its successor; c counts the places where the value goes up.',
  },
  {
    code: 'Node* p = head;\nwhile (p->next != nullptr)\n    p = p->next;\ncout << p->data;',
    out: (v) => String(v[v.length - 1]),
    alts: [(v) => String(v[v.length - 2]), (v) => String(v[0]), () => 'crash: nullptr dereference'],
    why: 'The loop stops on the node whose next is nullptr — the last node. (It would crash on an empty list.)',
  },
];

export function traversalQuestion(): Question {
  for (;;) {
    const t = pick(TRAVS);
    const vals = distinct(randInt(5, 6), 1, 40);
    const right = t.out(vals) || '(nothing)';
    const wrong = t.alts.map((a) => a(vals) || '(nothing)').filter((x) => x !== right);
    if (new Set(wrong).size < 2) continue;
    const { options, answer } = choices([right], wrong, 4);
    return {
      id: uid('lists'),
      topic: 'lists',
      points: 3,
      prompt: 'What does this code print for the singly linked list below?',
      code: t.code,
      figure: figureOf(makeWorld(vals), undefined),
      multi: false,
      options,
      answer,
      hint: 'Trace with a finger on the picture: where does the loop or recursion stop, and is the current node printed before stopping?',
      solution: {
        why: t.why,
        steps: [`List: ${vals.join(' → ')}.`, `Output: ${right}`],
        answer: right,
        next: 'Check the stop condition: p != nullptr visits every node; p->next != nullptr stops on the last one.',
      },
    };
  }
}
