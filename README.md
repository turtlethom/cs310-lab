# CS 310 Exam 2 Lab

A study app for CS 310 Exam 2 (lists, Big-O, trees, circular arrays, Huffman trees; no heaps or sorting), built like `linux_tools/linear-algebra-lab`.

```
npm install
npm run dev      # opens the app in the browser
npm test         # checks the printed answers and samples every generator
npm run build    # static dist/ folder
```

## Pages

- **Practice Exam (Spring 2026)**: the 27 sample-exam questions word for word, with the highlighted answers from `../CS310-Exam-2-Spring-2026-solution.pdf`.
- **New Practice Exam**: 27 fresh questions in the same style, from every topic. 🎲 makes a new set.
- Both have **Practice** (Check gives a nudge when wrong; Show answer opens a worked solution; first try = full points, after a nudge = half) and **Mock exam** (optional timer, no hints, Submit grades everything with a per-topic breakdown; select-all questions get partial credit). Best and last scores are kept in localStorage.
- **Tree Traversals** (Learn): animated preorder/inorder/postorder with the code, call stack and the "walk around the tree" trick, plus a "Your turn" mode where you click nodes in order.
- **BST Insert & Remove** (Learn): animated insert (each comparison, the empty spot) and remove (all 3 cases, successor or predecessor), nodes sliding into place; "Your turn" has you click the search path, the insert spot, the removal case and the successor/predecessor.
- **Circular Arrays** (Learn): animated circular queue as a ring and as an array, front/rear arrows that wrap around, the % math for every step, stale values, an animated resize, both conventions (count or one empty slot); "Your turn" asks where enqueue writes, where front/rear move, the size, and whether it is full.
- **Linked Lists** (Learn): animated nodes and pointer arrows for push/pop at both ends, find, remove, insert-after and delete-given-pointer (incl. the copy-the-next-node trick), with the C++ line by line, a hop counter, and toggles for singly/doubly, tail pointer and dummy node; "Your turn" has you order pointer statements (with an explanation when an order breaks the list) and pick runtimes.
- **Huffman Trees** (Learn): animated build (priority queue as a forest, two smallest merged each step, ties explained), codes read off root-to-leaf, total vs fixed-length bits, plus animated encode and decode; "Your turn" has you pick each merge, decode a bit string by clicking leaves, and compute total bits.
- **Topic drills**: one question at a time for each topic, or mixed.

Questions state their conventions (root at index 0 or 1; circular queue with a count or with one empty slot; height counted in nodes or edges), because the course's convention wasn't confirmed.

## Code

- `src/lib/printed.ts`: the sample exam. `src/lib/gen/*.ts`: one generator per topic (a bank of fixed concept questions plus randomized ones). `src/lib/exam.ts`: assembles a new exam.
- `src/lib/bst.ts`: BST insert/remove/traversals/shape tests and array layout, which the tree questions are computed from.
- Every question has a worked solution: Why this works → Steps → Answer → Next time.
