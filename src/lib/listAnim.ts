// Linked-list operations as animation steps. Each operation runs on a copy of the list,
// records a snapshot after every line of C++ it "executes", and returns the code it ran.

export type Flavor = { doubly: boolean; tail: boolean; dummy: boolean };

export type LNode = { id: number; val: number | 'dummy'; next: number | null; prev: number | null; low?: boolean; doomed?: boolean };

export type LState = {
  nodes: Record<number, LNode>;
  /** left-to-right drawing order (a new node is placed where it will end up) */
  order: number[];
  head: number | null;
  tail: number | null;
  /** local pointer variables of the running function (n, p, old, ...) */
  vars: Record<string, number | null>;
};

export type LStep = {
  st: LState;
  /** index into the code, -1 = none */
  line: number;
  msg: string;
  /** pointers that just changed: 'head', 'tail', 'next:ID', 'prev:ID', 'var:NAME', 'data:ID' */
  changed: string[];
  hops: number;
};

export type Run = { steps: LStep[]; code: string[]; result: LState };

export type Op = 'push_front' | 'push_back' | 'pop_front' | 'pop_back' | 'find' | 'remove' | 'insert_after' | 'delete_given';

let nid = 1;
const clone = (s: LState): LState => JSON.parse(JSON.stringify(s));

export function makeList(vals: number[], f: Flavor): LState {
  const nodes: Record<number, LNode> = {};
  const order: number[] = [];
  const add = (val: number | 'dummy') => {
    const id = nid++;
    nodes[id] = { id, val, next: null, prev: null };
    order.push(id);
  };
  if (f.dummy) add('dummy');
  vals.forEach(add);
  order.forEach((id, i) => {
    nodes[id].next = order[i + 1] ?? null;
    if (f.doubly) nodes[id].prev = order[i - 1] ?? null;
  });
  return { nodes, order, head: order[0] ?? null, tail: f.tail ? (order[order.length - 1] ?? null) : null, vars: {} };
}

/** The values from head to the end (dummy skipped). */
export function values(s: LState): number[] {
  const out: number[] = [];
  const seen = new Set<number>();
  let p = s.head;
  while (p !== null && !seen.has(p)) {
    seen.add(p);
    const n = s.nodes[p];
    if (n.val !== 'dummy') out.push(n.val);
    p = n.next;
  }
  return out;
}

export function runtimes(f: Flavor): Record<Op, 'O(1)' | 'O(N)'> {
  return {
    push_front: 'O(1)',
    push_back: f.tail ? 'O(1)' : 'O(N)',
    pop_front: 'O(1)',
    pop_back: f.doubly && f.tail ? 'O(1)' : 'O(N)',
    find: 'O(N)',
    remove: 'O(N)',
    insert_after: 'O(N)',
    delete_given: 'O(1)',
  };
}

export const OP_TEXT: Record<Op, string> = {
  push_front: 'push_front(x): insert at the front',
  push_back: 'push_back(x): insert at the back',
  pop_front: 'pop_front(): remove the first node',
  pop_back: 'pop_back(): remove the last node',
  find: 'find(x): search by value',
  remove: 'remove(x): find a value and remove its node',
  insert_after: 'insert x after the node holding k (search + link)',
  delete_given: 'delete a node, given a pointer to it',
};

export const flavorText = (f: Flavor) =>
  `${f.doubly ? 'doubly' : 'singly'} linked list with ${f.tail ? 'head and tail pointers' : 'only a head pointer'}${f.dummy ? ' and a dummy head node' : ''}`;

type Spec = [key: string, text: string, on?: boolean];

class Sim {
  st: LState;
  steps: LStep[] = [];
  hops = 0;
  code: string[] = [];
  keys: string[] = [];
  constructor(
    st: LState,
    public f: Flavor,
  ) {
    this.st = clone(st);
    this.st.vars = {};
    for (const n of Object.values(this.st.nodes)) {
      n.low = false;
      n.doomed = false;
    }
  }
  lines(spec: Spec[]) {
    for (const [k, t, on = true] of spec)
      if (on) {
        this.keys.push(k);
        this.code.push(t);
      }
  }
  snap(key: string, msg: string, changed: string[] = []) {
    this.steps.push({ st: clone(this.st), line: key ? this.keys.indexOf(key) : -1, msg, changed, hops: this.hops });
  }
  N = (id: number) => this.st.nodes[id];
  v = (id: number | null) => (id === null ? 'nullptr' : this.N(id).val === 'dummy' ? 'the dummy node' : String(this.N(id).val));
  first = () => (this.f.dummy ? this.N(this.st.head!).next : this.st.head);
  newNode(val: number, at: number) {
    const id = nid++;
    this.st.nodes[id] = { id, val, next: null, prev: null, low: true };
    this.st.order.splice(at, 0, id);
    return id;
  }
  drop(id: number) {
    delete this.st.nodes[id];
    this.st.order = this.st.order.filter((x) => x !== id);
    for (const [k, v] of Object.entries(this.st.vars)) if (v === id) delete this.st.vars[k];
  }
  doom(id: number) {
    this.N(id).low = true;
    this.N(id).doomed = true;
  }
  run(msg: string): Run {
    this.st.vars = {};
    this.snap('', msg);
    return { steps: this.steps, code: this.code, result: this.st };
  }
  /** walk p from the first real node until p == nullptr or p->data == x */
  search(x: number, varName = 'p') {
    let p = this.first();
    this.st.vars[varName] = p;
    this.snap('p', p === null ? 'The list is empty, so p starts as nullptr.' : `Start at the first real node: ${varName} → ${this.v(p)}.`, [`var:${varName}`]);
    for (;;) {
      if (p === null) {
        this.snap('while', `${varName} is nullptr: we fell off the end. ${x} is not in the list.`);
        return null;
      }
      if (this.N(p).val === x) {
        this.snap('while', `${varName}->data == ${x}: found it after ${this.hops} hop${this.hops === 1 ? '' : 's'}.`);
        return p;
      }
      this.snap('while', `${this.v(p)} != ${x}, keep walking.`);
      p = this.N(p).next;
      this.hops++;
      this.st.vars[varName] = p;
      this.snap('adv', `${varName} = ${varName}->next (hops so far: ${this.hops}).`, [`var:${varName}`]);
    }
  }
}

export function pushFront(st: LState, f: Flavor, x: number): Run {
  const s = new Sim(st, f);
  const D = f.dummy;
  s.lines([
    ['new', `Node* n = new Node(${x});`],
    ['next', D ? 'n->next = head->next;' : 'n->next = head;'],
    ['nprev', 'n->prev = head;', f.doubly && D],
    ['prevfix', D ? 'if (head->next != nullptr) head->next->prev = n;' : 'if (head != nullptr) head->prev = n;', f.doubly],
    ['link', D ? 'head->next = n;' : 'head = n;'],
    ['tailfix', D ? 'if (tail == head) tail = n;' : 'if (tail == nullptr) tail = n;', f.tail],
  ]);
  const old = s.first();
  const n = s.newNode(x, D ? 1 : 0);
  s.st.vars.n = n;
  s.snap('new', `Allocate a new node holding ${x}. It isn't in the list yet: only the local variable n points to it.`, ['var:n']);
  s.N(n).next = old;
  s.snap(
    'next',
    old !== null ? `n->next points at the current first node (${s.v(old)}). This must happen BEFORE ${D ? 'head->next' : 'head'} changes, or we lose our only way to reach the rest of the list.` : 'The list is empty, so n->next = nullptr.',
    [`next:${n}`],
  );
  if (f.doubly && D) {
    s.N(n).prev = s.st.head;
    s.snap('nprev', 'n->prev points back at the dummy node.', [`prev:${n}`]);
  }
  if (f.doubly) {
    if (old !== null) {
      s.N(old).prev = n;
      s.snap('prevfix', `The old first node (${s.v(old)}) now points back at n.`, [`prev:${old}`]);
    } else s.snap('prevfix', 'There is no old first node, so no prev pointer to fix.');
  }
  if (D) s.N(s.st.head!).next = n;
  else s.st.head = n;
  s.N(n).low = false;
  s.snap('link', D ? 'The dummy node points at n, so n is now first. No special case for an empty list: the dummy is always there.' : 'head points at n: n is now the first node.', [D ? `next:${s.st.head}` : 'head']);
  if (f.tail) {
    if (old === null) {
      s.st.tail = n;
      s.snap('tailfix', 'The list was empty, so n is also the last node: tail = n.', ['tail']);
    } else s.snap('tailfix', "The list wasn't empty, so tail stays put.");
  }
  return s.run('Done. push_front is O(1): a few pointer assignments and no walking.');
}

export function pushBack(st: LState, f: Flavor, x: number): Run {
  const s = new Sim(st, f);
  const D = f.dummy;
  if (f.tail) {
    s.lines([
      ['new', `Node* n = new Node(${x});`],
      ['nprev', 'n->prev = tail;', f.doubly],
      ['ifempty', 'if (tail == nullptr) head = n;', !D],
      ['else', 'else tail->next = n;', !D],
      ['link', 'tail->next = n;', D],
      ['tail', 'tail = n;'],
    ]);
  } else {
    s.lines([
      ['new', `Node* n = new Node(${x});`],
      ['empty', 'if (head == nullptr) { head = n; return; }', !D],
      ['p', 'Node* p = head;'],
      ['while', 'while (p->next != nullptr)'],
      ['adv', '    p = p->next;'],
      ['nprev', 'n->prev = p;', f.doubly],
      ['link', 'p->next = n;'],
    ]);
  }
  const n = s.newNode(x, s.st.order.length);
  s.st.vars.n = n;
  s.snap('new', `Allocate a new node holding ${x}. Its next is nullptr because it will be the last node.`, ['var:n']);
  if (f.tail) {
    const t = s.st.tail;
    if (f.doubly) {
      s.N(n).prev = t;
      s.snap('nprev', t === null ? 'tail is nullptr (empty list), so n->prev = nullptr.' : `n->prev points back at the current last node (${s.v(t)}).`, [`prev:${n}`]);
    }
    if (!D && t === null) {
      s.st.head = n;
      s.N(n).low = false;
      s.snap('ifempty', 'The list is empty, so n is also the first node: head = n.', ['head']);
    } else {
      s.N(t!).next = n;
      s.N(n).low = false;
      s.snap(D ? 'link' : 'else', `The last node (${s.v(t)}) now points at n. The tail pointer took us straight there, with no walking.`, [`next:${t}`]);
    }
    s.st.tail = n;
    s.snap('tail', 'tail = n: n is the new last node.', ['tail']);
    return s.run('Done. With a tail pointer, push_back is O(1).');
  }
  if (!D && s.st.head === null) {
    s.st.head = n;
    s.N(n).low = false;
    s.snap('empty', 'The list is empty: n becomes the first node.', ['head']);
    return s.run('Done (O(1) only because the list was empty; normally we must walk to the end).');
  }
  let p = s.st.head!;
  s.st.vars.p = p;
  s.snap('p', `Start walking at ${D ? 'the dummy node' : 'the first node'}: there is no tail pointer, so we have to find the end ourselves.`, ['var:p']);
  while (s.N(p).next !== null) {
    s.snap('while', `${s.v(p)}->next isn't nullptr, so ${s.v(p)} isn't the last node. Keep walking.`);
    p = s.N(p).next!;
    s.hops++;
    s.st.vars.p = p;
    s.snap('adv', `p = p->next (hops so far: ${s.hops}).`, ['var:p']);
  }
  s.snap('while', `${s.v(p)}->next is nullptr, so p is the last node. Stop.`);
  if (f.doubly) {
    s.N(n).prev = p;
    s.snap('nprev', `n->prev points back at ${s.v(p)}.`, [`prev:${n}`]);
  }
  s.N(p).next = n;
  s.N(n).low = false;
  s.snap('link', `${s.v(p)}->next = n: n is linked at the end.`, [`next:${p}`]);
  return s.run(`Done. Without a tail pointer, push_back is O(N): we walked ${s.hops} hops to find the end.`);
}

export function popFront(st: LState, f: Flavor): Run {
  const s = new Sim(st, f);
  const D = f.dummy;
  s.lines([
    ['empty', D ? 'if (head->next == nullptr) return;' : 'if (head == nullptr) return;'],
    ['old', D ? 'Node* old = head->next;' : 'Node* old = head;'],
    ['unlink', D ? 'head->next = old->next;' : 'head = head->next;'],
    ['prevfix', D ? 'if (old->next != nullptr) old->next->prev = head;' : 'if (head != nullptr) head->prev = nullptr;', f.doubly],
    ['tailfix', D ? 'if (tail == old) tail = head;' : 'if (head == nullptr) tail = nullptr;', f.tail],
    ['delete', 'delete old;'],
  ]);
  const old = s.first();
  if (old === null) {
    s.snap('empty', 'The list is empty: nothing to remove.');
    return s.run('Done (nothing happened).');
  }
  s.snap('empty', "The list isn't empty.");
  s.st.vars.old = old;
  s.snap('old', `Save a pointer to the first node (${s.v(old)}) so we can delete it after unlinking.`, ['var:old']);
  const nxt = s.N(old).next;
  if (D) s.N(s.st.head!).next = nxt;
  else s.st.head = nxt;
  s.doom(old);
  s.snap('unlink', `${D ? 'The dummy node' : 'head'} now skips over ${s.v(old)} to ${s.v(nxt)}. The old node is out of the list, but still in memory.`, [D ? `next:${s.st.head}` : 'head']);
  if (f.doubly) {
    if (nxt !== null) {
      s.N(nxt).prev = D ? s.st.head : null;
      s.snap('prevfix', `The new first node's prev ${D ? 'points back at the dummy' : 'becomes nullptr'}.`, [`prev:${nxt}`]);
    } else s.snap('prevfix', 'No node after it, so there is no prev to fix.');
  }
  if (f.tail) {
    if (s.st.tail === old) {
      s.st.tail = D ? s.st.head : null;
      s.snap('tailfix', `We removed the only node, so tail must change too (${D ? 'back to the dummy' : 'nullptr'}). Forgetting this leaves tail dangling!`, ['tail']);
    } else s.snap('tailfix', 'Other nodes remain, so tail is unchanged.');
  }
  s.drop(old);
  s.snap('delete', 'Free the node. `old` is now a dangling pointer: never use it again.');
  return s.run('Done. pop_front is O(1) in every kind of linked list.');
}

export function popBack(st: LState, f: Flavor): Run {
  const s = new Sim(st, f);
  const D = f.dummy;
  const empty = s.first() === null;
  if (f.doubly && f.tail) {
    s.lines([
      ['empty', D ? 'if (head->next == nullptr) return;' : 'if (tail == nullptr) return;'],
      ['old', 'Node* old = tail;'],
      ['back', 'tail = tail->prev;'],
      ['fix', D ? 'tail->next = nullptr;' : 'if (tail != nullptr) tail->next = nullptr;'],
      ['else', 'else head = nullptr;', !D],
      ['delete', 'delete old;'],
    ]);
    if (empty) {
      s.snap('empty', 'The list is empty: nothing to remove.');
      return s.run('Done (nothing happened).');
    }
    s.snap('empty', "The list isn't empty.");
    const old = s.st.tail!;
    s.st.vars.old = old;
    s.snap('old', `tail takes us straight to the last node (${s.v(old)}). Save it.`, ['var:old']);
    s.st.tail = s.N(old).prev;
    s.snap('back', `tail = tail->prev: the prev pointer gives us the node before it (${s.v(s.st.tail)}) without walking.`, ['tail']);
    if (s.st.tail !== null) {
      s.N(s.st.tail).next = null;
      s.doom(old);
      s.snap('fix', `${s.v(s.st.tail)} is the new last node, so its next becomes nullptr.`, [`next:${s.st.tail}`]);
    } else {
      s.st.head = null;
      s.doom(old);
      s.snap('else', 'That was the only node, so the list is now empty: head = nullptr.', ['head']);
    }
    s.drop(old);
    s.snap('delete', 'Free the old last node.');
    return s.run('Done. Doubly linked + tail pointer: pop_back is O(1), thanks to the prev pointer.');
  }
  s.lines([
    ['empty', D ? 'if (head->next == nullptr) return;' : 'if (head == nullptr) return;'],
    ['one', `if (head->next == nullptr) { delete head; head = ${f.tail ? 'tail = ' : ''}nullptr; return; }`, !D],
    ['p', 'Node* p = head;'],
    ['while', 'while (p->next->next != nullptr)'],
    ['adv', '    p = p->next;'],
    ['old', 'Node* old = p->next;'],
    ['cut', 'p->next = nullptr;'],
    ['tail', 'tail = p;', f.tail],
    ['delete', 'delete old;'],
  ]);
  if (empty) {
    s.snap('empty', 'The list is empty: nothing to remove.');
    return s.run('Done (nothing happened).');
  }
  s.snap('empty', "The list isn't empty.");
  if (!D && s.N(s.st.head!).next === null) {
    const only = s.st.head!;
    s.doom(only);
    s.snap('one', 'Only one node: delete it and the list becomes empty. (A dummy node would remove this special case.)');
    s.drop(only);
    s.st.head = null;
    if (f.tail) s.st.tail = null;
    s.snap('one', `head${f.tail ? ' and tail are' : ' is'} now nullptr.`, f.tail ? ['head', 'tail'] : ['head']);
    return s.run('Done.');
  }
  let p = s.st.head!;
  s.st.vars.p = p;
  s.snap(
    'p',
    f.tail
      ? `tail points at the last node, but we need the node BEFORE it (to make it the new last node), and a singly linked node has no prev pointer. So we walk from ${D ? 'the dummy' : 'head'}.`
      : `No ${f.tail ? '' : 'tail '}shortcut: walk from ${D ? 'the dummy' : 'head'} to the second-to-last node.`,
    ['var:p'],
  );
  while (s.N(s.N(p).next!).next !== null) {
    s.snap('while', `p->next (${s.v(s.N(p).next)}) isn't the last node yet. Keep walking.`);
    p = s.N(p).next!;
    s.hops++;
    s.st.vars.p = p;
    s.snap('adv', `p = p->next (hops so far: ${s.hops}).`, ['var:p']);
  }
  s.snap('while', `p->next->next is nullptr, so p (${s.v(p)}) is the second-to-last node. Stop.`);
  const old = s.N(p).next!;
  s.st.vars.old = old;
  s.snap('old', `old = p->next: the last node (${s.v(old)}).`, ['var:old']);
  s.N(p).next = null;
  s.doom(old);
  s.snap('cut', `${s.v(p)}->next = nullptr: ${s.v(p)} is now the end of the list.`, [`next:${p}`]);
  if (f.tail) {
    s.st.tail = p;
    s.snap('tail', 'tail = p.', ['tail']);
  }
  s.drop(old);
  s.snap('delete', 'Free the old last node.');
  return s.run(`Done. pop_back here is O(N): ${s.hops} hops to reach the second-to-last node. Only a doubly linked list with a tail pointer makes it O(1).`);
}

export function find(st: LState, f: Flavor, x: number): Run {
  const s = new Sim(st, f);
  s.lines([
    ['p', `Node* p = ${f.dummy ? 'head->next' : 'head'};`],
    ['while', `while (p != nullptr && p->data != ${x})`],
    ['adv', '    p = p->next;'],
    ['ret', 'return p;'],
  ]);
  const p = s.search(x);
  s.snap('ret', p === null ? 'Return nullptr (not found).' : `Return the pointer to the node holding ${x}.`);
  return s.run(`Done. find is O(N) in the worst case (the value is last or missing) and O(1) in the best case (it is first). ${s.hops} hop${s.hops === 1 ? '' : 's'} this time.`);
}

export function remove(st: LState, f: Flavor, x: number): Run {
  const s = new Sim(st, f);
  const D = f.dummy;
  if (!f.doubly) {
    s.lines([
      ['prev', `Node* prev = ${D ? 'head' : 'nullptr'};`],
      ['p', `Node* p = ${D ? 'head->next' : 'head'};`],
      ['while', `while (p != nullptr && p->data != ${x})`],
      ['adv', '    { prev = p;  p = p->next; }'],
      ['nf', 'if (p == nullptr) return;   // not found'],
      ['ifhead', 'if (prev == nullptr) head = p->next;', !D],
      ['else', 'else prev->next = p->next;', !D],
      ['unlink', 'prev->next = p->next;', D],
      ['tail', 'if (p == tail) tail = prev;', f.tail],
      ['delete', 'delete p;'],
    ]);
    let prev: number | null = D ? s.st.head : null;
    s.st.vars.prev = prev;
    s.snap('prev', `A singly linked list can't go backwards, so we drag a second pointer, prev, one node behind p. It starts at ${D ? 'the dummy node' : 'nullptr'}.`, ['var:prev']);
    let p = s.first();
    s.st.vars.p = p;
    s.snap('p', `p starts at the first real node (${s.v(p)}).`, ['var:p']);
    while (p !== null && s.N(p).val !== x) {
      s.snap('while', `${s.v(p)} != ${x}, keep walking.`);
      prev = p;
      p = s.N(p).next;
      s.hops++;
      s.st.vars.prev = prev;
      s.st.vars.p = p;
      s.snap('adv', `prev = p; p = p->next (hops: ${s.hops}).`, ['var:prev', 'var:p']);
    }
    if (p === null) {
      s.snap('while', `p is nullptr: ${x} isn't in the list.`);
      s.snap('nf', 'Not found, so return without changing anything.');
      return s.run(`Done. ${s.hops} hops: remove by value is O(N).`);
    }
    s.snap('while', `Found ${x}. prev is the node before it (${s.v(prev)}).`);
    s.snap('nf', 'p is not nullptr, so continue.');
    const nxt = s.N(p).next;
    if (!D && prev === null) {
      s.st.head = nxt;
      s.doom(p);
      s.snap('ifhead', `${x} was the first node (prev is nullptr), so head skips over it. This is the special case a dummy node gets rid of.`, ['head']);
    } else {
      s.N(prev!).next = nxt;
      s.doom(p);
      s.snap(D ? 'unlink' : 'else', `${s.v(prev)}->next skips over ${x} to ${s.v(nxt)}.`, [`next:${prev}`]);
    }
    if (f.tail) {
      if (s.st.tail === p) {
        s.st.tail = prev;
        s.snap('tail', `${x} was the last node, so tail moves back to prev.`, ['tail']);
      } else s.snap('tail', `${x} wasn't the last node: tail unchanged.`);
    }
    s.drop(p);
    s.snap('delete', `Free ${x}'s node.`);
    return s.run(`Done. Searching took ${s.hops} hops: remove by value is O(N). Unlinking itself is O(1).`);
  }
  s.lines([
    ['p', `Node* p = ${D ? 'head->next' : 'head'};`],
    ['while', `while (p != nullptr && p->data != ${x})`],
    ['adv', '    p = p->next;'],
    ['nf', 'if (p == nullptr) return;   // not found'],
    ['l1', D ? 'p->prev->next = p->next;' : 'if (p->prev != nullptr) p->prev->next = p->next;'],
    ['l2', 'else head = p->next;', !D],
    ['r1', 'if (p->next != nullptr) p->next->prev = p->prev;'],
    ['r2', 'else tail = p->prev;', f.tail],
    ['delete', 'delete p;'],
  ]);
  const p = s.search(x);
  if (p === null) {
    s.snap('nf', 'Not found, so return without changing anything.');
    return s.run(`Done. ${s.hops} hops: remove by value is O(N).`);
  }
  s.snap('nf', 'p is not nullptr, so continue. No prev variable needed: p->prev gives us the node before.');
  unlinkDoubly(s, p, 'p');
  s.drop(p);
  s.snap('delete', `Free ${x}'s node.`);
  return s.run(`Done. Searching took ${s.hops} hops (O(N)); the unlinking itself was O(1).`);
}

function unlinkDoubly(s: Sim, p: number, name: string) {
  const D = s.f.dummy;
  const before = s.N(p).prev;
  const after = s.N(p).next;
  if (before !== null) {
    s.N(before).next = after;
    s.doom(p);
    s.snap('l1', `${name}->prev->next = ${name}->next: ${s.v(before)} now skips forward to ${s.v(after)}.`, [`next:${before}`]);
  } else if (!D) {
    s.st.head = after;
    s.doom(p);
    s.snap('l2', `${s.v(p)} was first (prev is nullptr), so head skips over it.`, ['head']);
  }
  if (after !== null) {
    s.N(after).prev = before;
    s.snap('r1', `${name}->next->prev = ${name}->prev: ${s.v(after)} now points back to ${s.v(before)}.`, [`prev:${after}`]);
  } else if (s.f.tail) {
    s.st.tail = before;
    s.snap('r2', `${s.v(p)} was last, so tail moves back to ${s.v(before)}.`, ['tail']);
  } else s.snap('r1', `${s.v(p)} was last: no next node to fix.`);
}

export function insertAfter(st: LState, f: Flavor, k: number, x: number): Run {
  const s = new Sim(st, f);
  s.lines([
    ['p', `Node* p = ${f.dummy ? 'head->next' : 'head'};`],
    ['while', `while (p != nullptr && p->data != ${k})`],
    ['adv', '    p = p->next;'],
    ['nf', 'if (p == nullptr) return;   // not found'],
    ['new', `Node* n = new Node(${x});`],
    ['next', 'n->next = p->next;'],
    ['nprev', 'n->prev = p;', f.doubly],
    ['prevfix', 'if (p->next != nullptr) p->next->prev = n;', f.doubly],
    ['link', 'p->next = n;'],
    ['tail', 'if (tail == p) tail = n;', f.tail],
  ]);
  const p = s.search(k);
  if (p === null) {
    s.snap('nf', `${k} isn't in the list, so nothing is inserted.`);
    return s.run(`Done (${s.hops} hops).`);
  }
  const searchHops = s.hops;
  s.snap('nf', `Found ${k}. From here on, everything is O(1).`);
  const n = s.newNode(x, s.st.order.indexOf(p) + 1);
  s.st.vars.n = n;
  s.snap('new', `Allocate a node holding ${x}.`, ['var:n']);
  const after = s.N(p).next;
  s.N(n).next = after;
  s.snap('next', `n->next = p->next: n points at ${s.v(after)}. Must come before p->next changes!`, [`next:${n}`]);
  if (f.doubly) {
    s.N(n).prev = p;
    s.snap('nprev', `n->prev = p: n points back at ${k}.`, [`prev:${n}`]);
    if (after !== null) {
      s.N(after).prev = n;
      s.snap('prevfix', `${s.v(after)}->prev now points back at n. Also before p->next changes, because we reach ${s.v(after)} through p->next.`, [`prev:${after}`]);
    } else s.snap('prevfix', 'No next node, so no prev to fix.');
  }
  s.N(p).next = n;
  s.N(n).low = false;
  s.snap('link', `p->next = n: ${k} now points at n, so n is in the list.`, [`next:${p}`]);
  if (f.tail) {
    if (s.st.tail === p) {
      s.st.tail = n;
      s.snap('tail', `${k} was the last node, so n is the new tail.`, ['tail']);
    } else s.snap('tail', 'tail unchanged.');
  }
  return s.run(`Done. Finding ${k} took ${searchHops} hops (O(N)); the insert itself is O(1) once you have the pointer.`);
}

/** Delete the node holding k when we are handed a pointer to it (no walking). */
export function deleteGiven(st: LState, f: Flavor, k: number): Run {
  const s = new Sim(st, f);
  const D = f.dummy;
  const ptr = Object.values(s.st.nodes).find((n) => n.val === k)!.id;
  if (f.doubly) {
    s.lines([
      ['l1', D ? 'ptr->prev->next = ptr->next;' : 'if (ptr->prev != nullptr) ptr->prev->next = ptr->next;'],
      ['l2', 'else head = ptr->next;', !D],
      ['r1', 'if (ptr->next != nullptr) ptr->next->prev = ptr->prev;'],
      ['r2', 'else tail = ptr->prev;', f.tail],
      ['delete', 'delete ptr;'],
    ]);
    s.st.vars.ptr = ptr;
    s.snap('', `We are handed ptr, pointing at ${k}. In a doubly linked list its neighbors are one pointer away.`, ['var:ptr']);
    unlinkDoubly(s, ptr, 'ptr');
    s.drop(ptr);
    s.snap('delete', 'Free the node.');
    return s.run('Done. Doubly linked: deleting a node you have a pointer to is O(1).');
  }
  s.lines([
    ['victim', 'Node* victim = ptr->next;'],
    ['copy', 'ptr->data = victim->data;'],
    ['skip', 'ptr->next = victim->next;'],
    ['tail', 'if (tail == victim) tail = ptr;', f.tail],
    ['delete', 'delete victim;'],
  ]);
  s.st.vars.ptr = ptr;
  if (s.N(ptr).next === null) {
    s.snap('', `ptr points at ${k}, the LAST node. The copy-the-next-node trick needs a next node, so it can't work here. We'd have to walk from head to find the previous node: O(N).`, ['var:ptr']);
    return s.run('The trick fails for the tail node.');
  }
  s.snap('', `We are handed ptr (pointing at ${k}) but no head, and nodes have no prev pointer, so we can't fix the previous node's next. The trick: make this node become the next node, then delete the next node instead.`, ['var:ptr']);
  const victim = s.N(ptr).next!;
  s.st.vars.victim = victim;
  s.snap('victim', `victim = ptr->next (${s.v(victim)}).`, ['var:victim']);
  s.N(ptr).val = s.N(victim).val;
  s.snap('copy', `Copy victim's data into ptr's node: it now holds ${s.v(ptr)}. ${k} is gone from the list's values.`, [`data:${ptr}`]);
  s.N(ptr).next = s.N(victim).next;
  s.doom(victim);
  s.snap('skip', `ptr->next skips over victim to ${s.v(s.N(ptr).next)}.`, [`next:${ptr}`]);
  if (f.tail) {
    if (s.st.tail === victim) {
      s.st.tail = ptr;
      s.snap('tail', 'victim was the tail, so tail moves to ptr.', ['tail']);
    } else s.snap('tail', 'tail unchanged.');
  }
  s.drop(victim);
  s.snap('delete', 'Free victim.');
  return s.run('Done in O(1) without the head (this is exam question 9). It cannot delete the tail node.');
}

// ---------- "put the lines in order" challenges ----------

export type Parsons = {
  title: string;
  context: string;
  flavor: Flavor;
  vals: number[];
  lines: { k: string; t: string }[];
  /** [a, b, reason]: line a must come before line b */
  before: [string, string, string][];
  run: (st: LState) => Run;
  /** a local pointer the code is handed (drawn on the list before you start) */
  given?: { name: string; val: number };
};

export function parsonsChallenges(x: number, vals: number[]): Parsons[] {
  const mid = vals[Math.floor(vals.length / 2)];
  const S: Flavor = { doubly: false, tail: false, dummy: false };
  return [
    {
      title: `push_front(${x})`,
      context: 'Singly linked list, head pointer only. Insert at the front.',
      flavor: S,
      vals,
      lines: [
        { k: 'new', t: `Node* n = new Node(${x});` },
        { k: 'next', t: 'n->next = head;' },
        { k: 'head', t: 'head = n;' },
      ],
      before: [
        ['new', 'next', 'n has to exist before you can set n->next.'],
        ['new', 'head', 'n has to exist before head can point at it.'],
        ['next', 'head', 'If head = n runs first, head no longer points at the old first node. Then n->next = head makes n point at itself, and the rest of the list is lost.'],
      ],
      run: (st) => pushFront(st, S, x),
    },
    {
      title: `push_back(${x})`,
      context: 'Singly linked list with head and tail pointers (the list is not empty). Insert at the back.',
      flavor: { ...S, tail: true },
      vals,
      lines: [
        { k: 'new', t: `Node* n = new Node(${x});` },
        { k: 'link', t: 'tail->next = n;' },
        { k: 'tail', t: 'tail = n;' },
      ],
      before: [
        ['new', 'link', 'n has to exist before anything can point at it.'],
        ['new', 'tail', 'n has to exist before tail can point at it.'],
        ['link', 'tail', 'After tail = n, "tail->next = n" would make n point at itself, and the old last node would never be linked to n.'],
      ],
      run: (st) => pushBack(st, { ...S, tail: true }, x),
    },
    {
      title: 'pop_front()',
      context: 'Singly linked list, head pointer only. Remove the first node without leaking memory.',
      flavor: S,
      vals,
      lines: [
        { k: 'old', t: 'Node* old = head;' },
        { k: 'adv', t: 'head = head->next;' },
        { k: 'del', t: 'delete old;' },
      ],
      before: [
        ['old', 'adv', 'Save the first node before moving head. Otherwise you lose your only pointer to it and can never delete it (memory leak).'],
        ['old', 'del', 'old has to be set before you can delete it.'],
        ['adv', 'del', 'Move head before deleting. After "delete old", head still points at freed memory, so reading head->next is undefined behavior.'],
      ],
      run: (st) => popFront(st, S),
    },
    {
      title: `delete the node p (holding ${mid})`,
      context: `Doubly linked list. p points at a node in the middle (${mid}). Unlink it and free it.`,
      flavor: { ...S, doubly: true },
      vals,
      lines: [
        { k: 'l1', t: 'p->prev->next = p->next;' },
        { k: 'r1', t: 'p->next->prev = p->prev;' },
        { k: 'del', t: 'delete p;' },
      ],
      before: [
        ['l1', 'del', 'Never use p after "delete p": p->prev and p->next would read freed memory.'],
        ['r1', 'del', 'Never use p after "delete p": p->next and p->prev would read freed memory.'],
      ],
      run: (st) => deleteGiven(st, { ...S, doubly: true }, mid),
      given: { name: 'p', val: mid },
    },
    {
      title: `insert ${x} after p (holding ${mid})`,
      context: `Doubly linked list. p points at ${mid}, which is not the last node. Link a new node right after it.`,
      flavor: { ...S, doubly: true },
      vals,
      lines: [
        { k: 'new', t: `Node* n = new Node(${x});` },
        { k: 'nprev', t: 'n->prev = p;' },
        { k: 'nnext', t: 'n->next = p->next;' },
        { k: 'fix', t: 'p->next->prev = n;' },
        { k: 'link', t: 'p->next = n;' },
      ],
      before: [
        ['new', 'nprev', 'Create n first.'],
        ['new', 'nnext', 'Create n first.'],
        ['new', 'fix', 'Create n first.'],
        ['new', 'link', 'Create n first.'],
        ['nnext', 'link', 'n->next = p->next needs the OLD p->next. After p->next = n, it would make n point at itself.'],
        ['fix', 'link', 'p->next->prev = n has to run while p->next is still the old next node. After p->next = n, it would set n->prev = n instead.'],
      ],
      run: (st) => insertAfter(st, { ...S, doubly: true }, mid, x),
      given: { name: 'p', val: mid },
    },
    {
      title: `delete ptr's node (${mid}) with no head`,
      context: `Singly linked list. You only have ptr, pointing at ${mid} (not the tail). There is no head and no prev pointer. Use the copy-the-next-node trick.`,
      flavor: S,
      vals,
      lines: [
        { k: 'victim', t: 'Node* victim = ptr->next;' },
        { k: 'copy', t: 'ptr->data = victim->data;' },
        { k: 'skip', t: 'ptr->next = victim->next;' },
        { k: 'del', t: 'delete victim;' },
      ],
      before: [
        ['victim', 'copy', 'Set victim first.'],
        ['victim', 'skip', 'Save ptr->next in victim before you overwrite ptr->next, or you lose the node you need to delete.'],
        ['copy', 'del', "Copy victim's data before deleting victim."],
        ['skip', 'del', 'Read victim->next before deleting victim.'],
      ],
      run: (st) => deleteGiven(st, S, mid),
      given: { name: 'ptr', val: mid },
    },
    {
      title: `push_front(${x}) with a dummy node`,
      context: 'Singly linked list with a dummy head node (head always points at the dummy). Insert at the front.',
      flavor: { ...S, dummy: true },
      vals,
      lines: [
        { k: 'new', t: `Node* n = new Node(${x});` },
        { k: 'next', t: 'n->next = head->next;' },
        { k: 'link', t: 'head->next = n;' },
      ],
      before: [
        ['new', 'next', 'Create n first.'],
        ['new', 'link', 'Create n first.'],
        ['next', 'link', 'If head->next = n runs first, "n->next = head->next" makes n point at itself and the rest of the list is lost.'],
      ],
      run: (st) => pushFront(st, { ...S, dummy: true }, x),
    },
  ];
}
