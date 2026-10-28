import type { Figure, Question } from '../types';
import { choices, pick, randInt, uid } from '../util';
import { makeTopic, type Static } from './common';

type Conv = 'count' | 'slot';

const CONV_TEXT: Record<Conv, string> = {
  count:
    'The queue stores `front` (index of the first element) and `count`. enqueue puts the value at `(front + count) % CAP` and does `count++`; dequeue does `front = (front + 1) % CAP; count--`.',
  slot:
    'The queue stores `front` (index of the first element) and `rear` (index of the next free slot, one past the last element). enqueue does `arr[rear] = x; rear = (rear + 1) % CAP`; dequeue does `front = (front + 1) % CAP`. Empty when `front == rear`; full when `(rear + 1) % CAP == front` (one slot is always left empty).',
};

type State = { cells: (number | null)[]; front: number; count: number };

function simulate(conv: Conv, cap: number, start: number, ops: (number | 'D')[]) {
  const s: State = { cells: Array(cap).fill(null), front: start, count: 0 };
  const trace: string[] = [];
  const out: number[] = [];
  for (const op of ops) {
    if (op === 'D') {
      const v = s.cells[s.front]!;
      out.push(v);
      s.cells[s.front] = null;
      s.front = (s.front + 1) % cap;
      s.count--;
      trace.push(`dequeue() → ${v}; front = ${s.front}${conv === 'count' ? `, count = ${s.count}` : ''}`);
    } else {
      const at = (s.front + s.count) % cap;
      s.cells[at] = op;
      s.count++;
      trace.push(
        conv === 'count'
          ? `enqueue(${op}) → index (${s.front} + ${s.count - 1}) % ${cap} = ${at}; count = ${s.count}`
          : `enqueue(${op}) → arr[${at}]; rear = (${at} + 1) % ${cap} = ${(at + 1) % cap}`,
      );
    }
  }
  return { s, trace, out, rear: (s.front + s.count) % cap };
}

function randomOps(conv: Conv, cap: number) {
  const max = conv === 'count' ? cap : cap - 1;
  const ops: (number | 'D')[] = [];
  let n = 0;
  let next = randInt(1, 4) * 10;
  const total = randInt(7, 11);
  // fill most of the way first so the indices wrap around
  const firstFill = randInt(Math.max(2, max - 2), max);
  for (let i = 0; i < firstFill; i++) {
    ops.push(next);
    next += randInt(1, 9);
    n++;
  }
  while (ops.length < total) {
    const canEnq = n < max;
    if (n > 0 && (!canEnq || Math.random() < 0.45)) {
      ops.push('D');
      n--;
    } else {
      ops.push(next);
      next += randInt(1, 9);
      n++;
    }
  }
  return ops;
}

const fig = (st: State, cap: number, conv: Conv, rear: number): Figure => {
  const marks: Record<number, string> = {};
  marks[st.front] = 'front';
  if (conv === 'slot') marks[rear] = marks[rear] ? `${marks[rear]}, rear` : 'rear';
  else if (st.count < cap) marks[rear] = marks[rear] ? `${marks[rear]}, next` : 'next';
  return { kind: 'array', cells: st.cells, marks, caption: `Final state (CAP = ${cap}${conv === 'count' ? `, count = ${st.count}` : ''})` };
};

function simQuestion(): Question {
  const conv: Conv = pick(['count', 'slot']);
  const cap = randInt(5, 8);
  // keep only runs that dequeue at least twice and wrap past the last index
  let start: number, ops: (number | 'D')[], sim: ReturnType<typeof simulate>;
  do {
    start = randInt(0, cap - 1);
    ops = randomOps(conv, cap);
    sim = simulate(conv, cap, start, ops);
  } while (ops.filter((o) => o === 'D').length < 2 || start + ops.filter((o) => o !== 'D').length <= cap || sim.s.count === 0);
  const { s, trace, out, rear } = sim;
  const opText = ops.map((o) => (o === 'D' ? 'dequeue()' : `enqueue(${o})`)).join(', ');
  const setup = `A queue is stored in a circular array of capacity CAP = ${cap} (indices 0–${cap - 1}). ${CONV_TEXT[conv]} Initially the queue is empty with \`front = ${start}\`${conv === 'slot' ? ` and \`rear = ${start}\`` : ' and `count = 0`'}. Then: ${opText}.`;
  const contents = s.cells.length ? Array.from({ length: s.count }, (_, i) => s.cells[(s.front + i) % cap]!) : [];
  const kinds = ['front', 'rear', 'contents', 'next', 'index'] as const;
  const kind = pick(kinds);
  const idx = (n: number) => `${n}`;
  let prompt = '';
  let right = '';
  let wrong: string[] = [];
  let ans = '';
  switch (kind) {
    case 'front':
      prompt = `${setup} What is the value of \`front\` afterwards?`;
      right = idx(s.front);
      wrong = [start, s.front + 1, s.front - 1, out.length, rear, (s.front + 2) % cap].map((x) => idx(((x % cap) + cap) % cap));
      ans = `front = ${s.front}`;
      break;
    case 'rear':
    case 'next':
      prompt =
        conv === 'slot'
          ? `${setup} What is the value of \`rear\` afterwards?`
          : `${setup} At which index would the *next* enqueue store its value?`;
      right = idx(rear);
      wrong = [rear + 1, rear - 1, s.count, s.front, (rear + 2) % cap, ops.filter((o) => o !== 'D').length].map((x) => idx(((x % cap) + cap) % cap));
      ans = conv === 'slot' ? `rear = ${rear}` : `(front + count) % CAP = (${s.front} + ${s.count}) % ${cap} = ${rear}`;
      break;
    case 'contents': {
      prompt = `${setup} What does the queue hold afterwards, from front to back?`;
      const f = (xs: number[]) => (xs.length ? xs.join(', ') : '(empty)');
      right = f(contents);
      const enq = ops.filter((o): o is number => o !== 'D');
      wrong = [f([...contents].reverse()), f(enq.slice(0, contents.length)), f(s.cells.filter((c): c is number => c !== null)), f(enq.slice(-contents.length - 1)), f(contents.slice(1))];
      ans = right;
      break;
    }
    case 'index': {
      const live = s.cells.map((c, i) => (c !== null ? i : -1)).filter((i) => i >= 0);
      const i = pick(live.length ? live : [s.front]);
      const v = s.cells[i];
      prompt = `${setup} Which value is stored at index ${i} as part of the queue (ignore any stale values left behind by dequeue)?`;
      right = v === null ? 'none — that slot is not part of the queue' : `${v}`;
      wrong = [...ops.filter((o): o is number => o !== 'D' && o !== v).map(String), 'none — that slot is not part of the queue'];
      ans = right;
      break;
    }
  }
  const { options, answer } = choices([right], wrong, 5);
  return {
    id: uid('circular'),
    topic: 'circular',
    points: 4,
    prompt,
    multi: false,
    options,
    answer,
    hint: 'Trace each operation and write down front' + (conv === 'count' ? ' and count' : ' and rear') + ' after each one. Remember to wrap with % CAP when an index reaches CAP.',
    solution: {
      why: 'In a circular array, indices wrap around: after the last index (CAP − 1) comes 0. That is what `% CAP` does. Dequeue just moves front forward — nothing shifts, so both ends are O(1).',
      steps: [`Start: front = ${start}${conv === 'count' ? ', count = 0' : `, rear = ${start}`}.`, ...trace],
      answer: ans,
      next: conv === 'count' ? 'With count: back = (front + count) % CAP, full ⇔ count == CAP, empty ⇔ count == 0.' : 'With an empty slot: empty ⇔ front == rear, full ⇔ (rear + 1) % CAP == front, size = (rear − front + CAP) % CAP.',
      figures: [fig(s, cap, conv, rear)],
    },
  };
}

function sizeQuestion(): Question {
  const cap = randInt(6, 12);
  const front = randInt(0, cap - 1);
  const rear = randInt(0, cap - 1);
  const size = (rear - front + cap) % cap;
  const wrong = [rear - front, front - rear, cap - size, size + 1, Math.abs(rear - front) + 1].map(String);
  const { options, answer } = choices([String(size)], wrong, 4);
  return {
    id: uid('circular'),
    topic: 'circular',
    points: 3,
    prompt: `A circular-array queue with CAP = ${cap} uses \`front\` (index of the first element) and \`rear\` (index one past the last element), leaving one slot empty to tell full from empty. If \`front = ${front}\` and \`rear = ${rear}\`, how many elements are in the queue?`,
    multi: false,
    options,
    answer,
    hint: 'Count the steps from front to rear, moving forward and wrapping past index ' + (cap - 1) + '.',
    solution: {
      why: 'Elements occupy front, front+1, … up to (but not including) rear, wrapping around. Adding CAP before % keeps the difference non-negative.',
      steps: [`size = (rear − front + CAP) % CAP = (${rear} − ${front} + ${cap}) % ${cap} = ${size}`],
      answer: String(size),
      next: 'size = (rear − front + CAP) % CAP. front == rear → 0 (empty).',
      figures: [
        {
          kind: 'array',
          cells: Array.from({ length: cap }, (_, i) => ((i - front + cap) % cap < size ? '■' : null)),
          marks: front === rear ? { [front]: 'front, rear' } : { [front]: 'front', [rear]: 'rear' },
          caption: '■ = slots holding queue elements',
        },
      ],
    },
  };
}

function indexQuestion(): Question {
  const cap = randInt(6, 12);
  const front = randInt(Math.floor(cap / 2), cap - 1);
  const i = randInt(1, cap - 2);
  const at = (front + i) % cap;
  const wrong = [front + i, (front + i + 1) % cap, (front - i + cap) % cap, i, (front + i) % (cap - 1)].map(String);
  const { options, answer } = choices([String(at)], wrong, 4);
  return {
    id: uid('circular'),
    topic: 'circular',
    points: 3,
    prompt: `A circular array of capacity ${cap} holds a queue whose first element is at index front = ${front}. At which array index is the element at position ${i} in the queue (position 0 is the front)?`,
    multi: false,
    options,
    answer,
    hint: `Start at ${front} and move forward ${i} steps, wrapping after index ${cap - 1}.`,
    solution: {
      why: 'Logical position i maps to physical index (front + i) % CAP.',
      steps: [`(${front} + ${i}) % ${cap} = ${front + i} % ${cap} = ${at}`],
      answer: String(at),
      next: 'Physical index = (front + i) % CAP. Going backwards: (front − 1 + CAP) % CAP.',
    },
  };
}

const BANK: Static[] = [
  {
    prompt: 'Why is a queue usually stored in a *circular* array rather than a plain array where the front is always index 0?',
    right: ['So dequeue is O(1): front just moves forward instead of shifting every element left'],
    wrong: ['So enqueue becomes O(log N)', 'So the array never needs to be resized', 'So the queue can be searched with binary search'],
    hint: 'What does dequeue cost if the front must stay at index 0?',
    solution: {
      why: 'With front fixed at 0, every dequeue shifts N − 1 elements (O(N)). A circular array lets front move; the space it leaves behind gets reused when rear wraps around to index 0.',
      steps: ['Plain array dequeue: shift all → O(N).', 'Circular: front = (front + 1) % CAP → O(1).', 'Enqueue is O(1) in both (when not full).'],
      answer: 'O(1) dequeue without shifting',
      next: 'Circular array = O(1) at both ends, no shifting, reuses freed slots.',
    },
  },
  {
    prompt: 'A circular-array queue stores only `front` and `rear`, where rear is the index *one past* the last element. Why do many implementations leave one slot permanently empty?',
    right: ['Otherwise front == rear would mean both "empty" and "full", and you could not tell them apart'],
    wrong: ['Because % CAP crashes when rear reaches the last index', 'To make enqueue O(1)', 'Because C++ arrays cannot use their last element'],
    hint: 'Fill every slot and look at where rear ends up.',
    solution: {
      why: 'Empty: front == rear. If you fill all CAP slots, rear wraps all the way around to front again, so front == rear for full too. Leaving one slot empty makes full mean (rear + 1) % CAP == front instead. The alternative is to store a count.',
      steps: ['Empty: front == rear.', 'Full (one slot left empty): (rear + 1) % CAP == front.', 'Usable capacity: CAP − 1.'],
      answer: 'To tell full from empty',
      next: 'Two fixes for the full/empty ambiguity: keep a count, or waste one slot.',
    },
  },
  {
    prompt: 'A circular-array queue uses `front` and `count`. Which are correct? Select all correct answers.',
    right: ['The queue is empty when count == 0', 'The queue is full when count == CAP', 'The next enqueue goes to index (front + count) % CAP'],
    wrong: ['The queue is full when front == count', 'The last element is at index front + count', 'The next enqueue goes to index count % CAP'],
    multi: true,
    hint: 'With a count, you never need a "rear" variable. Where is the slot right after the last element?',
    solution: {
      why: 'The elements are at front, front+1, …, front+count−1 (all % CAP). The next free slot is right after: (front + count) % CAP.',
      steps: ['Last element: (front + count − 1) % CAP — needs % to wrap.', 'All CAP slots usable; full ⇔ count == CAP.'],
      answer: 'The first three',
      next: 'front + count method: back = (front + count) % CAP.',
    },
  },
  {
    prompt: 'A circular array (deque) needs to move `front` one step *backwards* to insert at the front. Which expression is correct for CAP slots, in C++?',
    right: ['front = (front - 1 + CAP) % CAP;'],
    wrong: ['front = (front - 1) % CAP;', 'front = front - 1;', 'front = (front + 1) % CAP;'],
    hint: 'What is (0 − 1) % CAP in C++?',
    solution: {
      why: 'In C++, % of a negative number is negative: (0 − 1) % 8 == −1, an invalid index. Adding CAP first keeps the value non-negative.',
      steps: ['front = 0, CAP = 8: (0 − 1 + 8) % 8 = 7 ✔ (wraps to the last index).', '(0 − 1) % 8 = −1 ✘'],
      answer: '(front − 1 + CAP) % CAP',
      next: 'Forward: (i + 1) % CAP. Backward: (i − 1 + CAP) % CAP.',
    },
  },
  {
    prompt: 'A full circular-array queue (CAP = 8, front = 5) must be resized into a new array of capacity 16. What is the correct way to copy the elements?',
    right: ['Copy the elements in queue order starting from front: new[i] = old[(front + i) % 8] for i = 0…7, then set front = 0'],
    wrong: ['Copy old[i] to new[i] for i = 0…7 and keep front = 5', 'Copy old[i] to new[i + 8] for i = 0…7', 'Only copy the elements from index front to 7'],
    hint: 'After resizing, CAP changes, so the old wrap-around point is no longer where the new array wraps.',
    solution: {
      why: 'The queue wraps around in the old array (indices 5, 6, 7, 0, 1, …). Copying slot-for-slot keeps that break in the middle, which is wrong once CAP is 16. "Unwrap" while copying.',
      steps: ['for (i = 0; i < count; i++) newArr[i] = arr[(front + i) % oldCap];', 'front = 0; rear = count (or keep count); CAP = 16.', 'This copy is O(N).'],
      answer: 'Copy in queue order from front, then front = 0',
      next: 'Resize a circular array = unwrap it into the new array in logical order.',
    },
  },
  {
    prompt: 'What are the runtimes of enqueue and dequeue for a queue in a circular array that has room (no resize)?',
    order: ['enqueue O(1), dequeue O(1)', 'enqueue O(1), dequeue O(N)', 'enqueue O(N), dequeue O(1)', 'enqueue O(log N), dequeue O(log N)'],
    right: ['enqueue O(1), dequeue O(1)'],
    wrong: [],
    hint: 'Neither operation shifts elements.',
    solution: {
      why: 'Both just write/read one slot and update an index with % CAP.',
      steps: ['enqueue: arr[rear] = x; rear = (rear + 1) % CAP.', 'dequeue: x = arr[front]; front = (front + 1) % CAP.'],
      answer: 'Both O(1)',
      next: 'Circular array: O(1) at both ends, O(1) access to the i-th element, O(N) only when resizing or searching.',
    },
  },
];

export const genCircular = makeTopic('circular', BANK, [simQuestion, simQuestion, simQuestion, sizeQuestion, indexQuestion], 0.3);
export { simQuestion };
