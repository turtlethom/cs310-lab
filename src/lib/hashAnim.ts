// Hash table operations as animation steps (chaining and open addressing).
import type { OpenCell } from './types';
import { h2, home, METHOD_NAMES, nextPrime, prevPrime, probe, type Method } from './hash';

export type Mode = 'chain' | Method;

export type HState = { mode: Mode; m: number; cells: OpenCell[]; chains: number[][] };

export type HStep = {
  st: HState;
  /** slot (open) or bucket (chain) in focus */
  cur?: number;
  curKind?: 'check' | 'write' | 'hit' | 'stop' | 'del';
  /** probe trail, in order */
  trail?: number[];
  /** chaining: node position j in bucket cur */
  node?: number;
  formula?: string;
  msg: string;
};

export const empty = (mode: Mode, m: number): HState => ({ mode, m, cells: Array(m).fill(null), chains: Array.from({ length: m }, () => []) });

export const count = (st: HState) => (st.mode === 'chain' ? st.chains.reduce((s, c) => s + c.length, 0) : st.cells.filter((c) => typeof c === 'number').length);
export const dels = (st: HState) => st.cells.filter((c) => c === 'DEL').length;

const R = (st: HState) => prevPrime(st.m);

export function formula(st: HState, k: number, i: number) {
  const m = st.m;
  const h = home(k, m);
  if (st.mode === 'chain' || st.mode === 'linear') return st.mode === 'chain' ? `h(${k}) = ${k} mod ${m} = ${h}` : `(h + i) mod m = (${h} + ${i}) mod ${m} = ${probe('linear', k, i, m)}`;
  if (st.mode === 'quadratic') return `(h + i²) mod m = (${h} + ${i * i}) mod ${m} = ${probe('quadratic', k, i, m)}`;
  return `(h + i·h₂) mod m = (${h} + ${i}·${h2(k, R(st))}) mod ${m} = ${probe('double', k, i, m, R(st))}`;
}

const intro = (st: HState, k: number, op: string) => {
  const h = home(k, st.m);
  const extra = st.mode === 'double' ? ` Step size h₂(${k}) = ${R(st)} − (${k} mod ${R(st)}) = ${h2(k, R(st))}.` : '';
  return `${op}(${k}): h(${k}) = ${k} mod ${st.m} = ${h}.${extra}`;
};

// ---------------- open addressing ----------------
function openWalk(st: HState, k: number, op: 'insert' | 'find' | 'remove'): { steps: HStep[]; result: HState } {
  const method = st.mode as Method;
  const m = st.m;
  const steps: HStep[] = [{ st, formula: `h(${k}) = ${k} mod ${m} = ${home(k, m)}`, msg: intro(st, k, op) }];
  const trail: number[] = [];
  let firstDel = -1;
  for (let i = 0; i < m; i++) {
    const j = probe(method, k, i, m, R(st));
    trail.push(j);
    const c = st.cells[j];
    const f = formula(st, k, i);
    const pre = `Probe ${i}: ${f}. `;
    if (c === k) {
      if (op === 'insert') {
        steps.push({ st, cur: j, curKind: 'hit', trail: [...trail], formula: f, msg: `${pre}${k} is already in slot ${j}. A dictionary keeps one copy of each key, so nothing is inserted.` });
        return { steps, result: st };
      }
      if (op === 'find') {
        steps.push({ st, cur: j, curKind: 'hit', trail: [...trail], formula: f, msg: `${pre}Slot ${j} holds ${k}. Found after ${i + 1} probe${i ? 's' : ''}.` });
        return { steps, result: st };
      }
      const cells = [...st.cells];
      cells[j] = 'DEL';
      const next = { ...st, cells };
      steps.push({ st, cur: j, curKind: 'hit', trail: [...trail], formula: f, msg: `${pre}Found ${k} in slot ${j}.` });
      steps.push({ st: next, cur: j, curKind: 'del', trail: [...trail], formula: f, msg: `Replace it with an empty-after-removal (DELETE) marker, not empty-from-start: other keys may have probed past this slot, and find() must keep going when it sees empty-after-removal.` });
      return { steps, result: next };
    }
    if (c === null) {
      if (op === 'insert') {
        const at = firstDel >= 0 ? firstDel : j;
        const cells = [...st.cells];
        cells[at] = k;
        const next = { ...st, cells };
        steps.push({ st, cur: j, curKind: 'stop', trail: [...trail], formula: f, msg: `${pre}Slot ${j} is empty-from-start (never used)${firstDel >= 0 ? `, so ${k} is definitely not in the table. Reuse the first empty-after-removal slot we passed, slot ${firstDel}.` : '. Empty — put the key here.'}` });
        steps.push({ st: next, cur: at, curKind: 'write', trail: [...trail], formula: f, msg: `${k} stored in slot ${at}${trail.length > 1 ? ` after ${trail.length} probes (${trail.length - 1} collision${trail.length > 2 ? 's' : ''})` : ''}. λ = ${count(next)}/${m}.` });
        return { steps, result: next };
      }
      steps.push({ st, cur: j, curKind: 'stop', trail: [...trail], formula: f, msg: `${pre}Slot ${j} is empty-from-start (never used). If ${k} were in the table, it would have been placed here or earlier on this path. Not found — stop. (${i + 1} probe${i ? 's' : ''})` });
      return { steps, result: st };
    }
    if (c === 'DEL') {
      if (op === 'insert' && firstDel < 0) firstDel = j;
      steps.push({ st, cur: j, curKind: 'check', trail: [...trail], formula: f, msg: `${pre}Slot ${j} is empty-after-removal (a key used to be here). ${op === 'insert' ? 'Remember it as a reusable slot, but keep probing to make sure ' + k + ' isn’t further along.' : 'Don’t stop: keys inserted after it may be further along. Keep probing.'}` });
      continue;
    }
    steps.push({ st, cur: j, curKind: 'check', trail: [...trail], formula: f, msg: `${pre}Slot ${j} holds ${c} → collision, try the next probe.` });
  }
  if (op === 'insert' && firstDel >= 0) {
    const cells = [...st.cells];
    cells[firstDel] = k;
    const next = { ...st, cells };
    steps.push({ st: next, cur: firstDel, curKind: 'write', trail, msg: `No empty-from-start slot on the path, but we passed an empty-after-removal slot: ${k} goes into slot ${firstDel}.` });
    return { steps, result: next };
  }
  steps.push({ st, trail, msg: op === 'insert' ? `Gave up after ${m} probes: ${METHOD_NAMES[method]} never reached an empty slot${method === 'quadratic' ? ' — quadratic probing does not visit every index (exam Q7). Keep λ ≤ ½ and m prime.' : '. Time to rehash.'}` : `Checked ${m} slots without finding ${k} or an empty-from-start slot: not found.` });
  return { steps, result: st };
}

// ---------------- chaining ----------------
function chainWalk(st: HState, k: number, op: 'insert' | 'find' | 'remove'): { steps: HStep[]; result: HState } {
  const b = home(k, st.m);
  const chain = st.chains[b];
  const f = `h(${k}) = ${k} mod ${st.m} = ${b}`;
  const steps: HStep[] = [{ st, cur: b, curKind: 'check', formula: f, msg: `${intro(st, k, op)} Go straight to bucket ${b}${chain.length ? ` (chain of ${chain.length})` : ' (empty)'}.` }];
  if (op === 'insert') {
    const chains = st.chains.map((c, i) => (i === b ? [k, ...c] : c));
    const next = { ...st, chains };
    steps.push({ st: next, cur: b, node: 0, curKind: 'write', formula: f, msg: `Link a new node holding ${k} at the *front* of bucket ${b}’s list: O(1), no matter how long the chain is. (No probing — collisions just share a list.) λ = ${count(next)}/${st.m}${count(next) > st.m ? ' > 1, which chaining allows' : ''}.` });
    return { steps, result: next };
  }
  for (let j = 0; j < chain.length; j++) {
    if (chain[j] === k) {
      steps.push({ st, cur: b, node: j, curKind: 'hit', formula: f, msg: `Node ${j + 1} of the chain holds ${k}. Found.` });
      if (op === 'remove') {
        const chains = st.chains.map((c, i) => (i === b ? c.filter((x) => x !== k) : c));
        const next = { ...st, chains };
        steps.push({ st: next, cur: b, curKind: 'del', formula: f, msg: `Unlink the node from the list. No empty-after-removal marker needed in chaining.` });
        return { steps, result: next };
      }
      return { steps, result: st };
    }
    steps.push({ st, cur: b, node: j, curKind: 'check', formula: f, msg: `Node ${j + 1}: ${chain[j]} ≠ ${k}, follow next.` });
  }
  steps.push({ st, cur: b, curKind: 'stop', formula: f, msg: `Reached the end of the chain: ${k} is not in the table. Cost was O(1 + chain length), on average O(1 + λ).` });
  return { steps, result: st };
}

export function run(st: HState, k: number, op: 'insert' | 'find' | 'remove') {
  return st.mode === 'chain' ? chainWalk(st, k, op) : openWalk(st, k, op);
}

export function liveInOrder(st: HState): number[] {
  if (st.mode === 'chain') return st.chains.flatMap((c) => [...c].reverse());
  return st.cells.filter((c): c is number => typeof c === 'number');
}

export function rehash(st: HState): { steps: HStep[]; result: HState } {
  const m2 = nextPrime(2 * st.m);
  const keys = liveInOrder(st);
  let next = empty(st.mode, m2);
  const steps: HStep[] = [{ st: next, msg: `Rehash: new size = smallest prime ≥ 2·${st.m} = ${m2}. Start from a table where every slot is empty-from-start, then re-insert the ${keys.length} live key${keys.length === 1 ? '' : 's'} one by one (in old-table order)${st.mode !== 'chain' && dels(st) ? `. The ${dels(st)} empty-after-removal (DELETE) marker${dels(st) > 1 ? 's are' : ' is'} simply dropped` : ''}.` }];
  for (const k of keys) {
    const r = run(next, k, 'insert');
    const placed = r.steps[r.steps.length - 1];
    const oldAt = st.mode === 'chain' ? home(k, st.m) : st.cells.indexOf(k);
    steps.push({ ...placed, msg: `${k}: was in ${st.mode === 'chain' ? 'bucket' : 'slot'} ${oldAt} (mod ${st.m}); now h = ${k} mod ${m2} = ${home(k, m2)} → ${st.mode === 'chain' ? 'bucket' : 'slot'} ${placed.cur}${placed.trail && placed.trail.length > 1 ? ` after ${placed.trail.length} probes` : ''}.` });
    next = r.result;
  }
  steps.push({ st: next, msg: `Done: λ dropped from ${count(st)}/${st.m} to ${count(next)}/${m2}. Copying keys to the same index would have been wrong: the indices depend on m (exam Q8). Cost O(N), but it happens rarely, so inserts are still amortized O(1).` });
  return { steps, result: next };
}

export function fill(mode: Mode, m: number, keys: number[]): HState {
  let st = empty(mode, m);
  for (const k of keys) st = run(st, k, 'insert').result;
  return st;
}

/** contiguous runs of occupied (key or DELETE) slots, length ≥ 2, no wrap-around */
export function runs(cells: OpenCell[]): [number, number][] {
  const out: [number, number][] = [];
  let s = -1;
  for (let i = 0; i <= cells.length; i++) {
    const occ = i < cells.length && cells[i] !== null;
    if (occ && s < 0) s = i;
    if (!occ && s >= 0) {
      if (i - s >= 2) out.push([s, i - 1]);
      s = -1;
    }
  }
  return out;
}
