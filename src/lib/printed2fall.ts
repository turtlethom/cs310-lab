// CS 310 Fall 2026 Exam 2, Version A — question text word for word from
// exams/CS310 Fall 2026 Exam 2 - version-A-KEY.pdf, answers from the highlighted key.
// Superscripts lost in the PDF's text layer are written as N², N⁵. Q13 is marked
// “(Either - Or)” on the key with A and D highlighted, so either one is accepted.
import { build } from './bst';
import type { Question, Topic, TreeNode } from './types';

type P = Omit<Question, 'id' | 'num'> & { n: number; topic: Topic };
const q = (p: P): Question => ({ id: `exam2f-${p.n}`, num: p.n, ...p });
const n = (key: number, left: TreeNode | null = null, right: TreeNode | null = null): TreeNode => ({ key, left, right });

const FIVE =
  'Suppose we analyze the number of basic operations that an algorithm requires, in terms of N. Sometimes the number of operations could be as few as 5. For some inputs and situations it might require as many as 5N+5.';

export const PRINTED2_FALL: Question[] = [
  // ---------------- Algorithm performance ----------------
  q({
    n: 1,
    topic: 'bigo',
    points: 4,
    lead: 'Unless otherwise stated below, N represents the problem size, as usual.\n\nALGORITHM PERFORMANCE',
    multi: false,
    prompt: `${FIVE} Which of the following represents the best way to report the tight upper bound worst case O() of this algorithm? Select the one best answer.`,
    options: ['O(1)', 'O(5)', 'O(N)', 'O(5N)', 'O(N⁵)'],
    answer: [2],
    hint: 'Worst case = the 5N + 5 inputs. Then drop constants and lower-order terms.',
    solution: {
      why: 'The worst case is 5N + 5 operations. The tight bound keeps only the dominant term without its constant: N.',
      steps: ['Worst case: 5N + 5 (the 5 is the best case — ignore it).', '5N + 5 → drop the +5 and the factor 5 → N.', 'O(5N) is the same set, but by convention you drop constants: “best way to report” = O(N).'],
      answer: 'C — O(N)',
      next: 'Tight and conventional: simplest form of the dominant term.',
    },
  }),
  q({
    n: 2,
    topic: 'bigo',
    points: 4,
    multi: true,
    prompt: `${FIVE} Which of the following represents a technically accurate (even if it is not useful or conventional) way to report the worst case O() of this algorithm? Select one or more correct answers.`,
    options: ['O(1)', 'O(5)', 'O(N)', 'O(5N)', 'O(N⁵)'],
    answer: [3, 4],
    hint: 'Any function that grows at least as fast as 5N + 5 is a correct (if loose) upper bound.',
    solution: {
      why: 'O(g) is an upper bound: 5N + 5 is in O(g) whenever g grows at least as fast as N. O(1) and O(5) are the same class (constant) — too small.',
      steps: ['A, B: constant — 5N + 5 eventually exceeds any constant ✘.', 'D: O(5N) = O(N), technically fine but unconventional ✔.', 'E: O(N⁵) — true, just very loose ✔.', 'C: O(N) is also technically accurate — the key highlights only D and E (the “unconventional” ones), since C was the answer to Q1.'],
      answer: 'D and E (per the key)',
      next: 'O(5N) = O(N) = O(N + 7): constants don’t change the class. Bigger classes are still true upper bounds.',
    },
  }),
  q({
    n: 3,
    topic: 'bigo',
    points: 4,
    multi: true,
    prompt: 'Consider the following statement\n● If an algorithm’s runtime performance is worst case O(N²), then on a problem of size N=500, it takes fewer than 500² = 250,000 basic operations to complete.\n\nCircle all correct statements, one or more.',
    options: [
      'This statement is not necessarily true, because N=500 may not be a big enough problem size to guarantee that the upper bound applies',
      'This is true, because 500 is a large problem size and this is the implication of O()',
      'This is not necessarily true, because when the bound applies, N² is not necessarily bigger than the number of basic operations, it is a *multiple* of N² that is bigger than the number of basic operations',
      'This is not necessarily true because “basic operations” is not defined specifically and concretely enough to be able to count',
    ],
    answer: [0, 2],
    hint: 'Recall the definition: f(N) ≤ c·g(N) for all N ≥ n₀. Which two constants could break the statement?',
    solution: {
      why: 'O(N²) means f(N) ≤ c·N² for all N ≥ n₀. Both constants are unknown: n₀ might be bigger than 500 (A), and c might be bigger than 1 (C), e.g. f(N) = 10N² is O(N²) but takes 2,500,000 operations at N = 500.',
      steps: ['A ✔ n₀ could exceed 500.', 'B ✘', 'C ✔ c can be > 1.', 'D ✘ that’s not the reason — basic operations are countable for a given algorithm.'],
      answer: 'A and C',
      next: 'O() says nothing about any specific N: there’s always a hidden c and n₀ (Exam 4 Q18-C, same idea).',
    },
  }),
  q({
    n: 4,
    topic: 'bigo',
    points: 4,
    multi: true,
    prompt: 'Assuming that doSomething() must be called and takes worst case O(1) time, which of the following loops has worst case O(N log N) time complexity? Circle all correct answers, one or more.',
    options: [
      'for (int i = 1; i < N/2; i++)\n      for (int j=1; j < N; j++)\n            doSomething();',
      'for (int i = 1; i < N/2; i *= 2)\n      for (int j=1; j < N; j++)\n            doSomething();',
      'for (int i = N; i > 0; i -= 2)\n      for (int j=N; j >= 1; j /= 2)\n            doSomething();',
      'for (int i = 1; i < N; i += 2)\n      for (int j=1; j <= N; j *= 2)\n            doSomething();',
    ],
    answer: [1, 2, 3],
    hint: 'For each loop: does the counter step by a constant (N/k iterations) or multiply/divide (log N iterations)? Then multiply.',
    solution: {
      why: 'Inner and outer bounds are independent here, so multiply the iteration counts. ++, += 2, −= 2 → about N (or N/2) iterations; *= 2, /= 2 → about log N.',
      figures: [
        {
          kind: 'table',
          head: ['loop', 'outer', 'inner', 'total'],
          rows: [
            ['A', 'i++ to N/2: N/2', 'j++ to N: N', 'N²/2 → O(N²) ✘'],
            ['B', 'i *= 2 to N/2: log N', 'j++: N', 'N log N ✔'],
            ['C', 'i −= 2 from N: N/2', 'j /= 2 from N: log N', 'N log N ✔'],
            ['D', 'i += 2 to N: N/2', 'j *= 2 to N: log N', 'N log N ✔'],
          ],
        },
      ],
      steps: ['A: N/2 · N = O(N²).', 'B: log N · N.', 'C: N/2 · log N.', 'D: N/2 · log N.'],
      answer: 'B, C and D',
      next: 'Adding/subtracting a constant → linear count; multiplying/dividing → log count. Constants like /2 vanish.',
    },
  }),
  q({
    n: 5,
    topic: 'lists',
    points: 4,
    multi: true,
    prompt:
      'Think about the best way to implement the following algorithms on the indicated implementations. Assume that you can keep a data member to track the number of elements in the list, but that there are no additional data members or state beyond that. Considering the best possible implementation, which of the following problems are worst case tight upper bound O(N)? Select all that apply, one or more. Do not select an answer if the tight upper bound is faster *or* slower growing than N.',
    options: [
      'Finding the maximum value in an ordered singly linked list with no tail pointer, where the head points to the smallest element.',
      'Finding the median (“middle most”) of the elements stored in an ordered dynamic array.',
      'Finding an element by value in a doubly linked list with head and tail pointers.',
      'Reversing a singly linked list',
      'Removing the first 1/3rd of the elements from a singly linked list',
    ],
    answer: [0, 2, 3],
    hint: 'For each: can you jump straight to the answer (O(1)), or must you walk the list?',
    solution: {
      why: 'Linked lists must be walked node by node; arrays can jump to an index.',
      steps: [
        'A ✔ the max is at the far end and there’s no tail pointer → walk all N.',
        'B ✘ sorted array: median = A[count/2] → O(1).',
        'C ✔ search by value → O(N) even with both pointers.',
        'D ✔ one pass flipping next pointers → O(N).',
        'E: the key does not mark it. Removing N/3 nodes, each deleted in O(1), adds up to O(N/3) = O(N) if every node has to be deleted, so it is worth asking your instructor about the intended reasoning.',
      ],
      answer: 'A, C and D (per the key)',
      next: 'Know which list operations are O(1) at the ends, O(N) in general, and which become O(1) with an array index.',
    },
  }),
  q({
    n: 6,
    topic: 'bigo',
    points: 4,
    multi: true,
    prompt: 'Suppose we count the number of basic operations that an algorithm takes on a problem of size N, and determine that the number is 2N²logN + 3N + 9 log N. Which of the following sets does this algorithm belong to? Circle all correct answers, remembering that O() does not necessarily imply a tight upper bound.',
    options: ['O(N²logN)', 'O(N²)', 'O(N + log N)', 'O(N³)'],
    answer: [0, 3],
    hint: 'Find the dominant term. Which options grow at least that fast?',
    solution: {
      why: 'The dominant term is 2N² log N. It belongs to every O(g) with g growing at least as fast as N² log N.',
      steps: ['A ✔ tight.', 'B ✘ N² grows slower than N² log N.', 'C ✘ much slower.', 'D ✔ N³ ≥ N² log N for large N (log N < N).'],
      answer: 'A and D',
      next: 'Same shape as Exam 4 Q16.',
    },
  }),
  q({
    n: 7,
    topic: 'bigo',
    points: 4,
    multi: true,
    prompt: 'Suppose I have a problem P with two different algorithms that solve it, A1 and A2. A1 is worst case tight upper bound O(N) and A2 is worst case tight upper bound O(log N). Which of the following is/are true statements. Circle all that are correct, one or more.',
    options: ['A2 might be best case tight upper bound O(N).', 'A2 might be best case tight upper bound O(1)', 'A1 is always tight upper bound best case O(N)', 'A2 might be average case tight upper bound O(N log N)'],
    answer: [1],
    hint: 'best ≤ average ≤ worst, always.',
    solution: {
      why: 'For any one algorithm, best case ≤ average case ≤ worst case. A2’s worst is log N, so its best and average can’t be bigger than that.',
      steps: ['A ✘ best case N > worst case log N, impossible.', 'B ✔ e.g. binary search finding the key at the first middle.', 'C ✘ “always”: A1’s best case could be O(1) (linear search, key first).', 'D ✘ average > worst, impossible.'],
      answer: 'B',
      next: '“Might” needs one example; “always” must hold for every algorithm.',
    },
  }),
  q({
    n: 8,
    topic: 'bigo',
    points: 5,
    multi: true,
    prompt:
      'Which of the following functions is “unique” among the others, in the sense that it does not have another function in the set of choices that grows at the same tight bound O() rate? Some of these are not typical functions that you would find within O() notation, but that’s OK. Select all that apply, one or more. (F and G are not correct answers, so it’s good that the bubble sheet won’t allow you to fill them in!)',
    options: ['O(1)', 'O(2 + log N)', 'O(3N + log N)', 'O(3N²)', 'O(N)', 'O(N + 2)', 'O(1000)'],
    answer: [1, 3],
    hint: 'Simplify each to its tight class, then group them.',
    solution: {
      why: 'Reduce each to its simplest tight class and see which classes appear only once.',
      figures: [{ kind: 'table', head: ['function', 'class'], rows: [['O(1), O(1000)', 'constant (2)'], ['O(2 + log N)', 'log N (1) ✔'], ['O(3N + log N), O(N), O(N + 2)', 'N (3)'], ['O(3N²)', 'N² (1) ✔']] }],
      steps: ['1 and 1000 → both constant.', '2 + log N → log N, alone.', '3N + log N, N, N + 2 → all N.', '3N² → N², alone.'],
      answer: 'B and D',
      next: 'Constants and lower-order terms never change the class.',
    },
  }),

  // ---------------- Lists ----------------
  q({
    n: 9,
    topic: 'lists',
    points: 4,
    lead: 'LISTS',
    multi: false,
    prompt:
      'A FIFO queue is implemented using two LIFO stacks, S1 and S2, each implemented using a singly linked list. The operations are defined as follows:\n  ○ enqueue(x): Push x onto S1.\n  ○ dequeue(): If S2 is empty, transfer all elements from S1 to S2 by repeatedly popping from S1 and pushing onto S2. Then pop and return the top element of S2.\n\nAssume the queue is initially empty and dequeue() is called only when the queue contains at least one element.\n\nWhich of the following statements is true?',
    options: [
      'FIFO order is preserved even if all elements from S1 are transferred to S2 before every dequeue, regardless of whether S2 is empty.',
      'Every dequeue operation takes O(1) worst case time because push and pop operations on linked list based stack take O(1) time.',
      'Any sequence of m queue operations takes O(m) total time, although a single dequeue may take 𝛳(n) (or tight O(n)) time when the queue contains n elements.',
      'Replacing the linked list stacks with dynamic arrays that double in capacity guarantees O(1) worst case time for every dequeue.',
    ],
    answer: [2],
    hint: 'How many times can one element be moved from S1 to S2 over its whole life?',
    solution: {
      why: 'Each element is pushed onto S1 once, moved to S2 once, and popped from S2 once: O(1) work per element in total. So m operations cost O(m) (amortized O(1) each), even though one dequeue that triggers a transfer moves all n elements.',
      steps: [
        'A ✘ transferring while S2 still has items puts newer items on top of older ones → wrong order.',
        'B ✘ the transfer dequeue is Θ(n).',
        'C ✔ amortized analysis.',
        'D ✘ the transfer still moves n items.',
      ],
      answer: 'C',
      next: 'Amortized O(1) = cheap on average over a sequence, occasionally expensive (like vector doubling).',
    },
  }),
  q({
    n: 10,
    topic: 'lists',
    points: 4,
    multi: false,
    prompt: 'A doubly linked list contains at least four nodes. The pointer p points to an interior node, and the following code attempts to remove it:',
    code: 'p->prev->next = p->next;\np->next->prev = p->prev->prev;\ndelete p;',
    after: 'What is the most likely consequence of this code?',
    options: [
      'Forward traversal skips the removed node correctly, but backward traversal may follow an incorrect link.',
      'The list is correctly updated because both neighboring nodes are modified.',
      'The code creates a cycle between the previous and next nodes.',
      'The list loses access to every node following p.',
    ],
    answer: [0],
    hint: 'Line 2 should be `p->next->prev = p->prev;`. Where does it point instead?',
    solution: {
      why: 'Line 1 is right: the forward chain skips p. Line 2 sets the next node’s prev to the node *two* before it, so going backwards skips p’s predecessor.',
      figures: [{ kind: 'table', head: ['', 'A', 'B', 'p (C)', 'D'], rows: [['next', 'B', 'D ✔', '(deleted)', '…'], ['prev', '…', 'A', '(deleted)', 'A ✘ (should be B)']], caption: 'Remove C from A ⇄ B ⇄ C ⇄ D: backwards from D goes D → A, skipping B.' }],
      steps: ['Forward: A → B → D ✔.', 'Backward: D → A ✘ (B is skipped).', 'Correct line: p->next->prev = p->prev;'],
      answer: 'A',
      next: 'Removing from a doubly linked list: prev->next = next; next->prev = prev; delete.',
    },
  }),
  q({
    n: 11,
    topic: 'lists',
    points: 4,
    multi: false,
    prompt: 'Consider this list: `1 -> 2 -> 3 -> 4 -> 5 -> 6 -> 7`.  Suppose we run the code below by executing this statement:',
    code: `head = f(head);

What does the list contain after it completes?

Node* f(Node* p) {
     if (!p || !p->next) return p;
     Node* q = p->next;
     p->next = f(q->next);
     q->next = p;
     return q;
}`,
    options: ['2, 1, 4, 3, 6, 5 (7 is lost)', '7, 6, 5, 4, 3, 2, 1', '2, 1, 4, 3, 6, 5, 7', '2, 4, 6, 1, 3, 5, 7'],
    answer: [2],
    hint: 'f swaps the first two nodes, and recursively handles the rest starting at the third. What does f return for a single node?',
    solution: {
      why: 'Each call swaps a pair (p, q) and links p to the result of handling the rest of the list. The base case returns a lone node (7) unchanged, so nothing is lost.',
      steps: ['f(1): q = 2; 1->next = f(3); 2->next = 1; return 2.', 'f(3): q = 4; 3->next = f(5); return 4.', 'f(5): q = 6; 5->next = f(7); return 6.', 'f(7): 7->next is null → return 7.', 'Result: 2 → 1 → 4 → 3 → 6 → 5 → 7.'],
      answer: 'C',
      next: 'Recursive list code: trust the recursive call to handle “the rest”, then check the base case.',
    },
  }),
  q({
    n: 12,
    topic: 'lists',
    points: 4,
    multi: false,
    prompt: 'Consider a doubly linked list: 10, 20, 30, 40\nThe pointer p points to the node containing 20. The following C++ code executes:',
    code: 'Node* q = new Node{25, nullptr, nullptr};\nq->next = p->next;\nq->prev = p;\np->next = q;',
    after: 'Assume Node has fields data, prev, and next, in that order. Which statement is correct?',
    options: [
      'The node 25 is correctly inserted between 20 and 30.',
      'Forward traversal produces 10, 20, 25, 30, 40, but backward traversal from 40 skips 25.',
      'Forward traversal skips 25, but backward traversal includes it.',
      'The node 30 becomes disconnected from the list.',
    ],
    answer: [1],
    hint: 'Four pointers must change for a doubly linked insert. Count how many this code changes.',
    solution: {
      why: 'The code sets q->next, q->prev and p->next, but never `p->next->prev = q` (30’s prev). 30 still points back to 20.',
      steps: ['Forward: 10 → 20 → 25 → 30 → 40 ✔.', 'Backward: 40 → 30 → 20 → 10 (30->prev is still 20) → 25 skipped.', 'Missing line (before p->next = q): q->next->prev = q;'],
      answer: 'B',
      next: 'Doubly linked insert = 4 pointer writes (compare the alternative final’s insert-after question).',
    },
  }),
  q({
    n: 13,
    topic: 'lists',
    points: 4,
    multi: false,
    anyOf: true,
    prompt: 'In a good doubly linked list implementation of a FIFO queue, with a head pointer but no tail pointer, which end of the queue would you expect  the insert operation to add a new item? (Either - Or)',
    options: ['At the front', 'At the back', 'In the middle', 'Doesn’t matter'],
    answer: [0, 3],
    hint: 'Without a tail pointer, which end can you reach in O(1)? Does a FIFO queue care which end you insert at, as long as you remove at the other?',
    solution: {
      why: 'A FIFO queue needs insert at one end and remove at the other. With only a head pointer, whichever end you choose for insert, one of the two operations has to walk to the back (O(N)), so the choice doesn’t change the overall cost. The key accepts “at the front” or “doesn’t matter”.',
      steps: ['Front: O(1) with the head pointer.', 'Back: O(N) to walk there without a tail.', 'The key marks the question “Either - Or” and highlights A and D; either is accepted here.'],
      answer: 'A or D (either accepted)',
      next: 'In practice, keep a tail pointer: enqueue at the back, dequeue at the front, both O(1).',
    },
  }),
  q({
    n: 14,
    topic: 'lists',
    points: 4,
    multi: false,
    prompt: 'Consider the following singly linked list: 1 -> 2 -> 3 -> 4 -> 5 -> 6 -> nullptr\nAfter calling `modify(head)`, the caller traverses the list using its original head pointer. What sequence is printed?',
    code: `void modify(Node* head) {
      Node* p = head;

      while (p != nullptr && p->next != nullptr) {
      Node* q = p->next;
      p->next = q->next;
      q->next = head;
      head = q;
      p = p->next;
      }
 }`,
    options: ['6, 5, 4, 3, 2, 1', '1, 3, 5', '1, 2, 3, 4, 5, 6', '2, 4, 6, 1, 3, 5'],
    answer: [1],
    hint: '`head` is passed by value — the caller’s head still points to node 1. Follow the next pointers from node 1 after the loop.',
    solution: {
      why: 'The function rewires the nodes, but `head` is a copy, so the caller still starts at node 1. The loop unlinks every even node from the 1 → 3 → 5 chain (and builds a separate chain 6 → 4 → 2 → 1 that the caller never sees from the start).',
      figures: [{ kind: 'table', head: ['p', 'q', 'p->next =', 'q->next =', 'local head'], rows: [['1', '2', '3', '1', '2'], ['3', '4', '5', '2', '4'], ['5', '6', 'null', '4', '6']] }],
      steps: ['After the loop: 1 → 3 → 5 → null.', 'The caller’s head = node 1 → prints 1, 3, 5.', 'If head were passed as Node*& (reference), the caller would see 6, 4, 2, 1, 3, 5.'],
      answer: 'B',
      next: 'Pointer passed by value: changes to *what it points to* are visible, changes to *the pointer itself* aren’t.',
    },
  }),
  q({
    n: 15,
    topic: 'lists',
    points: 4,
    multi: false,
    prompt: 'A doubly linked list contains the following nodes:\n\n10, 20, 30, 40, 50\n\nThe head pointer points to 10, and the tail pointer points to 50. A programmer wants to move the existing node containing 30 to the end of the list, without creating or deleting any nodes. Which of the following correctly describes the pointer updates required?',
    options: [
      'Update 20\'s next pointer to 40, update 40\'s previous pointer to 20, then link 30 after 50 and update tail to 30.',
      'Update 20\'s next pointer to 40, then link 30 after 50 and update tail to 30. No other updates are necessary.',
      'Update 40\'s previous pointer to 20, then link 30 after 50 and update tail to 30. No other updates are necessary.',
      'Update 30\'s next pointer to 50, update 50\'s previous pointer to 30, and update tail to 30.',
    ],
    answer: [0],
    hint: 'Moving = unlink (fix both neighbors) + relink at the end (fix 50, 30, tail).',
    solution: {
      why: 'Unlinking 30 needs both neighbors fixed (20->next and 40->prev). Linking at the end needs 50->next = 30, 30->prev = 50, 30->next = null, tail = 30.',
      steps: ['20->next = 40; 40->prev = 20;  (unlink)', '50->next = 30; 30->prev = 50; 30->next = nullptr; tail = 30;  (append)', 'B and C fix only one neighbor; D doesn’t unlink at all.'],
      answer: 'A',
      next: 'Doubly linked: every unlink touches two neighbors.',
    },
  }),

  // ---------------- Trees ----------------
  q({
    n: 16,
    topic: 'trees',
    points: 5,
    lead: 'TREES',
    multi: true,
    prompt: 'Which of the following are true statements. Circle zero or more letters.',
    options: [
      'If a binary tree is *complete*, then it must also be *perfect*.',
      'If a binary tree is *balanced*, then it must also be *complete*.',
      'If a binary tree is *complete* then it must also be *balanced*.',
      'If a binary tree is *perfect*, then it must also be *complete*.',
    ],
    answer: [2, 3],
    hint: 'Same as Exam 3 Q6. perfect ⇒ complete ⇒ balanced, but not backwards.',
    solution: {
      why: 'Perfect is the strictest; complete allows a partly filled last level (from the left); balanced only limits height differences.',
      figures: [
        { kind: 'tree', root: build([40, 20, 60, 10]), caption: 'Complete, not perfect → A false.' },
        { kind: 'tree', root: n(40, n(20), n(60, n(50), n(70))), caption: 'Balanced, not complete → B false.' },
      ],
      steps: ['A ✘', 'B ✘', 'C ✔', 'D ✔'],
      answer: 'C and D',
      next: 'perfect ⇒ complete ⇒ balanced.',
    },
  }),
  q({
    n: 17,
    topic: 'trees',
    points: 5,
    multi: true,
    prompt: 'Which of the following is/are true statements about Binary Search Trees with N >= 5 nodes. Do not assume anything about the BST that is not stated. Select all that apply, one or more.',
    options: ['The largest element has no right child', 'The largest element could be in the root of the tree.', 'The median element is in the root of the tree', 'Every path from the root to a leaf node contains at least (log₂N - 1) nodes'],
    answer: [0, 1],
    hint: 'Where is the maximum in a BST? And don’t assume the tree is balanced.',
    solution: {
      why: 'The maximum is found by going right until you can’t: it has no right child. It is the root if every other key was inserted after it (all smaller). Nothing forces balance.',
      figures: [{ kind: 'tree', root: build([50, 10, 40, 30, 20]), caption: 'A legal BST: the max (50) is the root, the median (30) is not, and nothing is in the root’s right subtree.' }],
      steps: ['A ✔ a right child would be larger.', 'B ✔ (figure).', 'C ✘ only in a perfectly balanced tree.', 'D ✘ a root with one leaf child on the left and a long chain on the right has a 2-node root-to-leaf path.'],
      answer: 'A and B',
      next: 'Min = leftmost, max = rightmost; the root is whatever was inserted first.',
    },
  }),
  q({
    n: 18,
    topic: 'arraytree',
    points: 5,
    multi: false,
    prompt: 'Suppose a binary tree is stored in an array whose first element is at index 0. Where will the left child, right child, and parent of the node at location 30 be? Select the one correct answer',
    options: ['At nodes 31, 32, and 29', 'At nodes 60, 62, and 15', 'At nodes 61, 62, and 14', 'At nodes 29, 31, and 15'],
    answer: [2],
    hint: 'Root at 0: left 2i + 1, right 2i + 2, parent ⌊(i − 1)/2⌋.',
    solution: {
      why: 'Apply the root-at-0 formulas.',
      steps: ['Left: 2·30 + 1 = 61.', 'Right: 2·30 + 2 = 62.', 'Parent: (30 − 1)/2 = 14 (integer division).', 'B uses the root-at-1 formulas mixed up.'],
      answer: 'C — 61, 62, 14',
      next: 'Root at 1: left 2i, right 2i + 1, parent ⌊i/2⌋.',
    },
  }),
  q({
    n: 19,
    topic: 'trees',
    points: 5,
    multi: false,
    prompt: 'How much extra space is used to store a balanced binary tree when using a linked representation (i.e. nodes with left and right child pointers). Select the one best answer.',
    options: ['O(N) extra space', 'O(1) extra space', 'No extra space', 'O(log N) extra space'],
    answer: [0],
    hint: 'How many pointers does each node carry, beyond its data?',
    solution: {
      why: 'Every node stores two pointers in addition to its data: 2N pointers = O(N) extra (compared with an array, which needs none for a complete tree).',
      steps: ['N nodes × 2 pointers → O(N).', 'Balance doesn’t change that.'],
      answer: 'A',
      next: 'Array representation: no pointer overhead, but only sensible for complete trees.',
    },
  }),
  q({
    n: 20,
    topic: 'balancing',
    points: 4,
    multi: false,
    prompt: 'Which BST operation is not O(log N) on a self-balancing Binary Search Tree? Select the one best answer.',
    options: ['Insert', 'Remove', 'Find', 'Inorder traversal', 'None of the above'],
    answer: [3],
    hint: 'One of these must visit every node.',
    solution: {
      why: 'Insert, remove and find walk one root-to-leaf path: O(log N) when balanced. A traversal visits all N nodes: O(N).',
      steps: ['Traversal: O(N) regardless of shape.'],
      answer: 'D',
      next: 'Any “visit everything” operation is at least O(N).',
    },
  }),
  q({
    n: 21,
    topic: 'trees',
    points: 5,
    multi: false,
    prompt: 'Which of the following signatures is best for a public member function on a C++ BST class that stores strings? Select the one best answer.',
    options: ['`bool insert(BSTNode n)`', '`bool insert(BSTNode *nptr)`', '`bool insert(std::string s)`', '`bool insert()`'],
    answer: [2],
    hint: 'Should users of the BST class have to know that nodes exist?',
    solution: {
      why: 'A public interface takes the *value* the user cares about. Nodes are an internal implementation detail (encapsulation); the class creates them itself.',
      steps: ['A, B expose the node type to callers.', 'C ✔ the caller passes a string.', 'D has nothing to insert.', '(`const std::string &s` would be even better — no copy.)'],
      answer: 'C',
      next: 'Public functions take and return values; private helpers can take Node pointers (e.g. a recursive insert(Node*&, const std::string&)).',
    },
  }),
  q({
    n: 22,
    topic: 'trees',
    points: 5,
    multi: true,
    prompt: 'If we build a regular (not self balancing) BST with N > 3 nodes, by repeated insertion of elements, and we do not execute any remove operations, which item might reside at the root of the tree? Select all that apply, one or more.',
    options: ['The last element that was inserted', 'The first element that was inserted', 'The largest element that was inserted'],
    answer: [1, 2],
    hint: 'New keys are always added as leaves. Does the root ever change?',
    solution: {
      why: 'Without balancing or removal, the root is set once — by the first insert — and never changes. New keys become leaves, so the last one inserted (with N > 3) is not the root. The first one inserted could be the largest.',
      steps: ['A ✘ the last insert becomes a leaf.', 'B ✔ always.', 'C ✔ if the largest was inserted first.'],
      answer: 'B and C',
      next: 'Insertion order fixes the shape; sorted order → a stick.',
    },
  }),
  q({
    n: 23,
    topic: 'trees',
    points: 5,
    multi: false,
    prompt: 'If we add one level to the bottom of a perfect tree with k nodes, to make another perfect tree, exactly how many nodes will the new tree have? Select the one best answer.',
    options: ['k + 1', 'k + N', 'k + log k', '2k + 1'],
    answer: [3],
    hint: 'Try it: perfect trees have 1, 3, 7, 15 nodes.',
    solution: {
      why: 'A perfect tree with k nodes has (k + 1)/2 leaves; each gets 2 children, so the new level has k + 1 nodes: total k + (k + 1) = 2k + 1.',
      steps: ['1 → 3 → 7 → 15: each is 2k + 1.', 'Formula: 2^(h+1) − 1 nodes.'],
      answer: 'D — 2k + 1',
      next: 'Each level of a perfect tree has one more node than all the levels above it combined.',
    },
  }),
];

export const PRINTED2_FALL_TOTAL = PRINTED2_FALL.reduce((s, x) => s + x.points, 0);
