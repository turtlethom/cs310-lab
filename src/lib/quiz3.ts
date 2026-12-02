// Quiz 3 written practice: the answers you type (C++) are translated to JS and run on test cases.
// Only the small C++ subset these questions need is understood: ints, bools, Node pointers,
// ->, nullptr/NULL, new Node{...}, if/while/for, %, comparisons. Keys are never negative, so
// C++ and JS agree on %.

export const EMPTY_SINCE_START = -1;
export const EMPTY_AFTER_REMOVAL = -2;

export type Node = { key: number; next: Node | null };
export type TestResult = { label: string; ok: boolean; expected: string; got: string; note?: string };
export type RunOutcome = { error?: string; tests: TestResult[]; js?: string };

// ---------------------------------------------------------------- C++ → JS

const stripComments = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, '');

/** Split at commas that are not inside (), [] or {}. */
function splitTop(s: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let cur = '';
  for (const ch of s) {
    if ('([{'.includes(ch)) depth++;
    if (')]}'.includes(ch)) depth--;
    if (ch === ',' && depth === 0) {
      out.push(cur);
      cur = '';
    } else cur += ch;
  }
  if (cur.trim()) out.push(cur);
  return out.map((x) => x.trim()).filter(Boolean);
}

function matchClose(s: string, open: number): number {
  const o = s[open];
  const c = o === '(' ? ')' : o === '{' ? '}' : ']';
  let depth = 0;
  for (let i = open; i < s.length; i++) {
    if (s[i] === o) depth++;
    else if (s[i] === c && --depth === 0) return i;
  }
  return -1;
}

const TYPE = String.raw`(?:const\s+)?(?:struct\s+)?(?:unsigned\s+)?(?:long\s+long|int|bool|long|auto|Node|size_t|double|float|char|string)`;
const DECL = new RegExp(String.raw`\b${TYPE}\b\s*(?:\*{1,2}\s*|&\s*)?(?=[A-Za-z_]\w*\s*(?:=|;|,|\)|$))`, 'g');

/** Put a loop-counter call at the top of every loop body so an infinite loop stops with a message. */
function injectGuards(js: string): string {
  const edits: { at: number; text: string }[] = [];
  const re = /\b(while|for)\s*\(|\bdo\s*\{/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(js))) {
    if (m[0].startsWith('do')) {
      edits.push({ at: m.index + m[0].length, text: ' __g();' });
      continue;
    }
    const open = m.index + m[0].length - 1;
    const close = matchClose(js, open);
    if (close < 0) break;
    let j = close + 1;
    while (j < js.length && /\s/.test(js[j])) j++;
    if (js[j] === '{') edits.push({ at: j + 1, text: ' __g();' });
    else if (js[j] !== ';') {
      // single-statement body: wrap it in braces up to the next ; at depth 0
      let depth = 0;
      let k = j;
      for (; k < js.length; k++) {
        if ('([{'.includes(js[k])) depth++;
        if (')]}'.includes(js[k])) depth--;
        if (js[k] === ';' && depth === 0) break;
      }
      edits.push({ at: j, text: '{ __g(); ' }, { at: k + 1, text: ' }' });
    }
  }
  edits.sort((a, b) => b.at - a.at);
  let out = js;
  for (const e of edits) out = out.slice(0, e.at) + e.text + out.slice(e.at);
  return out;
}

/** new Node{a, b} / new Node(a, b) / new Node{} / new Node → a JS object. */
function replaceNewNode(s: string): string {
  const re = /\bnew\s+Node\b\s*/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(s))) {
    const after = m.index + m[0].length;
    let args: string[] = [];
    let end = after;
    if (s[after] === '{' || s[after] === '(') {
      const close = matchClose(s, after);
      if (close < 0) break;
      args = splitTop(s.slice(after + 1, close));
      end = close + 1;
    }
    const obj = `({key: ${args[0] ?? '0'}, next: ${args[1] ?? 'null'}})`;
    s = s.slice(0, m.index) + obj + s.slice(end);
    re.lastIndex = m.index + obj.length;
  }
  return s;
}

/** Translate a C++ fragment (statements or one expression) to JS. */
export function cppToJs(src: string): string {
  let s = stripComments(src);
  s = s.replace(/std::/g, '');
  s = s.replace(/\bnullptr\b|\bNULL\b/g, 'null');
  s = s.replace(/->/g, '.');
  s = s.replace(/\(\s*\*\s*([A-Za-z_]\w*)\s*\)\s*\./g, '$1.');
  s = replaceNewNode(s);
  s = s.replace(/\bdelete\s+[^;]+;/g, '');
  // for (char c : s) → for (let c of s)
  s = s.replace(new RegExp(String.raw`for\s*\(\s*${TYPE}\s*&?\s*([A-Za-z_]\w*)\s*:`, 'g'), 'for (let $1 of ');
  // char literals are numbers in C++: 'a' → 97
  s = s.replace(/'(\\.|[^'\\])'/g, (_, c: string) => String(c.length === 2 ? ({ n: 10, t: 9, '0': 0, '\\': 92, "'": 39 } as Record<string, number>)[c[1]] ?? c.charCodeAt(1) : c.charCodeAt(0)));
  s = s.replace(/\(\s*(?:int|long|unsigned)\s*\)/g, '');
  s = s.replace(DECL, 'let ');
  return s;
}

/** If the answer includes the function header, keep only its body. */
export function functionBody(src: string): string {
  const s = stripComments(src).trim();
  const head = /^(?!(?:for|while|if|switch|do|else|return)\b)[\w\s*&:<>,]+\([^)]*\)\s*\{/.exec(s);
  if (!head) return s;
  const open = head.index + head[0].length - 1;
  const close = matchClose(s, open);
  return close < 0 ? s.slice(open + 1) : s.slice(open + 1, close);
}

const LIMIT = 200_000;
function guard() {
  let n = 0;
  return () => {
    if (++n > LIMIT) throw new Error('INFINITE_LOOP');
  };
}

const ERR = (e: unknown): string => {
  const msg = e instanceof Error ? e.message : String(e);
  if (msg === 'INFINITE_LOOP') return 'Your loop never ends (it ran 200,000 times). Check that the loop moves forward and that its condition becomes false.';
  if (e instanceof RangeError && /stack/i.test(msg)) return 'Too much recursion: the function keeps calling itself.';
  if (/Cannot read properties of null|null \(reading/.test(msg)) return `Your code followed a null pointer (${msg.replace(/^.*reading /, 'reading ')}). In C++ that crashes: check for nullptr before using ->.`;
  return msg;
};

const HELPERS = { pow: Math.pow, abs: Math.abs, EMPTY_SINCE_START, EMPTY_AFTER_REMOVAL };

/** Compile a function body. Returns a JS function taking the named params, or an error message. */
export function compileBody(body: string, params: string[], self?: string): { fn?: (...a: unknown[]) => unknown; js: string; error?: string } {
  const js = injectGuards(cppToJs(body));
  // `self` lets a recursive answer call itself by name; every call shares one loop guard
  let g = guard();
  let call: (...a: unknown[]) => unknown = () => undefined;
  const scope: Record<string, unknown> = { ...HELPERS };
  if (self) scope[self] = (...a: unknown[]) => call(...a);
  try {
    const f = new Function('__g', ...Object.keys(scope), ...params, js) as (...a: unknown[]) => unknown;
    call = (...a: unknown[]) => {
      g();
      return f(g, ...Object.values(scope), ...a);
    };
    return {
      js,
      fn: (...args: unknown[]) => {
        g = guard();
        return call(...args);
      },
    };
  } catch (e) {
    return { js, error: `Couldn't read this as C++: ${(e as Error).message}. Check for a missing ; ) or }.` };
  }
}

// ---------------------------------------------------------------- test helpers

export function makeList(keys: number[]): Node | null {
  let head: Node | null = null;
  for (let i = keys.length - 1; i >= 0; i--) head = { key: keys[i], next: head };
  return head;
}
export function listKeys(n: Node | null): number[] | string {
  const out: number[] = [];
  for (let g = 0; n; g++) {
    if (g > 1000) return 'a cycle (the chain loops back on itself)';
    if (typeof n !== 'object') return String(n);
    out.push(n.key);
    n = n.next;
  }
  return out;
}
const showList = (keys: number[]) => (keys.length ? keys.join(' → ') + ' → nullptr' : 'nullptr (empty)');
const showVal = (v: unknown): string => (typeof v === 'string' ? v : v === undefined ? 'nothing (no return value)' : typeof v === 'boolean' ? String(v) : v === null ? 'nullptr' : JSON.stringify(v));
const showTable = (t: number[]) => '[' + t.map((x) => (x === -1 ? '·' : x === -2 ? '×' : x)).join(', ') + ']';

/** A C++ std::string: s[i] is the character code, s.length() / s.size() work, and range-for works. */
export function cppString(text: string) {
  const codes = [...text].map((c) => c.charCodeAt(0));
  return new Proxy(codes, {
    get(t, k) {
      if (k === 'length' || k === 'size') return () => t.length;
      if (k === Symbol.iterator) return t[Symbol.iterator].bind(t);
      if (typeof k === 'string' && /^-?\d+$/.test(k)) {
        if (+k < 0 || +k >= t.length) throw new Error(`OUT_OF_RANGE:${k}:${t.length}`);
        return t[+k];
      }
      return undefined;
    },
  });
}

/** A table that records the slots read (the probe sequence) and refuses out-of-range access. */
function tracked<T>(arr: T[]) {
  const reads: number[] = [];
  const proxy = new Proxy(arr, {
    get(t, k) {
      if (typeof k === 'string' && /^-?\d+$/.test(k)) {
        const n = +k;
        if (n < 0 || n >= t.length) throw new Error(`OUT_OF_RANGE:${n}:${t.length}`);
        if (reads[reads.length - 1] !== n) reads.push(n);
      }
      return Reflect.get(t, k);
    },
    set(t, k, v) {
      if (typeof k === 'string' && /^-?\d+$/.test(k)) {
        const n = +k;
        if (n < 0 || n >= t.length) throw new Error(`OUT_OF_RANGE:${n}:${t.length}`);
      }
      return Reflect.set(t, k, v);
    },
  });
  return { proxy, reads };
}
const fixRange = (msg: string) => {
  const m = /OUT_OF_RANGE:(-?\d+):(\d+)/.exec(msg);
  return m ? `Your code used table[${m[1]}], but the table only has slots 0..${+m[2] - 1}. Did you forget % m?` : msg;
};

function runCase(label: string, expected: string, thunk: () => { got: string; ok: boolean; note?: string }): TestResult {
  try {
    const r = thunk();
    return { label, expected, ...r };
  } catch (e) {
    return { label, expected, ok: false, got: 'error', note: fixRange(ERR(e)) };
  }
}

// ---------------------------------------------------------------- reference implementations

export const ref = {
  linear: (key: number, m: number, i: number) => ((key % m) + i) % m,
  quadratic: (key: number, m: number, i: number) => ((key % m) + i * i) % m,
  double: (key: number, m: number, i: number) => ((key % m) + i * (1 + (key % (m - 1)))) % m,
  doubleR: (key: number, m: number, i: number, R: number) => ((key % m) + i * (R - (key % R))) % m,
  search(t: number[], m: number, key: number, probe: (k: number, m: number, i: number) => number = (k, mm, i) => ((k % mm) + i) % mm): number {
    for (let i = 0; i < m; i++) {
      const idx = probe(key, m, i);
      if (t[idx] === EMPTY_SINCE_START) return -1;
      if (t[idx] === key) return idx;
    }
    return -1;
  },
  insert(t: number[], m: number, key: number): boolean {
    for (let i = 0; i < m; i++) {
      const idx = ((key % m) + i) % m;
      if (t[idx] === EMPTY_SINCE_START || t[idx] === EMPTY_AFTER_REMOVAL) {
        t[idx] = key;
        return true;
      }
    }
    return false;
  },
  remove(t: number[], m: number, key: number): boolean {
    const idx = ref.search(t, m, key);
    if (idx < 0) return false;
    t[idx] = EMPTY_AFTER_REMOVAL;
    return true;
  },
};

export function largestPrimeBelow(m: number) {
  for (let r = m - 1; r > 1; r--) if (Array.from({ length: r - 2 }, (_, i) => i + 2).every((d) => r % d)) return r;
  return 2;
}

// ---------------------------------------------------------------- open-addressing test tables

const E = EMPTY_SINCE_START;
const X = EMPTY_AFTER_REMOVAL;

type TableCase = { label: string; table: number[]; key: number };

const SEARCH_CASES: TableCase[] = [
  { label: 'key in its home slot', table: [E, E, 9, 16, E, E, E], key: 9 },
  { label: 'key one step past a collision', table: [E, E, 9, 16, E, E, E], key: 16 },
  { label: 'missing key: stop at the first empty-since-start slot', table: [E, E, 9, 16, E, E, E], key: 23 },
  { label: 'key stored past an empty-after-removal slot (must keep going)', table: [E, E, X, 16, E, E, E], key: 16 },
  { label: 'removed key is not found', table: [E, E, X, 16, E, E, E], key: 9 },
  { label: 'home slot empty-since-start: stop right away', table: [E, E, 9, 16, E, E, E], key: 12 },
  { label: 'wrap-around from the last slot to slot 0', table: [13, E, E, E, E, E, 6], key: 13 },
  { label: 'key 0', table: [0, E, E, E, E, E, E], key: 0 },
  { label: 'no empty-since-start slot anywhere and key missing: stop after m probes', table: [7, X, 2, 3, 4, 5, 6], key: 14 },
];

const INSERT_CASES: TableCase[] = [
  { label: 'empty table: goes to its home slot', table: [E, E, E, E, E, E, E], key: 10 },
  { label: 'collision: goes to the next free slot', table: [E, E, 9, 16, E, E, E], key: 23 },
  { label: 'reuse an empty-after-removal slot', table: [E, E, X, 16, E, E, E], key: 23 },
  { label: 'wrap-around to slot 0', table: [E, E, E, E, E, 5, 6], key: 13 },
  { label: 'home slot is empty-after-removal', table: [E, E, E, E, E, X, E], key: 12 },
  { label: 'full table: return false and change nothing', table: [7, 8, 9, 10, 11, 12, 13], key: 14 },
];

const REMOVE_CASES: TableCase[] = [
  { label: 'remove a key in its home slot', table: [E, E, 9, 16, E, E, E], key: 9 },
  { label: 'remove a key past a collision', table: [E, E, 9, 16, E, E, E], key: 16 },
  { label: 'remove a key stored past a removed slot', table: [E, E, X, 16, E, E, E], key: 16 },
  { label: 'missing key: return false, change nothing', table: [E, E, 9, 16, E, E, E], key: 23 },
  { label: 'wrap-around', table: [13, E, E, E, E, E, 6], key: 13 },
];

// for double hashing, m = 7: h1 = k % 7, h2 = 1 + k % 6
const DOUBLE_CASES: TableCase[] = [
  { label: 'key in its home slot', table: [E, E, E, 10, E, E, E], key: 10 },
  // 17: h1 = 3, h2 = 1 + 5 = 6 → 3, 2, 1, …
  { label: 'collision: next probe is (3 + 1·6) % 7 = 2', table: [E, E, 17, 10, E, E, E], key: 17 },
  { label: 'missing key: stop at empty-since-start', table: [E, E, E, 10, E, E, E], key: 17 },
  { label: 'past an empty-after-removal slot', table: [E, E, 17, X, E, E, E], key: 17 },
  // 24: h1 = 3, h2 = 1 + 0 = 1 → 3, 4, 5
  { label: 'step of 1 (h2 = 1 + 24 % 6 = 1)', table: [E, E, E, 10, 31, 24, E], key: 24 },
];

function tableTests(
  cases: TableCase[],
  fn: (t: number[], m: number, key: number) => unknown,
  reference: (t: number[], m: number, key: number) => number | boolean,
  describeRet: (v: number | boolean) => string,
  checkProbes = true,
): TestResult[] {
  return cases.map((c) => {
    const m = c.table.length;
    const want = [...c.table];
    const { proxy: rp, reads: wantReads } = tracked(want);
    const wantRet = reference(rp, m, c.key);
    return runCase(`${c.label}: m = ${m}, key = ${c.key}, table ${showTable(c.table)}`, `${describeRet(wantRet)}; table ${showTable(want)}; probes ${wantReads.join(', ')}`, () => {
      const t = [...c.table];
      const { proxy, reads } = tracked(t);
      const got = fn(proxy, m, c.key);
      const retOk = typeof wantRet === 'boolean' ? !!got === wantRet && typeof got !== 'undefined' : got === wantRet;
      const tableOk = t.every((x, i) => x === want[i]);
      const probesOk = !checkProbes || reads.join() === wantReads.join();
      let note: string | undefined;
      if (retOk && tableOk && !probesOk)
        note =
          reads.length > wantReads.length
            ? 'Right answer, but you probed too many slots: the search should stop at the first empty-since-start slot.'
            : 'Right answer, but your probes went to different slots than the method requires.';
      return { ok: retOk && tableOk && probesOk, got: `${showVal(got)}; table ${showTable(t)}; probes ${reads.join(', ')}`, note };
    });
  });
}

// ---------------------------------------------------------------- the questions

export type CodeQ = {
  kind: 'code';
  id: string;
  params: string[];
  header: string;
  starter: string;
  check: (fn: (...a: unknown[]) => unknown) => TestResult[];
  extra?: Record<string, unknown>;
};

export type BlankSpec = {
  /** what the blank holds: an expression, a true/false condition, or a statement */
  type: 'expr' | 'cond' | 'stmt';
  answer: string;
  /** alternatives the checker cannot tell apart from the answer are accepted anyway; these hints catch common slips */
  hints?: { when: (norm: string) => boolean; msg: string }[];
  /** loop-condition blanks need i to go past m */
  loopCond?: boolean;
};

export type BlankQ = {
  kind: 'blanks';
  id: string;
  /** code lines with {0}, {1}… where blanks go */
  template: string;
  blanks: BlankSpec[];
  /** assemble the blanks into a function body taking `params` */
  params: string[];
  assemble?: (b: string[]) => string;
  check?: (fn: (...a: unknown[]) => unknown) => TestResult[];
  /** helper functions a blank may call, e.g. h1(key), h2(key) */
  scope?: (m: number) => Record<string, unknown>;
  /** the variables a blank's expression can use, for the counterexample message */
  vars: Var[];
  /** blanks that depend on each other (e.g. a flag set in one, tested in another) are graded only through the whole function's tests */
  wholeOnly?: boolean;
  primeOnly?: boolean;
};

export type WrittenQ = CodeQ | BlankQ;

const norm = (s: string) => s.replace(/\s+/g, '').replace(/;+$/, '');

export const QUESTIONS: Record<string, WrittenQ> = {
  q1: {
    kind: 'code',
    id: 'q1',
    params: ['head'],
    header: 'int countNodes(Node* head)',
    starter: '',
    check: (fn) =>
      [[], [5], [3, 8], [4, 4, 4], [1, 2, 3, 4, 5, 6], Array.from({ length: 25 }, (_, i) => i * 3)].map((keys) =>
        runCase(`list ${showList(keys)}`, String(keys.length), () => {
          const got = fn(makeList(keys));
          return { ok: got === keys.length, got: showVal(got) };
        }),
      ),
  },
  q2: {
    kind: 'code',
    id: 'q2',
    params: ['table', 'm', 'key'],
    header: 'bool isBucketEmpty(Node* table[], int m, int key)',
    starter: '',
    check: (fn) => {
      const mk = () => [makeList([14, 7]), makeList([8]), null, null, makeList([25, 4]), null, makeList([6])];
      const cases: [number, string][] = [
        [3, 'bucket 3 % 7 = 3 is nullptr'],
        [10, 'bucket 10 % 7 = 3 is nullptr'],
        [8, 'bucket 8 % 7 = 1 holds 8'],
        [15, 'bucket 15 % 7 = 1 holds 8 (15 is not there, but the bucket is NOT empty)'],
        [0, 'bucket 0 holds 14 → 7'],
        [5, 'bucket 5 is nullptr'],
        [699, 'bucket 699 % 7 = 6 holds 6'],
      ];
      return cases.map(([key, why]) => {
        const want = mk()[key % 7] === null;
        return runCase(`m = 7, key = ${key} (${why})`, String(want), () => {
          const { proxy } = tracked(mk());
          const got = fn(proxy, 7, key);
          return { ok: typeof got === 'boolean' ? got === want : !!got === want && got !== undefined, got: showVal(got) };
        });
      });
    },
  },
  q3: {
    kind: 'blanks',
    id: 'q3',
    template: 'int index = {0};',
    vars: ['key', 'm', 'i'],
    params: ['key', 'm', 'i'],
    blanks: [
      {
        type: 'expr',
        answer: '(key % m + i) % m',
        hints: [
          { when: (s) => !/%m\)?$/.test(s), msg: 'The last step must be % m so the index wraps around to slot 0 instead of running off the end of the table.' },
          { when: (s) => /i\*i/.test(s), msg: 'i * i is quadratic probing. Linear probing adds i itself: 0, 1, 2, 3, …' },
        ],
      },
    ],
  },
  q4: {
    kind: 'blanks',
    id: 'q4',
    template: 'int index = {0};',
    vars: ['key', 'm', 'i'],
    params: ['key', 'm', 'i'],
    primeOnly: true,
    scope: (m) => ({ h1: (k: number) => k % m, h2: (k: number) => 1 + (k % (m - 1)) }),
    blanks: [
      {
        type: 'expr',
        answer: '(key % m + i * (1 + key % (m - 1))) % m',
        hints: [
          { when: (s) => /%m-1/.test(s.replace(/\(m-1\)/g, '')), msg: 'Watch the parentheses: key % m - 1 means (key % m) - 1. You need key % (m - 1).' },
          { when: (s) => !/%m\)?$/.test(s), msg: 'Finish with % m so the index stays inside the table.' },
          { when: (s) => !/1\+/.test(s) && !/h2/.test(s), msg: 'h2(key) = 1 + key % (m - 1). The 1 + matters: without it the step could be 0 and you would probe the same slot forever.' },
        ],
      },
    ],
  },
  q5: {
    kind: 'blanks',
    id: 'q5',
    vars: ['key', 'm', 'i', 'h', 'index', 'table'],
    params: ['table', 'm', 'key'],
    template: `const int EMPTY_SINCE_START = -1;
const int EMPTY_AFTER_REMOVAL = -2;

int search(int table[], int m, int key)
{
    // (1) Calculate the initial hash index
    int h = {0};

    for (int i = 0; i < m; i++)
    {
        // (2) Calculate the current probe index
        int index = {1};

        // (3) Check whether the search should terminate
        if ({2})
            return -1;

        // (4) Check whether the key is found
        if ({3})
        {
            // (5) Return the location of the key
            return {4};
        }
    }

    return -1;
}`,
    blanks: [
      { type: 'expr', answer: 'key % m', hints: [{ when: (s) => s === 'key', msg: 'The hash index is key % m: the key itself could be far larger than the table.' }] },
      {
        type: 'expr',
        answer: '(h + i) % m',
        hints: [
          { when: (s) => s === 'h+i', msg: 'Without % m, h + i runs past the last slot. Wrap it: (h + i) % m.' },
          { when: (s) => /h\+1/.test(s), msg: 'Use i, the probe number, not 1: probe i is i steps past the home slot.' },
        ],
      },
      {
        type: 'cond',
        answer: 'table[index] == EMPTY_SINCE_START',
        hints: [
          { when: (s) => /EMPTY_AFTER_REMOVAL/.test(s), msg: 'Only an empty-since-start slot ends a search. An empty-after-removal slot once held a key, so the key you want could be further along: keep probing.' },
          { when: (s) => /[^=!<>]=[^=]/.test(s), msg: 'A single = assigns. Use == to compare.' },
        ],
      },
      { type: 'cond', answer: 'table[index] == key', hints: [{ when: (s) => /[^=!<>]=[^=]/.test(s), msg: 'A single = assigns (and would overwrite the slot). Use == to compare.' }] },
      { type: 'expr', answer: 'index', hints: [{ when: (s) => /table\[/.test(s), msg: 'Return where the key is (its index), not what is stored there: table[index] is just the key again.' }, { when: (s) => s === 'h', msg: 'h is only the home slot. The key may be several probes past it: return index.' }] },
    ],
  },
  q6: {
    kind: 'blanks',
    id: 'q6',
    vars: ['key', 'm', 'i', 'h', 'index', 'table'],
    params: ['table', 'm', 'key'],
    template: `const int EMPTY_SINCE_START = -1;
const int EMPTY_AFTER_REMOVAL = -2;

bool insert(int table[], int m, int key)
{
    // (1) Calculate the initial hash index
    int h = {0};

    // (2) Limit the number of probes
    for (int i = 0; {1}; i++)
    {
        // (3) Calculate the current probe index
        int index = {2};

        // (4) Check whether the slot can be used
        if ({3})
        {
            // (5) Insert the key into the slot
            {4};
            return true;
        }
    }

    return false;
}`,
    blanks: [
      { type: 'expr', answer: 'key % m' },
      { type: 'cond', answer: 'i < m', loopCond: true, hints: [{ when: (s) => s === 'i<=m', msg: 'i <= m makes m + 1 probes, so probe m revisits the home slot. There are only m slots: i < m.' }] },
      { type: 'expr', answer: '(h + i) % m', hints: [{ when: (s) => s === 'h+i', msg: 'Wrap with % m: (h + i) % m.' }] },
      {
        type: 'cond',
        answer: 'table[index] == EMPTY_SINCE_START || table[index] == EMPTY_AFTER_REMOVAL',
        hints: [
          { when: (s) => !/EMPTY_AFTER_REMOVAL|-2/.test(s), msg: 'Insert may reuse an empty-after-removal slot too. Both kinds of empty are free for a new key.' },
          { when: (s) => /&&/.test(s), msg: 'A slot cannot be both kinds of empty at once: use || (either one).' },
        ],
      },
      { type: 'stmt', answer: 'table[index] = key', hints: [{ when: (s) => /==/.test(s), msg: '== compares and throws the result away. Use = to store the key.' }, { when: (s) => /table\[h\]/.test(s), msg: 'Store it at index (the free slot you found), not h (the home slot, which may be taken).' }] },
    ],
  },

  // ------------------------------------------------------------ beyond the sheet
  x1: {
    kind: 'blanks',
    id: 'x1',
    template: 'int index = {0};',
    vars: ['key', 'm', 'i'],
    params: ['key', 'm', 'i'],
    blanks: [{ type: 'expr', answer: '(key % m + i * i) % m', hints: [{ when: (s) => !/i\*i|pow\(i,2\)/.test(s), msg: 'Quadratic probing adds i², the probe number squared: 0, 1, 4, 9, …' }] }],
  },
  x2: {
    kind: 'blanks',
    id: 'x2',
    template: 'int index = {0};',
    vars: ['key', 'm', 'i', 'R'],
    params: ['key', 'm', 'i', 'R'],
    blanks: [
      {
        type: 'expr',
        answer: '(key % m + i * (R - key % R)) % m',
        hints: [{ when: (s) => /R-key%m/.test(s), msg: 'h2 uses R twice: R - (key % R). key % m belongs to h1.' }],
      },
    ],
  },
  x3: {
    kind: 'code',
    id: 'x3',
    params: ['table', 'm', 'key'],
    header: 'void insertFront(Node* table[], int m, int key)',
    starter: '',
    check: (fn) => {
      const base = () => [makeList([14, 7]), null, null, makeList([10]), null, null, null];
      const cases: { key: number; want: number[] }[] = [
        { key: 1, want: [1] },
        { key: 17, want: [17, 10] },
        { key: 21, want: [21, 14, 7] },
      ];
      return cases.map((c) =>
        runCase(`m = 7, insert ${c.key} into bucket ${c.key % 7} = ${showList(listKeys(base()[c.key % 7]) as number[])}`, `bucket ${c.key % 7}: ${showList(c.want)}; other buckets unchanged`, () => {
          const t = base();
          const { proxy } = tracked(t);
          fn(proxy, 7, c.key);
          const got = listKeys(t[c.key % 7]);
          const others = t.every((b, i) => i === c.key % 7 || JSON.stringify(listKeys(b)) === JSON.stringify(listKeys(base()[i])));
          const ok = Array.isArray(got) && got.join() === c.want.join() && others;
          return { ok, got: typeof got === 'string' ? got : `bucket ${c.key % 7}: ${showList(got)}${others ? '' : '; another bucket changed'}` };
        }),
      );
    },
  },
  x4: {
    kind: 'code',
    id: 'x4',
    params: ['table', 'm', 'key'],
    header: 'bool contains(Node* table[], int m, int key)',
    starter: '',
    check: (fn) => {
      const mk = () => [makeList([14, 7]), null, makeList([23, 9, 2]), null, null, null, makeList([6])];
      const cases: [number, boolean][] = [
        [7, true],
        [14, true],
        [2, true],
        [9, true],
        [16, false],
        [4, false],
        [13, false],
        [6, true],
      ];
      return cases.map(([key, want]) =>
        runCase(`m = 7, key = ${key}, bucket ${key % 7} = ${showList(listKeys(mk()[key % 7]) as number[])}`, String(want), () => {
          const got = fn(tracked(mk()).proxy, 7, key);
          return { ok: (typeof got === 'boolean' ? got : !!got) === want && got !== undefined, got: showVal(got) };
        }),
      );
    },
  },
  x5: {
    kind: 'code',
    id: 'x5',
    params: ['table', 'm', 'key'],
    header: 'bool remove(int table[], int m, int key)',
    starter: '',
    check: (fn) => tableTests(REMOVE_CASES, fn, (t, m, k) => ref.remove(t, m, k), (v) => `returns ${v}`),
  },
  x6: {
    kind: 'code',
    id: 'x6',
    params: ['table', 'm', 'key'],
    header: 'int searchDouble(int table[], int m, int key)',
    starter: '',
    check: (fn) => tableTests(DOUBLE_CASES, fn, (t, m, k) => ref.search(t, m, k, ref.double), (v) => `returns ${v}`),
  },
};

QUESTIONS.q5 = {
  ...(QUESTIONS.q5 as BlankQ),
  check: (fn) => tableTests(SEARCH_CASES, fn, (t, m, k) => ref.search(t, m, k), (v) => `returns ${v}`),
};
QUESTIONS.q6 = {
  ...(QUESTIONS.q6 as BlankQ),
  check: (fn) => tableTests(INSERT_CASES, fn, (t, m, k) => ref.insert(t, m, k), (v) => `returns ${v}`),
};

// ---------------------------------------------------------------- Quiz B (a second quiz on the same material)

export const refB = {
  hashString(text: string, m: number) {
    let h = 0;
    for (const c of text) h = (h * 31 + c.charCodeAt(0)) % m;
    return h;
  },
  insertUnique(t: number[], m: number, key: number): boolean {
    const h = key % m;
    let firstFree = -1;
    for (let i = 0; i < m; i++) {
      const index = (h + i) % m;
      if (t[index] === key) return false;
      if (t[index] === E) {
        if (firstFree === -1) firstFree = index;
        break;
      }
      if (t[index] === X && firstFree === -1) firstFree = index;
    }
    if (firstFree === -1) return false;
    t[firstFree] = key;
    return true;
  },
  rehash(oldT: number[], newT: number[]) {
    for (const k of oldT) if (k >= 0) ref.insert(newT, newT.length, k);
  },
};

const INSERT_UNIQUE_CASES: TableCase[] = [
  { label: 'empty table: home slot', table: [E, E, E, E, E, E, E], key: 10 },
  { label: 'key already there: return false, change nothing', table: [E, E, 9, 16, E, E, E], key: 16 },
  { label: 'key already there PAST a removed slot: still a duplicate', table: [E, E, X, 16, E, E, E], key: 16 },
  { label: 'key absent: reuse the FIRST removed slot seen', table: [E, E, X, 16, X, E, E], key: 23 },
  { label: 'key absent, no removed slot: first empty-since-start', table: [E, E, 9, 16, E, E, E], key: 23 },
  { label: 'no empty-since-start slot, key absent: use the removed slot', table: [7, X, 2, 3, 4, 5, 6], key: 14 },
  { label: 'full table: return false', table: [7, 8, 9, 10, 11, 12, 13], key: 14 },
  { label: 'wrap-around', table: [E, E, E, E, E, 5, 6], key: 13 },
];

const chainTable = () => [makeList([14, 7]), null, makeList([23, 9, 2]), null, null, null, makeList([6])];

Object.assign(QUESTIONS, {
  b1: {
    kind: 'code',
    id: 'b1',
    params: ['table', 'm', 'key'],
    header: 'int chainLength(Node* table[], int m, int key)',
    starter: '',
    check: (fn) =>
      ([3, 14, 9, 16, 2, 6, 699] as number[]).map((key) => {
        const want = (listKeys(chainTable()[key % 7]) as number[]).length;
        return runCase(`m = 7, key = ${key}, bucket ${key % 7} = ${showList(listKeys(chainTable()[key % 7]) as number[])}`, String(want), () => {
          const got = fn(tracked(chainTable()).proxy, 7, key);
          return { ok: got === want, got: showVal(got) };
        });
      }),
  },
  b2: {
    kind: 'code',
    id: 'b2',
    params: ['s', 'm'],
    header: 'int hashString(string s, int m)',
    starter: '',
    check: (fn) =>
      ([
        ['', 13],
        ['a', 13],
        ['cat', 101],
        ['act', 101],
        ['hash', 7],
        ['separate chaining with linked lists', 1009],
      ] as [string, number][]).map(([text, m]) => {
        const want = refB.hashString(text, m);
        return runCase(`s = "${text}", m = ${m}`, String(want), () => {
          const got = fn(cppString(text), m);
          let note: string | undefined;
          if (got !== want && text.length > 10) note = 'Long strings overflow int unless you take % m inside the loop, after every character.';
          return { ok: got === want, got: showVal(got), note };
        });
      }),
  },
  b3: {
    kind: 'blanks',
    id: 'b3',
    template: 'int index = {0};',
    vars: ['key', 'm', 'i', 'c1', 'c2'],
    params: ['key', 'm', 'i', 'c1', 'c2'],
    blanks: [
      {
        type: 'expr',
        answer: '(key % m + c1 * i + c2 * i * i) % m',
        hints: [
          { when: (s) => !/i\*i|pow\(i,2\)/.test(s), msg: 'The quadratic term is c2 · i², so you need i * i somewhere.' },
          { when: (s) => !/%m\)?$/.test(s), msg: 'Finish with % m.' },
        ],
      },
    ],
  },
  b4: {
    kind: 'blanks',
    id: 'b4',
    template: 'int next = {0};',
    vars: ['key', 'm', 'prev'],
    params: ['key', 'm', 'prev'],
    primeOnly: true,
    blanks: [
      {
        type: 'expr',
        answer: '(prev + 1 + key % (m - 1)) % m',
        hints: [
          { when: (s) => /i/.test(s.replace(/prev/g, '')), msg: 'There is no i here: you already have the previous index, so just add one more step of h2.' },
          { when: (s) => /key%m\+/.test(s), msg: 'Don’t start over from h1 = key % m: start from prev and add h2.' },
        ],
      },
    ],
  },
  b5: {
    kind: 'blanks',
    id: 'b5',
    primeOnly: true,
    vars: ['key', 'm', 'i', 'h1', 'h2', 'index', 'table'],
    params: ['table', 'm', 'key'],
    template: `int search(int table[], int m, int key)
{
    // h1(key) = key % m,  h2(key) = 1 + key % (m - 1)
    int h1 = {0};
    int h2 = {1};

    for (int i = 0; i < m; i++)
    {
        int index = {2};

        if ({3})
            return -1;

        if ({4})
            return index;
    }
    return -1;
}`,
    blanks: [
      { type: 'expr', answer: 'key % m' },
      { type: 'expr', answer: '1 + key % (m - 1)', hints: [{ when: (s) => /%m-1/.test(s.replace(/\(m-1\)/g, '')), msg: 'key % m - 1 is (key % m) - 1. Write key % (m - 1).' }] },
      {
        type: 'expr',
        answer: '(h1 + i * h2) % m',
        hints: [
          { when: (s) => /h1\+h2\*?i?\)?%m$/.test(s) && !/i/.test(s), msg: 'The step is multiplied by the probe number: h1 + i * h2.' },
          { when: (s) => /\(h1\+i\)\*h2/.test(s), msg: 'Only the step is multiplied: h1 + i * h2, not (h1 + i) * h2.' },
        ],
      },
      { type: 'cond', answer: 'table[index] == EMPTY_SINCE_START', hints: [{ when: (s) => /EMPTY_AFTER_REMOVAL|<0/.test(s), msg: 'Only empty-since-start ends a search, whatever the probing method.' }] },
      { type: 'cond', answer: 'table[index] == key' },
    ],
  },
  b6: {
    kind: 'blanks',
    id: 'b6',
    wholeOnly: true,
    vars: [],
    params: ['table', 'm', 'key'],
    template: `bool insertUnique(int table[], int m, int key)
{
    int h = key % m;
    int firstFree = -1;              // first reusable slot seen, -1 = none yet

    for (int i = 0; i < m; i++)
    {
        int index = (h + i) % m;

        if (table[index] == key)
            return {0};

        if (table[index] == EMPTY_SINCE_START)
        {
            if ({1})
                firstFree = index;
            break;
        }

        if ({2} && firstFree == -1)
            firstFree = {3};
    }

    if ({4})
        return false;
    table[firstFree] = key;
    return true;
}`,
    blanks: [
      { type: 'expr', answer: 'false', hints: [{ when: (s) => s === 'true', msg: 'The key is already in the table, so nothing gets inserted: return false.' }] },
      { type: 'cond', answer: 'firstFree == -1', hints: [{ when: (s) => /firstFree!=-1/.test(s), msg: 'Use this empty-since-start slot only if no removed slot was seen earlier.' }] },
      { type: 'cond', answer: 'table[index] == EMPTY_AFTER_REMOVAL', hints: [{ when: (s) => /EMPTY_SINCE_START/.test(s), msg: 'Empty-since-start is handled above (it ends the loop). This line remembers a removed slot.' }] },
      { type: 'expr', answer: 'index', hints: [{ when: (s) => s === 'h' || s === 'i', msg: 'Remember the slot itself: index.' }] },
      { type: 'cond', answer: 'firstFree == -1', hints: [{ when: (s) => /firstFree!=-1/.test(s), msg: 'Return false when NO free slot was found, i.e. firstFree is still -1.' }] },
    ],
  },
  b7: {
    kind: 'code',
    id: 'b7',
    params: ['table', 'm', 'key'],
    header: 'bool removeKey(Node* table[], int m, int key)',
    starter: '',
    check: (fn) => {
      const cases: { key: number; want: boolean; label: string }[] = [
        { key: 23, want: true, label: 'remove the head of a chain' },
        { key: 9, want: true, label: 'remove from the middle' },
        { key: 2, want: true, label: 'remove the last node' },
        { key: 6, want: true, label: 'remove the only node (bucket becomes nullptr)' },
        { key: 16, want: false, label: 'key missing from a non-empty bucket' },
        { key: 4, want: false, label: 'key missing, bucket empty' },
      ];
      return cases.map((c) => {
        const after = chainTable().map((b) => (listKeys(b) as number[]).filter((k) => k !== c.key));
        return runCase(`${c.label}: m = 7, key = ${c.key}, bucket ${c.key % 7} = ${showList(listKeys(chainTable()[c.key % 7]) as number[])}`, `returns ${c.want}; bucket ${c.key % 7}: ${showList(after[c.key % 7])}`, () => {
          const t = chainTable();
          const got = fn(tracked(t).proxy, 7, c.key);
          const chains = t.map((b) => listKeys(b));
          const bucket = chains[c.key % 7];
          const ok = (typeof got === 'boolean' ? got : !!got) === c.want && got !== undefined && chains.every((ch, i) => JSON.stringify(ch) === JSON.stringify(after[i]));
          return { ok, got: `${showVal(got)}; bucket ${c.key % 7}: ${typeof bucket === 'string' ? bucket : showList(bucket)}` };
        });
      });
    },
  },
  b8: {
    kind: 'code',
    id: 'b8',
    params: ['oldT', 'oldM', 'newT', 'newM'],
    header: 'void rehash(int oldT[], int oldM, int newT[], int newM)',
    starter: '',
    check: (fn) => {
      const cases: { label: string; old: number[]; newM: number }[] = [
        { label: 'no collisions in the new table', old: [E, 8, 9, E, X, 5, E], newM: 11 },
        { label: 'skip removed slots; collisions in the new table', old: [14, X, 23, 3, E, 12, 6], newM: 11 },
        { label: 'wrap-around in the new table', old: [21, E, E, 10, E, 33, X], newM: 11 },
      ];
      return cases.map((c) => {
        const want = Array<number>(c.newM).fill(E);
        refB.rehash(c.old, want);
        return runCase(`${c.label}: old m = 7 ${showTable(c.old)} → new m = ${c.newM}`, showTable(want), () => {
          const nt = Array<number>(c.newM).fill(E);
          fn(tracked([...c.old]).proxy, 7, tracked(nt).proxy, c.newM);
          return { ok: nt.every((x, i) => x === want[i]), got: showTable(nt) };
        });
      });
    },
  },
} satisfies Record<string, WrittenQ>);

QUESTIONS.b5 = { ...(QUESTIONS.b5 as BlankQ), check: (fn) => tableTests(DOUBLE_CASES, fn, (t, m, k) => ref.search(t, m, k, ref.double), (v) => `returns ${v}`) };
QUESTIONS.b6 = { ...(QUESTIONS.b6 as BlankQ), check: (fn) => tableTests(INSERT_UNIQUE_CASES, fn, (t, m, k) => refB.insertUnique(t, m, k), (v) => `returns ${v}`, false) };

// ---------------------------------------------------------------- grading

/** Turn a blank's text into the JS piece it stands for. */
function blankJs(text: string, type: BlankSpec['type']): string {
  let s = text.trim().replace(/;+\s*$/, '');
  if (type === 'expr') s = s.replace(/^(?:int\s+)?(?:index|h)\s*=(?!=)/, '');
  if (type === 'cond') s = s.replace(/^if\s*\(([\s\S]*)\)$/, '$1');
  return cppToJs(s);
}

function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Ctx = { key: number; m: number; i: number; h: number; index: number; table: number[]; R: number; h1: number; h2: number; c1: number; c2: number; prev: number };

function contexts(q: BlankQ, spec: BlankSpec, n = 300): Ctx[] {
  const r = rng(310);
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
  const out: Ctx[] = [];
  for (let c = 0; c < n; c++) {
    const m = q.primeOnly ? pick([5, 7, 11, 13, 17]) : pick([5, 7, 8, 10, 11, 13, 16]);
    const key = Math.floor(r() * 200);
    const i = spec.loopCond ? Math.floor(r() * (m + 3)) : Math.floor(r() * m);
    const h = key % m;
    const index = (h + i) % m;
    const table = Array.from({ length: m }, () => pick([E, X, key, (key + 1 + Math.floor(r() * 50)) % 200]));
    out.push({ key, m, i, h, index, table, R: largestPrimeBelow(m), h1: h, h2: 1 + (key % (m - 1)), c1: 1 + Math.floor(r() * 3), c2: 1 + Math.floor(r() * 3), prev: Math.floor(r() * m) });
  }
  return out;
}

const NAMES = ['key', 'm', 'i', 'h', 'index', 'table', 'R', 'h1', 'h2', 'c1', 'c2', 'prev'] as const;
type Var = (typeof NAMES)[number];

function evalBlank(js: string, type: BlankSpec['type'], ctx: Ctx, q: BlankQ): unknown {
  const scope = { ...HELPERS, ...q.scope?.(ctx.m) };
  const table = [...ctx.table];
  const { proxy } = tracked(table);
  const body = type === 'stmt' ? `${js};` : `return (${js});`;
  const names = NAMES.filter((n) => !(n in scope));
  const f = new Function(...Object.keys(scope), ...names, body);
  const v = f(...Object.values(scope), ...names.map((n) => (n === 'table' ? proxy : ctx[n])));
  if (type === 'stmt') return showTable(table);
  if (type === 'cond') return !!v;
  return v;
}

export type BlankVerdict = { ok: boolean; msg?: string; empty?: boolean; unchecked?: boolean };

export function gradeBlank(q: BlankQ, k: number, text: string): BlankVerdict {
  const spec = q.blanks[k];
  if (!text.trim()) return { ok: false, empty: true, msg: 'Blank is empty.' };
  const n = norm(text);
  let js: string;
  try {
    js = blankJs(text, spec.type);
    // compile once to surface syntax errors
    const sc = { ...HELPERS, ...q.scope?.(7) };
    new Function(...Object.keys(sc), ...NAMES.filter((v) => !(v in sc)), spec.type === 'stmt' ? `${js};` : `return (${js});`);
  } catch (e) {
    return { ok: false, msg: `Couldn't read this: ${(e as Error).message}.` };
  }
  if (q.wholeOnly) {
    const hint = spec.hints?.find((h) => h.when(n))?.msg;
    return hint ? { ok: false, msg: hint } : { ok: true, unchecked: true };
  }
  const refJs = blankJs(spec.answer, spec.type);
  for (const ctx of contexts(q, spec)) {
    let mine: unknown;
    const want = evalBlank(refJs, spec.type, ctx, q);
    try {
      mine = evalBlank(js, spec.type, ctx, q);
    } catch (e) {
      mine = `error: ${fixRange(ERR(e))}`;
    }
    if (mine !== want) {
      const hint = spec.hints?.find((h) => h.when(n))?.msg;
      const used = (v: string) => new RegExp(`\\b${v}\\b`).test(spec.answer + ' ' + text);
      const vars = q.vars.filter((v) => (v !== 'table' || spec.type !== 'expr') && (used(v) || v === 'key' || v === 'm'));
      const shown = vars.map((v) => `${v} = ${v === 'table' ? showTable(ctx.table) : ctx[v as keyof Ctx]}`).join(', ');
      const what = spec.type === 'stmt' ? 'the table becomes' : 'yours gives';
      const ce = `Counterexample: ${shown} → ${what} ${showVal(mine)}, it should be ${showVal(want)}.`;
      return { ok: false, msg: hint ? `${hint} ${ce}` : ce };
    }
  }
  return { ok: true };
}

export function assembleBlanks(q: BlankQ, answers: string[]): string {
  const filled = q.template.replace(/\{(\d+)\}/g, (_, d) => answers[+d] ?? '');
  return functionBody(filled.replace(/^const int [^\n]*\n/gm, ''));
}

/** Run a whole answer (a code question's text, or a blanks question with every blank filled). */
export function runQuestion(q: WrittenQ, input: string | string[]): RunOutcome {
  const body = q.kind === 'code' ? functionBody(input as string) : assembleBlanks(q, input as string[]);
  if (q.kind === 'code' && !body.trim()) return { error: 'Write the function body first.', tests: [] };
  const check = q.check;
  if (!check) return { tests: [] };
  const self = q.kind === 'code' ? /(\w+)\s*\(/.exec(q.header)?.[1] : undefined;
  const { fn, js, error } = compileBody(body, q.params, self);
  if (error || !fn) return { error, tests: [], js };
  return { tests: check(fn), js };
}

/** Q3, Q4, X1, X2 are single-expression answers: check them on many inputs. */
export function isSingleExpr(q: WrittenQ) {
  return q.kind === 'blanks' && !q.check;
}

// ---------------------------------------------------------------- numeric probe drill

export type ProbeMethod = 'linear' | 'quadratic' | 'double' | 'doubleR';
export type ProbeTask = { method: ProbeMethod; key: number; m: number; R: number };
const PRIMES = [7, 11, 13, 17, 19, 23];

export function newProbeTask(method?: ProbeMethod): ProbeTask {
  const methods: ProbeMethod[] = ['linear', 'quadratic', 'double', 'doubleR'];
  const mt = method ?? methods[Math.floor(Math.random() * methods.length)];
  const m = PRIMES[Math.floor(Math.random() * PRIMES.length)];
  const key = 20 + Math.floor(Math.random() * 180);
  return { method: mt, key, m, R: largestPrimeBelow(m) };
}

export function probeAt(t: ProbeTask, i: number) {
  if (t.method === 'linear') return ref.linear(t.key, t.m, i);
  if (t.method === 'quadratic') return ref.quadratic(t.key, t.m, i);
  if (t.method === 'double') return ref.double(t.key, t.m, i);
  return ref.doubleR(t.key, t.m, i, t.R);
}

export function probeSteps(t: ProbeTask): string[] {
  const h1 = t.key % t.m;
  const lines = [`h1 = ${t.key} % ${t.m} = ${h1}`];
  let step = 0;
  if (t.method === 'double') {
    step = 1 + (t.key % (t.m - 1));
    lines.push(`h2 = 1 + ${t.key} % ${t.m - 1} = 1 + ${t.key % (t.m - 1)} = ${step}`);
  }
  if (t.method === 'doubleR') {
    step = t.R - (t.key % t.R);
    lines.push(`R = ${t.R} (largest prime < ${t.m}); h2 = ${t.R} − ${t.key} % ${t.R} = ${t.R} − ${t.key % t.R} = ${step}`);
  }
  for (let i = 0; i < 4; i++) {
    const add = t.method === 'linear' ? `${i}` : t.method === 'quadratic' ? `${i}² = ${i * i}` : `${i}·${step} = ${i * step}`;
    const raw = t.method === 'linear' ? h1 + i : t.method === 'quadratic' ? h1 + i * i : h1 + i * step;
    lines.push(`i = ${i}: (${h1} + ${add}) % ${t.m} = ${raw} % ${t.m} = ${probeAt(t, i)}`);
  }
  return lines;
}
