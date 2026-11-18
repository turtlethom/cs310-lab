import type { OpenCell, Question } from '../types';
import { buildChains, buildOpen, findOpen, fmtLambda, h2, home, insertOpen, METHOD_NAMES, nextPrime, prevPrime, probe, probeFormula, removeOpen, sequence, type Method } from '../hash';
import { choices, distinct, pick, randInt, uid } from '../util';
import { makeTopic, type Static } from './common';
import { makeHashTask } from '../build/hash';

const SIZES = [7, 11, 13];
const METHODS: Method[] = ['linear', 'quadratic', 'double'];

const conv = (method: Method, m: number) => {
  const R = prevPrime(m);
  const f = method === 'linear' ? '(h(k) + i) mod m' : method === 'quadratic' ? '(h(k) + i²) mod m' : `(h(k) + i·h₂(k)) mod m with h₂(k) = ${R} − (k mod ${R})`;
  return `Table size m = ${m}, h(k) = k mod ${m}, ${METHOD_NAMES[method]}: probe i = ${f}, i = 0, 1, 2, ….`;
};

const tableFig = (cells: OpenCell[], highlight: number[] = [], caption?: string) => ({ kind: 'hash' as const, cells, highlight, caption });

/** keys that fit without failing (quadratic can fail) and that produce at least one collision */
function scenario(method: Method, m: number, n: number) {
  for (;;) {
    const keys = distinct(n, 1, 99);
    const cells = buildOpen(keys, m, method);
    if (!cells) continue;
    const homes = keys.map((k) => home(k, m));
    if (new Set(homes).size <= n - 2) return { keys, cells };
  }
}

function traceSteps(keys: number[], m: number, method: Method) {
  const steps: string[] = [];
  let cells: OpenCell[] = Array(m).fill(null);
  for (const k of keys) {
    const r = insertOpen(cells, k, method);
    const tries = r.probes.map((_, i) => probeFormula(method, k, i, m));
    steps.push(
      r.probes.length === 1
        ? `${k}: h = ${k} mod ${m} = ${home(k, m)}, empty → slot ${r.at}.`
        : `${k}: h = ${home(k, m)} taken → ${tries.slice(1).join(' → ')}; lands in slot ${r.at} after ${r.probes.length} probes.`,
    );
    cells = r.cells;
  }
  return steps;
}

function whereQuestion(): Question {
  const method = pick(METHODS);
  const m = pick(SIZES);
  const { keys, cells } = scenario(method, m, randInt(5, 7));
  // ask about a key that collided, if any
  const collided = keys.filter((k) => cells.indexOf(k) !== home(k, m));
  const k = collided.length ? collided[collided.length - 1] : keys[keys.length - 1];
  const at = cells.indexOf(k);
  const wrong = [home(k, m), (home(k, m) + 1) % m, (at + 1) % m, (at + m - 1) % m, randInt(0, m - 1)].map(String);
  const { options, answer } = choices([String(at)], wrong, 4);
  return {
    id: uid('hashing'),
    topic: 'hashing',
    points: 4,
    prompt: `${conv(method, m)} Starting from an empty table, insert ${keys.join(', ')} in that order. At which index does ${k} end up?`,
    multi: false,
    options,
    answer,
    hint: 'Insert the keys one at a time. For each, compute h(k); if the slot is taken, follow the probe formula with i = 1, 2, … until a slot is empty.',
    solution: {
      why: `Open addressing stores every key in the array itself. A collision sends the key along its probe sequence until it finds an empty slot. With ${METHOD_NAMES[method]}, the i-th probe is ${conv(method, m).split(': ')[1]}`,
      steps: traceSteps(keys, m, method),
      answer: `${at}`,
      next: 'Write the table as a row of m boxes and fill it as you go. The home slot is only the first guess; earlier keys decide where a later key really lands.',
      figures: [tableFig(cells, [at], `Final table (${METHOD_NAMES[method]}).`)],
    },
  };
}

function sequenceQuestion(): Question {
  const method = pick(METHODS);
  const m = pick(SIZES);
  const k = randInt(10, 99);
  const right = sequence(method, k, m, 4).join(', ');
  const wrong = METHODS.filter((x) => x !== method).map((x) => sequence(x, k, m, 4).join(', '));
  wrong.push(sequence(method, k + 1, m, 4).join(', '), [0, 1, 2, 3].map((i) => (home(k, m) + 2 * i) % m).join(', '));
  const { options, answer } = choices([right], wrong, 4);
  const R = prevPrime(m);
  return {
    id: uid('hashing'),
    topic: 'hashing',
    points: 3,
    prompt: `${conv(method, m)} What are the first four slots probed (i = 0, 1, 2, 3) for key ${k}?`,
    multi: false,
    options,
    answer,
    hint: `Start with h(${k}) = ${k} mod ${m}. Then plug i = 1, 2, 3 into the formula.`,
    solution: {
      why: 'A probe sequence is the order of slots a key tries. It depends on the method: linear adds i, quadratic adds i², double hashing adds i times a second hash of the key.',
      steps: [
        `h(${k}) = ${k} mod ${m} = ${home(k, m)}.`,
        ...(method === 'double' ? [`h₂(${k}) = ${R} − (${k} mod ${R}) = ${R} − ${k % R} = ${h2(k, R)}.`] : []),
        ...[0, 1, 2, 3].map((i) => `i = ${i}: ${probeFormula(method, k, i, m)}`),
      ],
      answer: right,
      next: 'Recognize the formulas: +i (linear), +i² (quadratic), +i·h₂(k) (double). The other options here are the other two methods’ sequences.',
    },
  };
}

function findProbesQuestion(): Question {
  const method: Method = pick(['linear', 'linear', 'quadratic']);
  const m = pick(SIZES);
  for (;;) {
    const { keys, cells: built } = scenario(method, m, randInt(5, 7));
    // remove one key that sits on someone else's probe path → DELETE in the middle
    const victim = keys.find((v) => keys.some((k) => k !== v && findOpen(built, k, method).probes.includes(built.indexOf(v)) && built.indexOf(k) !== built.indexOf(v)));
    if (victim === undefined) continue;
    const cells = removeOpen(built, victim, method).cells;
    const target = keys.find((k) => k !== victim && findOpen(cells, k, method).probes.includes(built.indexOf(victim)))!;
    const f = findOpen(cells, target, method);
    const n = f.probes.length;
    const wrong = [n - 1, n + 1, 1, keys.length, f.probes.indexOf(built.indexOf(victim)) + 1].filter((x) => x > 0).map(String);
    const { options, answer } = choices([String(n)], wrong, 4);
    return {
      id: uid('hashing'),
      topic: 'hashing',
      points: 4,
      prompt: `${conv(method, m)} The table below was built by inserting ${keys.join(', ')}, then remove(${victim}) was called. How many slots does find(${target}) examine (count the slot where it finally succeeds)?`,
      figure: tableFig(cells, [], 'DEL = empty-after-removal (tombstone). Blank = empty-from-start (NIL).'),
      multi: false,
      options,
      answer,
      hint: 'find() skips over empty-after-removal (DEL) slots (something might have been placed past them) and only stops at the key or at a never-used empty-from-start slot.',
      solution: {
        why: `If remove(${victim}) had made its slot empty-from-start, find(${target}) would stop there and wrongly report “not found”, because ${target} was placed *after* probing past ${victim}. That is why removal leaves an empty-after-removal (DELETE) marker: find keeps going past it, insert may reuse it.`,
        steps: [...f.probes.map((j, i) => `Probe ${i + 1}: ${probeFormula(method, target, i, m)} → ${cells[j] === 'DEL' ? 'DEL, keep going' : cells[j] === target ? `${target} found ✔` : `${cells[j]}, not it, keep going`}`)],
        answer: `${n}`,
        next: 'Empty-from-start = “nothing was ever here, stop searching”. Empty-after-removal (DEL) = “something was here, keep searching”. Insert can write into either.',
        figures: [tableFig(cells, f.probes)],
      },
    };
  }
}

function chainQuestion(): Question {
  const m = pick([5, 7]);
  let keys: number[] = [];
  let b = 0;
  for (;;) {
    keys = distinct(randInt(6, 8), 1, 60);
    const chains = buildChains(keys, m);
    b = chains.findIndex((c) => c.length >= 3);
    if (b >= 0) break;
  }
  const chains = buildChains(keys, m);
  const right = chains[b].join(' → ');
  const appended = [...chains[b]].reverse().join(' → ');
  const sorted = [...chains[b]].sort((x, y) => x - y).join(' → ');
  const other = chains.find((c, i) => i !== b && c.length)?.join(' → ') ?? '(empty)';
  const { options, answer } = choices([right], [appended, sorted, other, chains[b].slice(0, -1).join(' → ')], 4);
  return {
    id: uid('hashing'),
    topic: 'hashing',
    points: 3,
    prompt: `A hash table with chaining has m = ${m} buckets, h(k) = k mod ${m}, and each new key is inserted at the *front* of its bucket’s linked list. Insert ${keys.join(', ')} in that order. What is bucket ${b}’s chain, from the front?`,
    multi: false,
    options,
    answer,
    hint: `Find every key with k mod ${m} = ${b}. Inserting at the front means the *last* one inserted is first.`,
    solution: {
      why: 'Chaining never probes: all keys with the same home index share that bucket’s linked list. Front insertion is O(1) (no walk), so the most recent key ends up first.',
      steps: [...keys.map((k) => `${k} mod ${m} = ${home(k, m)}${home(k, m) === b ? '  ← bucket ' + b : ''}`), `Bucket ${b} received ${chains[b].slice().reverse().join(', ')} in that order → front-to-back ${right}.`],
      answer: right,
      next: `Load factor here: λ = ${keys.length}/${m} = ${fmtLambda(keys.length / m)} = average chain length.`,
      figures: [{ kind: 'hash', chains, highlight: [b] }],
    },
  };
}

function rehashQuestion(): Question {
  const m = pick([5, 7, 11, 13]);
  const big = nextPrime(2 * m);
  const k = randInt(20, 99);
  const right = String(k % big);
  const { options, answer } = choices([right], [String(k % m), String(k % (2 * m)), String((k % m) * 2), String((k + 1) % big)], 4);
  return {
    id: uid('hashing'),
    topic: 'hashing',
    points: 3,
    prompt: `A table of size ${m} with h(k) = k mod m gets too full, so it is rehashed into a new table whose size is the smallest prime ≥ 2·${m}. What is the new home index of key ${k}?`,
    multi: false,
    options,
    answer,
    hint: `First find the new size (double ${m}, then go up to the next prime). Then recompute k mod (new size).`,
    solution: {
      why: 'Rehashing re-inserts every key into the bigger table, because h(k) = k mod m depends on m. Keys cannot be copied to the same index.',
      steps: [`2·${m} = ${2 * m} → next prime ≥ ${2 * m} is ${big}.`, `Old home: ${k} mod ${m} = ${k % m}.`, `New home: ${k} mod ${big} = ${k % big}.`],
      answer: right,
      next: 'Growth rule: when λ passes the threshold, allocate ≈ 2m (next prime), re-insert all live keys (drop empty-after-removal (DELETE) markers). O(N) for that one insert, amortized O(1).',
    },
  };
}

function loadQuestion(): Question {
  const kind = pick(['open', 'chain'] as const);
  const m = pick([11, 13, 17, 19, 23]);
  const limit = kind === 'open' ? 0.5 : 1;
  const firstBad = Math.floor(limit * m) + 1;
  const right = String(firstBad);
  const { options, answer } = choices([right], [String(firstBad - 1), String(m), String(firstBad + 1), String(Math.ceil(m * 0.75))], 4);
  return {
    id: uid('hashing'),
    topic: 'hashing',
    points: 3,
    prompt: `A hash table using ${kind === 'open' ? 'open addressing' : 'chaining'} has m = ${m} slots and rehashes as soon as an insert makes the load factor λ = N/m greater than ${limit}. Starting empty, which insert (1st, 2nd, …) triggers the first rehash?`,
    multi: false,
    options,
    answer,
    hint: `Find the smallest N with N / ${m} > ${limit}.`,
    solution: {
      why: `The load factor λ = N/m controls performance. ${kind === 'open' ? 'In open addressing the expected probes for an unsuccessful search grow like 1/(1 − λ), so tables are kept at most half full (also needed for quadratic probing to always find a slot).' : 'In chaining the average chain length is λ, so keeping λ ≤ 1 keeps each operation O(1) on average.'}`,
      steps: [`N/${m} > ${limit} ⇔ N > ${limit * m}.`, `Smallest such N: ${firstBad}.`],
      answer: right,
      next: 'Open addressing: rehash around λ = 0.5. Chaining: around λ = 1 (it still works above 1, just slower).',
    },
  };
}

function whichMethodQuestion(): Question {
  const method = pick(METHODS);
  const m = pick([11, 13]);
  let k = 0;
  let seq: number[] = [];
  for (;;) {
    k = randInt(10, 99);
    seq = sequence(method, k, m, 4);
    const others = METHODS.filter((x) => x !== method).map((x) => sequence(x, k, m, 4).join());
    if (!others.includes(seq.join())) break;
  }
  const R = prevPrime(m);
  const { options, answer } = choices([METHOD_NAMES[method]], METHODS.filter((x) => x !== method).map((x) => METHOD_NAMES[x]), 3);
  return {
    id: uid('hashing'),
    topic: 'hashing',
    points: 3,
    prompt: `In a table of size ${m} with h(k) = k mod ${m}, key ${k} probes slots ${seq.join(', ')} (i = 0, 1, 2, 3). Which collision strategy is this? (Double hashing would use h₂(k) = ${R} − (k mod ${R}).)`,
    multi: false,
    options,
    answer,
    hint: 'Look at the gaps between consecutive probes (mod m): constant 1, growing 1, 3, 5 …, or a constant key-dependent step?',
    solution: {
      why: 'Each strategy leaves a fingerprint in the gaps between probes. Linear: +1 each time. Quadratic: offsets 0, 1, 4, 9 → gaps 1, 3, 5. Double hashing: offsets 0, s, 2s, 3s → constant gap s = h₂(k).',
      steps: [`Home: ${k} mod ${m} = ${home(k, m)}.`, `Gaps (mod ${m}): ${seq.slice(1).map((x, i) => (x - seq[i] + m) % m).join(', ')}.`, method === 'double' ? `Constant gap ${h2(k, R)} = h₂(${k}) → double hashing.` : method === 'linear' ? 'Constant gap 1 → linear.' : 'Gaps 1, 3, 5 → quadratic.'],
      answer: METHOD_NAMES[method],
      next: 'Linear → primary clustering. Quadratic → secondary clustering. Double hashing → close to uniform hashing.',
    },
  };
}


// ---------------- the two empties: empty-from-start (NIL) vs empty-after-removal (DELETE) ----------------

const EMPTIES = 'Blank = empty-from-start (NIL, never used). DEL = empty-after-removal (DELETE, a key was removed from there).';
const fmtCells = (cells: OpenCell[]) => cells.map((c) => (c === null ? '_' : c === 'DEL' ? 'DEL' : String(c))).join(' ');

function twoEmptiesScenario() {
  const method: Method = pick(['linear', 'linear', 'quadratic']);
  const t = makeHashTask(method, pick([11, 13]));
  const [rem, fnd, miss, ins] = t.ops.map((o) => o.key);
  const after = removeOpen(t.cells, rem, t.method, t.R).cells;
  return { ...t, rem, fnd, miss, ins, after, slot: t.cells.indexOf(rem) };
}

function removeResultQuestion(): Question {
  const x = twoEmptiesScenario();
  const asNil = x.after.map((c) => (c === 'DEL' ? null : c));
  // the "shift back" mistake: the key that probed past the removed one slides into its slot
  const shifted = [...asNil];
  shifted[x.slot] = x.fnd;
  shifted[x.cells.indexOf(x.fnd)] = null;
  const { options, answer } = choices([fmtCells(x.after)], [fmtCells(asNil), fmtCells(shifted), fmtCells(x.cells)], 4);
  return {
    id: uid('hashing'),
    topic: 'hashing',
    points: 4,
    prompt: `${conv(x.method, x.m)} The table below was built by inserting ${x.built.join(', ')}. What does it look like after remove(${x.rem})? (_ = empty-from-start, DEL = empty-after-removal)`,
    figure: tableFig(x.cells, [], 'Before remove'),
    multi: false,
    options,
    answer,
    hint: 'remove() finds the key with the normal probe sequence, then marks that slot. Which kind of empty does it leave so later searches still work?',
    solution: {
      why: `remove(${x.rem}) finds it in slot ${x.slot} and marks that slot empty-after-removal (DELETE). Nothing else moves. ${x.fnd} was placed by probing past slot ${x.slot}; if that slot became empty-from-start, find(${x.fnd}) would stop there and report “not found”.`,
      steps: [
        `Probe for ${x.rem}: ${findOpen(x.cells, x.rem, x.method, x.R).probes.join(' → ')} (found in slot ${x.slot}).`,
        `Slot ${x.slot} becomes DEL (empty-after-removal), not _ (empty-from-start).`,
        'Open addressing never slides other keys back into the hole: their probe sequences start from their own home slots.',
      ],
      answer: fmtCells(x.after),
      next: 'remove = find + mark empty-after-removal. find skips those marks; insert may reuse them.',
      figures: [tableFig(x.after, [x.slot], EMPTIES)],
    },
  };
}

function missingFindQuestion(): Question {
  const x = twoEmptiesScenario();
  const f = findOpen(x.after, x.miss, x.method, x.R);
  const n = f.probes.length;
  const stopAtDel = f.probes.indexOf(x.slot) + 1;
  const { options, answer } = choices([String(n)], [String(stopAtDel), String(n - 1), String(n + 1), String(x.m)].filter((v) => Number(v) > 0), 4);
  return {
    id: uid('hashing'),
    topic: 'hashing',
    points: 4,
    prompt: `${conv(x.method, x.m)} The table was built by inserting ${x.built.join(', ')}, then remove(${x.rem}) was called (table below). ${x.miss} is not in the table. How many slots does find(${x.miss}) examine before it reports “not found”?`,
    figure: tableFig(x.after, [], EMPTIES),
    multi: false,
    options,
    answer,
    hint: 'An unsuccessful search can only stop at one kind of empty slot. Which one?',
    solution: {
      why: `find(${x.miss}) walks its probe sequence, goes past the empty-after-removal slot ${x.slot} (a key used to be there, so ${x.miss} could be further along), and stops at the first empty-from-start slot.`,
      steps: f.probes.map((j, i) => `Probe ${i + 1}: ${probeFormula(x.method, x.miss, i, x.m, x.R)} → ${x.after[j] === null ? 'empty-from-start: stop, not found' : x.after[j] === 'DEL' ? 'empty-after-removal: keep going' : `${x.after[j]}: keep going`}`),
      answer: String(n),
      next: `Stopping at the DEL slot would give ${stopAtDel}, which is the classic mistake. Unsuccessful searches end only at empty-from-start, which is why aging (fewer and fewer empty-from-start slots) makes them slow.`,
      figures: [tableFig(x.after, f.probes)],
    },
  };
}

function reuseQuestion(): Question {
  const x = twoEmptiesScenario();
  const ins = insertOpen(x.after, x.ins, x.method, x.R);
  // the mistake: skipping the DELETE slot and taking the first empty-from-start one
  const nilOnly = (() => {
    for (let i = 0; i < x.m; i++) {
      const j = probe(x.method, x.ins, i, x.m, x.R);
      if (x.after[j] === null) return j;
    }
    return -1;
  })();
  const homeSlot = home(x.ins, x.m);
  const wrong = [nilOnly, homeSlot, (x.slot + 1) % x.m, (homeSlot + 1) % x.m].filter((j) => j >= 0 && j !== ins.at).map((j) => `slot ${j}`);
  const { options, answer } = choices([`slot ${ins.at}`], wrong, 4);
  return {
    id: uid('hashing'),
    topic: 'hashing',
    points: 4,
    prompt: `${conv(x.method, x.m)} The table was built by inserting ${x.built.join(', ')}, then remove(${x.rem}) was called (table below). Where does insert(${x.ins}) put ${x.ins}?`,
    figure: tableFig(x.after, [], EMPTIES),
    multi: false,
    options,
    answer,
    hint: 'insert() takes the first slot on the probe path that holds no key. Does an empty-after-removal slot count?',
    solution: {
      why: `Insert puts the key into the first empty slot of either kind. The empty-after-removal slot ${ins.at} comes first on ${x.ins}'s path, so it is reused. (A careful insert first checks that ${x.ins} isn't already in the table, but the key still goes into that first empty slot.)`,
      steps: ins.probes.map((j, i) => `Probe ${i + 1}: ${probeFormula(x.method, x.ins, i, x.m, x.R)} → ${x.after[j] === 'DEL' ? 'empty-after-removal: reuse it ✔' : x.after[j] === null ? 'empty-from-start: put it here ✔' : `${x.after[j]}: taken, keep going`}`),
      answer: `slot ${ins.at}`,
      next: `Reusing tombstones keeps the table from filling up with them. Skipping it and using slot ${nilOnly} is the trap.`,
      figures: [tableFig(ins.cells, [ins.at])],
    },
  };
}

const BANK: Static[] = [
  {
    prompt: 'What is *direct indexing* (a direct-address table), and when can we use it?',
    right: ['Use the key itself as the array index; only practical when keys are small non-negative integers from a small range (universe)'],
    wrong: [
      'Hash every key with k mod m and resolve collisions by chaining',
      'Store keys in sorted order and binary search for them',
      'Use the key itself as the array index; works well for any keys, such as strings or 64-bit IDs',
    ],
    hint: 'No hash function at all. What has to be true of the keys for “array[key]” to work without wasting space?',
    solution: {
      why: 'Direct addressing stores the record for key k at T[k]. Every operation is O(1) worst case and there are never collisions. The catch: the array needs one slot per *possible* key, so the key universe must be small (e.g. ages 0–150, ASCII codes).',
      steps: ['Keys 0..U−1 → array of size U.', 'If U is huge (all 9-digit SSNs) but you store only 1,000 keys, almost all slots are wasted → use hashing instead to map the big universe into m ≈ N slots.'],
      answer: 'The first one',
      next: 'Hashing = direct indexing after squeezing the key universe into m slots with h(k). The squeeze is what causes collisions.',
    },
  },
  {
    prompt: 'Which properties make a hash function *good*? Select all that apply.',
    right: ['Deterministic: the same key always gives the same index', 'Spreads keys uniformly over all m slots', 'Fast to compute, O(1) for a fixed-size key'],
    wrong: ['Never produces collisions', 'Returns the index of the key in the table if it is present'],
    multi: true,
    hint: 'Collisions are unavoidable when the universe of keys is bigger than m (pigeonhole).',
    solution: {
      why: 'A hash function maps key → index. It must be repeatable (or find() would look in the wrong place), cheap (or O(1) is a lie), and spread keys evenly (so chains/probe runs stay short).',
      steps: ['“Never collides” is impossible once there are more possible keys than slots.', 'It doesn’t look in the table at all; it just computes a number.'],
      answer: 'The first three',
      next: 'Bad hash (e.g. h(k) = 0, or k mod 10 for keys ending in 0) → everything collides → operations degrade to O(N).',
    },
  },
  {
    prompt: 'What happens to a hash table’s performance if the hash function is very bad, e.g. every key hashes to the same index?',
    right: ['insert/find/remove degrade to O(N): chaining builds one long list, open addressing builds one long cluster'],
    wrong: ['Nothing; hash tables are always O(1)', 'The table automatically picks a new hash function', 'Only insert slows down; find stays O(1)'],
    hint: 'Where do all N keys go?',
    solution: {
      why: 'The O(1) average depends on keys spreading out. If everything lands in one slot, chaining has one chain of length N and open addressing must probe through up to N occupied slots.',
      steps: ['Chaining: find walks a list of N → O(N).', 'Open addressing: each new key probes past all earlier ones → O(N) per op, O(N²) to insert N keys.'],
      answer: 'The first one',
      next: 'Hash table worst case = O(N) for every operation. Average O(1) assumes a good hash and bounded λ.',
    },
  },
  {
    prompt: 'A hash table stores <key, satellite> pairs. What is the satellite data?',
    right: ['The rest of the record that travels with the key (e.g. a student’s name and GPA stored under their ID); only the key is hashed'],
    wrong: ['A second hash value used for double hashing', 'The index the key was hashed to', 'The empty-after-removal (DELETE) marker left behind after a removal'],
    hint: 'Think dictionary: you look up a word (key) to get its definition.',
    solution: {
      why: 'Hash tables implement a dictionary: look up a record by its key. The key is hashed to find the slot; the satellite data is just carried along and returned by find().',
      steps: ['insert(key, data), find(key) → data, remove(key).'],
      answer: 'The first one',
      next: 'Dictionary operations: insert, remove, find — all by key (value). No ordering operations (min, max, sorted order) are efficient.',
    },
  },
  {
    prompt: 'Which operations does a hash table support efficiently (O(1) average)? Select all that apply.',
    right: ['insert(key)', 'find(key)', 'remove(key)'],
    wrong: ['find the minimum key', 'print all keys in sorted order in O(N)', 'find the k-th smallest key'],
    multi: true,
    hint: 'Hashing deliberately scatters keys. What does that destroy?',
    solution: {
      why: 'Hash tables are for the dictionary operations only. Because a good hash function scatters keys randomly, order information is lost: min/max needs an O(m) scan, sorted output needs a sort.',
      steps: ['Need ordered operations too? Use a balanced BST (O(log N) for everything).'],
      answer: 'insert, find, remove',
      next: 'Hash table vs BST vs heap: dictionary ops O(1) avg vs ordered ops O(log N) vs priority queue ops.',
    },
  },
  {
    prompt: 'What is *primary clustering*, and which collision strategy suffers from it most?',
    right: ['Occupied slots form long contiguous runs; any key that hashes anywhere into a run lands at its end and makes it longer. Linear probing.'],
    wrong: [
      'Keys with the same home slot follow the same probe sequence. Double hashing.',
      'Long chains in one bucket. Chaining with a prime table size.',
      'Occupied slots form long contiguous runs. Quadratic probing.',
    ],
    hint: 'Linear probing steps +1, +1, +1 … What does that do to neighbouring runs?',
    solution: {
      why: 'With linear probing, a run of k occupied slots “catches” any key whose home is in the run, so a run of length k grows with probability (k+1)/m — big runs grow faster and merge. That snowball is primary clustering.',
      steps: ['Quadratic probing jumps away (1, 4, 9 …) so it avoids primary clustering, but keys with the same home still share a path (secondary clustering).', 'Double hashing avoids both.'],
      answer: 'The first one',
      next: 'Linear = primary. Quadratic = secondary. Double = neither (approximates uniform hashing).',
    },
  },
  {
    prompt: 'What is *secondary clustering*?',
    right: ['Keys that hash to the same home slot follow exactly the same probe sequence, so they collide with each other all the way down'],
    wrong: ['Contiguous runs of occupied slots that keep growing', 'Collisions that happen only after the table has been rehashed twice', 'Chains in a chaining table that are longer than 2'],
    hint: 'Compare two keys with h(k₁) = h(k₂) under quadratic probing (exam Q3).',
    solution: {
      why: 'Quadratic probing’s sequence is h(k) + i², which depends only on h(k). Same home → same path. It is milder than primary clustering (keys with *different* homes don’t merge into one run) but still wasteful.',
      steps: ['Double hashing fixes it with a key-dependent step h₂(k).'],
      answer: 'The first one',
      next: 'Uniform hashing = the ideal where every key’s probe sequence is an independent random permutation of 0..m−1.',
    },
  },
  {
    prompt: 'What is the *uniform hashing* assumption used in analyzing open addressing?',
    right: ['Each key is equally likely to have any of the m! permutations of 0..m−1 as its probe sequence'],
    wrong: ['Every slot is probed exactly once by linear probing', 'All keys are uniformly distributed integers', 'Every bucket has the same number of keys at all times'],
    hint: 'It is about probe *sequences*, not single slots.',
    solution: {
      why: 'Under uniform hashing an unsuccessful search takes at most 1/(1 − λ) expected probes. Real methods only approximate it: linear probing produces only m different sequences, quadratic m, double hashing about m² — the closest.',
      steps: ['λ = 0.5 → ≤ 2 probes. λ = 0.9 → ≤ 10 probes. λ → 1 → blows up.'],
      answer: 'The first one',
      next: 'This is why open-addressing tables are kept well below full.',
    },
  },
  {
    prompt: 'In double hashing, probe i = (h₁(k) + i·h₂(k)) mod m. Which requirements must h₂ satisfy? Select all that apply.',
    right: ['h₂(k) must never be 0', 'h₂(k) should be relatively prime to m (easy when m is prime) so the sequence can reach every slot'],
    wrong: ['h₂(k) must equal h₁(k)', 'h₂(k) must be larger than m'],
    multi: true,
    hint: 'What happens to the probe sequence if the step is 0? If the step shares a factor with m?',
    solution: {
      why: 'A step of 0 probes the same slot forever. A step that shares a factor d with m only visits m/d slots. A common choice is h₂(k) = R − (k mod R) with R a prime < m: never 0, and with m prime it is relatively prime to m.',
      steps: ['m = 10, step 5: probes h, h+5, h, h+5 … only 2 slots.', 'm = 11 (prime), any step 1..10 visits all 11 slots.'],
      answer: 'The first two',
      next: 'Prime table sizes help every method: k mod m spreads patterned keys, quadratic reaches ≥ m/2 slots, double hashing reaches all of them.',
    },
  },
  {
    prompt: 'Why does an open-addressing hash table need two kinds of “empty” — empty-from-start (NIL) and empty-after-removal (DELETE)?',
    right: [
      'find() must not stop at a slot whose key was removed, since a later key may have probed past it; it stops only at empty-from-start. insert() may reuse either kind.',
    ],
    wrong: [
      'Empty-from-start slots can hold keys but empty-after-removal slots can never be reused',
      'Empty-after-removal marks slots that are full; empty-from-start marks slots that are empty',
      'Chaining needs them to know which list nodes were freed',
    ],
    hint: 'Insert a, then b collides with a and goes one slot further. Now remove a. What does find(b) see first?',
    solution: {
      why: 'Probe sequences link keys together. If removal reset a slot to empty-from-start, every key that had probed past it would become unreachable. An empty-after-removal marker says “keep looking”.',
      steps: ['find: skip empty-after-removal, stop at empty-from-start or the key.', 'insert: write into the first empty-from-start *or* empty-after-removal slot (after making sure the key isn’t already present).', 'remove: find the key, mark its slot empty-after-removal (DELETE).'],
      answer: 'The first one',
      next: 'Chaining doesn’t need tombstones at all: just unlink the node.',
    },
  },
  {
    prompt: 'An open-addressing table has seen many inserts and removes (“aging”). It holds only a few keys, but find() has become slow. Why, and what fixes it?',
    right: ['The slots are clogged with empty-after-removal (DELETE) markers, which find() must probe past; rehash into a fresh table (which drops all tombstones)'],
    wrong: ['The hash function wears out; pick a new one', 'The keys have changed; re-sort them', 'Nothing — find() is O(1) regardless of tombstones'],
    hint: 'What does find() do when it meets an empty-after-removal slot? What is the only thing that stops an unsuccessful search?',
    solution: {
      why: 'An unsuccessful find stops only at an empty-from-start slot. As the table ages, empty-from-start slots get used up (by keys or tombstones), so probe sequences get long even with few live keys. Effectively λ counts tombstones too.',
      steps: ['Near capacity (keys + empty-after-removal slots ≈ m), unsuccessful finds approach O(m).', 'Rehashing re-inserts only the live keys into a table where every slot is empty-from-start.'],
      answer: 'The first one',
      next: 'Many implementations count empty-after-removal slots into the load factor when deciding to rehash.',
    },
  },
  {
    prompt: 'For a hash table with chaining and load factor λ = N/m, what is the expected cost of find() with a good hash function?',
    right: ['O(1 + λ): O(1) to hash, plus an average chain length of λ'],
    wrong: ['O(log N)', 'O(N) always', 'O(λ²)'],
    hint: 'Hash to the bucket, then walk its chain. How long is the average chain?',
    solution: {
      why: 'Under simple uniform hashing each chain has λ keys on average. find computes h(k) in O(1) then scans the chain.',
      steps: ['If m grows with N (resizing keeps λ ≤ constant), O(1 + λ) = O(1).', 'Worst case (all in one chain) is still O(N).'],
      answer: 'O(1 + λ)',
      next: 'Open addressing (uniform hashing): unsuccessful ≤ 1/(1 − λ), successful ≈ (1/λ)·ln(1/(1 − λ)).',
    },
  },
  {
    prompt: 'When and how should an open-addressing hash table grow?',
    right: ['When λ passes a threshold (e.g. 0.5): allocate a new table of about twice the size (a prime), then re-insert every live key; amortized O(1) per insert'],
    wrong: [
      'When it is 100% full: add one slot and copy keys to the same indices',
      'Never; open addressing tables cannot grow',
      'Every insert: add one slot so λ stays constant',
    ],
    hint: 'Same idea as a dynamic array’s doubling — plus the indices change.',
    solution: {
      why: 'Waiting until full makes operations crawl (1/(1 − λ)). Doubling keeps the total resize work O(N) over N inserts. Keys must be re-inserted because k mod m changes with m.',
      steps: ['Threshold ≈ 0.5 for open addressing (≈ 1 for chaining).', 'New size: next prime ≥ 2m.', 'Re-insert live keys only; empty-after-removal (DELETE) markers disappear.'],
      answer: 'The first one',
      next: 'Growing by +1 would make every insert O(N) → O(N²) total. Doubling → O(N) total.',
    },
  },
  {
    prompt: 'What is a *collision* in a hash table?',
    right: ['Two different keys hash to the same index'],
    wrong: ['The same key is inserted twice', 'The table runs out of memory', 'A probe sequence visits the same slot twice'],
    hint: 'It is about h(k₁) and h(k₂).',
    solution: {
      why: 'A collision is h(k₁) = h(k₂) with k₁ ≠ k₂. Since there are more possible keys than slots, collisions are unavoidable (pigeonhole), so every hash table needs a resolution strategy: chaining or open addressing.',
      steps: ['m = 10: 13 and 23 both → 3.'],
      answer: 'Two different keys hash to the same index',
      next: 'Chaining: share the slot (list). Open addressing: find another slot (probe).',
    },
  },
];

export const hashingQuestions = { removeResultQuestion, missingFindQuestion, reuseQuestion, whereQuestion, sequenceQuestion, findProbesQuestion, chainQuestion, rehashQuestion, loadQuestion, whichMethodQuestion };

export const genHashing = makeTopic('hashing', BANK, [whereQuestion, whereQuestion, sequenceQuestion, findProbesQuestion, removeResultQuestion, missingFindQuestion, reuseQuestion, chainQuestion, rehashQuestion, loadQuestion, whichMethodQuestion], 0.45);

export const HASHING_BANK = BANK;
