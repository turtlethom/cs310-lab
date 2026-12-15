import type { Question } from '../types';
import { choices, pick, randInt, shuffle, uid } from '../util';
import { BIG_O, makeTopic, type Static } from './common';

type Loop = { code: string; answer: string; steps: string[]; next: string };

const v = () => pick(['count++;', 'sum += i;', 'x = x + 1;', 'cout << i << endl;']);

export const LOOPS: (() => Loop)[] = [
  () => {
    const k = randInt(5, 900);
    return {
      code: `for (int i = 0; i < ${k}; i++)\n    for (int j = 0; j < N; j++)\n        ${v()}`,
      answer: 'O(N)',
      steps: [`Outer loop: ${k} times — a constant, not N.`, 'Inner loop: N times.', `Total ${k}·N → drop the constant → O(N).`],
      next: 'Loops with a constant bound only multiply by a constant.',
    };
  },
  () => {
    const k = randInt(3, 50);
    return {
      code: `for (int i = 0; i < N; i++)\n    for (int j = 0; j < ${k}; j++)\n        ${v()}`,
      answer: 'O(N)',
      steps: ['Outer: N times.', `Inner: ${k} times, independent of N.`, `Total ${k}N → O(N).`],
      next: 'Look at what each bound depends on. Constant bound → constant factor.',
    };
  },
  () => ({
    code: `for (int i = 0; i < N; i++)\n    for (int j = 0; j < N; j++)\n        ${v()}`,
    answer: 'O(N²)',
    steps: ['Outer N × inner N = N² executions.'],
    next: 'Nested loops that each run N times multiply: N · N.',
  }),
  () => ({
    code: `for (int i = 0; i < N; i++)\n    for (int j = 0; j < i; j++)\n        ${v()}`,
    answer: 'O(N²)',
    steps: ['Inner runs 0, 1, 2, …, N−1 times.', 'Sum = N(N−1)/2 ≈ N²/2.', 'Drop the ½ → O(N²).'],
    next: 'Triangular loops (j < i) are still N²: 1 + 2 + … + N = N(N+1)/2.',
  }),
  () => ({
    code: `for (int i = 1; i <= N; i *= 2)\n    ${v()}`,
    answer: 'O(log N)',
    steps: ['i = 1, 2, 4, 8, …, so after k steps i = 2ᵏ.', 'Stops when 2ᵏ > N → k ≈ log₂N steps.'],
    next: 'A loop variable that doubles (or halves) → log N iterations.',
  }),
  () => {
    const d = pick([2, 3, 10]);
    return {
      code: `int n = N;\nwhile (n > 1) {\n    n = n / ${d};\n    ${v()}\n}`,
      answer: 'O(log N)',
      steps: [`n shrinks by a factor of ${d} each pass: N, N/${d}, N/${d}², …`, `Reaches 1 after log_${d} N passes.`, 'All log bases differ by a constant factor → O(log N).'],
      next: 'Dividing by any constant each step → O(log N); the base does not matter.',
    };
  },
  () => ({
    code: `for (int i = 0; i < N; i++)\n    for (int j = 1; j <= N; j *= 2)\n        ${v()}`,
    answer: 'O(N log N)',
    steps: ['Outer: N times.', 'Inner: j doubles up to N → log N times, *every* time (bound is N, not i).', 'N · log N.'],
    next: 'Linear outer × doubling inner (bounded by N) → N log N.',
  }),
  () => ({
    code: `for (int i = 1; i <= N; i *= 2)\n    for (int j = 0; j < N; j++)\n        ${v()}`,
    answer: 'O(N log N)',
    steps: ['Outer: i doubles → log N times.', 'Inner: N times, each time.', 'log N · N = N log N.'],
    next: 'Compare with "j <= i" inside a doubling loop, which is only O(N).',
  }),
  () => ({
    code: `for (int i = 1; i <= N; i *= 2)\n    for (int j = 1; j <= i; j++)\n        ${v()}`,
    answer: 'O(N)',
    steps: ['i = 1, 2, 4, …, N. Inner runs i times.', 'Total = 1 + 2 + 4 + … + N < 2N (geometric sum).', '→ O(N).'],
    next: 'Doubling outer + inner bounded by i = geometric sum = O(N).',
  }),
  () => ({
    code: `for (int i = 0; i < N; i++)\n    for (int j = 0; j < N; j++)\n        for (int k = 0; k < N; k++)\n            ${v()}`,
    answer: 'O(N³)',
    steps: ['Three nested loops, each N → N · N · N.'],
    next: 'Each nested level that runs N times multiplies by N.',
  }),
  () => ({
    code: `for (int i = 0; i < N * N; i++)\n    ${v()}`,
    answer: 'O(N²)',
    steps: ['Only one loop, but its bound is N·N → N² iterations.'],
    next: 'Read the bound, don\'t just count the loops.',
  }),
  () => {
    const k = randInt(2, 9);
    return {
      code: `for (int i = 0; i < N; i += ${k})\n    ${v()}`,
      answer: 'O(N)',
      steps: [`i goes up by ${k}, so the loop runs N/${k} times.`, 'N/' + k + ' → O(N).'],
      next: 'Adding a constant step → N/step → still O(N). (Multiplying the step → log N.)',
    };
  },
  () => ({
    code: `for (int i = 0; i < N; i++)\n    ${v()}\nfor (int j = 0; j < N; j++)\n    for (int k = 0; k < N; k++)\n        ${v()}`,
    answer: 'O(N²)',
    steps: ['First block: N.', 'Second block (after, not inside): N².', 'N + N² → keep the biggest → O(N²).'],
    next: 'Sequential blocks add; the biggest term wins.',
  }),
  () => ({
    code: `for (int i = 0; i < N; i++)\n    for (int j = 0; j < N; j++)\n        if (i == j)\n            for (int k = 0; k < N; k++)\n                ${v()}`,
    answer: 'O(N²)',
    steps: ['i, j loops: N² comparisons.', 'The if is true N times; each runs N → N².', 'N² + N² → O(N²).'],
    next: 'Count how often an `if` is true, and still count the checks.',
  }),
  () => {
    const k = randInt(100, 1000);
    return {
      code: `for (int i = 0; i < ${k}; i++)\n    for (int j = 0; j < ${k}; j++)\n        ${v()}`,
      answer: 'O(1)',
      steps: [`${k} × ${k} = ${k * k} operations — big, but it doesn't change when N changes.`, 'Constant → O(1).'],
      next: 'No N anywhere → O(1), no matter how big the constant.',
    };
  },
  () => ({
    code: `int lo = 0, hi = N - 1;\nwhile (lo <= hi) {\n    int mid = (lo + hi) / 2;\n    if (a[mid] == x) return mid;\n    if (a[mid] < x) lo = mid + 1;\n    else hi = mid - 1;\n}`,
    answer: 'O(log N)',
    steps: ['Each pass halves the range hi − lo.', 'N → N/2 → N/4 → … → 1: log₂N passes in the worst case.'],
    next: 'Binary search: halve the range each step → O(log N) worst case, O(1) best case.',
  }),
];

function loopQuestion(): Question {
  const L = pick(LOOPS)();
  const ladder = BIG_O.slice(0, 6);
  const i = ladder.indexOf(L.answer);
  const lo = Math.max(0, Math.min(i - randInt(1, 2), ladder.length - 4));
  const options = ladder.slice(lo, lo + 4);
  return {
    id: uid('bigo'),
    topic: 'bigo',
    points: 4,
    prompt: 'Assuming N is the problem size, what is the most informative tight upper bound "big O" of the following code? Select the one best answer.',
    code: L.code,
    multi: false,
    options,
    answer: [options.indexOf(L.answer)],
    hint: 'Count how many times the innermost statement runs as a function of N. Does each loop bound depend on N, on another loop variable, or on nothing?',
    solution: {
      why: 'Big O counts how the number of basic operations grows with N, ignoring constant factors and lower-order terms.',
      steps: L.steps,
      answer: L.answer,
      next: L.next,
    },
  };
}

type Term = { s: string; rank: number };
const TERMS: Term[] = [
  { s: 'log N', rank: 1 },
  { s: 'N', rank: 2 },
  { s: 'N log N', rank: 3 },
  { s: 'N²', rank: 4 },
  { s: 'N³', rank: 5 },
];

/** Like printed Q1: f(N) has a dominant term; which O() claims are true? */
function dominantQuestion(): Question {
  const top = randInt(2, 4); // N log N .. N³
  const topRank = TERMS[top].rank;
  const lower = shuffle(TERMS.filter((t) => t.rank < topRank)).slice(0, randInt(1, 2));
  const f = [TERMS[top], ...lower].sort((a, b) => b.rank - a.rank);
  const coef = () => randInt(2, 12);
  const expr = f.map((t) => `${coef()}${t.s.startsWith('log') ? ' ' : ''}${t.s}`).join(' + ') + ` + ${randInt(1, 99)}`;
  const tight = TERMS[top].s;
  const opts: string[] = [];
  const right: string[] = [];
  const wrong: string[] = [];
  for (const t of TERMS) {
    if (t.rank === topRank) {
      const r = `A is O(${t.s}) and ${t.s} is a tight upper bound`;
      right.push(r);
      opts.push(r);
    } else if (t.rank > topRank) {
      const r = `A is O(${t.s})`;
      right.push(r);
      opts.push(r);
    } else {
      const w = `A is O(${t.s})`;
      wrong.push(w);
      opts.push(w);
    }
  }
  if (tight !== 'N²') {
    const w = `A is O(N²) and N² is a tight upper bound`;
    wrong.push(w);
    opts.push(w);
  }
  return {
    id: uid('bigo'),
    topic: 'bigo',
    points: 4,
    prompt: `The number of basic operations Algorithm A does is ${expr} in the best, average, and worst cases. Which statements are true? O() need not be tight. Select all correct answers.`,
    multi: true,
    options: opts,
    answer: right.map((r) => opts.indexOf(r)).sort((a, b) => a - b),
    hint: 'Find the fastest-growing term. Then: every bound at least that big is true; only the dominant one is tight.',
    solution: {
      why: 'f(N) = O(g(N)) means f ≤ c·g for all N ≥ n₀. Anything that grows at least as fast as the dominant term is an upper bound; only the dominant term is a tight one.',
      steps: [`Dominant term of ${expr}: ${tight}.`, `True: O(${tight}) (tight) and every faster-growing function.`, `False: everything slower than ${tight}.`],
      answer: right.join('; '),
      next: 'Ladder: log N < N < N log N < N² < N³. True = your rung and above. Tight = exactly your rung.',
    },
  };
}

function growthQuestion(): Question {
  const fns = ['1', 'log N', 'N', 'N log N', 'N²', 'N³', '2ᴺ'];
  const startI = randInt(0, 2);
  const chosen = fns.slice(startI, startI + randInt(4, 5));
  const rightStr = chosen.join(', ');
  const wrongs = new Set<string>();
  while (wrongs.size < 3) {
    const s = shuffle(chosen).join(', ');
    if (s !== rightStr) wrongs.add(s);
  }
  wrongs.add([...chosen].reverse().join(', '));
  const reverseFirst = Math.random() < 0.3;
  const { options, answer } = choices(
    [reverseFirst ? [...chosen].reverse().join(', ') : rightStr],
    [...wrongs, rightStr].filter((w) => w !== (reverseFirst ? [...chosen].reverse().join(', ') : rightStr)),
    4,
  );
  return {
    id: uid('bigo'),
    topic: 'bigo',
    points: 3,
    prompt: `Which list is in order from ${reverseFirst ? 'fastest growing to slowest growing' : 'slowest growing to fastest growing'}? Select one answer.`,
    multi: false,
    options,
    answer,
    hint: 'Read the direction carefully. Then plug in N = 1024 (log N = 10).',
    solution: {
      why: 'Compare by plugging in a large N: 1 = 1, log N = 10, N = 1024, N log N ≈ 10K, N² ≈ 1M, N³ ≈ 1G, 2ᴺ is astronomically larger.',
      steps: [`Slowest → fastest: ${rightStr}.`, reverseFirst ? 'The question asks fastest → slowest, so reverse it.' : 'The question asks slowest → fastest.'],
      answer: options[answer[0]],
      next: '1 < log N < N < N log N < N² < N³ < 2ᴺ. Check which direction the question asks for!',
    },
  };
}

/** Which (c, n₀) pairs show aN + b is O(N)? */
function cn0Question(): Question {
  const a = randInt(2, 6);
  const b = randInt(4, 30);
  const works = (c: number, n0: number) => c > a && (c - a) * n0 >= b;
  const pairs = new Set<string>();
  const right: string[] = [];
  const wrong: string[] = [];
  let guard = 0;
  while ((right.length < 1 || wrong.length < 2 || right.length + wrong.length < 4) && guard++ < 500) {
    const c = randInt(a - 1, a + 5);
    const n0 = randInt(1, b + 2);
    const s = `c = ${c}, n₀ = ${n0}`;
    if (pairs.has(s)) continue;
    const ok = works(c, n0);
    if (ok && right.length >= 2) continue;
    if (!ok && wrong.length >= 3) continue;
    pairs.add(s);
    (ok ? right : wrong).push(s);
  }
  const { options, answer } = choices(right, wrong, 6);
  return {
    id: uid('bigo'),
    topic: 'bigo',
    points: 4,
    prompt: `To show f(N) = ${a}N + ${b} is O(N), we need constants c and n₀ with f(N) ≤ c·N for every N ≥ n₀. Which pairs work? Select all correct answers.`,
    multi: true,
    options,
    answer,
    hint: `Rearrange ${a}N + ${b} ≤ cN into (c − ${a})·N ≥ ${b}. The smallest N you must check is n₀.`,
    solution: {
      why: 'c and n₀ are witnesses: past the point n₀, c·g(N) stays above f(N) forever. Small N is allowed to break the rule — that\'s what n₀ is for.',
      steps: [
        `${a}N + ${b} ≤ cN ⇔ (c − ${a})N ≥ ${b}.`,
        `Need c > ${a} (if c ≤ ${a} the left side never grows).`,
        `Then the left side grows with N, so it\'s enough that it holds at N = n₀: (c − ${a})·n₀ ≥ ${b}.`,
        ...options.map((o) => {
          const [c, n0] = o.match(/\d+/g)!.map(Number);
          return `${o}: (${c} − ${a})·${n0} = ${(c - a) * n0} ${works(c, n0) ? `≥ ${b} ✔` : c <= a ? `— c ≤ ${a} ✘` : `< ${b} ✘`}`;
        }),
      ],
      answer: right.join('; '),
      next: 'Plug n₀ in: c·n₀ ≥ f(n₀), and c must beat the leading coefficient.',
    },
  };
}

function doublingQuestion(): Question {
  const cases = [
    { o: 'O(N)', f: '2×', how: 'T(2N)/T(N) = 2N/N = 2' },
    { o: 'O(N²)', f: '4×', how: 'T(2N)/T(N) = (2N)²/N² = 4' },
    { o: 'O(N³)', f: '8×', how: 'T(2N)/T(N) = (2N)³/N³ = 8' },
    { o: 'O(1)', f: 'about the same', how: 'constant time does not depend on N' },
    { o: 'O(log N)', f: 'about the same plus one more step', how: 'log(2N) = log N + 1' },
  ];
  const c = pick(cases);
  const t = randInt(2, 9);
  const opts = ['2×', '4×', '8×', 'about the same', 'about the same plus one more step'];
  return {
    id: uid('bigo'),
    topic: 'bigo',
    points: 3,
    prompt: `An algorithm is ${c.o} (tight) and takes ${t} seconds for a large input of size N. Roughly how will its running time change when the input size doubles to 2N?`,
    multi: false,
    options: opts,
    answer: [opts.indexOf(c.f)],
    hint: 'Replace N by 2N in the growth function and divide by the original.',
    solution: {
      why: 'For large N the dominant term decides the time, so the ratio T(2N)/T(N) follows the growth function.',
      steps: [c.how],
      answer: c.f,
      next: 'Doubling N: O(1) same, O(log N) +1 step, O(N) ×2, O(N log N) a bit over ×2, O(N²) ×4, O(N³) ×8.',
    },
  };
}

const BANK: Static[] = [
  {
    prompt: 'Which best describes the *average case* runtime of an algorithm?',
    right: ['The expected number of operations over all inputs of size N (assuming each input is equally likely)'],
    wrong: [
      'The number of operations for a medium-sized N',
      'The average of the best case and worst case operation counts',
      'The runtime when N is the average of the smallest and largest possible input sizes',
    ],
    hint: 'Best, average and worst case all hold N fixed. What varies?',
    solution: {
      why: 'All three cases fix the input size N and vary the input data. Best = least work, worst = most work, average = expected work across all inputs of that size.',
      steps: ['Linear search, item equally likely anywhere: average ≈ N/2 comparisons → still O(N).', 'It is not (best + worst)/2 in general, and it is not about a "medium" N.'],
      answer: 'Expected operations over all inputs of size N',
      next: 'Case = which input of size N. O() = how that count grows as N grows. They are separate ideas.',
    },
  },
  {
    prompt: 'Which of the following is O() *not* used for?',
    right: ['Predicting the exact running time in seconds on a particular computer'],
    wrong: [
      'Describing how the number of basic operations grows as the input size grows',
      'Comparing the scalability of two algorithms for large inputs',
      'Giving an upper bound on the growth of an algorithm\'s worst-case operation count',
    ],
    hint: 'O() throws away constants. What information does that lose?',
    solution: {
      why: 'O() ignores constant factors and lower-order terms, and depends only on the algorithm — not on CPU speed, language, or compiler.',
      steps: ['It tells you the growth rate (shape), not the actual time.', 'Two O(N) algorithms can differ by 100× in real time.'],
      answer: 'Predicting exact running time in seconds',
      next: 'O() = rate of growth for large N, upper bound. Not seconds, not small N.',
    },
  },
  {
    prompt: 'Algorithm X is O(N) and algorithm Y is O(N²) (both tight). Which statement is true?',
    right: ['For large enough N, X will do fewer operations than Y'],
    wrong: ['X does fewer operations than Y for every N', 'Y is always faster for small N', 'X and Y take the same time for N = 1'],
    hint: 'What role does n₀ play in the definition of O()?',
    solution: {
      why: 'Big O only describes behavior for N ≥ n₀. Constants can make the O(N²) algorithm faster for small N (e.g. 1000N vs N²: N² is smaller until N = 1000).',
      steps: ['1000N vs N²: at N = 10, 10,000 vs 100 — Y wins.', 'At N = 10,000: 10⁷ vs 10⁸ — X wins, and the gap keeps growing.'],
      answer: 'For large enough N, X does fewer operations',
      next: 'Big O is about large N. "Always" claims are almost always wrong.',
    },
  },
  {
    prompt: 'In the definition "f(N) is O(g(N)) if there exist constants c > 0 and n₀ such that f(N) ≤ c·g(N) for all N ≥ n₀", what does n₀ do?',
    right: ['It lets us ignore small inputs, where f may be larger than c·g'],
    wrong: ['It is the number of basic operations at N = 0', 'It is the input size where the algorithm is fastest', 'It scales g(N) up so it stays above f(N)'],
    hint: 'One constant scales g up. The other says "from here on".',
    solution: {
      why: 'c scales g(N) up; n₀ is the point after which the inequality must hold forever. Before n₀, anything can happen.',
      steps: ['c = vertical stretch of g.', 'n₀ = "for all N past this point".'],
      answer: 'n₀ lets us ignore small inputs',
      next: 'c = how much to stretch g. n₀ = where the bound starts holding for good.',
    },
  },
  {
    prompt: 'What does it mean for an operation to run in *constant time*, O(1)?',
    right: ['The number of basic operations does not grow as N grows'],
    wrong: ['It always executes exactly one basic operation', 'It runs in less than one second', 'It only works on lists with one element'],
    hint: 'O(1000) and O(1) are the same thing.',
    solution: {
      why: 'O(1) means bounded by a constant, independent of N. That constant can be large.',
      steps: ['E.g. push on a linked-list stack: a few pointer assignments no matter how many elements.'],
      answer: 'Doesn\'t grow with N',
      next: 'O(1) = "same work for N = 10 and N = 10 million".',
    },
  },
  {
    prompt: 'What is the *worst case* runtime of binary search in a sorted array of N elements, and when does it happen?',
    right: ['O(log N), when the item is not present (or found only when the range shrinks to 1)'],
    wrong: ['O(N), when the item is the last element', 'O(1), when the item is in the middle', 'O(N log N), when the array is large'],
    hint: 'Binary search halves the range each step. When does it run out of halvings?',
    solution: {
      why: 'Each comparison halves the search range, so at most ⌊log₂N⌋ + 1 comparisons happen.',
      steps: ['Best case O(1): the item is at the first middle.', 'Worst case O(log N): not found, after the range shrinks to empty.'],
      answer: 'O(log N), item missing',
      next: 'Linear search worst O(N); binary search worst O(log N) (sorted array only).',
    },
  },
  {
    prompt: 'Which are true about "counting basic operations"? Select all correct answers.',
    right: [
      'We count operations like comparisons and assignments, assuming each takes constant time',
      'The count is written as a function of the problem size N',
      'Constant factors in the count are dropped when stating O()',
    ],
    wrong: ['We measure wall-clock time with a stopwatch and convert to O()', 'The count must be exact for O() to be correct'],
    multi: true,
    hint: 'This is a machine-independent measure of work.',
    solution: {
      why: 'Counting basic (constant-time) operations as a function of N gives a machine-independent measure. Big O then keeps only the growth rate.',
      steps: ['E.g. 3N + 5 assignments → O(N).', 'An approximate count is enough as long as the growth rate is right.'],
      answer: 'The first three',
      next: 'Count ops as f(N) → keep dominant term → drop its coefficient.',
    },
  },
  {
    prompt: 'f(N) = 5 is a constant function. Which is the tightest correct big-O?',
    order: ['O(0)', 'O(1)', 'O(5)', 'O(N)'],
    right: ['O(1)'],
    wrong: [],
    hint: 'By convention, constants are written one way.',
    solution: {
      why: 'O(5) = O(1) — constants are dropped. O(N) is true but not tight. O(0) would mean no work.',
      steps: ['5 ≤ 5·1 for all N ≥ 0 (c = 5, n₀ = 0).'],
      answer: 'O(1)',
      next: 'Any constant → write O(1).',
    },
  },
];

export const genBigO = makeTopic('bigo', BANK, [loopQuestion, loopQuestion, loopQuestion, dominantQuestion, growthQuestion, cn0Question, doublingQuestion], 0.3);
export { loopQuestion, dominantQuestion, growthQuestion };
