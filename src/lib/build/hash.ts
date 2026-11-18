// "Build it yourself" open addressing with the two kinds of empty slot:
//   empty-from-start   (NIL, stored as null): nothing was ever here
//   empty-after-removal (DELETE, stored as 'DEL'): a key used to be here
// At every probe the learner decides what happens: keep probing, found, not found, insert here,
// or (for remove) which kind of empty to leave behind.
import { buildOpen, findOpen, insertOpen, METHOD_NAMES, prevPrime, probe, probeFormula, removeOpen, type Method } from '../hash';
import type { OpenCell } from '../types';
import { distinct, randInt } from '../util';
import { mcq, type Mcq } from './quiz';

export const EFS = 'empty-from-start';
export const EAR = 'empty-after-removal';

export type HOp = { op: 'insert' | 'find' | 'remove'; key: number };
export type HMove = 'next' | 'found' | 'notfound' | 'here' | 'markDel' | 'markNil';
export type HResult = HOp & { probes: number; at: number };

export type HBState = {
  m: number;
  method: Method;
  R: number;
  /** keys inserted to build the starting table */
  built: number[];
  cells: OpenCell[];
  ops: HOp[];
  /** index of the current operation */
  k: number;
  /** probe number within the current operation */
  i: number;
  /** slots examined so far in the current operation */
  trail: number[];
  done: boolean;
  results: HResult[];
  log: string[];
};

/**
 * A table plus four operations that each hit one of the rules:
 * remove(v) in the middle of someone's probe path, find(t) past that DELETE,
 * find(c) for a missing key (past the DELETE, stops at empty-from-start), insert(d) reusing the DELETE.
 */
export function makeHashTask(method: Method = 'linear', m = 11): HBState {
  for (let tries = 0; ; tries++) {
    const meth: Method = tries < 3000 ? method : 'linear';
    const size = tries < 3000 ? m : 11;
    const R = prevPrime(size);
    const keys = distinct(randInt(5, 6), 1, 99);
    const built = buildOpen(keys, size, meth, R);
    if (!built) continue;
    const slot = (x: number) => built.indexOf(x);
    // the victim sits on another key's probe path
    const pairs = keys.flatMap((v) => keys.filter((t) => t !== v && findOpen(built, t, meth, R).probes.includes(slot(v))).map((t) => [v, t] as const));
    if (!pairs.length) continue;
    const [v, t] = pairs[randInt(0, pairs.length - 1)];
    const cells = removeOpen(built, v, meth, R).cells;
    const free = Array.from({ length: 99 }, (_, x) => x + 1).filter((x) => !keys.includes(x));
    // a missing key whose search passes the DELETE and ends at an empty-from-start slot
    const missing = free.filter((c) => {
      const f = findOpen(cells, c, meth, R);
      return f.at < 0 && f.probes.includes(slot(v)) && cells[f.probes[f.probes.length - 1]] === null && f.probes.length >= 3;
    });
    if (!missing.length) continue;
    const c = missing[randInt(0, missing.length - 1)];
    // a new key whose insert reuses the DELETE slot, after at least one occupied slot
    const reuse = free.filter((d) => d !== c && insertOpen(cells, d, meth, R).at === slot(v) && insertOpen(cells, d, meth, R).probes.length >= 2);
    if (!reuse.length) continue;
    const d = reuse[randInt(0, reuse.length - 1)];
    return {
      m: size,
      method: meth,
      R,
      built: keys,
      cells: built,
      ops: [
        { op: 'remove', key: v },
        { op: 'find', key: t },
        { op: 'find', key: c },
        { op: 'insert', key: d },
      ],
      k: 0,
      i: 0,
      trail: [],
      done: false,
      results: [],
      log: [],
    };
  }
}

export const curOp = (s: HBState) => s.ops[s.k];
export const curSlot = (s: HBState) => probe(s.method, curOp(s).key, s.i, s.m, s.R);
export const curFormula = (s: HBState) => probeFormula(s.method, curOp(s).key, s.i, s.m, s.R);

export function hExpected(s: HBState): HMove {
  const { op, key } = curOp(s);
  const c = s.cells[curSlot(s)];
  if (op === 'insert') return c === null || c === 'DEL' ? 'here' : 'next';
  if (c === key) return op === 'find' ? 'found' : 'markDel';
  if (c === null) return 'notfound';
  return 'next';
}

/** a live key whose search would break if slot j became empty-from-start */
function strandedBy(s: HBState, j: number): number | undefined {
  return s.cells.find((x): x is number => typeof x === 'number' && x !== curOp(s).key && findOpen(s.cells, x, s.method, s.R).probes.includes(j) && s.cells.indexOf(x) !== j);
}

export function hCheck(s: HBState, m: HMove): string | null {
  const e = hExpected(s);
  if (m === e) return null;
  const { op, key } = curOp(s);
  const j = curSlot(s);
  const c = s.cells[j];
  const what = c === null ? `${EFS} (nothing was ever stored here)` : c === 'DEL' ? `${EAR} (a key used to be here)` : `holding ${c}`;
  if (m === 'markNil' && e === 'markDel') {
    const x = strandedBy(s, j);
    return x !== undefined
      ? `If this slot became ${EFS}, find(${x}) would stop here and wrongly say “not found”: ${x} was placed by probing past this slot. Leave an ${EAR} marker instead.`
      : `Removal must leave an ${EAR} marker, never ${EFS}: some key placed later might have probed past this slot, and find() stops at ${EFS}.`;
  }
  if (op === 'insert') {
    if (c === 'DEL') return `This slot is ${EAR}. Nothing lives here now, so insert can reuse it: a new key goes into the first empty slot of either kind.`;
    if (c === null) return `This slot is ${EFS}: it’s free, so the key goes here.`;
    return `Slot ${j} is taken by ${c}. Keep probing.`;
  }
  // find / remove
  if (c === 'DEL') {
    if (m === 'notfound') return `This slot is ${EAR}, not ${EFS}. A key used to be here, so ${key} may have been placed further along the path by probing past it. Keep going.`;
    return `This slot is ${EAR}: nothing is stored here now. It isn’t ${key}, and it doesn’t end the search either.`;
  }
  if (c === null) return `This slot is ${EFS}: no key was ever here, so if ${key} were in the table it would have been put here or earlier on its path. The search stops: not found.`;
  if (c === key) return op === 'find' ? `Slot ${j} holds ${key}. Found it.` : `Slot ${j} holds ${key}. Found it; now what does remove leave behind?`;
  return `Slot ${j} is ${what}, not ${key}. An occupied slot never ends a search. Keep probing.`;
}

export function hApply(s: HBState, m: HMove): HBState {
  const { op, key } = curOp(s);
  const j = curSlot(s);
  const trail = [...s.trail, j];
  if (m === 'next') {
    const c = s.cells[j];
    const why = c === 'DEL' ? `${EAR}, keep going` : `${c}, keep going`;
    return { ...s, i: s.i + 1, trail, log: [...s.log, `${op}(${key}) probe ${s.i}: ${curFormula(s)} → ${why}.`] };
  }
  const cells = [...s.cells];
  let msg = '';
  let at = j;
  if (m === 'found') msg = `${op}(${key}): found in slot ${j} after ${trail.length} probe${trail.length === 1 ? '' : 's'}.`;
  if (m === 'notfound') {
    at = -1;
    msg = `${op}(${key}): slot ${j} is ${EFS} → not in the table (${trail.length} probes).`;
  }
  if (m === 'here') {
    const was = cells[j] === 'DEL' ? `reusing an ${EAR} slot` : `an ${EFS} slot`;
    cells[j] = key;
    msg = `insert(${key}): goes into slot ${j} (${was}) after ${trail.length} probes.`;
  }
  if (m === 'markDel' || m === 'markNil') {
    cells[j] = 'DEL';
    msg = `remove(${key}): found in slot ${j}; it becomes ${EAR} (DEL) so later searches keep going past it.`;
  }
  const results = [...s.results, { op, key, probes: trail.length, at }];
  const k = s.k + 1;
  return { ...s, cells, trail: k < s.ops.length ? [] : trail, i: 0, k: Math.min(k, s.ops.length - 1), done: k >= s.ops.length, results, log: [...s.log, msg] };
}

export function hSolve(s: HBState): HBState {
  let x = s;
  for (let g = 0; !x.done && g < 500; g++) x = hApply(x, hExpected(x));
  return x;
}

export function hashFollowups(s: HBState): Mcq[] {
  const missing = s.results[2];
  const out: Mcq[] = [
    mcq(
      `find(${missing.key}) was not in the table. How many slots did it examine before it could stop?`,
      String(missing.probes),
      [String(missing.probes - 1), String(missing.probes + 1), '1', String(s.m)],
      `It had to go past the ${EAR} slot and stopped only at the first ${EFS} slot on its path: ${missing.probes} slots in all. An unsuccessful search always ends at ${EFS}, never at ${EAR}.`,
    ),
    mcq(
      `Why does open addressing need both ${EFS} and ${EAR}?`,
      `find() stops at ${EFS} but must keep going past ${EAR}, because a key placed later may have probed past the removed one`,
      [`${EAR} slots can never be reused by insert`, `${EFS} slots hold keys that were inserted first`, `Chaining needs them to know which list nodes were freed`],
      `Probe paths chain keys together. Resetting a removed slot to ${EFS} would cut the chain and strand every key behind it. Insert may still reuse either kind of empty slot.`,
    ),
    mcq(
      `After many inserts and removes (“aging”), the table holds few keys but finds are slow. Why?`,
      `Most ${EFS} slots have turned into keys or ${EAR} markers, and unsuccessful finds only stop at ${EFS}`,
      ['The hash function has become less random', `Too many ${EFS} slots slow down the probing`, 'The keys drift away from their home slots over time'],
      `With few ${EFS} slots left, a search for a missing key can run for nearly all m slots. Rehashing re-inserts only the live keys into a fresh table, so every other slot is ${EFS} again.`,
    ),
  ];
  return out;
}

export const methodName = (m: Method) => METHOD_NAMES[m];
