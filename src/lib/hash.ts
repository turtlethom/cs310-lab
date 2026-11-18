// Hash table mechanics shared by the question generator and the animated page.
// Conventions (stated in every question):
//   h(k) = k mod m
//   linear:    probe i = (h(k) + i) mod m
//   quadratic: probe i = (h(k) + i²) mod m
//   double:    probe i = (h(k) + i·h₂(k)) mod m, with h₂(k) = R − (k mod R), R a prime < m
//   insert takes the first slot that is NIL or DELETE; find skips DELETE and stops at NIL.
//   chaining inserts at the front of the bucket's list.
import type { OpenCell } from './types';

export type Method = 'linear' | 'quadratic' | 'double';

export const METHOD_NAMES: Record<Method, string> = { linear: 'linear probing', quadratic: 'quadratic probing', double: 'double hashing' };

export const isPrime = (n: number) => {
  if (n < 2) return false;
  for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
  return true;
};
export const nextPrime = (n: number) => {
  let p = Math.max(2, n);
  while (!isPrime(p)) p++;
  return p;
};
/** largest prime strictly less than m (used as R for h₂) */
export const prevPrime = (m: number) => {
  let p = m - 1;
  while (p > 2 && !isPrime(p)) p--;
  return Math.max(2, p);
};

export const home = (k: number, m: number) => ((k % m) + m) % m;
export const h2 = (k: number, R: number) => R - (k % R);

export function probe(method: Method, k: number, i: number, m: number, R = prevPrime(m)) {
  const h = home(k, m);
  if (method === 'linear') return (h + i) % m;
  if (method === 'quadratic') return (h + i * i) % m;
  return (h + i * h2(k, R)) % m;
}

export const probeFormula = (method: Method, k: number, i: number, m: number, R = prevPrime(m)) => {
  const h = home(k, m);
  if (method === 'linear') return `(${h} + ${i}) mod ${m} = ${probe(method, k, i, m, R)}`;
  if (method === 'quadratic') return `(${h} + ${i}²) mod ${m} = ${probe(method, k, i, m, R)}`;
  return `(${h} + ${i}·${h2(k, R)}) mod ${m} = ${probe(method, k, i, m, R)}`;
};

export const sequence = (method: Method, k: number, m: number, n: number, R = prevPrime(m)) => Array.from({ length: n }, (_, i) => probe(method, k, i, m, R));

export type OpenResult = { cells: OpenCell[]; probes: number[]; at: number };

/** Insert into an open-addressing table. at = −1 when no free slot was reached in m probes. */
export function insertOpen(cells: OpenCell[], k: number, method: Method, R = prevPrime(cells.length)): OpenResult {
  const m = cells.length;
  const probes: number[] = [];
  for (let i = 0; i < m; i++) {
    const j = probe(method, k, i, m, R);
    probes.push(j);
    if (cells[j] === null || cells[j] === 'DEL') {
      const next = [...cells];
      next[j] = k;
      return { cells: next, probes, at: j };
    }
  }
  return { cells, probes, at: -1 };
}

/** Find: skip DELETE, stop at NIL. at = index found or −1. */
export function findOpen(cells: OpenCell[], k: number, method: Method, R = prevPrime(cells.length)): { probes: number[]; at: number } {
  const m = cells.length;
  const probes: number[] = [];
  for (let i = 0; i < m; i++) {
    const j = probe(method, k, i, m, R);
    probes.push(j);
    if (cells[j] === k) return { probes, at: j };
    if (cells[j] === null) return { probes, at: -1 };
  }
  return { probes, at: -1 };
}

export function removeOpen(cells: OpenCell[], k: number, method: Method, R = prevPrime(cells.length)): OpenResult {
  const f = findOpen(cells, k, method, R);
  if (f.at < 0) return { cells, probes: f.probes, at: -1 };
  const next = [...cells];
  next[f.at] = 'DEL';
  return { cells: next, probes: f.probes, at: f.at };
}

export function buildOpen(keys: number[], m: number, method: Method, R = prevPrime(m)): OpenCell[] | null {
  let cells: OpenCell[] = Array(m).fill(null);
  for (const k of keys) {
    const r = insertOpen(cells, k, method, R);
    if (r.at < 0) return null;
    cells = r.cells;
  }
  return cells;
}

export function buildChains(keys: number[], m: number): number[][] {
  const chains: number[][] = Array.from({ length: m }, () => []);
  for (const k of keys) chains[home(k, m)].unshift(k);
  return chains;
}

export const liveKeys = (cells: OpenCell[]) => cells.filter((c): c is number => typeof c === 'number');
export const loadFactor = (n: number, m: number) => n / m;
export const fmtLambda = (x: number) => (Math.round(x * 100) / 100).toString();
