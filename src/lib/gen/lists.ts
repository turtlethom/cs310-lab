import type { Question } from '../types';
import { choices, pick, shuffle, uid } from '../util';
import { makeTopic, type Static } from './common';

type Impl = { name: string; ops: Partial<Record<Op, [string, string]>> };
type Op = 'insFront' | 'insBack' | 'remFront' | 'remBack' | 'find' | 'kth' | 'insAfter' | 'delGiven' | 'size';

const OP_TEXT: Record<Op, string> = {
  insFront: 'insert a new element at the front',
  insBack: 'insert a new element at the back (end)',
  remFront: 'remove the front element',
  remBack: 'remove the back (last) element',
  find: 'find an element by value (unsorted)',
  kth: 'access the k-th element by position',
  insAfter: 'insert a new element right after a node, given a pointer to that node',
  delGiven: 'delete a node, given only a pointer to that node (assume it is not the tail)',
  size: 'get the number of elements (no count member is stored)',
};

const IMPLS: Impl[] = [
  {
    name: 'a singly linked list with only a head pointer',
    ops: {
      insFront: ['O(1)', 'new node → next = head; head = new node.'],
      insBack: ['O(N)', 'No tail pointer: walk all N nodes to find the last one.'],
      remFront: ['O(1)', 'head = head->next; delete old head.'],
      remBack: ['O(N)', 'Need the second-to-last node to set its next to nullptr: walk the list.'],
      find: ['O(N)', 'Linear search from head; worst case the item is last or missing.'],
      kth: ['O(N)', 'No random access: follow k next pointers.'],
      insAfter: ['O(1)', 'n->next = p->next; p->next = n; — no walking.'],
      size: ['O(N)', 'Walk and count every node.'],
    },
  },
  {
    name: 'a singly linked list with head and tail pointers',
    ops: {
      insFront: ['O(1)', 'Link before head; update head (and tail if the list was empty).'],
      insBack: ['O(1)', 'tail->next = n; tail = n; — the tail pointer saves the walk.'],
      remFront: ['O(1)', 'head = head->next.'],
      remBack: ['O(N)', 'The tail pointer gives the last node, but we need the node *before* it (to make it the new tail), and singly linked nodes have no prev pointer: walk from head.'],
      find: ['O(N)', 'Linear search.'],
      kth: ['O(N)', 'Follow k next pointers.'],
      delGiven: ['O(1)', 'Use the copy-the-next-node trick: copy next\'s data in, unlink next, delete next. (The plain way, finding the previous node, is O(N).)'],
    },
  },
  {
    name: 'a doubly linked list with head and tail pointers',
    ops: {
      insFront: ['O(1)', 'n->next = head; head->prev = n; head = n.'],
      insBack: ['O(1)', 'n->prev = tail; tail->next = n; tail = n.'],
      remFront: ['O(1)', 'head = head->next; head->prev = nullptr.'],
      remBack: ['O(1)', 'tail = tail->prev; tail->next = nullptr — prev pointers make this O(1).'],
      find: ['O(N)', 'Linear search; prev pointers don\'t help find by value.'],
      kth: ['O(N)', 'Walk from the nearer end — still up to N/2 steps → O(N).'],
      insAfter: ['O(1)', 'Relink four pointers around p.'],
      delGiven: ['O(1)', 'p->prev->next = p->next; p->next->prev = p->prev; delete p.'],
      size: ['O(N)', 'Without a stored count you still have to walk the list.'],
    },
  },
  {
    name: 'a dynamic array (unsorted) that has spare capacity, so no resize is needed',
    ops: {
      insFront: ['O(N)', 'Shift all N elements one slot to the right first.'],
      insBack: ['O(1)', 'arr[count++] = x.'],
      remFront: ['O(N)', 'Shift all remaining elements one slot left.'],
      remBack: ['O(1)', 'count--.'],
      find: ['O(N)', 'Unsorted → linear search.'],
      kth: ['O(1)', 'arr[k] — random access by address arithmetic.'],
    },
  },
  {
    name: 'a sorted array',
    ops: {
      find: ['O(log N)', 'Sorted + random access → binary search.'],
      kth: ['O(1)', 'arr[k].'],
      insFront: ['O(N)', 'Inserting anywhere but the end shifts elements.'],
      remFront: ['O(N)', 'Shift everything left.'],
      remBack: ['O(1)', 'count--.'],
    },
  },
  {
    name: 'a circular array (with front index and count) that has spare capacity',
    ops: {
      insFront: ['O(1)', 'front = (front − 1 + cap) % cap; arr[front] = x; count++.'],
      insBack: ['O(1)', 'arr[(front + count) % cap] = x; count++.'],
      remFront: ['O(1)', 'front = (front + 1) % cap; count-- — no shifting.'],
      remBack: ['O(1)', 'count--.'],
      find: ['O(N)', 'Linear search over the count elements.'],
      kth: ['O(1)', 'arr[(front + k) % cap].'],
    },
  },
];

const RUNTIMES = ['O(1)', 'O(log N)', 'O(N)', 'O(N log N)', 'O(N²)'];

function runtimeQuestion(): Question {
  const impl = pick(IMPLS);
  const op = pick(Object.keys(impl.ops) as Op[]);
  const [ans, why] = impl.ops[op]!;
  const options = RUNTIMES.slice(0, 4);
  return {
    id: uid('lists'),
    topic: 'lists',
    points: 3,
    prompt: `What is the worst-case runtime to ${OP_TEXT[op]} in ${impl.name}? Select the one best answer.`,
    multi: false,
    options,
    answer: [options.indexOf(ans)],
    hint: 'Picture the structure. Can you get to the place you need in a fixed number of steps, or do you have to walk/shift?',
    solution: {
      why: 'Linked lists: O(1) at a position you already have a pointer to, O(N) to walk to anywhere else. Arrays: O(1) access by index, O(N) to shift elements.',
      steps: [why],
      answer: ans,
      next: 'Ask two things: "Do I have a pointer/index to where I need to work?" and "Do I need to shift or walk?"',
    },
  };
}

/** push/pop or enqueue/dequeue sequence → what comes out / what's left */
function sequenceQuestion(): Question {
  const stack = Math.random() < 0.5;
  const vals = shuffle([3, 5, 7, 8, 12, 15, 21, 4, 9]).slice(0, 6);
  const ops: string[] = [];
  const ds: number[] = [];
  const out: number[] = [];
  let vi = 0;
  for (let s = 0; s < 9 && vi < vals.length; s++) {
    if (ds.length && Math.random() < 0.4) {
      out.push(stack ? ds.pop()! : ds.shift()!);
      ops.push(stack ? 'pop()' : 'dequeue()');
    } else {
      ds.push(vals[vi]);
      ops.push(stack ? `push(${vals[vi]})` : `enqueue(${vals[vi]})`);
      vi++;
    }
  }
  if (!out.length) {
    out.push(stack ? ds.pop()! : ds.shift()!);
    ops.push(stack ? 'pop()' : 'dequeue()');
  }
  const askOut = Math.random() < 0.5;
  const fmt = (xs: number[]) => (xs.length ? xs.join(', ') : '(empty)');
  const right = askOut ? fmt(out) : fmt(stack ? [...ds].reverse() : ds);
  const pushed = vals.slice(0, vi);
  const wrong = [
    fmt([...out].reverse()),
    fmt(stack ? ds : [...ds].reverse()),
    fmt(shuffle(out)),
    fmt(pushed.slice(0, out.length)),
    fmt(pushed.slice(-Math.max(1, ds.length))),
    fmt(shuffle(ds)),
  ];
  const { options, answer } = choices([right], wrong, 4);
  const name = stack ? 'LIFO stack' : 'FIFO queue';
  return {
    id: uid('lists'),
    topic: 'lists',
    points: 3,
    prompt: askOut
      ? `Starting with an empty ${name}, these operations run in order: ${ops.join(', ')}. In what order are values removed?`
      : `Starting with an empty ${name}, these operations run in order: ${ops.join(', ')}. What is left, listed from the ${stack ? 'top' : 'front'} to the ${stack ? 'bottom' : 'back'}?`,
    multi: false,
    options,
    answer,
    hint: stack ? 'A stack removes the most recently added value that is still in it.' : 'A queue removes the oldest value that is still in it.',
    solution: {
      why: stack ? 'LIFO: last in, first out — push and pop both work at the top.' : 'FIFO: first in, first out — enqueue at the back, dequeue at the front.',
      steps: traceSteps(ops, stack),
      answer: right,
      next: 'Trace with a written list; for a stack, write the top on the right; for a queue, front on the left.',
    },
  };
}

function traceSteps(ops: string[], stack: boolean): string[] {
  const ds: string[] = [];
  return ops.map((op) => {
    const m = op.match(/\((\d+)\)/);
    let removed = '';
    if (m) ds.push(m[1]);
    else removed = ` → removes ${stack ? ds.pop() : ds.shift()}`;
    return `${op}${removed}   [${stack ? 'bottom … top' : 'front … back'}: ${ds.join(' ') || 'empty'}]`;
  });
}

const BANK: Static[] = [
  {
    prompt: 'A singly linked list has `head` and `tail` pointers. Which code correctly appends a new node `n` (with `n->next == nullptr`) to the end of a *non-empty* list?',
    right: ['tail->next = n;\ntail = n;'],
    wrong: ['tail = n;\ntail->next = n;', 'n->next = head;\nhead = n;', 'tail->next = n;\nn = tail;'],
    hint: 'The order of the two assignments matters. Which node needs its next pointer changed?',
    solution: {
      why: 'The old last node must point to n, and only then does tail move to n.',
      steps: ['tail->next = n;  // old last node links to n', 'tail = n;        // n is the new last node', 'Reversed order would make n point to itself and lose the link from the old tail.', '(If the list could be empty you would also need: if (!head) head = tail = n;)'],
      answer: 'tail->next = n; tail = n;',
      next: 'Link first, then move the pointer. Always ask: "what happens when the list is empty?"',
    },
  },
  {
    prompt: 'Which code correctly removes the first node of a non-empty singly linked list (head pointer only) without leaking memory?',
    right: ['Node* old = head;\nhead = head->next;\ndelete old;'],
    wrong: ['delete head;\nhead = head->next;', 'head = head->next;\ndelete head;', 'head->next = nullptr;\ndelete head;'],
    hint: 'After `delete head`, you may not read `head->next`.',
    solution: {
      why: 'You must save the pointer to the old first node, move head forward, and only then free it.',
      steps: ['`delete head; head = head->next;` reads head->next after the node is deleted (undefined behavior).', '`head = head->next; delete head;` leaks the old head and deletes the new one.', '`head->next = nullptr; delete head;` loses the whole rest of the list.'],
      answer: 'Save old head → advance head → delete old',
      next: 'Pattern: temp = node to delete; fix links around it; delete temp.',
    },
  },
  {
    prompt: 'Which loop correctly visits every node of a singly linked list?',
    right: ['for (Node* p = head; p != nullptr; p = p->next)\n    visit(p->data);'],
    wrong: [
      'for (Node* p = head; p->next != nullptr; p = p->next)\n    visit(p->data);',
      'for (Node* p = head; p != nullptr; p++)\n    visit(p->data);',
      'for (Node* p = head->next; p != nullptr; p = p->next)\n    visit(p->data);',
    ],
    hint: 'Watch for skipping the last node, skipping the first node, and pointer arithmetic on nodes.',
    solution: {
      why: 'Start at head, stop when p becomes nullptr (fell off the end), advance by following next.',
      steps: ['p->next != nullptr stops one early (skips the last node, and crashes on an empty list).', 'p++ treats nodes like an array — nodes are not contiguous.', 'Starting at head->next skips the first node (only right with a dummy head node).'],
      answer: 'p = head; p != nullptr; p = p->next',
      next: 'Traversal: `for (p = head; p; p = p->next)`.',
    },
  },
  {
    prompt: 'In a doubly linked list, node `p` is in the middle (not head or tail). Which code removes `p`?',
    right: ['p->prev->next = p->next;\np->next->prev = p->prev;\ndelete p;'],
    wrong: ['p->prev = p->next;\np->next = p->prev;\ndelete p;', 'p->next->next = p->prev;\np->prev->prev = p->next;\ndelete p;', 'delete p;\np->prev->next = p->next;\np->next->prev = p->prev;'],
    hint: 'The neighbors need to point at each other. Changing p\'s own pointers doesn\'t help anyone.',
    solution: {
      why: 'Unlinking means the node before p skips forward past it, and the node after p skips back past it.',
      steps: ['p->prev->next = p->next;  // left neighbor → right neighbor', 'p->next->prev = p->prev;  // right neighbor → left neighbor', 'delete p;  // last — never use p after delete', 'If p could be head or tail, also update head/tail (or use dummy nodes so it never is).'],
      answer: 'Relink neighbors, then delete',
      next: 'DLL remove: neighbors point at each other, then delete. O(1).',
    },
  },
  {
    prompt: 'Which code inserts node `n` right after node `p` in a doubly linked list, where `p` is not the tail?',
    right: ['n->prev = p;\nn->next = p->next;\np->next->prev = n;\np->next = n;'],
    wrong: ['p->next = n;\nn->prev = p;\nn->next = p->next;\np->next->prev = n;', 'n->next = p;\nn->prev = p->prev;\np->prev->next = n;\np->prev = n;', 'n->prev = p;\nn->next = p->next;\np->next = n;\np->next->prev = n;'],
    hint: 'Don\'t overwrite p->next until you are done using the old value.',
    solution: {
      why: 'Set up n\'s own pointers first, then fix the neighbors. p->next must be overwritten last, because it is how we reach the old next node.',
      steps: ['n->prev = p; n->next = p->next;  // n points into the list', 'p->next->prev = n;  // old next points back to n', 'p->next = n;  // done last', 'The version that starts with `p->next = n;` makes n->next = p->next point n at itself.', 'The version using p->prev inserts *before* p.', 'The version that sets p->next = n before p->next->prev = n makes n->prev = n.'],
      answer: 'n\'s pointers → old next\'s prev → p->next',
      next: 'Rule: set the new node\'s pointers first; overwrite the pointer you use to get around last.',
    },
  },
  {
    prompt: 'A list implemented with a *dummy head node* (a node that holds no data and is always first) has been created. What does an *empty* list look like?',
    right: ['head points to the dummy node, and dummy->next is nullptr'],
    wrong: ['head is nullptr', 'head points to the dummy node, and dummy->next points to itself', 'There is no such thing as an empty list with a dummy node'],
    hint: 'The dummy node is created in the constructor and never removed.',
    solution: {
      why: 'The dummy is always there, so head is never nullptr. "Empty" means there are no real nodes after the dummy.',
      steps: ['Constructor: head = new Node; head->next = nullptr;', 'isEmpty(): return head->next == nullptr;', '(A circular doubly linked list with one sentinel uses dummy->next == dummy instead — different design.)'],
      answer: 'head → dummy, dummy->next == nullptr',
      next: 'Dummy node: every real node has a predecessor, so insert/remove never special-cases the front.',
    },
  },
  {
    prompt: 'Which statements about lists in general are true? Select all correct answers.',
    right: ['A list keeps its elements in some order (first, second, …)', 'A stack is a list where insertions and removals happen at the same end', 'A queue is a list where insertions happen at one end and removals at the other'],
    wrong: ['A list must keep its elements sorted by value', 'A stack must be implemented with a linked list', 'A queue removes the most recently added element first'],
    hint: '"Order" doesn\'t mean "sorted". And the ADT doesn\'t dictate the implementation.',
    solution: {
      why: 'A list is an ordered sequence (positions), not necessarily sorted. Stack (LIFO) and queue (FIFO) are restricted lists. Each can be built on linked lists, static arrays, or dynamic arrays.',
      steps: ['Stack: push/pop at the top.', 'Queue: enqueue at the back, dequeue at the front.', 'The most-recent-first rule is a stack, not a queue.'],
      answer: 'The first three',
      next: 'ADT (what it does) ≠ implementation (how it stores it).',
    },
  },
  {
    prompt: 'A stack is implemented in a *statically allocated* array of capacity 100. What is a consequence compared with a linked-list stack?',
    right: ['push can fail when the array is full, but there is no per-element pointer overhead'],
    wrong: ['push becomes O(N)', 'pop becomes O(N) because elements must shift', 'It can grow forever, like a linked list'],
    hint: 'Where does the top of an array stack live, and what is fixed about a static array?',
    solution: {
      why: 'Array stack: top is arr[count − 1]; push/pop at the end are O(1), no shifting. A static array has a fixed size, so it can be full. Linked lists grow until memory runs out but spend a pointer per node.',
      steps: ['push: arr[count++] = x — O(1) (if not full).', 'pop: count-- — O(1).', 'Dynamic arrays fix "full" by allocating a bigger array (usually double) and copying: that push is O(N), but amortized O(1).'],
      answer: 'Can be full; no pointer overhead',
      next: 'Static array: fixed capacity. Dynamic array: resize by doubling (O(N) copy occasionally). Linked list: grows one node at a time, pointer overhead.',
    },
  },
  {
    prompt: 'A dynamic array doubles its capacity when it is full, copying all elements into the new array. What is the runtime of a single `push_back` in the worst case, and on average over many pushes (amortized)?',
    right: ['Worst case O(N), amortized O(1)'],
    wrong: ['Worst case O(1), amortized O(1)', 'Worst case O(N), amortized O(N)', 'Worst case O(log N), amortized O(1)'],
    hint: 'How often does the copy happen if the capacity doubles each time?',
    solution: {
      why: 'A resize copies all N elements (O(N)), but doubling means it happens only after N, N/2, N/4, … cheap pushes. Total copying over N pushes is about 2N, so the average per push is constant.',
      steps: ['Copies for N pushes: 1 + 2 + 4 + … + N < 2N.', '2N / N pushes = O(1) each on average.'],
      answer: 'Worst O(N), amortized O(1)',
      next: 'Doubling = amortized O(1). Growing by +1 each time would be O(N) per push.',
    },
  },
  {
    prompt: 'A FIFO queue is stored in a singly linked list with head and tail pointers. Where should enqueue and dequeue happen so both are O(1)?',
    right: ['Enqueue at the tail, dequeue at the head'],
    wrong: ['Enqueue at the head, dequeue at the tail', 'Both at the head', 'Both at the tail'],
    hint: 'Which end of a singly linked list can you *remove* from in O(1)?',
    solution: {
      why: 'Removing the tail needs the node before it (O(N) without prev pointers). Removing the head is O(1). Adding at either end is O(1) with a tail pointer.',
      steps: ['dequeue: head = head->next — O(1).', 'enqueue: tail->next = n; tail = n — O(1).', '"Both at one end" would be a stack, not a queue.'],
      answer: 'Enqueue at tail, dequeue at head',
      next: 'Singly linked: removal only at the head is cheap.',
    },
  },
  {
    prompt: 'Which statements about singly vs doubly linked lists are true? Select all correct answers.',
    right: ['A doubly linked node needs more memory (an extra prev pointer)', 'A doubly linked list can be traversed backwards from tail', 'Removing the last node is O(1) in a doubly linked list with a tail pointer'],
    wrong: ['Finding a value is O(log N) in a doubly linked list', 'Accessing the k-th element is O(1) in a doubly linked list', 'A singly linked list cannot have a tail pointer'],
    hint: 'What does the extra prev pointer cost, and what does it buy?',
    solution: {
      why: 'prev costs one pointer per node and buys backwards movement: O(1) remove-at-tail and O(1) delete-given-pointer.',
      steps: ['Search by value is still linear — O(N).', 'No random access in any linked list → k-th element is O(N).', 'Singly linked lists often have a tail pointer (queues!).'],
      answer: 'The first three',
      next: 'prev pointer = more memory, O(1) operations that need the previous node.',
    },
  },
  {
    prompt: 'A list class has members `Node* head; Node* tail; int count;`. Why might it store `count` instead of computing it?',
    right: ['So size() is O(1) instead of O(N)'],
    wrong: ['So insert becomes O(1)', 'So find becomes O(log N)', 'So the list uses less memory'],
    hint: 'What would size() have to do without it?',
    solution: {
      why: 'Without count, size() walks the whole list. Keeping count up to date costs O(1) in each insert/remove.',
      steps: ['count++ on insert, count-- on remove.', 'size() { return count; }'],
      answer: 'size() is O(1)',
      next: 'Storing extra bookkeeping (count, tail) trades a tiny bit of space for faster operations.',
    },
  },
  {
    prompt: 'What is the bug in this function that is meant to free every node of a singly linked list?',
    code: 'void clear() {\n    Node* p = head;\n    while (p != nullptr) {\n        delete p;\n        p = p->next;\n    }\n    head = nullptr;\n}',
    right: ['It reads p->next after p has been deleted'],
    wrong: ['It never frees the last node', 'It should stop at p->next != nullptr', 'It should set tail = head'],
    hint: 'Look at the order of the two statements in the loop.',
    solution: {
      why: 'After delete p, the node\'s memory is gone, so p->next is undefined behavior.',
      steps: ['Fix: Node* next = p->next; delete p; p = next;', '(Also reset tail = nullptr and count = 0 if the class has them.)'],
      answer: 'Uses p->next after delete p',
      next: 'Save the next pointer before deleting.',
    },
  },
];

export const genLists = makeTopic('lists', BANK, [runtimeQuestion, runtimeQuestion, sequenceQuestion], 0.5);
export { runtimeQuestion, sequenceQuestion };
