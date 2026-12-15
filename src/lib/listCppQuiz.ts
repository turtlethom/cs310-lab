// Linked Lists & C++ quiz for the final. Linked-list code is generated and run for real
// (gen/listCode.ts), C++ questions are computed (gen/cpp.ts), and new fixed questions are worded
// like the final's: Exam 4 Q1–Q10 and Q19, and Exam 1 (C++ program development, functions,
// pointers, dynamic memory).
import type { Figure, MemBlock, Question } from './types';
import { pick, shuffle } from './util';
import { fromStatic, type Static } from './gen/common';
import { figureOf, makeWorld, traceQuestion, traversalQuestion, whichCodeQuestion } from './gen/listCode';
import { ctorQuestion, declQuestion, memErrorQuestion, passOutputQuestion, pointerArithQuestion, pointerTraceQuestion, signaturesQuestion } from './gen/cpp';
import { genLists, runtimeQuestion, sequenceQuestion } from './gen/lists';

// a doubly linked list 4 ⇄ 9 ⇄ 7 as heap nodes, for the copy questions
const dll = (p: string, vals: number[], freed = false): MemBlock[] =>
  vals.map((v, i) => ({
    id: `${p}${i}`,
    title: 'Node',
    freed,
    cells: [
      { name: 'prev', to: i ? `${p}${i - 1}` : null },
      { name: 'data', val: String(v) },
      { id: `${p}${i}n`, name: 'next', to: i + 1 < vals.length ? `${p}${i + 1}` : null },
    ],
  }));
const listObj = (name: string, p: string, n: number) => [
  { name: `${name}.head`, to: `${p}0` },
  { name: `${name}.tail`, to: `${p}${n - 1}` },
  { name: `${name}.count`, val: String(n) },
];
const SHALLOW: Figure = { kind: 'mem', frames: [{ fn: 'main()', cells: [...listObj('a', 'n', 3), ...listObj('b', 'n', 3)] }], heap: [dll('n', [4, 9, 7])], caption: 'shallow copy: b got copies of a’s head, tail and count — the nodes are shared' };
const DEEP: Figure = { kind: 'mem', frames: [{ fn: 'main()', cells: [...listObj('a', 'n', 3), ...listObj('b', 'm', 3)] }], heap: [dll('n', [4, 9, 7]), dll('m', [4, 9, 7])], caption: 'deep copy: b has its own new nodes with the same values' };

const delGivenWorld = makeWorld([12, 30, 8, 25]);
delGivenWorld.vars.ptr = 1;

export const FINAL_LIST: Static[] = [
  {
    prompt: 'You are given `ptr`, a pointer to a node in the middle of a singly linked list (not the head or tail), and *no* access to head. What is the best way to delete that node’s value from the list?',
    figure: figureOf(delGivenWorld),
    right: ['Copy the next node’s data into the node ptr points to, point ptr->next past the next node, then delete the next node'],
    wrong: ['Impossible: you need the previous node', 'Traverse from the head until a node’s next equals ptr, relink it, and delete ptr', 'Set the current node’s data to nullptr', 'Copy the previous node’s data into the current node, then delete the previous node'],
    hint: 'You can’t reach the node before ptr — but you can reach the one after it.',
    solution: {
      why: 'Without the previous node you can’t unlink ptr’s node itself, so make it *become* its successor: take the successor’s data, skip the successor, and delete the successor. In the picture: 30 becomes 8, then the old 8 node is unlinked and deleted — the list reads 12 → 8 → 25. O(1). (Exam 4 Q10)',
      steps: ['Node* nx = ptr->next;', 'ptr->data = nx->data;', 'ptr->next = nx->next;', 'delete nx;', 'Traversing from head is not allowed here (no head access), and data can’t be nullptr.', 'It fails for the tail (no next node) — which is why the question excludes it.'],
      answer: 'Copy next’s data, skip next, delete next',
      next: 'Remember this trick: it is the only O(1) delete-given-pointer in a singly linked list.',
    },
  },
  {
    prompt: 'Which of the following list implementations could support O(log N) binary search by value? Select the one correct answer.',
    right: ['A dynamically allocated C++ array with items stored in order by their value'],
    wrong: ['A doubly linked list with a "middle" pointer, with items stored in order by their value', 'A statically allocated C++ array that implements a LIFO stack', 'A FIFO queue stored in a singly linked list with head and tail pointers'],
    hint: 'Binary search jumps to the middle of any range in O(1). Which structure allows that?',
    solution: {
      why: 'Binary search needs both sorted order and O(1) random access to the middle of every sub-range. Only an array has random access. One "middle" pointer helps for the first step, but not for the middle of each half after that. A stack’s array is in push order, not sorted. (Exam 4 Q8)',
      steps: ['Sorted array: O(log N).', 'Any linked list: O(N) to reach a middle node.'],
      answer: 'Sorted dynamic array',
      next: 'Binary search = sorted + random access.',
    },
  },
  {
    prompt: 'Which of the following sets of operations *cannot* all be done in O(1) time on the container described? Select all correct answers, one or more.',
    right: ['{enqueue(value), dequeue(), find(value)} on a FIFO queue', '{addToFront(value), addToBack(value), removeFromFront(), removeFromBack()} on a singly linked list with head and tail pointers'],
    wrong: ['{push(value), pop(), peek(), isEmpty()} on a LIFO stack', '{addToFront(value), addToBack(value), removeFromFront(), removeFromBack()} on a doubly linked list with head and tail pointers'],
    hint: 'For each set, find the one operation that has to walk.',
    solution: {
      why: 'find on a queue is a linear search. removeFromBack on a singly linked list needs the node *before* the tail, which takes an O(N) walk. Stack operations and all four end operations on a doubly linked list with head and tail are O(1). (Exam 4 Q19)',
      steps: ['Queue find(value): O(N).', 'Singly + tail, removeFromBack: O(N), no prev pointer.', 'Doubly + tail: tail = tail->prev — O(1).'],
      answer: 'The queue with find, and the singly linked list',
      next: 'One slow operation is enough to make the whole set "not all O(1)".',
    },
  },
  {
    prompt: 'A collection object holds a doubly linked list with head and tail pointers and a count. Which best describes a *deep* copy versus a *shallow* copy of it?',
    figure: SHALLOW,
    right: ['A deep copy allocates a new node for each node in the list (with the same values), so all of its pointers differ from the original’s; a shallow copy copies only the head, tail and count, and shares the nodes'],
    wrong: [
      'A deep copy copies the head and tail pointers and the count; a shallow copy points to the same head, tail and count variables',
      'A shallow copy builds new nodes but leaves their values empty; a deep copy builds new nodes and copies the values',
      'A shallow copy creates an empty list (nullptr head and tail, count 0); a deep copy builds new nodes without values',
    ],
    hint: 'The default (compiler-written) copy constructor copies each member as it is. What are the members here?',
    solution: {
      why: 'The object’s members are just two pointers and an int. Copying them member by member (shallow) leaves both objects pointing at the same nodes: changing or destroying one breaks the other, and both destructors delete the same nodes. A deep copy walks the list and allocates a new node per node. (Exam 4 Q9)',
      steps: ['Shallow: b.head == a.head — same nodes.', 'Deep: b.head != a.head; same values, different nodes.', 'A class with pointers to heap memory needs the rule of three: copy constructor, operator=, destructor.'],
      answer: 'Deep = new nodes, same values; shallow = copied pointers, shared nodes',
      next: 'Pointer member → think “shared or copied?”',
      figures: [DEEP],
    },
  },
  {
    prompt: 'A queue is built on a *circular doubly linked list* with one dummy (sentinel) node and no other pointers besides `dummy`. Which statements are true? Select all correct answers, one or more.',
    right: ['The front is dummy->next and the back is dummy->prev', 'An empty list has dummy->next == dummy', 'enqueue and dequeue are both O(1)'],
    wrong: ['An empty list has dummy == nullptr', 'dequeue is O(N) because there is no tail pointer', 'The last real node’s next is nullptr'],
    hint: 'In a circular list with a sentinel, nothing is ever nullptr.',
    solution: {
      why: 'The sentinel is always there and the list wraps around through it: its next is the first real node and its prev is the last. That gives O(1) access to both ends without a tail pointer.',
      steps: ['empty: dummy->next == dummy->prev == dummy.', 'Last real node’s next is the dummy, not nullptr.'],
      answer: 'The first three',
      next: 'Sentinels remove every special case for empty lists and the ends.',
    },
  },
  {
    prompt: 'What is the runtime of copying (deep copy) a linked list of N nodes, and of destroying it (the destructor)?',
    right: ['O(N) and O(N)'],
    wrong: ['O(1) and O(1)', 'O(N) and O(1)', 'O(N²) and O(N)'],
    hint: 'How many nodes does each one have to touch?',
    solution: {
      why: 'A deep copy allocates one new node per node (appending in O(1) with a tail pointer). The destructor must delete every node, one at a time. Both visit all N nodes.',
      steps: ['Copy without a tail pointer, appending by walking each time, would be O(N²) — so keep a tail while copying.'],
      answer: 'O(N), O(N)',
      next: 'Anything that touches every node is at least O(N).',
    },
  },
];

export const FINAL_CPP: Static[] = [
  {
    prompt: 'For C++ objects that contain large amounts of internal private data, which style of parameter passing is most efficient (that is, fastest) to pass them to functions? Select the best answer.',
    order: ['Pass by reference', 'Pass by value', 'Pass by const reference', 'Both pass by reference and pass by const reference', 'All three are equally efficient'],
    right: ['Both pass by reference and pass by const reference'],
    wrong: [],
    hint: 'Which ones avoid copying the object?',
    solution: {
      why: 'Both kinds of reference pass only an alias (effectively an address), with no copy. Pass by value runs the copy constructor on all that data. const only adds a promise not to modify the object; it doesn’t make the call faster. (Exam 4 Q2)',
      steps: ['Use const & when the function only reads the object — just as fast, and safer.'],
      answer: 'Reference and const reference',
      next: 'Big object, read only → const &.',
    },
  },
  {
    prompt: 'For which kinds of objects is the destructor called — explicitly (with delete) or implicitly (by code the compiler adds) — in a well-written C++ program that exits properly?',
    order: ['Automatic variables on the stack', 'Global variables in the static area', 'Dynamically allocated variables on the heap', 'All of the above'],
    right: ['All of the above'],
    wrong: [],
    hint: 'Every object that is constructed gets destroyed, one way or another.',
    solution: {
      why: 'Stack objects are destroyed automatically when their scope ends. Globals are destroyed automatically when the program exits. Heap objects are destroyed when you call delete — which a well-written program always does. (Exam 4 Q4)',
      steps: ['Stack: at the closing }.', 'Global/static: after main returns.', 'Heap: at delete.'],
      answer: 'All of the above',
      next: 'Only the heap needs you to write the delete.',
    },
  },
  {
    prompt: 'Which function(s) should you definitely write for a C++ class that owns heap memory and needs a deep copy? Select all correct answers, one or more.',
    right: ['The destructor', 'The copy constructor', 'The copy assignment operator (operator=)'],
    wrong: ['The default constructor', 'The ++ operator'],
    hint: 'This is the “rule of three”.',
    solution: {
      why: 'The compiler writes all three automatically, but its versions copy pointers (shallow) and never delete. If a class owns heap memory, write all three: destructor (free it), copy constructor (deep-copy into a new object), operator= (free the old, deep-copy the new, check self-assignment). (Exam 1 Q21)',
      steps: ['A default constructor is useful but not about copying.'],
      answer: 'Destructor, copy constructor, operator=',
      next: 'Rule of three.',
    },
  },
  {
    prompt: 'Which is the correct signature of the copy assignment operator, declared inside class `Market`?',
    right: ['Market &operator=(const Market &);'],
    wrong: ['Market assign(Market &);', 'Market &operator=(Market &) const;', 'Market(const Market &);'],
    hint: 'It changes *this, takes the source without changing it, and returns *this so a = b = c works.',
    solution: {
      why: 'operator= takes a const reference to the source and returns a reference to the object assigned into. It can’t be const — it modifies *this. `Market(const Market &)` is the copy constructor. (Exam 1 Q22)',
      steps: ['Market &Market::operator=(const Market &rhs) {', '    if (this != &rhs) { /* free old, deep copy rhs */ }', '    return *this;', '}'],
      answer: 'Market &operator=(const Market &);',
      next: 'Copy constructor: C(const C &). Assignment: C &operator=(const C &).',
    },
  },
  {
    prompt: 'Which best explains how to use new and delete in a C++ program?',
    right: ['Every variable allocated with new should be destroyed exactly once with delete'],
    wrong: ['Every variable allocated with new should be destroyed at least once with delete', 'For every line of code that calls new there should be exactly one line that calls delete', 'Every data member of a class should be destroyed with delete in the destructor'],
    hint: 'What happens if something is deleted twice? And can one new line run many times?',
    solution: {
      why: 'Not deleting leaks memory; deleting twice is undefined behavior. A single new in a loop can allocate many variables, so “one delete line per new line” is not the rule. Only members that point to heap memory are deleted in a destructor. (Exam 1 Q14)',
      steps: ['At least once → allows double deletes.', 'Lines of code ≠ allocations at run time.'],
      answer: 'Exactly once',
      next: 'Each allocation: one delete, with the matching form (delete / delete[]).',
    },
  },
  {
    prompt: 'Which variables should be destroyed with delete before a program stops running?',
    right: ['Dynamically allocated variables that reside on the heap'],
    wrong: ['Variables that reside on the stack', 'Global variables that reside in the static area of memory', 'All data members of C++ objects'],
    hint: 'Which memory does the program have to give back by hand?',
    solution: {
      why: 'Only memory from new needs delete. Stack and static variables are freed automatically, and deleting them is an error. (Exam 1 Q20)',
      steps: ['new → heap → delete.'],
      answer: 'Heap variables',
      next: 'delete only what new gave you.',
    },
  },
  {
    prompt: 'C++ vectors double their capacity when they run out of room during push_back. Which is a defensible reason to double instead of growing by one element?',
    right: ['Growing means copying every element to new memory; doubling may over-allocate, but it avoids copying again on almost every push'],
    wrong: ['Vectors are expected to be so small that doubling is about the same as adding one', 'Memory can only be allocated in powers of 2', 'It is simpler to double than to compute the exact size needed'],
    hint: 'What does each resize cost, and how often does it happen?',
    solution: {
      why: 'A resize allocates a new array and copies all N elements. Growing by one would copy on every push (O(N) each, O(N²) total). Doubling copies 1 + 2 + 4 + … + N < 2N elements over N pushes: amortized O(1) per push. (Exam 1 Q15)',
      steps: ['Total copies with doubling < 2N.', 'Total copies growing by 1: 1 + 2 + … + N = O(N²).'],
      answer: 'Doubling makes copies rare',
      next: 'Doubling → amortized O(1) push_back.',
    },
  },
  {
    prompt: 'How does the compiler interpret the `*` character in a C++ program?',
    right: ['It means different things depending on the surrounding code (its context)'],
    wrong: ['It is always the dereference operator', 'It always comes before a variable name to show the variable is a pointer', 'It is always multiplication'],
    hint: 'Think of `int *p;`, `*p = 3;` and `a * b`.',
    solution: {
      why: 'In a declaration, * makes the type a pointer (int *p). In an expression with one operand, it dereferences (*p = 3). With two operands it multiplies (a * b). (Exam 1 Q17)',
      steps: ['Same for &: reference type in a declaration, address-of in an expression, bitwise AND between two operands.'],
      answer: 'Depends on context',
      next: 'Read * and & by where they appear.',
    },
  },
  {
    prompt: 'Consider this code. Select the one best answer.',
    code: 'int x = 10;\nvoid test() {\n    int x = 20;\n    if (x > 0) {\n        int y = 30;\n        cout << x << " " << y << endl;\n    }\n    cout << x << endl;\n}',
    right: ['The x inside test() hides the global x within that function'],
    wrong: ['The x inside test() refers to the global x', 'The x inside test() is stored on the heap', 'The code will not compile because two variables cannot have the same name'],
    hint: 'Different scopes may reuse a name. Which one wins inside test()?',
    solution: {
      why: 'The local x (on the stack) shadows the global x inside test(), so test prints "20 30" and then "20". The global could still be reached as ::x. (Exam 1 Q11)',
      steps: ['Local variables live on the stack, not the heap.', 'y exists only inside the if block.'],
      answer: 'The local x hides the global',
      next: 'The innermost declaration wins.',
    },
  },
  {
    prompt: 'Which can you *not* tell from a member function’s signature alone, without its body or any comments? Select all that apply, one or more.',
    right: ['The asymptotic runtime complexity (O()) of the function'],
    wrong: ['Whether each parameter is copied in or passed by reference', 'How many parameters the function takes', 'The name of the function'],
    hint: 'The signature lists the name, return type and each parameter’s type.',
    solution: {
      why: 'Parameter types show & (reference) or not (copy), the count is visible, and so is the name. How long the function takes depends on its body. (Exam 1 Q6)',
      steps: ['void f(int a, const string &s) → 2 parameters, a copied, s by reference.'],
      answer: 'Only the runtime',
      next: 'Signature = name + parameter types (+ const).',
    },
  },
  {
    prompt: 'An overloaded binary operator (such as + or -) is written as a *member* function of the class. How many explicit parameters does it normally have?',
    right: ['One: the right-hand operand (the left-hand one is *this)'],
    wrong: ['Exactly two explicit parameters', 'None', 'It depends only on the return type'],
    hint: 'In a + b as a member call, which object is the function called on?',
    solution: {
      why: 'a + b becomes a.operator+(b): a is the object the member is called on (this), so only b is a parameter. A non-member version takes both operands. (Exam 1 Q10)',
      steps: ['Point Point::operator+(const Point &rhs) const;'],
      answer: 'One parameter',
      next: 'Member binary operator: 1 parameter. Non-member: 2.',
    },
  },
  {
    prompt: 'Which kinds of files would you expect to be able to print, read and make sense of? Select all correct answers, one or more.',
    right: ['.cpp files', '.h files'],
    wrong: ['Executable files', '.o (object) files'],
    hint: 'Which ones are text a person wrote, and which are machine code?',
    solution: {
      why: 'Source and header files are the C++ you (or AI) wrote, as plain text. Object files and executables are machine code produced by g++. (Exam 1 Q1)',
      steps: ['g++ -c turns .cpp into .o; linking turns .o files into an executable.'],
      answer: '.cpp and .h',
      next: 'Text in, machine code out.',
    },
  },
  {
    prompt: 'Which are important benefits of a correct Makefile? Select all correct answers, one or more.',
    right: ['It reduces build time by recompiling only the parts whose dependencies changed', 'It lets a multi-step build, in the right order, run with one simple command'],
    wrong: ['It checks that the C++ code is correct before g++ compiles it', 'It splits one big C++ file into several source files'],
    hint: 'make compares file timestamps against the rules’ dependencies.',
    solution: {
      why: 'A rule `target: dependencies` reruns its commands only when a dependency is newer than the target, and `make` runs the whole chain. Checking code is g++’s job; splitting files is the programmer’s. (Exam 1 Q3)',
      steps: ['main.o: main.cpp A.h → rebuild main.o if either changed.'],
      answer: 'Incremental builds and one-command builds',
      next: 'Makefile = dependencies + commands.',
    },
  },
  {
    prompt: 'With the CS 310 code separation style, which of these lines would you expect to find in a `.h` file? Select all correct answers, one or more.',
    right: ['class MyClass {', '#ifndef MyClass_H'],
    wrong: ['g++ -c main.cpp -o main.o', 'MyClass::~MyClass() {', 'MyClass.o: MyClass.h MyClass.cpp'],
    hint: 'Declarations go in .h, definitions (bodies) in .cpp, and build rules in the Makefile.',
    solution: {
      why: 'The header holds the include guard and the class declaration. `MyClass::~MyClass() {` starts a definition, which goes in MyClass.cpp. The g++ command and the dependency rule belong in the Makefile. (Exam 1 Q4)',
      steps: ['.h: guard, class { … }; with member declarations.', '.cpp: #include "MyClass.h", then MyClass:: definitions.'],
      answer: 'The class line and the include guard',
      next: 'Anything with ClassName:: and a body → .cpp.',
    },
  },
  {
    prompt: 'A program has `main.cpp` (which includes A.h), `A.h` (which includes B.h), `A.cpp` (which includes A.h) and `B.h`. When B.h changes, both A.o and main.o must be rebuilt. Which Makefile dependency lines are correct? Select all correct answers, one or more.',
    right: ['A.o: A.cpp A.h B.h', 'main.o: main.cpp A.h B.h'],
    wrong: ['main.o: main.cpp A.h', 'A.o: A.o', 'main.o: main.cpp A.cpp'],
    hint: 'A .o depends on its .cpp and on every header it includes, directly or indirectly.',
    solution: {
      why: 'B.h reaches main.cpp and A.cpp through A.h, so both object files must list B.h. Without it, make won’t rebuild main.o when B.h changes. A target never depends on itself, and main.o doesn’t depend on A.cpp. (Exam 4 Q7)',
      steps: ['Follow the #includes transitively: main.cpp → A.h → B.h.'],
      answer: 'Both lines that list B.h',
      next: 'List every header a .cpp includes, directly or indirectly.',
    },
  },
  {
    prompt: 'Given `int arrayOne[16];` and `int *arrayTwo;`, where arrayTwo has been allocated to point to an array of 16 ints, how do you copy each element inside `for (int i = 0; i < 16; i++)`?',
    right: ['arrayTwo[i] = arrayOne[i];'],
    wrong: ['arrayTwo = &arrayOne;', '*arrayTwo = arrayOne[i];', '*arrayTwo[i] = &arrayOne[i];'],
    hint: 'A pointer to an array’s first element can be indexed exactly like the array.',
    solution: {
      why: 'arrayTwo[i] means *(arrayTwo + i), the i-th int of the heap array. `*arrayTwo = …` writes element 0 every time. `arrayTwo = &arrayOne` changes the pointer (and leaks the heap array). (Exam 4 Q6)',
      steps: ['ptr[i] ≡ *(ptr + i).'],
      answer: 'arrayTwo[i] = arrayOne[i];',
      next: 'Index pointers like arrays.',
    },
  },
  {
    prompt: 'Which line dynamically allocates a new array of 16 integers on the heap?',
    right: ['int *arr = new int[16];'],
    wrong: ['int arr[16];', 'int arr[4];', 'int &arr = new int[4];'],
    hint: 'Heap memory comes from new, and new gives back an address.',
    solution: {
      why: '`new int[16]` returns the address of 16 ints on the heap, stored in a pointer. `int arr[16]` is an automatic array on the stack. A reference can’t hold the result of new. (Exam 1 Q19)',
      steps: ['Free it later with delete[] arr;'],
      answer: 'int *arr = new int[16];',
      next: 'new → pointer → delete.',
    },
  },
];

const fl = () => fromStatic('lists', pick(FINAL_LIST), 3);

/** ~34 questions: 17 linked lists, 17 C++. */
export function listCppQuiz(): Question[] {
  return [
    traceQuestion(),
    traceQuestion(),
    traceQuestion(),
    whichCodeQuestion(),
    whichCodeQuestion(),
    traversalQuestion(),
    traversalQuestion(),
    traversalQuestion(),
    runtimeQuestion(),
    runtimeQuestion(),
    sequenceQuestion(),
    ...shuffle(FINAL_LIST).slice(0, 4).map((s) => fromStatic('lists', s, 3)),
    genLists(),
    genLists(),
    signaturesQuestion(),
    passOutputQuestion(),
    pointerTraceQuestion(),
    pointerTraceQuestion(),
    pointerArithQuestion(),
    ctorQuestion(),
    ctorQuestion(),
    declQuestion(),
    memErrorQuestion(),
    memErrorQuestion(),
    ...shuffle(FINAL_CPP).slice(0, 7).map((s) => fromStatic('cpp', s, 3)),
  ];
}

/** One question at a time, a bit over half generated. */
export function listCppGenerator() {
  const gens: (() => Question)[] = [
    traceQuestion,
    traceQuestion,
    whichCodeQuestion,
    traversalQuestion,
    runtimeQuestion,
    fl,
    signaturesQuestion,
    passOutputQuestion,
    pointerTraceQuestion,
    pointerArithQuestion,
    ctorQuestion,
    declQuestion,
    memErrorQuestion,
    memErrorQuestion,
    () => fromStatic('cpp', pick(FINAL_CPP), 3),
    () => fromStatic('cpp', pick(FINAL_CPP), 3),
  ];
  return () => pick(gens)();
}
