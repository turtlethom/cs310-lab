import type { Question } from '../types';
import { BIG_O, makeTopic, type Static } from './common';
import { choices, orderedChoices, pick, randInt, shuffle, uid } from '../util';

// ---- value tracing ----
type Fn = { name: string; code: (n: string) => string; f: (n: number) => number; trace: (n: number) => string[]; arg: () => number };

const FNS: Fn[] = [
  {
    name: 'mystery',
    code: () => 'int mystery(int n) {\n    if (n <= 1) return 0;\n    return 1 + mystery(n / 2);   // integer division\n}',
    f: function f(n: number): number {
      return n <= 1 ? 0 : 1 + f(Math.floor(n / 2));
    },
    trace: (n) => {
      const out: string[] = [];
      let x = n;
      while (x > 1) {
        out.push(`mystery(${x}) = 1 + mystery(${Math.floor(x / 2)})`);
        x = Math.floor(x / 2);
      }
      out.push(`mystery(${x}) = 0 (base case)`);
      return out;
    },
    arg: () => randInt(9, 100),
  },
  {
    name: 'digits',
    code: () => 'int digits(int n) {\n    if (n < 10) return n;\n    return n % 10 + digits(n / 10);\n}',
    f: function f(n: number): number {
      return n < 10 ? n : (n % 10) + f(Math.floor(n / 10));
    },
    trace: (n) => {
      const out: string[] = [];
      let x = n;
      while (x >= 10) {
        out.push(`digits(${x}) = ${x % 10} + digits(${Math.floor(x / 10)})`);
        x = Math.floor(x / 10);
      }
      out.push(`digits(${x}) = ${x} (base case)`);
      return out;
    },
    arg: () => randInt(100, 9999),
  },
  {
    name: 'power',
    code: () => 'int power(int b, int e) {   // called as power(2, n)\n    if (e == 0) return 1;\n    return b * power(b, e - 1);\n}',
    f: (n) => 2 ** n,
    trace: (n) => [...Array.from({ length: n }, (_, i) => `power(2, ${n - i}) = 2 * power(2, ${n - i - 1})`), 'power(2, 0) = 1 (base case)'],
    arg: () => randInt(3, 7),
  },
  {
    name: 'g',
    code: () => 'int g(int n) {\n    if (n <= 1) return n;\n    return g(n - 1) + g(n - 2);\n}',
    f: function f(n: number): number {
      return n <= 1 ? n : f(n - 1) + f(n - 2);
    },
    trace: (n) => {
      const fib = [0, 1];
      for (let i = 2; i <= n; i++) fib.push(fib[i - 1] + fib[i - 2]);
      return [...fib.map((v, i) => `g(${i}) = ${i <= 1 ? `${i} (base case)` : `g(${i - 1}) + g(${i - 2}) = ${fib[i - 1]} + ${fib[i - 2]} = ${v}`}`)];
    },
    arg: () => randInt(5, 8),
  },
];

function valueQuestion(): Question {
  const fn = pick(FNS);
  const n = fn.arg();
  const v = fn.f(n);
  const call = fn.name === 'power' ? `power(2, ${n})` : `${fn.name}(${n})`;
  const { options, answer } = choices([String(v)], [String(v + 1), String(v - 1), String(fn.f(n - 1)), String(fn.f(n + 1)), String(v * 2)].filter((x) => Number(x) >= 0), 4);
  return {
    id: uid('recursion'),
    topic: 'recursion',
    points: 3,
    prompt: `What does ${call} return?`,
    code: fn.code(String(n)),
    multi: false,
    options,
    answer,
    hint: 'Write each call on its own line going down until you reach the base case, then substitute the return values back up.',
    solution: {
      why: 'Each call waits (its frame stays on the runtime stack) until the call it made returns. Values flow back up the chain from the base case.',
      steps: fn.trace(n),
      answer: String(v),
      next: fn.name === 'mystery' ? 'Halving the argument each call → about log₂ n calls → O(log n) time and stack.' : fn.name === 'g' ? 'This is naive Fibonacci: two calls per level → O(2ⁿ) time (lots of repeated work), but only O(n) stack depth.' : 'One call per level, n levels → O(n) time and O(n) stack frames.',
    },
  };
}

function fibCallsQuestion(): Question {
  const n = randInt(4, 7);
  const calls = (k: number): number => (k <= 1 ? 1 : 1 + calls(k - 1) + calls(k - 2));
  const c = calls(n);
  const { options, answer } = choices([String(c)], [String(calls(n - 1)), String(calls(n + 1)), String(2 ** n), String(n + 1), String(c - 1)], 4);
  return {
    id: uid('recursion'),
    topic: 'recursion',
    points: 3,
    prompt: `How many times in total is g called (including the original call) when evaluating g(${n})?`,
    code: 'int g(int n) {\n    if (n <= 1) return n;\n    return g(n - 1) + g(n - 2);\n}',
    multi: false,
    options,
    answer,
    hint: 'Let C(n) = number of calls for g(n). C(0) = C(1) = 1, and C(n) = 1 + C(n−1) + C(n−2).',
    solution: {
      why: 'Two recursive calls per non-base call make a binary recursion tree. The same subproblems (g(2), g(3), …) are recomputed over and over, so the count grows exponentially.',
      steps: Array.from({ length: n + 1 }, (_, k) => `C(${k}) = ${k <= 1 ? '1' : `1 + C(${k - 1}) + C(${k - 2}) = 1 + ${calls(k - 1)} + ${calls(k - 2)} = ${calls(k)}`}`),
      answer: String(c),
      next: 'Exponential blow-up comes from *overlapping* subproblems, not from making two calls (merge sort makes two calls on *disjoint* halves and is O(n log n)). Memoize or loop to fix.',
    },
  };
}

function depthQuestion(): Question {
  const n = pick([16, 32, 64, 100, 1000]);
  const kind = pick(['minus', 'half'] as const);
  const code = kind === 'minus' ? 'void f(int n) {\n    if (n == 0) return;\n    cout << n << " ";\n    f(n - 1);\n}' : 'void f(int n) {\n    if (n <= 1) return;\n    cout << n << " ";\n    f(n / 2);\n}';
  const depth = kind === 'minus' ? n + 1 : Math.floor(Math.log2(n)) + 1;
  const { options, answer } = choices([String(depth)], [String(n), String(Math.floor(Math.log2(n))), String(n / 2), String(2 * n), String(depth + 1)], 4);
  return {
    id: uid('recursion'),
    topic: 'recursion',
    points: 3,
    prompt: `f(${n}) is called. What is the maximum number of f frames on the runtime stack at the same time (including the base-case call)?`,
    code,
    multi: false,
    options,
    answer,
    hint: 'Frames pile up until the base case is reached. List the arguments of each nested call.',
    solution: {
      why: 'Every active call has a frame (parameters, locals, return address) on the runtime stack. The maximum depth = length of the longest chain of nested calls.',
      steps: kind === 'minus' ? [`Calls: f(${n}), f(${n - 1}), …, f(1), f(0) → ${n + 1} frames.`] : [`Calls: f(${n}), f(${Math.floor(n / 2)}), …, down to f(1) → ${depth} frames.`],
      answer: String(depth),
      next: 'Space of recursion = O(depth). n − 1 each call → O(n) (deep recursion can overflow the stack); n / 2 each call → O(log n). This function is tail recursive, so an optimizing compiler could make it O(1).',
    },
  };
}

function orderQuestion(): Question {
  const n = randInt(3, 5);
  const before = Math.random() < 0.5;
  const code = before
    ? 'void show(int n) {\n    if (n == 0) return;\n    cout << n << " ";\n    show(n - 1);\n}'
    : 'void show(int n) {\n    if (n == 0) return;\n    show(n - 1);\n    cout << n << " ";\n}';
  const down = Array.from({ length: n }, (_, i) => n - i).join(' ');
  const up = Array.from({ length: n }, (_, i) => i + 1).join(' ');
  const right = before ? down : up;
  const { options, answer } = choices([right], [before ? up : down, `${down} ${up}`, `${right} 0`], 4);
  return {
    id: uid('recursion'),
    topic: 'recursion',
    points: 2,
    prompt: `What does show(${n}) print?`,
    code,
    multi: false,
    options,
    answer,
    hint: before ? 'The print happens *before* the recursive call, on the way down.' : 'The print happens *after* the recursive call returns, on the way back up the stack.',
    solution: {
      why: 'Code before the recursive call runs as frames are pushed (outermost first). Code after the call runs as frames are popped (innermost first) — the stack reverses the order.',
      steps: before ? [`show(${n}) prints ${n}, then calls show(${n - 1}) … prints happen ${down}.`] : [`show(${n}) calls show(${n - 1}) first … show(1) calls show(0) which returns, then show(1) prints 1, show(2) prints 2 … → ${up}.`],
      answer: right,
      next: 'Before the call = preorder-like (down). After the call = postorder-like (up). Merge sort merges *after* its calls; quicksort partitions *before*.',
    },
  };
}

function recurrenceQuestion(): Question {
  const cases: [string, string, string][] = [
    ['int f(int n) {\n    if (n <= 0) return 0;\n    return 1 + f(n - 1);\n}', 'O(N)', 'One call per level, O(1) work each, N levels → T(N) = T(N−1) + O(1) = O(N).'],
    ['int f(int n) {\n    if (n <= 1) return 0;\n    return 1 + f(n / 2);\n}', 'O(log N)', 'Halving: T(N) = T(N/2) + O(1) → log₂ N levels.'],
    ['int f(int n) {\n    if (n <= 1) return 1;\n    return f(n - 1) + f(n - 1);\n}', 'O(2ᴺ)', 'Two calls on N−1: T(N) = 2T(N−1) + O(1) → 1 + 2 + 4 + … + 2ᴺ calls.'],
    ['int f(int n) {\n    if (n <= 0) return 0;\n    int s = 0;\n    for (int i = 0; i < n; i++) s++;\n    return s + f(n - 1);\n}', 'O(N²)', 'T(N) = T(N−1) + O(N) → N + (N−1) + … + 1 = O(N²).'],
    ['int f(int lo, int hi) {   // called as f(0, N-1)\n    if (lo >= hi) return 0;\n    int mid = (lo + hi) / 2;\n    int s = f(lo, mid) + f(mid + 1, hi);\n    for (int i = lo; i <= hi; i++) s++;\n    return s;\n}', 'O(N log N)', 'Merge-sort shape: T(N) = 2T(N/2) + O(N) → log N levels × O(N) per level.'],
  ];
  const [code, right, why] = pick(cases);
  const { options, answer } = orderedChoices(BIG_O, [right]);
  return {
    id: uid('recursion'),
    topic: 'recursion',
    points: 3,
    prompt: 'What is the tight upper bound O() running time of this recursive function, in terms of N (the initial n)?',
    code,
    multi: false,
    options,
    answer,
    hint: 'Write the recurrence: T(N) = (number of calls) × T(smaller size) + (work outside the calls). Then draw the recursion tree and add up each level.',
    solution: {
      why: 'Running time of a recursive function = total work over all calls in the recursion tree.',
      steps: [why],
      answer: right,
      next: 'Common shapes: T(N−1)+1 → N · T(N/2)+1 → log N · 2T(N/2)+N → N log N · T(N−1)+N → N² · 2T(N−1)+1 → 2ᴺ.',
    },
  };
}

const TAIL_FNS: { code: string; tail: boolean; why: string }[] = [
  { code: 'int f(int n, int acc) {\n    if (n == 0) return acc;\n    return f(n - 1, acc * n);\n}', tail: true, why: 'Returns the recursive call directly; the multiplication happens in the argument.' },
  { code: 'int f(int n) {\n    if (n == 0) return 0;\n    return 2 + f(n - 1);\n}', tail: false, why: 'After f(n − 1) returns, it still adds 2.' },
  { code: 'int gcd(int a, int b) {\n    if (b == 0) return a;\n    return gcd(b, a % b);\n}', tail: true, why: 'The call is the whole return expression.' },
  { code: 'int len(Node* p) {\n    if (p == nullptr) return 0;\n    return 1 + len(p->next);\n}', tail: false, why: '1 + … is pending after the call.' },
  { code: 'bool find(Node* p, int x) {\n    if (p == nullptr) return false;\n    if (p->val == x) return true;\n    return find(p->next, x);\n}', tail: true, why: 'Every path either returns a value or returns the call directly.' },
  { code: 'int maxv(int* a, int n) {\n    if (n == 1) return a[0];\n    return max(a[n-1], maxv(a, n - 1));\n}', tail: false, why: 'max(…) is applied to the call’s result afterwards.' },
  { code: 'void print(int n) {\n    if (n == 0) return;\n    print(n - 1);\n    cout << n;\n}', tail: false, why: 'cout << n runs after the call returns.' },
  { code: 'void print(int n) {\n    if (n == 0) return;\n    cout << n;\n    print(n - 1);\n}', tail: true, why: 'The call is the last statement; nothing runs after it.' },
];

function tailQuestion(): Question {
  const tails = shuffle(TAIL_FNS.filter((t) => t.tail)).slice(0, randInt(1, 2));
  const nots = shuffle(TAIL_FNS.filter((t) => !t.tail)).slice(0, 4 - tails.length);
  const all = shuffle([...tails, ...nots]);
  return {
    id: uid('recursion'),
    topic: 'recursion',
    points: 3,
    prompt: 'Which of these functions are tail recursive? Select all that apply.',
    multi: true,
    options: all.map((t) => t.code),
    answer: all.map((t, i) => (t.tail ? i : -1)).filter((i) => i >= 0),
    hint: 'After the recursive call returns, is there anything left to do in this frame (an addition, a max, a print)?',
    solution: {
      why: 'Tail recursive = the recursive call is the last action, so the current frame is no longer needed when the call is made. Compilers can turn it into a loop (O(1) stack).',
      steps: all.map((t, i) => `${'ABCD'[i]}: ${t.tail ? 'tail ✔' : 'not tail ✘'} — ${t.why}`),
      answer: all.map((t, i) => (t.tail ? 'ABCD'[i] : '')).join(' '),
      next: 'To make a function tail recursive, add an accumulator parameter that carries the partial result down.',
    },
  };
}

const BANK: Static[] = [
  {
    prompt: 'What is stored in a function’s frame (activation record) on the runtime stack? Select all that apply.',
    right: ['The function’s parameters', 'Its local variables', 'The return address (where to continue in the caller)'],
    wrong: ['The heap memory allocated with new', 'A copy of the whole program’s global variables'],
    multi: true,
    hint: 'What does a call need to remember so that, when it is resumed, it can continue exactly where it left off?',
    solution: {
      why: 'Each call gets its own frame, so each recursive call has its own n, its own locals, and knows where to return. That is how recursion “remembers” the pending work.',
      steps: ['Frame pushed on call, popped on return (LIFO).', 'Objects from new live on the heap, not in the frame (only the pointer is in the frame).'],
      answer: 'Parameters, locals, return address',
      next: 'Too many nested frames → stack overflow. Recursion depth = stack space.',
    },
  },
  {
    prompt: 'What happens if a recursive function has no reachable base case?',
    right: ['It keeps calling itself, pushing frames until the runtime stack runs out (stack overflow) and the program crashes'],
    wrong: ['The compiler adds a base case automatically', 'It returns 0', 'It loops forever using O(1) memory'],
    hint: 'Each call pushes a frame. Do frames ever get popped?',
    solution: {
      why: 'Without a base case, no call ever returns, so frames are only pushed. The stack has a fixed size (often ~1–8 MB), so the program crashes.',
      steps: ['Also a bug: a base case that the recursive calls never reach (e.g. f(n − 2) from odd n with base case n == 0).'],
      answer: 'Stack overflow',
      next: 'Check: base case exists, and every recursive call moves strictly closer to it.',
    },
  },
  {
    prompt: 'Which statement about recursion versus iteration is true?',
    right: ['Any recursive algorithm can be written iteratively, possibly by managing an explicit stack yourself'],
    wrong: ['Recursive code is always faster than iterative code', 'Some problems can only be solved with recursion', 'Iterative versions always use O(1) space'],
    hint: 'What does the CPU do with recursive calls under the hood?',
    solution: {
      why: 'The runtime stack is just a stack. Anything recursion does, a loop plus an explicit stack can do. Recursion is often clearer (trees, divide and conquer); iteration avoids call overhead and stack-overflow risk.',
      steps: ['Iterative DFS / quicksort with an explicit stack use the same O() space as the recursive versions.'],
      answer: 'The first one',
      next: 'Tail recursion converts to a plain loop with no stack at all.',
    },
  },
  {
    prompt: 'Why does merge sort, which makes two recursive calls, run in O(N log N) instead of exponential time?',
    right: ['Its two calls work on disjoint halves, so the total work per level of the recursion tree is O(N), and there are log N levels'],
    wrong: ['Because the compiler optimizes the second call away', 'Because it is tail recursive', 'It doesn’t; merge sort is O(2ᴺ)'],
    hint: 'Exponential time comes from two calls each on almost the same size (N − 1). Merge sort’s calls are on N/2.',
    solution: {
      why: 'The number of calls matters together with the size of the subproblems. Two calls on N/2 → 2T(N/2) + O(N) = O(N log N). Two calls on N−1 → 2T(N−1) + O(1) = O(2ᴺ).',
      steps: ['This is why exam Q1 option D is false.'],
      answer: 'The first one',
      next: 'Draw the recursion tree: count nodes per level × work per node, then sum the levels.',
    },
  },
];

export const recursionQuestions = { valueQuestion, fibCallsQuestion, depthQuestion, orderQuestion, recurrenceQuestion, tailQuestion };

export const genRecursion = makeTopic('recursion', BANK, [valueQuestion, fibCallsQuestion, depthQuestion, orderQuestion, recurrenceQuestion, tailQuestion], 0.3);
