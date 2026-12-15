// C++ question generators for the final (Exam 1 material): parameter passing, pointers and
// references, pointer arithmetic, constructors, and memory errors. Every answer is computed,
// and the solutions draw the stack and heap.
import type { Figure, MemBlock, MemCell, Question } from '../types';
import { choices, distinct, pick, randInt, shuffle, uid } from '../util';

const mem = (frames: { fn: string; cells: MemCell[] }[], heap: MemBlock[][] = [], caption?: string, changed?: string[]): Figure => ({ kind: 'mem', frames, heap, caption, changed });

// ---------- 1. signatures from output (Exam 4 Q1) ----------
const COLORS = ['purple', 'yellow', 'green', 'orange', 'blue', 'red'];
type Mode = 'v' | 'r';
const sigText = (name: string, m: [Mode, Mode]) => `void ${name}(${m.map((k, i) => `int ${k === 'r' ? '&' : ''}${'xy'[i]}`).join(', ')});`;

export function signaturesQuestion(): Question {
  for (;;) {
    const names = shuffle(COLORS).slice(0, 3);
    let i = randInt(1, 5);
    let j = randInt(1, 5);
    const i0 = i;
    const j0 = j;
    const modes: [Mode, Mode][] = names.map(() => [pick<Mode>(['v', 'r']), pick<Mode>(['v', 'r'])]);
    if (modes.every((m) => m[0] === 'v' && m[1] === 'v')) continue;
    // each function assigns values that differ from what i and j hold at the call, so the output pins the signature down
    const sets: [number, number][] = [];
    let ok = true;
    for (const m of modes) {
      const x = randInt(1, 9);
      const y = randInt(1, 9);
      if (x === i || y === j) {
        ok = false;
        break;
      }
      sets.push([x, y]);
      if (m[0] === 'r') i = x;
      if (m[1] === 'r') j = y;
    }
    if (!ok) continue;
    const runWith = (ms: [Mode, Mode][]) => {
      let a = i0;
      let b = j0;
      return ms.map((m, k) => {
        if (m[0] === 'r') a = sets[k][0];
        if (m[1] === 'r') b = sets[k][1];
        return `${names[k].toUpperCase()}: ${a} ${b}`;
      });
    };
    const output = runWith(modes);
    const right = modes.map((m, k) => sigText(names[k], m)).join('\n');
    const all: [Mode, Mode][] = [['v', 'v'], ['v', 'r'], ['r', 'v'], ['r', 'r']];
    const wrongs = new Set<string>();
    for (let t = 0; t < 40 && wrongs.size < 2; t++) {
      const ms = names.map(() => pick(all));
      if (runWith(ms).join() !== output.join()) wrongs.add(ms.map((m, k) => sigText(names[k], m)).join('\n'));
    }
    // a "const" version: looks protective, but assigning through a const reference doesn't compile
    wrongs.add(modes.map((m, k) => `void ${names[k]}(${m.map((md, q) => (md === 'r' ? `int &${'xy'[q]}` : `const int &${'xy'[q]}`)).join(', ')});`).join('\n'));
    const { options, answer } = choices([right], [...wrongs], 4);
    const code = [
      ...names.map((n, k) => `void ${n}(/* ??? */) { x = ${sets[k][0]}; y = ${sets[k][1]}; }`),
      '',
      'int main() {',
      `    int i = ${i0}, j = ${j0};`,
      ...names.flatMap((n) => [`    ${n}(i, j);`, `    cout << "${n.toUpperCase()}: " << i << " " << j << endl;`]),
      '}',
    ].join('\n');
    const show = modes.findIndex((m) => m[0] !== m[1]);
    const k = show < 0 ? 0 : show;
    let a = i0;
    let b = j0;
    for (let q = 0; q < k; q++) {
      if (modes[q][0] === 'r') a = sets[q][0];
      if (modes[q][1] === 'r') b = sets[q][1];
    }
    const cell = (nm: 'x' | 'y', md: Mode, src: string, v: number): MemCell => (md === 'r' ? { name: nm, alias: src } : { id: nm, name: nm, val: String(v) });
    return {
      id: uid('cpp'),
      topic: 'cpp',
      points: 3,
      prompt: 'The program below has unspecified parameter lists (the `/* ??? */` parts). It prints:',
      code: `${output.join('\n')}\n\n${code}`,
      after: 'Which choice *must* be the function signatures?',
      multi: false,
      options,
      answer,
      hint: 'Read the output one line at a time. If i changed after a call, that function took x by reference; if it stayed, by value.',
      solution: {
        why: 'A value parameter is a copy in the function’s own stack frame, so assigning to it can’t change the caller. A reference parameter is another name for the caller’s variable, so assigning to it changes i or j. Assigning to a `const int&` doesn’t compile.',
        steps: names.map((n, q) => {
          const before = runWith(modes.slice(0, q) as [Mode, Mode][]).slice(-1)[0] ?? `start: ${i0} ${j0}`;
          return `${n}: before “${before.replace(/^[A-Z]+: /, '')}”, after “${output[q].replace(/^[A-Z]+: /, '')}” → x ${modes[q][0] === 'r' ? 'changed → int &x' : 'unchanged → int x'}, y ${modes[q][1] === 'r' ? 'changed → int &y' : 'unchanged → int y'}.`;
        }),
        answer: right.replace(/\n/g, ' '),
        next: 'Output changed → reference. Output unchanged (and the function assigns a different value) → value.',
        figures: [
          mem(
            [
              { fn: 'main()', cells: [{ id: 'i', name: 'i', val: String(a) }, { id: 'j', name: 'j', val: String(b) }] },
              { fn: `${names[k]}(…)`, cells: [cell('x', modes[k][0], 'i', a), cell('y', modes[k][1], 'j', b)] },
            ],
            [],
            `inside ${names[k]}, before its assignments: a reference (dashed) is i or j itself; a value parameter is a separate copy`,
          ),
        ],
      },
    };
  }
}

// ---------- 2. value vs reference vs pointer output ----------
export function passOutputQuestion(): Question {
  const kinds = shuffle(['v', 'r', 'p'] as const);
  const names = ['a', 'b', 'c'];
  const init = distinct(3, 1, 9);
  const add = distinct(3, 2, 20);
  const vars = ['x', 'y', 'z'];
  const param = (k: string, n: string) => (k === 'v' ? `int ${n}` : k === 'r' ? `int &${n}` : `int *${n}`);
  const body = (k: string, n: string, d: number) => (k === 'p' ? `*${n} = *${n} + ${d};` : `${n} = ${n} + ${d};`);
  const arg = (k: string, v: string) => (k === 'p' ? `&${v}` : v);
  const code = [
    `void f(${kinds.map((k, q) => param(k, names[q])).join(', ')}) {`,
    ...kinds.map((k, q) => `    ${body(k, names[q], add[q])}`),
    '}',
    '',
    'int main() {',
    `    int ${vars.map((v, q) => `${v} = ${init[q]}`).join(', ')};`,
    `    f(${kinds.map((k, q) => arg(k, vars[q])).join(', ')});`,
    '    cout << x << " " << y << " " << z;',
    '}',
  ].join('\n');
  const out = (changed: boolean[]) => init.map((v, q) => (changed[q] ? v + add[q] : v)).join(' ');
  const truth = kinds.map((k) => k !== 'v');
  const right = out(truth);
  const wrong = [
    out([true, true, true]),
    out([false, false, false]),
    ...[0, 1, 2].map((q) => out(truth.map((t, r) => (r === q ? !t : t)))),
  ];
  const { options, answer } = choices([right], wrong, 4);
  const cells: MemCell[] = kinds.map((k, q) =>
    k === 'v' ? { name: names[q], val: `${init[q]}→${init[q] + add[q]}` } : k === 'r' ? { name: names[q], alias: vars[q] } : { name: names[q], to: vars[q] },
  );
  return {
    id: uid('cpp'),
    topic: 'cpp',
    points: 3,
    prompt: 'What does this program print?',
    code,
    multi: false,
    options,
    answer,
    hint: 'Which parameters are copies in f’s own frame, and which ones reach back into main’s variables?',
    solution: {
      why: 'A value parameter is a copy: changing it dies with f’s frame. A reference is the caller’s variable under a new name. A pointer holds the caller’s variable’s address, so `*p = …` writes into the caller’s variable.',
      steps: kinds.map((k, q) => `${param(k, names[q])}: ${k === 'v' ? `a copy — ${vars[q]} stays ${init[q]}` : k === 'r' ? `a reference — ${vars[q]} becomes ${init[q] + add[q]}` : `a pointer to ${vars[q]} — ${vars[q]} becomes ${init[q] + add[q]}`}.`),
      answer: right,
      next: 'int x → copy. int &x → alias. int *x → address (call with &var, change with *x).',
      figures: [mem([{ fn: 'main()', cells: vars.map((v, q) => ({ id: v, name: v, val: String(truth[q] ? init[q] + add[q] : init[q]) })) }, { fn: 'f(…)', cells }], [], 'just before f returns: the copy changed only itself; the reference (dashed) and pointer (arrow) reach main’s variables')],
    },
  };
}

// ---------- 3. pointer / reference trace ----------
type Env = { a: number; b: number; p: 'a' | 'b'; q: 'a' | 'b'; r?: 'a' | 'b' };
type PStmt = { text: string; run: (e: Env, slip?: string) => void; slip?: string };

function pointerProgram() {
  const A = randInt(1, 9);
  const B = randInt(10, 19);
  const useRef = Math.random() < 0.5;
  const rTo = pick(['a', 'b'] as const);
  const K = () => randInt(2, 9);
  const pool: (() => PStmt)[] = [
    () => {
      const k = K();
      return { text: `*p = ${k};`, run: (e) => (e[e.p] = k) };
    },
    () => {
      const k = K();
      return { text: `*q = *p + ${k};`, run: (e) => (e[e.q] = e[e.p] + k) };
    },
    () => ({ text: 'p = q;', run: (e, s) => (s === 'copy' ? (e[e.p] = e[e.q]) : (e.p = e.q)), slip: 'copy' }),
    () => ({ text: 'q = &a;', run: (e) => (e.q = 'a') }),
    () => ({ text: 'p = &b;', run: (e) => (e.p = 'b') }),
    () => ({ text: '*p = *p * 2;', run: (e) => (e[e.p] = e[e.p] * 2) }),
    () => {
      const k = K();
      return { text: `a = ${k};`, run: (e) => (e.a = k) };
    },
  ];
  if (useRef)
    pool.push(() => {
      const k = K();
      return { text: `r = ${k};`, run: (e, s) => (s === 'refcopy' ? undefined : (e[e.r!] = k)), slip: 'refcopy' };
    });
  const stmts = Array.from({ length: randInt(4, 5) }, () => pick(pool)());
  const head = [`int a = ${A}, b = ${B};`, 'int *p = &a;', 'int *q = &b;', ...(useRef ? [`int &r = ${rTo};`] : [])];
  const exec = (slips: Set<string>) => {
    const e: Env = { a: A, b: B, p: 'a', q: 'b', r: useRef ? rTo : undefined };
    for (const s of stmts) s.run(e, s.slip && slips.has(s.slip) ? s.slip : undefined);
    return e;
  };
  return { A, B, useRef, rTo, stmts, head, exec };
}

export function pointerTraceQuestion(): Question {
  for (;;) {
    const P = pointerProgram();
    const e = P.exec(new Set());
    const fmt = (x: Env) => `${x.a} ${x.b} ${x[x.p]}`;
    const right = fmt(e);
    const wrong = new Set<string>();
    for (const s of [['copy'], ['refcopy'], ['copy', 'refcopy']]) wrong.add(fmt(P.exec(new Set(s))));
    // reading *p as the variable p first pointed to
    wrong.add(`${e.a} ${e.b} ${e.a}`);
    wrong.add(`${e.a} ${e.b} ${e.b}`);
    wrong.add(`${P.A} ${P.B} ${e[e.p]}`);
    wrong.delete(right);
    if (wrong.size < 3) continue;
    const { options, answer } = choices([right], [...wrong], 4);
    const steps: string[] = [];
    const t: Env = { a: P.A, b: P.B, p: 'a', q: 'b', r: P.useRef ? P.rTo : undefined };
    steps.push(`Start: a = ${P.A}, b = ${P.B}, p → a, q → b${P.useRef ? `, r is another name for ${P.rTo}` : ''}.`);
    for (const s of P.stmts) {
      s.run(t);
      steps.push(`${s.text}  → a = ${t.a}, b = ${t.b}, p → ${t.p}, q → ${t.q}.`);
    }
    steps.push(`Print a, b, *p (the int p points to, ${e.p}): ${right}.`);
    return {
      id: uid('cpp'),
      topic: 'cpp',
      points: 4,
      prompt: 'What does this code print?',
      code: [...P.head, ...P.stmts.map((s) => s.text), 'cout << a << " " << b << " " << *p;'].join('\n'),
      multi: false,
      options,
      answer,
      hint: '`p = q` makes p point where q points (no int changes). `*p = …` changes the int p points to. A reference is just another name.',
      solution: {
        why: 'Keep two things apart: the pointer itself (which variable it points to) and the value it points to. `p = q` copies an address; `*p = *q` would copy a value. A reference can never be re-seated: assigning to r assigns to the variable it names.',
        steps,
        answer: right,
        next: 'Draw a box for each int and an arrow for each pointer; redraw an arrow only when a line has no * on the left.',
        figures: [
          mem(
            [
              {
                fn: 'main()',
                cells: [
                  { id: 'a', name: 'a', val: String(e.a) },
                  { id: 'b', name: 'b', val: String(e.b) },
                  { name: 'p', to: e.p },
                  { name: 'q', to: e.q },
                  ...(P.useRef ? [{ name: 'r', alias: P.rTo }] : []),
                ],
              },
            ],
            [],
            'at the end: pointers are arrows, the reference is a dashed alias',
          ),
        ],
      },
    };
  }
}

// ---------- 4. pointer arithmetic (Exam 1 Q18) ----------
const TYPES = [
  { t: 'int', s: 4 },
  { t: 'double', s: 8 },
  { t: 'char', s: 1 },
  { t: 'Movie', s: 16 },
  { t: 'Point', s: 12 },
];

export function pointerArithQuestion(): Question {
  const ty = pick(TYPES.filter((t) => t.s > 1));
  const base = pick([1000, 2000, 4000, 5200]);
  const k = randInt(1, 3);
  const form = pick([
    { code: k === 1 ? 'ptr++;' : `ptr += ${k};`, ask: `where does ptr point after \`${k === 1 ? 'ptr++' : `ptr += ${k}`}\`` },
    { code: `${ty.t} *q = ptr + ${k};`, ask: 'where does q point' },
  ]);
  const right = String(base + k * ty.s);
  const wrong = [String(base + k), String(base + 4 * k), String(base + k * ty.s * 2), `${base} (the pointer doesn't move; the value it points to grows by ${k})`];
  const { options, answer } = choices([right], wrong.filter((w) => w !== right), 4);
  return {
    id: uid('cpp'),
    topic: 'cpp',
    points: 3,
    prompt: `An array of \`${ty.t}\` starts at address ${base}, and \`${ty.t} *ptr\` points to its first element. A \`${ty.t}\` takes ${ty.s} bytes. After the code below, ${form.ask}?`,
    code: form.code,
    multi: false,
    options,
    answer,
    hint: 'Pointer arithmetic counts in whole objects, not bytes.',
    solution: {
      why: `Adding k to a ${ty.t}* moves it k objects forward: k × sizeof(${ty.t}) bytes. The values in memory don’t move or change.`,
      steps: [`${base} + ${k} × ${ty.s} = ${right}.`, 'The size of the pointer itself (4 or 8 bytes) is irrelevant.'],
      answer: right,
      next: 'ptr + k → address + k·sizeof(*ptr). That is exactly why ptr[k] is *(ptr + k).',
      figures: [
        {
          kind: 'array',
          cells: Array.from({ length: Math.max(4, k + 2) }, (_, q) => String(base + q * ty.s)),
          marks: { 0: 'ptr (before)', [k]: 'after' },
          caption: `element addresses: each ${ty.t} is ${ty.s} bytes`,
        },
      ],
    },
  };
}

// ---------- 5. which constructor runs (Exam 4 Q5) ----------
const CLASSES = ['Mouse', 'Lamp', 'Robot', 'Ticket', 'Planet'];
const CTOR_OPTS = ['Default constructor', 'Value constructor', 'Copy constructor', 'Copy assignment operator (operator=), no constructor', 'None: no object is created'];

export function ctorQuestion(): Question {
  const C = pick(CLASSES);
  const o = C.toLowerCase() + 'One';
  const v = randInt(2, 9);
  const cases: [string, number, string][] = [
    [`${C} mp;`, 0, 'No arguments → default constructor. (Not `C mp();` — that declares a function!)'],
    [`${C} mp(${v});`, 1, 'One int argument → the value constructor.'],
    [`${C} mp(${o});`, 2, 'Built from an existing object of the same class → copy constructor.'],
    [`${C} mp = ${o};`, 2, 'The `=` in a declaration is initialization, not assignment: mp is new, so the copy constructor builds it.'],
    [`${C} mp;\nmp = ${o};   // which runs on this line?`, 3, 'mp already exists, so this line assigns into it: operator=, no constructor.'],
    [`${C} *mp = new ${C};`, 0, 'new C with no arguments → default constructor, on the heap.'],
    [`${C} *mp = new ${C}(${o});`, 2, 'new C(existing) → copy constructor, on the heap.'],
    [`${C} *mp;`, 4, 'Only a pointer is declared; no object is made (mp is uninitialized).'],
    [`${C} &mp = ${o};`, 4, 'A reference is another name for an existing object; nothing is constructed.'],
    [`void feed(${C} m);\nfeed(${o});   // which runs to create m?`, 2, 'Pass by value copies the argument into the parameter with the copy constructor.'],
    [`void feed(const ${C} &m);\nfeed(${o});   // which runs to create m?`, 4, 'Pass by const reference: m is an alias, no copy, no constructor.'],
  ];
  const [code, ans, why] = pick(cases);
  return {
    id: uid('cpp'),
    topic: 'cpp',
    points: 3,
    prompt: `Class \`${C}\` has a default constructor, a copy constructor, a value constructor taking one int, and operator=. An object \`${o}\` already exists. Which runs to create (or set) \`mp\`?`,
    code,
    multi: false,
    options: CTOR_OPTS,
    answer: [ans],
    hint: 'Is a new object being made here? If so, from nothing, from an int, or from another object?',
    solution: {
      why,
      steps: ['New object, no arguments → default.', 'New object from an int → value constructor.', 'New object from another object (incl. `=` in a declaration and pass by value) → copy constructor.', 'Existing object on the left of = → operator=.', 'Pointer or reference declaration → no object.'],
      answer: CTOR_OPTS[ans],
      next: 'The question to ask: “does this line create an object, and from what?”',
    },
  };
}

// ---------- 6. memory errors ----------
const ERR = ['Memory leak', 'Use of a dangling pointer (after delete)', 'Double delete', 'Wrong delete form (delete vs delete[])', 'No memory errors'];

export function memErrorQuestion(): Question {
  const A = randInt(2, 9);
  const B = randInt(10, 30);
  const N = randInt(3, 8);
  const P = pick(['p', 'ptr', 'data']);
  const Q = pick(['q', 'alias', 'other']);
  type Case = { code: string; ans: number; why: string; fig: Figure };
  const cases: Case[] = [
    {
      code: `int *${P} = new int(${A});\n${P} = new int(${B});\ndelete ${P};`,
      ans: 0,
      why: `The second new overwrites the only pointer to the first int, so ${A} can never be deleted.`,
      fig: mem([{ fn: 'main()', cells: [{ name: P, to: 'h2' }] }], [[{ id: 'h1', title: 'int', cells: [{ val: String(A) }] }, { id: 'h2', title: 'int', cells: [{ val: String(B) }], freed: true }]], 'after the code: the first int is unreachable'),
    },
    {
      code: `void fill() {\n    int *arr = new int[${N}];\n    arr[0] = ${A};\n}   // fill() returns`,
      ans: 0,
      why: 'arr is a local pointer on the stack; it disappears when fill returns, but the heap array it pointed to is never deleted.',
      fig: mem([{ fn: 'main()', cells: [] }], [[{ id: 'h1', title: `int[${N}]`, cells: [{ val: String(A), name: '[0]' }, { val: '?', name: '[1]' }, { val: '…' }] }]], 'after fill returns: the array has no pointer left'),
    },
    {
      code: `int *${P} = new int(${A});\nint *${Q} = ${P};\ndelete ${P};\ncout << *${Q};`,
      ans: 1,
      why: `${Q} points at the same int as ${P}. After delete ${P}, both are dangling, and *${Q} reads freed memory.`,
      fig: mem([{ fn: 'main()', cells: [{ name: P, to: 'h1' }, { name: Q, to: 'h1' }] }], [[{ id: 'h1', title: 'int', cells: [{ val: String(A) }], freed: true }]], 'after delete: both pointers dangle'),
    },
    {
      code: `int *${P} = new int(${A});\nint *${Q} = ${P};\ndelete ${P};\ndelete ${Q};`,
      ans: 2,
      why: `Copying a pointer doesn't copy the int: there is one allocation and two deletes. Each new needs exactly one delete.`,
      fig: mem([{ fn: 'main()', cells: [{ name: P, to: 'h1' }, { name: Q, to: 'h1' }] }], [[{ id: 'h1', title: 'int', cells: [{ val: String(A) }], freed: true }]], 'one int, two pointers to it: deleting through both frees it twice'),
    },
    {
      code: `int *${P} = new int[${N}];\nfor (int i = 0; i < ${N}; i++) ${P}[i] = i;\ndelete ${P};`,
      ans: 3,
      why: 'Memory from new[] must be freed with delete[]. Plain delete on an array is undefined behavior.',
      fig: mem([{ fn: 'main()', cells: [{ name: P, to: 'h1' }] }], [[{ id: 'h1', title: `int[${N}]`, cells: [{ val: '0', name: '[0]' }, { val: '1', name: '[1]' }, { val: '…' }] }]]),
    },
    {
      code: `int *${P} = new int[${N}];\nfor (int i = 0; i < ${N}; i++) ${P}[i] = i * i;\ndelete[] ${P};\n${P} = nullptr;`,
      ans: 4,
      why: 'One new[], one matching delete[], and the pointer is reset so it can’t dangle.',
      fig: mem([{ fn: 'main()', cells: [{ name: P, to: null }] }], [[{ id: 'h1', title: `int[${N}]`, cells: [{ val: '0', name: '[0]' }, { val: '1', name: '[1]' }, { val: '…' }], freed: true }]], 'after the code: freed, and the pointer is nullptr'),
    },
    {
      code: `int *${P} = new int(${A});\nint *${Q} = ${P};\ndelete ${Q};\n${P} = nullptr;\n${Q} = nullptr;`,
      ans: 4,
      why: `One int, deleted exactly once (through either pointer is fine), and both pointers are cleared.`,
      fig: mem([{ fn: 'main()', cells: [{ name: P, to: null }, { name: Q, to: null }] }], [[{ id: 'h1', title: 'int', cells: [{ val: String(A) }], freed: true }]]),
    },
    {
      code: `class Box {\n    int *val;\npublic:\n    Box(int v) { val = new int(v); }\n    ~Box() { delete val; }\n    // no copy constructor written\n};\n\nint main() {\n    Box b1(${A});\n    Box b2 = b1;\n}   // main returns`,
      ans: 2,
      why: 'The compiler’s copy constructor copies the pointer (a shallow copy), so b1.val and b2.val point to the same int. Both destructors delete it. The fix is the rule of three: copy constructor, operator=, and destructor that deep-copy.',
      fig: mem([{ fn: 'main()', cells: [{ name: 'b1.val', to: 'h1' }, { name: 'b2.val', to: 'h1' }] }], [[{ id: 'h1', title: 'int', cells: [{ val: String(A) }] }]], 'shallow copy: two objects share one heap int'),
    },
  ];
  const c = pick(cases);
  return {
    id: uid('cpp'),
    topic: 'cpp',
    points: 3,
    prompt: 'Which memory error, if any, does this code have? Select the one best answer.',
    code: c.code,
    multi: false,
    options: ERR,
    answer: [c.ans],
    hint: 'Count the news and the deletes for each allocation, and follow every pointer to see whether it still points at live memory.',
    solution: {
      why: c.why,
      steps: ['Leak: allocated, never deleted, and no pointer left to it.', 'Dangling: a pointer to memory that was deleted — using it is undefined behavior.', 'Double delete: the same allocation deleted twice.', 'new pairs with delete, new[] with delete[].'],
      answer: ERR[c.ans],
      next: 'Every new is deleted exactly once, with the matching form.',
      figures: [c.fig],
    },
  };
}

// ---------- 7. object / pointer / reference declarations (Exam 4 Q3, Exam 1 Q12) ----------
const OBJS: [string, string, string, string][] = [
  ['Snack', 'chips', 'lays', 'eat'],
  ['Movie', 'film', 'jaws', 'play'],
  ['Song', 'track', 'hit', 'loop'],
  ['Car', 'ride', 'civic', 'drive'],
];

export function declQuestion(): Question {
  const [C, v, ex, fn] = pick(OBJS);
  if (Math.random() < 0.5) {
    const kind = pick(['pointer to', 'reference to', 'copy of'] as const);
    const opts = [`${C} ${v}(${ex});`, `${C} *${v} = &${ex};`, `${C} ${v} = *${ex};`, `${C} &${v} = ${ex};`, `${C} *${v} = ${ex};`];
    const right = kind === 'pointer to' ? opts[1] : kind === 'reference to' ? opts[3] : opts[0];
    const { options, answer } = choices([right], opts.filter((o) => o !== right), 4);
    return {
      id: uid('cpp'),
      topic: 'cpp',
      points: 3,
      prompt: `\`${ex}\` is an existing \`${C}\` object. Which line declares and initializes \`${v}\` as a ${kind} \`${ex}\`?`,
      multi: false,
      options,
      answer,
      hint: 'A pointer stores an address (&). A reference is declared with & on the type and bound to the object itself.',
      solution: {
        why: `${C} *${v} = &${ex}; stores the address of ${ex}. ${C} &${v} = ${ex}; makes ${v} another name for ${ex}. ${C} ${v}(${ex}); copy-constructs a separate object.`,
        steps: [`${C} ${v} = *${ex}; doesn’t compile: ${ex} is not a pointer, so it can’t be dereferenced.`, `${C} *${v} = ${ex}; doesn’t compile: a pointer needs an address, not an object.`],
        answer: right,
        next: 'In a declaration, * and & belong to the type. In an expression, &x is “address of x” and *p is “what p points to”.',
        figures: [mem([{ fn: 'main()', cells: [{ id: ex, name: ex, val: `${C}` }, kind === 'pointer to' ? { name: v, to: ex } : kind === 'reference to' ? { name: v, alias: ex } : { name: v, val: `${C} (copy)` }] }], [], `${v} as a ${kind} ${ex}`)],
      },
    };
  }
  const opts = [`ptr->${fn}(s);`, `(*ptr).${fn}(s);`, `ptr.${fn}(s);`, `*ptr.${fn}(s);`, `ptr->${fn}(&s);`, `&ptr.${fn}(&s);`];
  const { options, answer } = choices(opts.slice(0, 2), opts.slice(2), 5);
  return {
    id: uid('cpp'),
    topic: 'cpp',
    points: 3,
    prompt: `\`ptr\` points to a \`${C}\` object, which has a member function \`${fn}\` taking one \`double\`. Given \`double s = 60.0;\`, how can you call it? Select all correct answers, one or more.`,
    multi: true,
    options,
    answer,
    hint: 'ptr is a pointer, not an object: you have to dereference it before using the dot.',
    solution: {
      why: '`ptr->f(x)` is shorthand for `(*ptr).f(x)`. The parameter is a double, so pass s, not &s.',
      steps: ['ptr.f — a pointer has no members.', '*ptr.f — . binds tighter than *, so this is *(ptr.f(s)).', 'f(&s) passes a double*, not a double.'],
      answer: 'ptr->f(s) and (*ptr).f(s)',
      next: 'Object → dot. Pointer → arrow (or (*p).).',
    },
  };
}
