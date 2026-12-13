// CS 310 Spring 2026 Exam 4 (the cumulative final), Version A — question text word for word
// from exams/CS310-spring2026-Exam-4-solution.pdf, answers from the highlighted key.
// Superscripts lost in the PDF's text layer (N3, N2) are written as N³, N². Typos in the
// original ("mickeyHouse", "Dijkastra") are kept.
import { dijkstra, dfs, kruskal } from './graph';
import { fig, G_DFS, G_W } from './graphExamples';
import { build, remove } from './bst';
import type { Question, Topic, TreeNode } from './types';

type P = Omit<Question, 'id' | 'topic' | 'num'> & { n: number; topic: Topic };
const q = (p: P): Question => ({ id: `exam4-${p.n}`, num: p.n, ...p });

const SNACK_LEAD =
  'C++ supports variables that are (i) objects, (ii) pointers to objects, and (iii) references to objects. Suppose we have a class named `Snack` , and an instance of `Snack` named `chips`.';
const MOUSE_LEAD =
  'Assume that class `Mouse` is defined and contains a default constructor, a copy constructor, and a value constructor that takes a single integer argument. Object `mickeyMouse` is declared as follows:';
const ARRAY_LEAD = 'Consider two C++ array variables declared as follows:';
const INCKEY_LEAD =
  'For the next 2 questions, consider a increase-key() function on a Binary Max Heap. The function takes as input an index into the heap, and increases the key stored at that index by some given amount:';

const dW = dijkstra(G_W.g, 'A');
const kW = kruskal(G_W.g);
const dfsD = dfs(G_DFS.g);
const n = (key: number, left: TreeNode | null = null, right: TreeNode | null = null): TreeNode => ({ key, left, right });

const ALL: Question[] = [
  // ---------------- C++ ----------------
  q({
    n: 1,
    topic: 'cpp',
    points: 3,
    multi: false,
    prompt: 'Consider the following program with unspecified function parameter lists (the `/* ???*/` parts):',
    code: `void purple(   /* ??? */ ) { x = 1; y = 2; }
void yellow( /* ??? */ ) { x = 2; y = 1; }
void green(  /* ??? */ ) { x = 1; y = 1; }

int main() {
   int i = 3, j = 4;

   purple(i, j);
   cout << "PURPLE:" << i << j << endl;
   yellow(i, j);
   cout << "YELLOW: " << i << j << endl;
   green(i, j);
   cout << " GREEN: " << i << j << endl;
}

Suppose the program produces the following output:

PURPLE: 3 4
YELLOW: 2 4
 GREEN: 1 1`,
    after: 'select the best choice that must represent the function signatures:',
    options: [
      'void purple(const int &x, const int &y);\nvoid yellow(int &x, const int &y);\nvoid green(int &x, int &y);',
      'void purple(int x, int y);\nvoid yellow(int &x, int &y);\nvoid green(int &x, int &y);',
      'void purple(int x, int y);\nvoid yellow(int &x, int y);\nvoid green(int &x, int &y);',
      'void purple(int &x, int &y);\nvoid yellow(int x, int &y);\nvoid green(int x, int y);',
    ],
    answer: [2],
    hint: 'Read the output line by line. A variable in main changes only if that parameter is a (non-const) reference. Also: can a function assign to a `const int &`?',
    solution: {
      why: 'Pass by value copies the argument, so assigning to the parameter never changes the caller’s variable. Pass by (non-const) reference makes the parameter another name for the caller’s variable, so assigning to it changes the caller. A `const` reference cannot be assigned to at all — it won’t compile.',
      steps: [
        'After purple: i = 3, j = 4 — nothing changed. purple set x = 1, y = 2, so both are by value. (const & would not compile: `x = 1` on a const reference is an error. That rules out A.)',
        'After yellow: i = 2, j = 4. yellow set x = 2 → i changed, so x is `int &`. It set y = 1 but j stayed 4, so y is by value. → `yellow(int &x, int y)`. That rules out B.',
        'After green: i = 1, j = 1. Both changed → `green(int &x, int &y)`.',
        'D makes purple change both (it would print 1 2). Only C matches every line.',
      ],
      answer: 'C',
      next: 'For each output line ask “did the caller’s variable change?” Changed → `&`. Unchanged → by value (const & can’t even be assigned). Same idea as Exam 1 Q7 (callMe).',
    },
  }),
  q({
    n: 2,
    topic: 'cpp',
    points: 3,
    multi: false,
    prompt: 'For C++ objects that contain large amounts of internal private data, which style of parameter passing is most efficient (that is, fastest) to pass such objects to functions? Select the best answer.',
    options: ['Pass by reference', 'Pass by value', 'Pass by const reference', 'Both A and C', 'A, B, and C are equally efficient'],
    answer: [3],
    hint: 'Which styles copy the object, and which only hand over its address? `const` changes what the function may do, not how fast the call is.',
    solution: {
      why: 'Pass by value calls the copy constructor and copies every byte of the object (and for a deep-copy class, every node it owns). Both kinds of reference pass just an address — O(1), no copy. `const` only forbids modification; the cost is the same.',
      steps: ['By value: copies the whole object → slow for big objects.', 'By reference: passes an address → fast.', 'By const reference: passes an address → equally fast, and also protects the object.', 'So A and C tie for fastest.'],
      answer: 'D — both A and C',
      next: 'Big object you only read → `const T &` (fast + safe). Big object you need to change → `T &`. Small built-in types (int, double) → by value is fine.',
    },
  }),
  q({
    n: 3,
    topic: 'cpp',
    points: 3,
    lead: SNACK_LEAD,
    multi: false,
    prompt: 'Which of the following lines of code declares and initializes `chips` as a *pointer*  to a `Snack` object, assuming `lays`  is an existing instance of `Snack`. Select the best answer.',
    options: ['`Snack chips(lays);`', '`Snack *chips = &lays;`', '`Snack chips= *lays;`', '`Snack &chips = lays;`'],
    answer: [1],
    hint: 'A pointer is declared with `*` and holds an address. How do you get the address of `lays`?',
    solution: {
      why: 'In a declaration, `*` means “this variable is a pointer”. In an expression, `&x` means “the address of x”. A pointer to lays must be initialized with lays’s address.',
      steps: [
        'A: `Snack chips(lays);` — a new object, made with the copy constructor.',
        'B: `Snack *chips = &lays;` — pointer, initialized to the address of lays. ✔',
        'C: `*lays` dereferences lays, but lays is an object, not a pointer → compile error.',
        'D: `Snack &chips = lays;` — a reference (another name for lays), not a pointer.',
      ],
      answer: 'B',
      next: 'Declaration: `T *p` = pointer, `T &r` = reference. Expression: `&x` = address of x, `*p` = the thing p points to.',
    },
  }),
  q({
    n: 4,
    topic: 'cpp',
    points: 3,
    multi: false,
    prompt: 'For which kinds of objects should the destructor be called, either explicitly (with an explicit line in the program) or implicitly (that is, automatically by code added by the compiler) in a well written C++ program that exits properly? Select the best answer.',
    options: ['Automatic variables on the stack', 'Global variables in the static area', 'Dynamically-allocated variables on the heap', 'All of the above'],
    answer: [3],
    hint: 'Read carefully: “explicitly *or* implicitly”. Every object’s life ends somehow.',
    solution: {
      why: 'Every object that is constructed should be destroyed exactly once. Stack objects are destroyed automatically when they go out of scope; globals are destroyed automatically when the program exits; heap objects are destroyed when you `delete` them (explicitly). In all three cases a destructor runs.',
      steps: ['Stack (automatic): compiler inserts the destructor call at the end of the scope.', 'Static/global: destroyed automatically after main returns.', 'Heap: destroyed by your `delete` — the “explicit” case.', 'All three → D.'],
      answer: 'D — all of the above',
      next: 'Compare Exam 1 Q20: “which should be destroyed *with delete*?” → only heap. Here the question is “which get a destructor call at all?” → all of them.',
    },
  }),
  q({
    n: 5,
    topic: 'cpp',
    points: 3,
    lead: MOUSE_LEAD,
    leadCode: 'Mouse mickeyHouse;',
    multi: false,
    prompt: 'Select which constructor will be called to create `mp` in each case below. Select the best answer.',
    code: 'Mouse  mp;',
    options: ['Default constructor', 'Value constructor', 'Copy constructor', 'None'],
    answer: [0],
    hint: 'No arguments at all — which constructor takes none?',
    solution: {
      why: 'A declaration with no arguments calls the default constructor.',
      steps: ['`Mouse mp;` → default constructor.', '`Mouse mp(5);` → value constructor (takes an int).', '`Mouse mp(mickeyMouse);` or `Mouse mp = mickeyMouse;` → copy constructor.', '`Mouse *mp;` → None (only a pointer is made, no Mouse).'],
      answer: 'A — default constructor',
      next: 'Watch for `Mouse mp = mickeyMouse;` — it looks like assignment but is a declaration, so it calls the *copy constructor*, not operator=.',
    },
  }),
  q({
    n: 6,
    topic: 'cpp',
    points: 3,
    lead: ARRAY_LEAD,
    leadCode: 'int arrayOne[16];\nint *arrayTwo;',
    multi: false,
    prompt: 'Assuming that `arrayTwo` is allocated to point to an array of the same size as `arrayOne`, how would you assign each element of `arrayOne` into `arrayTwo`?, inside a loop controlled by:',
    code: 'for (int i = 0; i < 16; i++)',
    options: ['`arrayTwo = &arrayOne;`', '`*arrayTwo = arrayOne[i];`', '`arrayTwo[i] = arrayOne[i];`', '`*arrayTwo[i] = &arrayOne[i];`', 'None of the above'],
    answer: [2],
    hint: 'A pointer to the first element can be indexed exactly like an array.',
    solution: {
      why: 'An array name acts as a pointer to its first element, and `p[i]` means `*(p + i)` for any pointer. So you index a heap array the same way as a stack array.',
      steps: [
        'A: changes where arrayTwo points (and has the wrong type) — copies nothing.',
        'B: `*arrayTwo` is always element 0, so every iteration overwrites element 0.',
        'C: element i into element i. ✔',
        'D: `arrayTwo[i]` is an int; `*` on an int is a compile error, and `&arrayOne[i]` is an address.',
      ],
      answer: 'C',
      next: '`p[i] == *(p + i)`. Heap array: `int *a = new int[16];` … `a[i]` … `delete [] a;`',
    },
  }),
  q({
    n: 7,
    topic: 'cpp',
    points: 2,
    multi: true,
    prompt: 'Consider the following C++ program split across four different files.',
    code: `// main.cpp           // A.h              // A.cpp                       // B.h
#include "A.h"        #include "B.h"      #include "A.h"                 void
int main() {          void foo();         #include <iostream>            bar();
    foo();                                void foo() {
    return 0;                                 std::cout << "Hello\\n";
}                                         }`,
    after: 'You want to write a `Makefile` so that when `B.h` changes, both `A.o` and `main.o` are recompiled if necessary. Which of the following dependency lines in a `Makefile` is correct? *Select all (one or more) correct answers.*',
    options: ['`main.o: main.cpp A.h`', '`A.o: A.cpp A.h B.h`', '`main.o: main.cpp A.h B.h`', '`A.o: A.o`'],
    answer: [1, 2],
    hint: 'Follow the #includes. main.cpp includes A.h — and what does A.h include?',
    solution: {
      why: 'A `.o` depends on its `.cpp` and on every header that `.cpp` pulls in, directly *or through another header*. A.h includes B.h, so anything that includes A.h also depends on B.h.',
      steps: [
        'main.cpp → A.h → B.h. So main.o depends on main.cpp, A.h, B.h. C ✔. A leaves out B.h, so a change to B.h would not rebuild main.o ✘.',
        'A.cpp → A.h → B.h. So A.o depends on A.cpp, A.h, B.h. B ✔.',
        'D: a target depending on itself is meaningless.',
      ],
      answer: 'B and C',
      next: 'Makefile line = `target: dependencies` then a tab-indented rule (`g++ -c A.cpp`). List headers included indirectly too.',
    },
  }),

  // ---------------- Lists ----------------
  q({
    n: 8,
    topic: 'lists',
    points: 3,
    multi: false,
    prompt: 'Which of the following list implementations could support O(log N) binary search by value? Select one correct answer.',
    options: [
      'A doubly linked list with a "middle" pointer, with items stored in order by their value',
      'A dynamically allocated C++ array with items stored in order by their value',
      'A statically allocated C++ array that implements a LIFO stack',
      'A FIFO queue stored in a singly linked list with head and tail pointers',
    ],
    answer: [1],
    hint: 'Binary search needs two things: sorted order, and jumping to *any* middle in O(1).',
    solution: {
      why: 'Binary search halves the range each step, so it must reach the middle of *any* sub-range in O(1). Only arrays have O(1) random access. It also needs the items sorted.',
      steps: [
        'A: one middle pointer helps the first step only. The middle of the left half still takes O(N) pointer hops.',
        'B: sorted + array → O(1) to any index → O(log N). ✔',
        'C: an array, but a stack is in push order, not sorted.',
        'D: linked list and not sorted.',
      ],
      answer: 'B',
      next: 'Binary search = sorted + random access (array). Linked lists can’t do it in O(log N).',
    },
  }),
  q({
    n: 9,
    topic: 'lists',
    points: 3,
    multi: false,
    prompt: 'Which of the following most likely best describes the difference between a *deep copy* and a *shallow copy* of a C++ collection object that contains a doubly linked list with head and tail pointers, and a count of the number of list elements? Select the one best answer.',
    options: [
      'A deep copy would copy the head and tail pointers, and the count. A shallow copy would point to the same head and tail nodes, and would also point to the same count variable that is contained in the list being copied.',
      'A deep copy would allocate a new node for each node in the list being copied; the values in the head, tail, next, and prev pointer variables would all be different from the values in the copied node. A shallow copy would copy the head pointer, tail pointer, and count values only, but none of the nodes would be copied.',
      'A shallow copy would construct a brand new doubly linked list with all newly allocated nodes (one per node in the copied list), but it would not copy the values over to the newly constructed list; those values would instead be empty. A deep copy would also construct a new list, but it would copy over the stored values from the copied list.',
      'A shallow copy would create an empty list; head and tail would contain nullptr, and count would be set to 0. A deep copy would construct a brand new doubly linked list with all newly allocated nodes (one per node in the copied list), but it would not copy the values over to the newly constructed list; those values would be empty.',
    ],
    answer: [1],
    hint: 'Shallow = what the compiler-generated copy constructor does: copy each data member as-is (pointers included).',
    solution: {
      why: 'A shallow copy copies the data members bit for bit. The pointers are copied, so both lists share the same nodes — dangerous: deleting one frees the other’s nodes (double delete). A deep copy allocates its own nodes, so all pointer values are new.',
      steps: ['Shallow: head, tail, count copied; nodes shared. That is the compiler default.', 'Deep: walk the original, `new` a node per node, copy each value, link them; new head/tail/next/prev addresses.', 'That’s B. A, C, D describe things no copy routine does.'],
      answer: 'B',
      next: 'Rule of Three: a class that owns heap memory needs a copy constructor, operator= (both deep copy) and a destructor (Exam 1 Q21).',
    },
  }),
  q({
    n: 10,
    topic: 'lists',
    points: 3,
    multi: false,
    prompt: 'Assume you are given a pointer `ptr` to a node in the middle of a singly linked list (not the head or tail). You must delete that node with no access to the head. What is the *best* approach? Select the one best answer.',
    options: [
      'Impossible, we need access to  the previous node',
      'Copy the next node’s data into the node that `ptr` points to, point `ptr->next` past the next node, then delete the next node',
      'Traverse through the list from the beginning until you arrive at a node whose `next` pointer matches `ptr`. Point that node’s `next` pointer to `ptr–>next` and delete the node that `ptr` points to.',
      'Set the current node’s data to `nullptr`.',
      'Copy the previous node’s data into the current node, then delete the previous node',
    ],
    answer: [1],
    hint: 'You can’t reach the previous node. But you *can* reach the next one. What if the node you physically delete isn’t the one ptr points to?',
    solution: {
      why: 'Without the previous node you can’t relink around ptr. Trick: make ptr’s node *become* its successor (copy the data), then unlink and delete the successor, which you can reach.',
      steps: ['Node *nx = ptr->next;', 'ptr->data = nx->data;', 'ptr->next = nx->next;', 'delete nx;', 'C needs the head (not given). E can’t reach the previous node either. D deletes nothing.'],
      answer: 'B',
      next: 'This trick needs a next node — it fails for the tail (which is why the question says “not the tail”). O(1).',
    },
  }),

  // ---------------- Trees ----------------
  q({
    n: 11,
    topic: 'trees',
    points: 3,
    multi: false,
    prompt: 'Which of the following is a necessary and sufficient condition for a binary tree to be a valid BST? Select the one correct answer.',
    options: [
      "Every node's left child is smaller than the node and right child is larger than the node",
      'For every node, all keys in its left subtree are smaller and all keys in its right subtree are larger',
      'The tree is complete and satisfies the heap property',
      'An preorder traversal produces a sorted sequence with no duplicates',
    ],
    answer: [1],
    hint: 'Option A checks only parent–child pairs. Can you draw a tree that passes A but where a grandchild is on the wrong side?',
    solution: {
      why: 'The BST property is about whole *subtrees*, not just children. A tree can pass every parent–child check and still be wrong: in the figure, 15 is the right child of 5 (fine) but sits in 10’s *left* subtree, so a search for 15 goes right at 10 and never finds it.',
      figures: [{ kind: 'tree', root: n(10, n(5, null, n(15)), n(20)), highlight: [10, 5, 15], caption: 'Every child is on the correct side of its parent, but 15 > 10 is in 10’s left subtree → not a BST. A is not sufficient.' }],
      steps: [
        'A: necessary but not sufficient (figure).',
        'B: the definition. ✔',
        'C: that’s a heap.',
        'D: *inorder* (not preorder) of a BST is sorted.',
      ],
      answer: 'B',
      next: 'BST property: everything in the left subtree < node < everything in the right subtree, at every node. Check it with an inorder traversal: sorted ⇔ BST.',
    },
  }),
  q({
    n: 12,
    topic: 'trees',
    points: 3,
    multi: false,
    prompt: 'What is the time complexity of deleting a node with two children in a BST of height h? Select the one correct answer.',
    options: ['O(1)', 'O(log n)', 'O(h)', 'O(n)'],
    answer: [2],
    hint: 'Find the node (walk down), then find its successor (walk down more). How far can you walk?',
    solution: {
      why: 'Every step of BST remove walks one level down: find the node, then go right once and all the way left to its inorder successor, copy it up, and remove the successor (which has at most one child). Total steps ≤ height.',
      figures: [
        { kind: 'tree', root: build([50, 30, 70, 20, 40, 60, 80, 65]), highlight: [50, 70, 60], caption: 'Remove 50 (two children): successor = leftmost node of the right subtree = 60 (path 50 → 70 → 60).' },
        { kind: 'tree', root: remove(build([50, 30, 70, 20, 40, 60, 80, 65]), 50, 'successor'), highlight: [60], caption: 'Copy 60 up into the root, then remove the old 60 (it had one child, 65, which moves up).' },
      ],
      steps: ['Find the node: ≤ h steps.', 'Find the successor: ≤ h more steps.', 'Unlink the successor (0 or 1 child): O(1).', 'O(h) total. O(log n) only if balanced; O(n) if degenerate — O(h) covers both.'],
      answer: 'C — O(h)',
      next: 'All BST operations are O(h). Balanced → h = O(log n). Degenerate (sorted inserts) → h = n.',
    },
  }),
  q({
    n: 13,
    topic: 'trees',
    points: 3,
    multi: true,
    prompt: 'A Binary Search Tree (BST) stores values in the range 100 to 600. Consider the following sequence of keys in the options. Suppose the BST has been unsuccessfully searched for key 300. Which of the following lists nodes in the order in which we could have encountered them in the search? Select all correct answers, one or more.',
    options: ['200, 310, 350, 290, 305', '400, 200, 350, 320, 310', '100, 150, 200, 250, 225', '500, 101, 102, 103, 301'],
    answer: [1, 3],
    hint: 'Keep a window (low, high). Each visited key tightens it: go left → new high, go right → new low. Every later key must fall inside the window.',
    solution: {
      why: 'Searching for 300 goes left at keys > 300 and right at keys < 300. After going left at k, every later key must be < k; after going right at k, every later key must be > k. A sequence is possible only if each key lands inside the window built so far.',
      figures: [
        {
          kind: 'table',
          head: ['option', 'trace (window after each key)', 'ok?'],
          rows: [
            ['A', '200 → right (200,∞) · 310 → left (200,310) · 350 ✘ not < 310', '✘'],
            ['B', '400 → left (−∞,400) · 200 → right (200,400) · 350 → left (200,350) · 320 → left (200,320) · 310 ✔ → left, then null', '✔'],
            ['C', '100 → right · 150 → right · 200 → right · 250 → right (250,∞) · 225 ✘ not > 250', '✘'],
            ['D', '500 → left · 101 → right (101,500) · 102 → right · 103 → right (103,500) · 301 ✔ → left, then null', '✔'],
          ],
        },
      ],
      steps: ['A fails at 350 (must be < 310).', 'B stays inside the window every step ✔.', 'C fails at 225 (must be > 250).', 'D stays inside ✔ (a very unbalanced tree, but legal).'],
      answer: 'B and D',
      next: 'Search-path questions: carry the (low, high) window. One key outside it = impossible.',
    },
  }),
  q({
    n: 14,
    topic: 'trees',
    points: 2,
    multi: false,
    prompt: 'Let *h* be the height of a binary search tree that contains N elements. What is the *best case* runtime complexity for searching for an element in the tree. Select the one best answer.',
    options: ['O(1)', 'O(h)', 'O(log h)', 'O(N)', 'None of the above.'],
    answer: [0],
    hint: 'Best case = the luckiest possible input. Where could the key be?',
    solution: {
      why: 'Best case means the input that makes the algorithm fastest. If the key you search for is at the root, the search ends after one comparison, regardless of N or h.',
      steps: ['Best case: key at the root → 1 comparison → O(1).', 'Worst case: O(h).', 'Don’t confuse “best case” with “balanced tree”.'],
      answer: 'A — O(1)',
      next: 'Best/average/worst are about which *input* you get, not which tree shape is nicest. Best case of find is O(1) for almost every container.',
    },
  }),

  // ---------------- Big-O ----------------
  q({
    n: 15,
    topic: 'bigo',
    points: 4,
    multi: false,
    prompt: 'What is the O() of the following code? Select the one best answer.',
    code: 'int count = 0;\nfor (int i = 1; i <= N; i *= 2)\n       for (int j = 1; j <= i; j++)\n             count++;',
    options: ['O(N logN)', 'O(N)', 'O(logN)', 'O(N²)'],
    answer: [1],
    hint: 'Don’t multiply (outer × inner). Add up the inner loop’s work for each value of i: 1 + 2 + 4 + … + N.',
    solution: {
      why: 'The outer loop runs log N times, but the inner loop does i steps, and i doubles. The total is a geometric series 1 + 2 + 4 + … + N, which is less than 2N.',
      figures: [{ kind: 'table', head: ['i', '1', '2', '4', '8', '…', 'N'], rows: [['inner steps', '1', '2', '4', '8', '…', 'N']], caption: 'Sum = 1 + 2 + 4 + … + N = 2N − 1 = O(N).' }],
      steps: ['Outer: i = 1, 2, 4, …, N → about log₂N + 1 iterations.', 'Inner: i iterations.', 'Total = 1 + 2 + 4 + … + N ≤ 2N → O(N).', '“log N × N” would be wrong because the inner loop is short for most i.'],
      answer: 'B — O(N)',
      next: 'When the inner bound depends on the outer variable, sum it. Doubling series ≈ 2 × last term.',
    },
  }),
  q({
    n: 16,
    topic: 'bigo',
    points: 4,
    multi: true,
    prompt: 'Suppose we count the number of basic operations that Algorithm A incurs, and determine it to be 3N³ + 4N²logN + 3N for the best, average, *and* worst cases. Which of the following are true statements about the runtime complexity of A? Recall that O() does not necessarily mean a tight upper bound, and make note of whether the answer indicates a tight upper bound. Select all of the correct answers, one or more.',
    options: ['A is O(N⁴)', 'A is O(N³) and in this case N³ is a tight upper bound', 'A is O(N² log N)', 'A is O(N)'],
    answer: [0, 1],
    hint: 'O() is an *upper* bound: any function that grows at least as fast as the dominant term works. Which options grow slower than N³?',
    solution: {
      why: 'f(N) = 3N³ + 4N² log N + 3N. Its dominant term is N³. f is O(g) for every g that grows at least as fast as N³; the tight bound is N³ itself.',
      steps: ['A: N⁴ ≥ N³ → O(N⁴) is true (just not tight). ✔', 'B: N³ is the dominant term → tight. ✔', 'C: N² log N grows slower than N³ → false.', 'D: N grows slower → false.'],
      answer: 'A and B',
      next: 'O = “no faster than”. Anything above the tight bound is also a correct (loose) O().',
    },
  }),
  q({
    n: 17,
    topic: 'bigo',
    points: 4,
    multi: false,
    prompt: 'What is the tight upper bound O() of the following code? Select the one best answer.',
    code: 'int count = 0;\nfor (int i = 1; i <= N; i++)\n      for (int j = 1; j <= N; j++)\n             if (i == j)\n                    for (int k = 1; k <= N; k++)\n                          count++;',
    options: ['O(N³)', 'O(N²)', 'O(N³+N)', 'O(N)'],
    answer: [1],
    hint: 'How many (i, j) pairs pass the `if`? Count the `if` checks too.',
    solution: {
      why: 'The `if` is checked N² times (every (i, j) pair). It is true only N times (i = j), and each time the k loop does N steps → N · N = N² more. Total N² + N² = O(N²).',
      steps: ['(i, j) loops: N² iterations, each doing an O(1) comparison → N².', 'i == j happens N times; each runs N steps → N².', 'N² + N² = 2N² → O(N²).', 'O(N³+N) isn’t simplified and isn’t tight.'],
      answer: 'B — O(N²)',
      next: 'Nested loops aren’t automatically multiplied: count how often the inner body really runs.',
    },
  }),
  q({
    n: 18,
    topic: 'bigo',
    points: 4,
    multi: true,
    lead: 'For this question, think theoretically, not intuitively. In other words, consider the formal definition of what O() means. And pay special attention to the use of the terms *always*, *sometimes*, and *never*, in the prospective answers.',
    prompt:
      'If an algorithm is worst case O(N log N) [hint: but not necessarily tight upper bound O(N log N)], which of the following is also a true statement about the algorithm? Select all correct answers, one or more.',
    options: [
      'It might sometimes also be worst case O(log N)',
      'It is always also worst case O(N²)',
      'The number of basic operations that it requires to complete a problem of size N = 1000 is always less than the number of basic operations that every algorithm with a tight upper bound of O(N²) requires',
      'It might sometimes be best case O(N)',
    ],
    answer: [0, 1, 3],
    hint: 'O(N log N) only says “no worse than”. The true cost could be much smaller. And O() says nothing about any particular N.',
    solution: {
      why: 'Worst case O(N log N) means: for some c and n₀, worst-case cost ≤ c·N log N for all N ≥ n₀. It does not say the bound is tight, and it says nothing about constants or small N.',
      steps: [
        'A: the real worst case could be smaller, e.g. binary search is O(N log N) too (loosely). So it *might* be O(log N). ✔',
        'B: N log N ≤ N² for N ≥ 1, so O(N log N) ⇒ O(N²) always. ✔',
        'C: O() hides constants and only applies past n₀. A 1000000·N log N algorithm loses to a 1·N² one at N = 1000. ✘',
        'D: best case ≤ worst case, and it can be much smaller, e.g. a merge sort that first checks “already sorted?” in one O(N) pass is best case O(N), worst case O(N log N). ✔ might.',
      ],
      answer: 'A, B and D',
      next: '“Always” must hold for every algorithm that fits; “might sometimes” needs just one example. O() never compares two algorithms at one specific N.',
    },
  }),
  q({
    n: 19,
    topic: 'lists',
    points: 4,
    multi: true,
    prompt:
      'Which of the following sets of operations cannot all be done in O(1) time. In other words, select the set of operations on the indicated container description if it requires one or more operations to be performed in worse than O(1) time. Assume the operations are well-named (i.e. they do what their name indicates they do). Select all correct answers, one or more.',
    options: [
      '{*enqueue*(value), *dequeue*(value), *find*(value)} on a FIFO *queue*',
      '{*push*(value), *pop*(), *peek*(), *isEmpty*()} on a LIFO *stack*',
      '{*addToFront*(value), *addToBack*(value), *removeFromFront*(), *removeFromBack*()} on a *singly linked list* with `head` and `tail` pointers',
      '{*addToFront*(value), *addToBack*(value), *removeFromFront*(), *removeFromBack*()} on a *doubly linked list* with `head` and `tail` pointers',
    ],
    answer: [0, 2],
    hint: 'Look for the one slow operation in each set. find(value) on a queue? removeFromBack without prev pointers?',
    solution: {
      why: 'A set fails if even one of its operations needs O(N).',
      steps: [
        'A: find(value) must scan the queue → O(N). ✔ (cannot)',
        'B: all stack operations work at the top → O(1). ✘',
        'C: removeFromBack on a singly linked list must find the node *before* tail → walk from head → O(N). ✔ (cannot)',
        'D: doubly linked: tail->prev gives the new tail in O(1). All O(1). ✘',
      ],
      answer: 'A and C',
      next: 'Singly + tail: addToBack O(1), removeFromBack O(N). Doubly + tail: everything at both ends O(1). Searching by value is O(N) in any list.',
    },
  }),

  // ---------------- Hash tables ----------------
  q({
    n: 20,
    topic: 'hashing',
    points: 3,
    multi: false,
    prompt: 'Which of the following could be true of a Hash Table that uses open addressing for collision resolution, but does not describe a hash table that uses chaining for collision resolution? Select one correct answer.',
    options: [
      'The load factor is always < 1.0',
      'Contains both empty-from-start [NIL] and empty-after-removal [DELETE] specifiers',
      'Supports worst case tight upper bound O(1) insert no matter the load factor of the table',
      'Number of buckets should be a prime number',
    ],
    answer: [0],
    hint: 'This is the mirror image of Exam 3’s chaining question. One slot = one key in open addressing.',
    solution: {
      why: 'In open addressing every key takes its own slot, so N ≤ m and the load factor λ = N/m can never exceed 1 (and must stay below 1 for inserts to find a free slot). Chaining has no such limit.',
      steps: [
        'A: open addressing λ ≤ 1 (kept < 1); chaining can be > 1. ✔ — the key’s answer.',
        'B: NIL vs DELETE markers really are open-addressing-only. The key marks only A (it says “select one”), so pick A; but know that B describes open addressing too.',
        'C: describes *chaining* (insert at the front of a list), not open addressing.',
        'D: prime sizes help both methods.',
      ],
      answer: 'A',
      next: 'Open addressing: λ < 1, tombstones (DELETE), slows sharply near full. Chaining: λ can exceed 1, O(1) insert at the front, O(1 + λ) average search.',
    },
  }),
  q({
    n: 21,
    topic: 'hashing',
    points: 3,
    multi: false,
    prompt: 'If a Hash Table with chaining (in unordered linked lists) for collision resolution has N keys in M buckets and *uniform hashing*, what is the expected cost of an unsuccessful search, assuming the load factor of the table is α = N/M? Select one correct answer.',
    options: ['Θ(1)', 'Θ(α)', 'Θ(n)', 'Θ(1+α)'],
    answer: [3],
    hint: 'Two pieces of work: computing the hash, and walking one chain. How long is an average chain?',
    solution: {
      why: 'An unsuccessful search hashes the key (O(1)) and then walks the entire chain in that bucket. With uniform hashing the average chain length is N/M = α.',
      steps: ['Hash: Θ(1).', 'Walk the whole chain (the key isn’t there): α nodes on average.', 'Total Θ(1 + α). The “1” matters when α is tiny (e.g. 0.01).'],
      answer: 'D — Θ(1 + α)',
      next: 'Chaining: unsuccessful Θ(1 + α), successful Θ(1 + α/2) = Θ(1 + α). Keep α = O(1) by resizing → O(1) average.',
    },
  }),
  q({
    n: 22,
    topic: 'hashing',
    points: 3,
    multi: false,
    prompt: 'A hash table uses linear probing. Keys 10, 20, and 30 all collide and are placed in consecutive positions after probing. A programmer deletes key 10 by simply marking its slot as empty. Later, the programmer searches for key 30, but the search fails even though 30 is still in the table. Why does this happen? Select one correct answer.',
    options: ['Because hash tables cannot delete keys', 'Because marking the slot empty breaks the probing chain', 'Because linear probing only works for insertion, not search', 'Because 30 should have been stored in a linked list'],
    answer: [1],
    hint: 'Where does a search for 30 start, and what does it do when it reaches an empty-from-start slot?',
    solution: {
      why: 'Search for 30 starts at the home slot (where 10 was) and stops at the first truly empty (empty-from-start) slot, concluding “not here”. Marking 10’s slot as plain empty makes the search stop right there, before reaching 30. A DELETE (tombstone) marker tells search to keep going.',
      figures: [
        { kind: 'hash', cells: [null, null, null, 20, 30, null, null], caption: 'Home slot 2 for all three. 10 removed by setting slot 2 to plain empty → find(30) stops at slot 2.' },
        { kind: 'hash', cells: [null, null, 'DEL', 20, 30, null, null], highlight: [2, 3, 4], caption: 'Correct: slot 2 = DELETE. find(30) probes 2 (keep going), 3, 4 → found.' },
      ],
      steps: ['Insert 10, 20, 30 → slots h, h+1, h+2.', 'Remove 10 → slot h marked empty-from-start (wrong).', 'find(30): probe h → empty → stop: “not found”. 30 at h+2 is never reached.'],
      answer: 'B',
      next: 'Open-addressing remove must leave empty-after-removal (DELETE). Find skips over it; insert may reuse it.',
    },
  }),
  q({
    n: 23,
    topic: 'hashing',
    points: 1,
    multi: false,
    prompt: 'A student says, “Hash tables always search in O(1) time.” Which correction is most accurate?',
    options: ['Hash tables never search in O(1) time', 'Hash tables always search in O(log n) time', 'Hash tables are slower than arrays in every situation', 'Hash tables have average-case O(1) search, but worst-case search can be O(n)'],
    answer: [3],
    hint: 'What happens if every key hashes to the same slot?',
    solution: {
      why: 'With a good hash function and a bounded load factor, the expected search cost is O(1). But in the worst case all keys collide into one chain or one probe run, and search becomes O(n).',
      steps: ['Average (uniform hashing, λ bounded): O(1).', 'Worst (everything collides): O(n).'],
      answer: 'D',
      next: 'Always say which case: hash table find is O(1) *average*, O(n) *worst*.',
    },
  }),

  // ---------------- Heaps ----------------
  q({
    n: 24,
    topic: 'heaps',
    points: 3,
    lead: INCKEY_LEAD,
    leadCode: 'Heap::increase-key(int i, int amount)\n// increase the value stored at location i by amount',
    multi: false,
    prompt: 'Which of the following operations implements this correctly? Select one answer.',
    options: ['percolate-up()', 'percolate-down()', 'extract-max()'],
    answer: [0],
    hint: 'In a *max* heap, bigger values belong closer to the root. Which direction can a bigger value break the heap property?',
    solution: {
      why: 'Increasing a key in a max heap can only make it bigger than its parent — its children were already ≤ it, and still are. So it may need to move *up*: percolate-up swaps it with its parent while it’s larger.',
      figures: [{ kind: 'heap', arr: [90, 70, 80, 40, 60, 50, 30], highlight: [4], caption: 'increase-key(4, 35): 60 → 95. 95 > parent 70 → swap; 95 > parent 90 → swap. It ends at the root.' }],
      steps: ['A[i] += amount.', 'while i > 0 and A[i] > A[(i−1)/2]: swap with parent, i = (i−1)/2.', 'Max heap: increase → up. decrease → down. (Min heap: the opposite.)'],
      answer: 'A — percolate-up',
      next: 'Exam 3 asked decrease-key on a max heap → percolate-down. The rule: move toward where the new value belongs.',
    },
  }),
  q({
    n: 25,
    topic: 'heaps',
    points: 3,
    lead: INCKEY_LEAD,
    leadCode: 'Heap::increase-key(int i, int amount)\n// increase the value stored at location i by amount',
    multi: false,
    prompt: 'What is the tight upper bound worst case O() runtime complexity of the best possible implementation of increase-key() on a Max Heap? Select one answer.',
    options: ['O(1)', 'O(log N)', 'O(N)', 'O(N log N)'],
    answer: [1],
    hint: 'The index is given, so no search. How far can percolate-up travel?',
    solution: {
      why: 'You are given the index, so there is no search. Percolate-up moves at most from a leaf to the root: the height of a complete tree, ⌊log₂ N⌋.',
      steps: ['Change the value: O(1).', 'Percolate up: ≤ height = O(log N) swaps.', 'Total O(log N).'],
      answer: 'B — O(log N)',
      next: 'Heap: insert, extract, increase/decrease-key at a known index: O(log N). Build-heap: O(N). Find an arbitrary value: O(N).',
    },
  }),
  q({
    n: 26,
    topic: 'sorting',
    points: 4,
    multi: true,
    prompt: 'Which of the following are true statements about an excellent implementation of Heapsort. Select one or more correct answers (that is, select all true statements).',
    options: [
      'Heapsort is an “in place” sorting algorithm that requires O(1) extra storage space',
      'The runtime complexity of Heapsort is O(N)',
      'The most straightforward implementation of Heapsort to sort values into ascending order (lowest in spot 0 to highest in spot N-1) would use a Binary Max Heap, not a Binary Min Heap',
      'Heapsort is typically implemented as a recursive algorithm',
    ],
    answer: [0, 2],
    hint: 'Where does each extracted max go? And how many extracts, each costing what?',
    solution: {
      why: 'Heapsort builds a max heap in the array itself, then repeatedly swaps the max (A[0]) into the last slot of the shrinking heap and percolates down. The sorted part grows from the right end — ascending order, with no extra array.',
      figures: [{ kind: 'array', cells: [7, 5, 6, 1, 3, 8, 9], marks: { 0: 'heap', 4: 'heap end', 5: 'sorted', 6: 'sorted' }, caption: 'Mid-heapsort: the max heap is A[0..4]; the largest values are already at the right end.' }],
      steps: [
        'A: in place, O(1) extra. ✔',
        'B: build O(N) + N extracts × O(log N) = O(N log N), not O(N). ✘',
        'C: max goes to the end each round → ascending with a max heap. ✔',
        'D: percolate-down is a simple loop; heapsort is normally iterative. ✘',
      ],
      answer: 'A and C',
      next: 'Heapsort: O(N log N) every case, O(1) space, not stable, max heap for ascending.',
    },
  }),

  // ---------------- Graphs ----------------
  q({
    n: 27,
    topic: 'graphs',
    points: 2,
    multi: false,
    prompt: 'Which representation is usually better when an algorithm frequently needs to check whether an edge exists between two vertices u and v? Select one correct answer.',
    options: ['Adjacency matrix', 'Adjacency list', 'Stack', 'Queue'],
    answer: [0],
    hint: 'One representation answers “is there an edge u–v?” with a single array lookup.',
    solution: {
      why: 'An adjacency matrix answers “edge (u, v)?” by reading M[u][v]: O(1). An adjacency list must scan u’s list: O(degree(u)), up to O(V).',
      figures: [
        fig(G_W, { caption: 'The study guide’s weighted graph.' }),
        { kind: 'table', head: ['', 'A', 'B', 'C', 'D', 'E', 'F'], rows: [['A', '0', '4', '2', '0', '0', '0'], ['B', '4', '0', '1', '5', '0', '0'], ['C', '2', '1', '0', '8', '10', '0'], ['D', '0', '5', '8', '0', '2', '4'], ['E', '0', '0', '10', '2', '0', '3'], ['F', '0', '0', '0', '4', '3', '0']], caption: 'Its adjacency matrix: “edge C–E?” → M[C][E] = 10, one lookup. Undirected → symmetric.' },
      ],
      steps: ['Matrix: edge check O(1), space O(V²), list all neighbors O(V).', 'List: edge check O(degree), space O(V + E), list all neighbors O(degree).', 'Stack/queue are not graph representations.'],
      answer: 'A — adjacency matrix',
      next: 'Dense graph or lots of edge checks → matrix. Sparse graph or traversals (BFS/DFS/Dijkstra) → list.',
    },
  }),
  q({
    n: 28,
    topic: 'graphs',
    points: 3,
    multi: false,
    prompt: 'In DFS, vertex u has discovery and finishing times `u.dis` and `u.finish`. If vertex v is a descendant of u in the DFS tree, which condition is true? Select one correct answer.',
    options: ['`v.dis < u.dis < u.finish < v.finish`', '`u.dis < v.dis < v.finish < u.finish`', '`u.dis < u.finish < v.dis < v.finish`', '`v.dis < v.finish < u.dis < u.finish`'],
    answer: [1],
    hint: 'u is discovered first. Can u finish while one of its descendants is still being explored?',
    solution: {
      why: 'DFS is recursive: u is discovered, then DFS visits u’s descendants (inside u’s call), and u finishes only after all of them have finished. So v’s whole [dis, finish] interval nests inside u’s — the *parenthesis theorem*.',
      figures: [
        fig(G_DFS, {
          marks: Object.fromEntries(G_DFS.g.vertices.map((v) => [v, `${dfsD.d[v]}/${dfsD.f[v]}`])),
          highlight: dfsD.kinds.filter((k) => k.kind === 'tree').map((k) => `${k.u}-${k.v}`),
          caption: 'DFS from A (neighbors alphabetical), dis/finish under each vertex. C is a descendant of A: 1 < 3 < 4 < 8. Highlighted = tree edges.',
        }),
      ],
      steps: [`A: ${dfsD.d.A}/${dfsD.f.A}, B: ${dfsD.d.B}/${dfsD.f.B}, C: ${dfsD.d.C}/${dfsD.f.C}, D: ${dfsD.d.D}/${dfsD.f.D}.`, 'C is a descendant of A: A.dis 1 < C.dis 3 < C.finish 4 < A.finish 8 → nested ✔.', 'Option C’s pattern (one interval entirely before the other) is what two *unrelated* vertices look like, e.g. D 6/7 and E 9/12.'],
      answer: 'B — u.dis < v.dis < v.finish < u.finish',
      next: 'Nested intervals = ancestor/descendant. Disjoint intervals = neither. Partial overlap never happens.',
    },
  }),
  q({
    n: 29,
    topic: 'graphs',
    points: 3,
    multi: false,
    prompt: 'Relaxation of the edge (u, v) in Dijkastra’s shortest path algorithm means (select one answer)',
    options: ['Deleting edge (u, v) from the graph if it is not useful', 'Marking both u and v as visited', 'Sorting all edges by weight', 'Checking whether going through u gives a shorter path to v'],
    answer: [3],
    hint: 'Relax = “can I improve v’s best-known distance?”',
    solution: {
      why: 'Relax(u, v, w): if dist[u] + w < dist[v], then set dist[v] = dist[u] + w and pred[v] = u (and decrease v’s key in the priority queue). Otherwise do nothing. Edges are never deleted.',
      figures: [fig(G_W, { hot: ['B'], highlight: ['B-C', 'A-C'], marks: { A: '0', B: '4 → 3', C: '2' }, caption: 'Dijkstra from A: after A, dist[B] = 4. Extracting C relaxes C–B: 2 + 1 = 3 < 4 → dist[B] = 3, pred[B] = C.' })],
      steps: ['if (dist[u] + w(u,v) < dist[v]) { dist[v] = dist[u] + w(u,v); pred[v] = u; decreaseKey(v); }', 'A: never deletes edges. B: only u is finalized. C: sorting edges is Kruskal.'],
      answer: 'D',
      next: 'Relax = try the shortcut through u. Each edge is relaxed once in Dijkstra (when its tail is extracted).',
    },
  }),
  q({
    n: 30,
    topic: 'graphs',
    points: 3,
    multi: false,
    prompt: 'If Dijkastra’s algorithm removes vertex u before vertex v from the priority queue, then (Select one correct answer)',
    options: ['u must be closer to every vertex than v', 'u and v must be adjacent', 'Distance of u from source vertex ≤ distance of v from source vertex', 'u has fewer outgoing edges than v'],
    answer: [2],
    hint: 'The priority queue is a min heap keyed by distance from the source.',
    solution: {
      why: 'Dijkstra’s priority queue is a *min* heap keyed by dist (distance from the source). It always extracts the smallest, and (with non-negative weights) distances only grow, so vertices come out in nondecreasing order of their final distance from the source.',
      figures: [{ kind: 'table', head: ['extracted', ...G_W.g.vertices], rows: dW.rows.map((r) => [r.u, ...G_W.g.vertices.map((v) => (r.dist[v] === Infinity ? '∞' : String(r.dist[v])))]), caption: `Dijkstra on the study-guide graph from A: extraction order ${dW.order.join(', ')} with distances ${dW.order.map((v) => dW.dist[v]).join(', ')} — never decreasing.` }],
      steps: ['Extraction order = sorted by distance from the source.', 'A: “closer to every vertex” — Dijkstra only knows distances from the source.', 'B: consecutive extractions needn’t be neighbors.', 'D: degree is irrelevant.'],
      answer: 'C',
      next: 'Min heap by dist. Extracted = final. Order of extraction = order of distance from the source.',
    },
  }),
  q({
    n: 31,
    topic: 'graphs',
    points: 3,
    multi: false,
    prompt:
      'A weighted, connected, undirected graph has 8 vertices and 14 edges. Kruskal’s algorithm is applied after sorting all edges in increasing order of weight. During the process, some edges are rejected because they connect vertices that are already in the same component. When should Kruskal’s algorithm safely stop? (Select one correct answer)',
    options: ['After checking all 14 edges', 'After adding 8 edges to the MST', 'After adding 7 edges to the MST', 'After rejecting the first cycle-forming edge'],
    answer: [2],
    hint: 'How many edges does any spanning tree on V vertices have?',
    solution: {
      why: 'Every spanning tree on V vertices has exactly V − 1 edges. Once Kruskal has accepted V − 1 = 7 edges, all vertices are in one component and every remaining edge would form a cycle.',
      figures: [{ kind: 'table', head: ['edge', 'weight', 'result'], rows: kW.steps.map((s) => [s.edge, String(s.w), s.accepted ? 'add' : 'reject (cycle)']), caption: `Kruskal on the 6-vertex study-guide graph: stops after ${kW.tree.length} = V − 1 edges, total ${kW.total}. C–D and C–E are never even looked at.` }],
      steps: ['V = 8 → MST has 7 edges.', 'A works but isn’t needed. B: 8 edges on 8 vertices always contain a cycle. D: rejections can happen early, long before the tree is done.'],
      answer: 'C — after adding 7 edges',
      next: 'Tree on V vertices = V − 1 edges, connected, no cycles.',
    },
  }),
  q({
    n: 32,
    topic: 'graphs',
    points: 3,
    multi: false,
    prompt: 'Suppose a connected weighted graph has several edges with the same weight. Kruskal’s algorithm and Prim’s algorithm are both run on the graph. They produce different sets of edges, but both trees connect all vertices and have the same total weight. Which conclusion is most accurate?',
    options: ['One algorithm must have made a mistake', 'The graph has no minimum spanning tree', 'Prim’s algorithm is always incorrect when weights repeat', 'Multiple MSTs may exist for the graph'],
    answer: [3],
    hint: 'Can two different spanning trees both have the minimum total weight?',
    solution: {
      why: 'With repeated weights, there can be several spanning trees with the same minimum total. Kruskal and Prim break ties differently, so they may return different — but equally minimal — trees. (If all weights are distinct, the MST is unique.)',
      figures: [{ kind: 'graph', nodes: { A: [30, 30], B: [170, 30], C: [30, 150], D: [170, 150] }, edges: [['A', 'B', 1], ['B', 'D', 1], ['D', 'C', 1], ['C', 'A', 1]], caption: 'A square with four weight-1 edges: drop any one edge → four different MSTs, each weight 3.' }],
      steps: ['Both are correct greedy MST algorithms.', 'Same total weight → both are MSTs.', 'Different edges → the MST isn’t unique here.'],
      answer: 'D',
      next: 'Distinct weights ⇒ unique MST. Ties ⇒ maybe several MSTs, all with the same total.',
    },
  }),
  q({
    n: 33,
    topic: 'graphs',
    points: 3,
    multi: false,
    prompt: 'Which statement best compares the intermediate structures formed by Kruskal’s and Prim’s algorithms? (Select one correct answer)',
    options: [
      'Kruskal always maintains one connected tree, while Prim maintains many components',
      'Kruskal maintains a forest that gradually merges, while Prim maintains one growing connected tree',
      'Both always maintain a shortest path tree',
      'Both require a source vertex and compute distances',
    ],
    answer: [1],
    hint: 'Kruskal picks the globally cheapest edge anywhere. Prim picks the cheapest edge leaving its current tree.',
    solution: {
      why: 'Kruskal scans all edges cheapest-first and adds any edge that joins two different components, so mid-run you see several separate trees (a forest) that merge. Prim starts from one vertex and always adds the cheapest edge *leaving* its tree, so it is one connected tree the whole time.',
      figures: [
        fig(G_W, { highlight: ['B-C', 'A-C', 'D-E'], caption: 'Kruskal after 3 edges: {A, B, C} and {D, E} are separate trees (a forest), F alone.' }),
        fig(G_W, { highlight: ['A-C', 'B-C', 'B-D'], caption: 'Prim from A after 3 edges: one connected tree {A, C, B, D}.' }),
      ],
      steps: ['Kruskal: sort edges, union-find, forest → one tree.', 'Prim: min heap of crossing edges (or vertices by cheapest connecting edge), one tree growing.', 'C/D describe Dijkstra, not MST algorithms (Kruskal needs no source).'],
      answer: 'B',
      next: 'Kruskal = forest merging, needs sorting + union-find, O(E log E). Prim = one tree growing, needs a min heap, O(E log V). Neither computes distances from a source.',
    },
  }),
];

export const PRINTED4: Question[] = ALL;
export const PRINTED4_TOTAL = ALL.reduce((s, x) => s + x.points, 0);
