// C++ programs as memory animations: every step is a line of code plus a picture of the stack
// and heap after it runs. Programs are written with a small builder that edits one memory state
// and snapshots it.
import type { MemBlock, MemCell, MemState } from './types';

export type MStep = { st: MemState; line: number; msg: string; out: string };
export type Check = { q: string; options: string[]; answer: number; why: string };
export type MemProgram = { id: string; title: string; sub: string; idea: string; code: string[]; steps: MStep[]; check: Check };

class B {
  st: MemState = { frames: [], heap: [], globals: [] };
  out = '';
  steps: MStep[] = [];
  private find(id: string): MemCell | MemBlock {
    for (const c of [...(this.st.globals ?? []), ...this.st.frames.flatMap((f) => f.cells)]) if (c.id === id) return c;
    for (const b of this.st.heap.flat()) {
      if (b.id === id) return b;
      for (const c of b.cells) if (c.id === id) return c;
    }
    throw new Error(`no ${id}`);
  }
  call(fn: string, cells: MemCell[] = []) {
    this.st.frames.push({ fn, cells });
    return this;
  }
  ret() {
    this.st.frames.pop();
    return this;
  }
  add(c: MemCell) {
    this.st.frames[this.st.frames.length - 1].cells.push(c);
    return this;
  }
  drop(id: string) {
    for (const f of this.st.frames) f.cells = f.cells.filter((c) => c.id !== id);
    this.st.globals = this.st.globals?.filter((c) => c.id !== id);
    return this;
  }
  global(c: MemCell) {
    this.st.globals!.push(c);
    return this;
  }
  set(id: string, patch: Partial<MemCell>) {
    Object.assign(this.find(id), patch);
    return this;
  }
  alloc(b: MemBlock, row = 0, front = false) {
    while (this.st.heap.length <= row) this.st.heap.push([]);
    if (front) this.st.heap[row].unshift(b);
    else this.st.heap[row].push(b);
    return this;
  }
  free(id: string) {
    (this.find(id) as MemBlock).freed = true;
    return this;
  }
  print(s: string) {
    this.out += s;
    return this;
  }
  snap(line: number, msg: string, changed: string[] = []) {
    this.steps.push({ st: JSON.parse(JSON.stringify({ ...this.st, changed })), line, msg, out: this.out });
    return this;
  }
}

function pointers(): MemProgram {
  const code = ['int main() {', '    int x = 5, y = 9;', '    int *p = &x;', '    int &r = y;', '    *p = 7;', '    p = &y;', '    *p = *p + 1;', '    r = 4;', '    cout << x << " " << y << " " << *p;', '}'];
  const b = new B();
  b.call('main()').snap(0, 'main starts: its stack frame is created (empty for now).');
  b.add({ id: 'x', name: 'x', val: '5' }).add({ id: 'y', name: 'y', val: '9' }).snap(1, 'x and y are automatic variables: boxes in main’s frame.', ['x', 'y']);
  b.add({ id: 'p', name: 'p', to: 'x' }).snap(2, 'p is its own box holding x’s address — drawn as an arrow to x.', ['p']);
  b.add({ name: 'r', alias: 'y' }).snap(3, 'r is a reference: not a new box, just another name for y (dashed). It can never be re-seated.');
  b.set('x', { val: '7' }).snap(4, '*p means “the int p points to”: x becomes 7. p itself didn’t change.', ['x']);
  b.set('p', { to: 'y' }).snap(5, 'No * on the left: this changes p itself. p now points to y; x is untouched.', ['p']);
  b.set('y', { val: '10' }).snap(6, '*p is y now, so y = 9 + 1 = 10.', ['y']);
  b.set('y', { val: '4' }).snap(7, 'Assigning to r assigns to y (r IS y).', ['y']);
  b.print('7 4 4').snap(8, 'x = 7, y = 4, and *p is y: prints 7 4 4.');
  b.ret().snap(9, 'main returns: its frame and every variable in it disappear. Nothing was on the heap, so nothing leaks.');
  return {
    id: 'ptr',
    title: 'Pointers & references',
    sub: '*p vs p, and aliases',
    idea: 'A pointer is a variable that holds an address: `p = …` changes where it points, `*p = …` changes what it points to. A reference is a second name for an existing variable — no box of its own.',
    code,
    steps: b.steps,
    check: { q: 'Right after line 6 (p = &y), what would `*p = 0;` change?', options: ['x', 'y', 'p', 'r only'], answer: 1, why: 'p points to y, so *p is y. (And r is also y, so r would read 0 too.)' },
  };
}

function params(): MemProgram {
  const code = ['void f(int a, int &b, int *c) {', '    a = 10;', '    b = 20;', '    *c = 30;', '}', 'int main() {', '    int x = 1, y = 2, z = 3;', '    f(x, y, &z);', '    cout << x << " " << y << " " << z;', '}'];
  const b = new B();
  b.call('main()').add({ id: 'x', name: 'x', val: '1' }).add({ id: 'y', name: 'y', val: '2' }).add({ id: 'z', name: 'z', val: '3' }).snap(6, 'main’s frame holds x, y, z.', ['x', 'y', 'z']);
  b.call('f(x, y, &z)', [{ id: 'a', name: 'a', val: '1' }, { name: 'b', alias: 'y' }, { id: 'c', name: 'c', to: 'z' }]).snap(0, 'Calling f pushes a new frame. a is a COPY of x. b is another name for y. c is a copy of z’s ADDRESS.', ['a', 'c']);
  b.set('a', { val: '10' }).snap(1, 'a = 10 changes only f’s copy. x in main is still 1.', ['a']);
  b.set('y', { val: '20' }).snap(2, 'b is y, so this writes main’s y.', ['y']);
  b.set('z', { val: '30' }).snap(3, '*c follows the address into main’s frame: z = 30.', ['z']);
  b.ret().snap(4, 'f returns: its frame (a, b, c) is popped. The copy a is gone with it.');
  b.print('1 20 30').snap(8, 'Prints 1 20 30: by value → unchanged; by reference / by pointer → changed.');
  b.ret().snap(9, 'main returns.');
  return {
    id: 'params',
    title: 'Value, reference, pointer',
    sub: 'what a function can change',
    idea: 'Each call gets its own frame. A value parameter is a copy in that frame; a reference parameter names the caller’s variable; a pointer parameter holds its address. Only the last two can change the caller — this is Exam 4 Q1.',
    code,
    steps: b.steps,
    check: { q: 'If the first parameter were `int &a` instead, what would print?', options: ['1 20 30', '10 20 30', '10 2 3', '1 2 3'], answer: 1, why: 'a would be another name for x, so a = 10 sets x = 10.' },
  };
}

function heap(): MemProgram {
  const code = ['int main() {', '    int *p = new int(5);', '    int *q = p;', '    *q = 8;', '    delete p;', '    p = nullptr;', '    // q still holds the old address!', '    q = new int[3];', '    q[0] = 1; q[1] = 2; q[2] = 3;', '    q = new int(4);', '    delete q;', '}'];
  const b = new B();
  b.call('main()').snap(0, 'main starts.');
  b.alloc({ id: 'h1', title: 'int', cells: [{ id: 'h1v', val: '5' }] }).add({ id: 'p', name: 'p', to: 'h1' }).snap(1, 'new int(5) makes an int on the HEAP and returns its address. p (on the stack) holds it.', ['h1', 'p']);
  b.add({ id: 'q', name: 'q', to: 'h1' }).snap(2, 'Copying a pointer copies the address, not the int: one int, two arrows.', ['q']);
  b.set('h1v', { val: '8' }).snap(3, '*q = 8 changes the shared int — *p is 8 too.', ['h1v']);
  b.free('h1').snap(4, 'delete p frees the int. p and q still hold its address: both are now DANGLING (red).', ['h1']);
  b.set('p', { to: null }).snap(5, 'Setting p to nullptr fixes p — but not q. Using *q now is undefined behavior.', ['p']);
  b.snap(6, 'Rule: every new is deleted exactly once, and no pointer is used after.');
  b.alloc({ id: 'h2', title: 'int[3]', cells: [{ name: '[0]', val: '?' }, { name: '[1]', val: '?' }, { name: '[2]', val: '?' }] }, 1).set('q', { to: 'h2' }).snap(7, 'new int[3]: three ints in a row on the heap, uninitialized. q points to the first.', ['h2', 'q']);
  b.st.heap[1][0].cells.forEach((c, i) => (c.val = String(i + 1)));
  b.snap(8, 'q[i] is *(q + i): pointer arithmetic moves i ints forward.', ['h2']);
  b.alloc({ id: 'h3', title: 'int', cells: [{ val: '4' }] }, 1).set('q', { to: 'h3' }).snap(9, 'q now points to a new int — and the array has no pointer left. LEAKED: it can never be deleted.', ['h3', 'q']);
  b.free('h3').snap(10, 'delete q frees the int(4). (The array would need delete[] — but we lost its address.)', ['h3']);
  b.ret().snap(11, 'main returns: p and q vanish with the frame. The heap does NOT clean itself: the leaked array stays allocated until the program exits.');
  return {
    id: 'heap',
    title: 'new & delete',
    sub: 'heap, dangling, leaks',
    idea: 'Stack variables die with their frame. Heap memory (new) lives until you delete it — exactly once, with delete for new and delete[] for new[]. Lose the last pointer and it leaks; use a pointer after delete and it dangles.',
    code,
    steps: b.steps,
    check: { q: 'Which allocation is leaked?', options: ['new int(5)', 'new int[3]', 'new int(4)', 'none'], answer: 1, why: 'Line 9 overwrote the only pointer to the array before anyone deleted it. int(5) and int(4) were both deleted.' },
  };
}

function listOnHeap(): MemProgram {
  const code = ['struct Node { int data; Node *next; };', 'int main() {', '    Node *head = nullptr;', '    for (int v = 3; v >= 1; v--) {', '        Node *n = new Node{v, head};', '        head = n;', '    }', '    // clear(): delete every node', '    while (head != nullptr) {', '        Node *nx = head->next;', '        delete head;', '        head = nx;', '    }', '}'];
  const b = new B();
  b.call('main()').add({ id: 'head', name: 'head', to: null }).snap(2, 'An empty list is just a null head pointer on the stack.', ['head']);
  const node = (v: number) => ({ id: `n${v}`, title: 'Node', cells: [{ name: 'data', val: String(v) }, { id: `n${v}x`, name: 'next', to: null as string | null }] });
  b.add({ id: 'n', name: 'n', to: null });
  for (const v of [3, 2, 1]) {
    const nb = node(v);
    nb.cells[1].to = v === 3 ? null : `n${v + 1}`;
    b.alloc(nb, 0, true).set('n', { to: `n${v}` }).snap(4, `new Node{${v}, head}: a node on the heap whose next is the old head${v === 3 ? ' (nullptr)' : ''}.`, [`n${v}`, 'n']);
    b.set('head', { to: `n${v}` }).snap(5, `head = n: node ${v} is the new front. (push_front is O(1).)`, ['head']);
  }
  b.drop('n').snap(6, 'The loop ends; n goes out of scope. The nodes stay on the heap — head reaches all of them.');
  b.add({ id: 'nx', name: 'nx', to: null });
  for (const v of [1, 2, 3]) {
    b.set('nx', { to: v === 3 ? null : `n${v + 1}` }).snap(9, `Save head->next FIRST (${v === 3 ? 'nullptr' : `node ${v + 1}`}): after delete we may not read head->next.`, ['nx']);
    b.free(`n${v}`).snap(10, `delete head frees node ${v}. head is dangling for a moment.`, [`n${v}`]);
    b.set('head', { to: v === 3 ? null : `n${v + 1}` }).snap(11, v === 3 ? 'head = nullptr: the list is empty and every node was deleted once.' : `head = nx: on to node ${v + 1}.`, ['head']);
  }
  b.ret().snap(13, 'main returns with nothing leaked. (A destructor ~List() runs exactly this loop.)');
  return {
    id: 'list',
    title: 'A linked list on the heap',
    sub: 'push_front, then clear()',
    idea: 'The list object (here just head) lives on the stack; every node is a separate heap allocation linked by next pointers. Building it is one new per node; destroying it is one delete per node — saving next before each delete.',
    code,
    steps: b.steps,
    check: { q: 'What goes wrong if lines 9 and 10 are swapped (delete head first, then nx = head->next)?', options: ['Nothing', 'head->next is read from deleted memory: undefined behavior', 'The last node leaks', 'It deletes every node twice'], answer: 1, why: 'After delete head, head->next reads freed memory. Save it first.' },
  };
}

function shallow(): MemProgram {
  const code = ['// class List { Node *head; int count; … }  — no copy constructor written', 'int main() {', '    List a;            // a = 4 → 9', '    List b = a;        // compiler-written copy constructor', '    b.pop_front();     // deletes the node with 4', '    cout << a.front(); // reads deleted memory!', '}                      // ~b deletes 9, then ~a deletes 4 and 9 again'];
  const b = new B();
  const node = (id: string, v: number, next: string | null) => ({ id, title: 'Node', cells: [{ name: 'data', val: String(v) }, { name: 'next', to: next }] });
  b.call('main()').add({ id: 'ah', name: 'a.head', to: 'n4' }).add({ id: 'ac', name: 'a.count', val: '2' });
  b.alloc(node('n4', 4, 'n9')).alloc(node('n9', 9, null)).snap(2, 'a holds a head pointer and a count on the stack; its nodes are on the heap.', ['ah', 'n4', 'n9']);
  b.add({ id: 'bh', name: 'b.head', to: 'n4' }).add({ id: 'bc', name: 'b.count', val: '2' }).snap(3, 'The compiler’s copy constructor copies each MEMBER: the pointer value and the count. No nodes are copied — a and b share them. This is a SHALLOW copy.', ['bh', 'bc']);
  b.free('n4').set('bh', { to: 'n9' }).set('bc', { val: '1' }).snap(4, 'b.pop_front() deletes node 4 and moves b.head. But a.head still points at node 4: dangling.', ['n4', 'bh', 'bc']);
  b.snap(5, 'a.front() reads freed memory — undefined behavior. a and b were never independent.', ['ah']);
  b.free('n9').drop('bh').drop('bc').snap(6, 'At the closing }, ~b runs first (reverse order) and deletes node 9…', ['n9']);
  b.snap(6, '…then ~a deletes node 4 and node 9 AGAIN: a double delete. The fix is a deep copy — next program.', ['ah']);
  return {
    id: 'shallow',
    title: 'Shallow copy',
    sub: 'why the rule of three',
    idea: 'If a class holds pointers to heap memory, the compiler-written copy constructor and operator= copy the pointers, not what they point to. Two objects then share (and both delete) the same nodes. Exam 4 Q9, Exam 1 Q21.',
    code,
    steps: b.steps,
    check: { q: 'Which three functions must List write to fix this (the rule of three)?', options: ['Default constructor, destructor, operator==', 'Copy constructor, operator=, destructor', 'Copy constructor, operator+, size()', 'Only a destructor'], answer: 1, why: 'Copy constructor and operator= deep-copy the nodes; the destructor deletes this object’s own nodes.' },
  };
}

function deep(): MemProgram {
  const code = [
    'List::List(const List &other) : head(nullptr), count(0) {',
    '    Node *tail = nullptr;',
    '    for (Node *p = other.head; p != nullptr; p = p->next) {',
    '        Node *n = new Node{p->data, nullptr};',
    '        if (tail == nullptr) head = n;',
    '        else tail->next = n;',
    '        tail = n;',
    '        count++;',
    '    }',
    '}',
    '// in main:  List b = a;',
  ];
  const b = new B();
  const node = (id: string, v: number, next: string | null, fresh = false) => ({ id, title: fresh ? 'new Node' : 'Node', cells: [{ name: 'data', val: String(v) }, { id: `${id}x`, name: 'next', to: next }] });
  b.call('main()').add({ id: 'ah', name: 'a.head', to: 'a4' }).add({ id: 'ac', name: 'a.count', val: '2' }).add({ id: 'bh', name: 'b.head', to: null }).add({ id: 'bc', name: 'b.count', val: '0' });
  b.alloc(node('a4', 4, 'a9')).alloc(node('a9', 9, null));
  b.call('List(other)', [{ name: 'other', alias: 'ah' }]).snap(0, '`List b = a;` calls the copy constructor. other is a (by const reference: no copy of a). b starts empty.', ['bh', 'bc']);
  b.add({ id: 'tail', name: 'tail', to: null }).snap(1, 'A local tail pointer lets each append be O(1).', ['tail']);
  b.add({ id: 'p', name: 'p', to: 'a4' }).snap(2, 'p walks other’s nodes.', ['p']);
  const steps: [string, number, string | null][] = [
    ['b4', 4, null],
    ['b9', 9, 'b4'],
  ];
  for (const [id, v, prev] of steps) {
    b.alloc(node(id, v, null, true), 1).add({ id: 'n', name: 'n', to: id });
    b.snap(3, `A NEW node with the same data (${v}). This is what makes the copy deep.`, [id, 'n']);
    if (!prev) b.set('bh', { to: id }).snap(4, 'First node: b.head = n.', ['bh']);
    else b.set(`${prev}x`, { to: id }).snap(5, 'tail->next = n links it after the last copied node.', [`${prev}x`]);
    b.set('tail', { to: id }).snap(6, 'tail = n.', ['tail']);
    b.set('bc', { val: String(prev ? 2 : 1) }).drop('n').snap(7, `count = ${prev ? 2 : 1}.`, ['bc']);
    b.set('p', { to: prev ? null : 'a9' }).snap(2, prev ? 'p reaches nullptr: done.' : 'p = p->next.', ['p']);
  }
  b.ret().snap(9, 'The constructor returns. a and b have the same values in DIFFERENT nodes: changing or destroying one never touches the other.');
  return {
    id: 'deep',
    title: 'Deep copy',
    sub: 'a copy constructor that copies nodes',
    idea: 'A deep copy allocates a new node for every node of the original, with the same data. All pointers in the copy differ from the original’s. It takes O(N), and each object later deletes only its own nodes.',
    code,
    steps: b.steps,
    check: { q: 'In a deep copy of a list with head, tail and count, which values end up the SAME in both objects?', options: ['head and tail', 'count and the data values', 'every next pointer', 'nothing'], answer: 1, why: 'The count and the data match; every pointer (head, tail, next, prev) points into a different set of nodes.' },
  };
}

function lifetimes(): MemProgram {
  const code = ['Mouse g(1);                    // a global', 'int main() {', '    Mouse a;                   // ?', '    Mouse b(7);                // ?', '    Mouse c = b;               // ?', '    a = b;                     // ?', '    Mouse *p = new Mouse(c);   // ?', '    delete p;', '}'];
  const b = new B();
  b.global({ id: 'g', name: 'g', val: 'Mouse 1' }).print('Mouse(int)  g\n').snap(0, 'Globals are built before main runs, in the static area: value constructor.', ['g']);
  b.call('main()').snap(1, 'main starts.');
  b.add({ id: 'a', name: 'a', val: 'Mouse 0' }).print('Mouse()     a\n').snap(2, 'No arguments: default constructor.', ['a']);
  b.add({ id: 'b', name: 'b', val: 'Mouse 7' }).print('Mouse(int)  b\n').snap(3, 'One int: value constructor.', ['b']);
  b.add({ id: 'c', name: 'c', val: 'Mouse 7' }).print('Mouse(const Mouse&)  c\n').snap(4, 'A NEW object initialized from b: the COPY CONSTRUCTOR, even though it is written with =.', ['c']);
  b.set('a', { val: 'Mouse 7' }).print('operator=   a = b\n').snap(5, 'a already exists, so this is ASSIGNMENT: operator=, no constructor.', ['a']);
  b.alloc({ id: 'h', title: 'Mouse', cells: [{ val: 'Mouse 7' }] }).add({ id: 'p', name: 'p', to: 'h' }).print('Mouse(const Mouse&)  *p\n').snap(6, 'new Mouse(c): copy constructor, on the heap. p is just a pointer on the stack.', ['h', 'p']);
  b.free('h').print('~Mouse()    *p\n').snap(7, 'delete p: the destructor runs for the heap object, then its memory is freed.', ['h']);
  for (const v of ['p', 'c', 'b', 'a']) {
    b.drop(v);
    if (v !== 'p') b.print(`~Mouse()    ${v}\n`).snap(8, `End of main: automatic objects are destroyed in REVERSE order of construction — ${v}.`);
  }
  b.ret().snap(8, 'main’s frame is gone.');
  b.drop('g').print('~Mouse()    g\n').snap(8, 'After main returns, globals are destroyed too. Every object got exactly one destructor call (Exam 4 Q4: all of the above).');
  return {
    id: 'objects',
    title: 'Constructors & destructors',
    sub: 'which one runs, and when',
    idea: 'A new object from nothing → default constructor; from an int → value constructor; from another object (including `=` in a declaration, pass by value, new T(obj)) → copy constructor. An existing object on the left of = → operator=. Destructors run for stack objects at }, for heap objects at delete, for globals after main.',
    code,
    steps: b.steps,
    check: { q: 'How many times does a copy constructor run in this program?', options: ['1', '2', '3', '0'], answer: 1, why: 'Mouse c = b; and new Mouse(c). The line a = b; is operator=, not a constructor.' },
  };
}

export const MEM_PROGRAMS: MemProgram[] = [pointers(), params(), heap(), listOnHeap(), shallow(), deep(), lifetimes()];
