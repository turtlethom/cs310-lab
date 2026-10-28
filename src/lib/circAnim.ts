// Circular-array queue as animation steps. The queue is (cells, head, count):
// head is an ever-increasing counter, so front = head % cap. Keeping it unbounded lets the
// picture rotate the front/rear arrows forward past index cap−1 → 0 instead of spinning back.

export type Conv = 'count' | 'slot';

export type CState = { cap: number; cells: (number | null)[]; head: number; count: number };

export type CStep = {
  s: CState;
  /** slot(s) to highlight */
  hl?: number[];
  hlKind?: 'write' | 'read' | 'check';
  formula?: string;
  msg: string;
  /** during a resize: the new array being filled */
  resize?: { cells: (number | null)[]; copied: number };
  /** the operation failed (full / empty) */
  fail?: boolean;
};

export const front = (s: CState) => s.head % s.cap;
/** index one past the last element: "rear" in the empty-slot convention, the next free slot with a count */
export const back = (s: CState) => (s.head + s.count) % s.cap;
export const isFull = (s: CState, c: Conv) => (c === 'count' ? s.count === s.cap : s.count === s.cap - 1);
export const live = (s: CState) => Array.from({ length: s.count }, (_, i) => (s.head + i) % s.cap);
export const contents = (s: CState) => live(s).map((i) => s.cells[i]!);

export const emptyState = (cap: number, start = 0): CState => ({ cap, cells: Array(cap).fill(null), head: start, count: 0 });

const wrapNote = (sum: number, cap: number) =>
  sum >= cap ? ` ${sum} is past the last index (${cap - 1}), so % ${cap} wraps it around to ${sum % cap}.` : '';

export function enqueueSteps(s: CState, x: number, conv: Conv, autoResize: boolean): { steps: CStep[]; result: CState } {
  const steps: CStep[] = [];
  const f = front(s);
  const r = back(s);
  const full = isFull(s, conv);
  steps.push({
    s,
    hlKind: 'check',
    formula: conv === 'count' ? `count == CAP?  →  ${s.count} == ${s.cap}?  ${full ? 'yes' : 'no'}` : `(rear + 1) % CAP == front?  →  (${r} + 1) % ${s.cap} = ${(r + 1) % s.cap} ${full ? '==' : '≠'} ${f}`,
    msg: `enqueue(${x}): first check whether the queue is full. ${full ? 'It is full.' : 'There is room.'}${conv === 'slot' && full ? ' (One slot is always left empty, so that front == rear can only mean "empty".)' : ''}`,
  });
  if (full) {
    if (!autoResize) {
      steps.push({ s, fail: true, msg: `The queue is full, so enqueue(${x}) fails (or throws). Turn on "resize when full" to grow the array instead.` });
      return { steps, result: s };
    }
    const rz = resizeSteps(s, conv);
    steps.push(...rz.steps);
    s = rz.result;
  }
  const idx = back(s);
  const fr = front(s);
  if (conv === 'count') {
    const sum = fr + s.count;
    steps.push({
      s,
      hl: [idx],
      hlKind: 'check',
      formula: `index = (front + count) % CAP = (${fr} + ${s.count}) % ${s.cap} = ${sum} % ${s.cap} = ${idx}`,
      msg: `The next free slot is right after the last element.${wrapNote(sum, s.cap)}`,
    });
    const cells = [...s.cells];
    cells[idx] = x;
    const ns = { ...s, cells, count: s.count + 1 };
    steps.push({ s: ns, hl: [idx], hlKind: 'write', formula: `arr[${idx}] = ${x};  count++  →  count = ${ns.count}`, msg: `${x} is stored at index ${idx}. Nothing else moved: O(1).` });
    return { steps, result: ns };
  }
  const cells = [...s.cells];
  cells[idx] = x;
  const written = { ...s, cells };
  steps.push({ s: written, hl: [idx], hlKind: 'write', formula: `arr[rear] = arr[${idx}] = ${x}`, msg: `rear is the next free slot, so ${x} goes at index ${idx}.` });
  const ns = { ...written, count: s.count + 1 };
  steps.push({
    s: ns,
    hl: [idx],
    hlKind: 'write',
    formula: `rear = (rear + 1) % CAP = (${idx} + 1) % ${s.cap} = ${back(ns)}`,
    msg: `Move rear forward one slot.${wrapNote(idx + 1, s.cap)} No shifting: O(1).`,
  });
  return { steps, result: ns };
}

export function dequeueSteps(s: CState, conv: Conv): { steps: CStep[]; result: CState } {
  const steps: CStep[] = [];
  const f = front(s);
  if (s.count === 0) {
    steps.push({
      s,
      fail: true,
      hlKind: 'check',
      formula: conv === 'count' ? `count == 0?  →  yes` : `front == rear?  →  ${f} == ${back(s)}  yes`,
      msg: 'dequeue(): the queue is empty, so there is nothing to remove (it fails or throws).',
    });
    return { steps, result: s };
  }
  steps.push({
    s,
    hlKind: 'check',
    formula: conv === 'count' ? `count == 0?  →  ${s.count} == 0?  no` : `front == rear?  →  ${f} ≠ ${back(s)}`,
    msg: 'dequeue(): first check that the queue is not empty. It isn\'t.',
  });
  const v = s.cells[f]!;
  steps.push({ s, hl: [f], hlKind: 'read', formula: `x = arr[front] = arr[${f}] = ${v}`, msg: `The front element is at index ${f}: ${v}. This is the oldest value (FIFO).` });
  const ns = { ...s, head: s.head + 1, count: s.count - 1 };
  steps.push({
    s: ns,
    hl: [f],
    hlKind: 'read',
    formula: `front = (front + 1) % CAP = (${f} + 1) % ${s.cap} = ${front(ns)}${conv === 'count' ? `;  count--  →  ${ns.count}` : ''}`,
    msg: `Just move front forward.${wrapNote(f + 1, s.cap)} ${v} is still sitting in memory (grey) but is no longer part of the queue; it will be overwritten later. Nothing shifts: O(1). Returns ${v}.`,
  });
  return { steps, result: ns };
}

export function resizeSteps(s: CState, conv: Conv): { steps: CStep[]; result: CState } {
  const cap2 = s.cap * 2;
  const cells: (number | null)[] = Array(cap2).fill(null);
  const steps: CStep[] = [
    {
      s,
      resize: { cells: [...cells], copied: 0 },
      msg: `Full, so allocate a new array twice as big (CAP ${s.cap} → ${cap2}). We can't copy index-for-index: the queue wraps around in the old array, and ${cap2} would wrap at a different place. Copy in queue order instead, starting at front.`,
    },
  ];
  const f = front(s);
  for (let i = 0; i < s.count; i++) {
    const idx = (f + i) % s.cap;
    cells[i] = s.cells[idx];
    steps.push({
      s,
      hl: [idx],
      hlKind: 'read',
      resize: { cells: [...cells], copied: i + 1 },
      formula: `new[${i}] = old[(front + ${i}) % ${s.cap}] = old[${idx}] = ${s.cells[idx]}`,
      msg: i === 0 ? 'The front element goes to index 0 of the new array.' : `Element ${i} of the queue goes to new[${i}].${f + i >= s.cap ? ' (Its old index wrapped around.)' : ''}`,
    });
  }
  const result: CState = { cap: cap2, cells, head: 0, count: s.count };
  steps.push({
    s: result,
    formula: `front = 0;  ${conv === 'count' ? 'count stays' : 'rear ='} ${s.count};  CAP = ${cap2}`,
    msg: `The queue is "unwrapped": front = 0 and the elements sit in order. The copy was O(N), but doubling means it happens rarely, so enqueue is still amortized O(1).`,
  });
  return { steps, result };
}

/** A random, already-used queue (stale values, front past 0) for practice. */
export function randomState(conv: Conv, nearFull = false): CState {
  const cap = 6 + Math.floor(Math.random() * 4);
  let s = emptyState(cap, Math.floor(Math.random() * cap));
  let v = 10 + Math.floor(Math.random() * 20);
  const max = conv === 'count' ? cap : cap - 1;
  const ops = 6 + Math.floor(Math.random() * 10);
  for (let i = 0; i < ops; i++) {
    if (s.count > 0 && (s.count >= max || Math.random() < 0.4)) s = dequeueSteps(s, conv).result;
    else s = enqueueSteps(s, (v += 1 + Math.floor(Math.random() * 6)), conv, false).result;
  }
  while (nearFull && s.count < max - 1) s = enqueueSteps(s, (v += 3), conv, false).result;
  return s;
}
