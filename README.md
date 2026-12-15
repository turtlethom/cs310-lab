# CS 310 Study Lab (Exams 2, 3 and the Final)

A study app for CS 310. **Exam 3** covers recursion, sorting (quicksort, merge sort, counting sort, heapsort), hash tables, binary heaps and Huffman trees (from `refs/exam2notes.txt` and the Exam 3 sample in `refs/`). **Exam 2** covers lists, Big-O, trees, circular arrays and Huffman trees. Built like `linux_tools/linear-algebra-lab`.

```
npm install
npm run dev      # opens the app in the browser
npm test         # checks the printed answers and samples every generator
npm run build    # static dist/ folder
```

## Final (Exam 4) pages

The app opens on these. Sources: `exams/` (Exam 1 and Exam 3 answer keys, the Exam 2 sample, and the Spring 2026 Exam 4 sample with its highlighted key).

- **Final Study Guide**: the whole cumulative topic list, graphs and trees first. Graph sections (terms, matrix vs list, BFS, DFS with discovery/finish times and tree/back/forward/cross edges, Dijkstra with a full distance table and the shortest-paths tree, Kruskal and Prim with their edge tables, MST vs shortest-path tree) are worked on small example graphs; every trace is computed by `src/lib/graph.ts`, not typed by hand. Tree sections cover vocabulary, full/complete/perfect/balanced pictures, arrays, BST ops and traversals, AVL rotations, red-black rules, heaps and Huffman. Then C++, lists, Big-O, hashing and sorting, each pointing at the Exam 1/3/4 questions that tested it.
- **Graphs: BFS, DFS, Dijkstra** (Learn): "one skeleton, three algorithms" (queue vs stack vs min-heap), then each algorithm animated step by step with the pseudo-code line, the queue/stack/heap, the Dijkstra table, and a *why* for every move. Your turn: click the BFS / DFS / Dijkstra order (nudges first, then the answer), and classify DFS edges from dis/finish times. Also: why negative weights break Dijkstra, and concept checks.
- **Minimum Spanning Trees** (Learn): what a spanning tree / MST is (four pictures), an interactive cut-property demo (click vertices to make a cut; the cheapest crossing edge is in the MST, with the swap proof), the cycle property, Kruskal (components colored, why each edge is added or skipped) and Prim (the cut, crossing edges, heap keys) animated, your-turn modes (Kruskal add / skip / stop at V − 1; Prim click the next edge, any tied edge accepted), and Kruskal vs Prim vs Dijkstra (same code, different key; MST vs shortest-paths tree). Steps come from `src/lib/graphSteps.ts`, checked against `graph.ts` in `graphSteps.test.ts`.
- **Hash Tables & Sorting Quiz**: 33 fresh questions (🎲 for another), reusing the tested Exam 3 generators (probing with linear/quadratic/double hashing, finds past removed slots, NIL vs DELETE, chaining, load factor, rehashing; Lomuto partitions, pivot positions, merge-sort states and stacks, quicksort stack depth, counting sort, heapsort, properties) plus 12 new questions worded like the final's (Exam 4 Q20–23, Q26; Fall Exam 3 Q5, Q13, Q24–28) in `src/lib/hashSortQuiz.ts`. **Hash Tables & Sorting Drill** serves them one at a time.
- **Trees & Heaps Quiz**: 31 fresh questions (🎲 for another): BSTs (traversals, height, remove, search paths, shapes, terminology, BST sort, rebuild from preorder), array-stored trees, self-balancing trees from the new `src/lib/gen/balancing.ts` (which rotation fixes an insert, the AVL tree after a sequence of inserts, balance factors / which nodes violate AVL, minimum AVL size, which red-black rules a colored tree breaks, plus concept questions; BF = height(left) − height(right), single node = height 0, as on Exam 3), and heaps (insert, extract, build-heap, heapsort, indices, valid heaps, change-key, where a value can be, O()). **Trees & Heaps Drill** serves them one at a time. `treeHeapQuiz.test.ts` checks 500 random AVL builds, the red-black answers against the drawn colors, and many generated quizzes.
- **Graphs & MST Quiz**: about 30 questions, each group on a freshly generated graph (🎲 for new graphs): adjacency matrix row and list-node count, BFS/DFS orders, BFS distances and parents, DFS dis/finish times, edge kinds and cycles on a directed graph, Dijkstra (order, distance + path with real alternative paths as distractors, how often a distance drops, a table entry after the k-th extraction, a relax), Kruskal (k-th edge added, first rejection), Prim's order, MST total and edges, the cut property, MST vs shortest-paths tree, and 8 concept questions from a 25-question bank modeled on Exam 4 Q27–33. Every solution shows the trace table and highlighted tree. **Graphs & MST Drill** serves them one at a time (`src/lib/graphQuiz.ts`; `graphQuiz.test.ts` checks the answers against graph.ts, e.g. no distractor path is also a shortest path).
- **Time Complexity Quiz**: 33 new questions per quiz (🎲 for another), modeled on every O() question on the exams: code → tight O() (loops, recursion, data-structure calls inside loops, graph loops), which loops are N log N, dominant term / which O() claims are true, the formal definition (tight vs loose reporting, the N = 500 trap, always / sometimes, best vs worst case, c and n₀), growth order, "unique" growth rates, and the O() of ~70 operations (lists, BSTs, heaps, hashing, sorting, graphs, recursion) single-answer and select-all, plus Exam 4 Q19-style O(1) operation sets. **Complexity Drill** serves the same questions one at a time; **Complexity Cheat Sheet** shows the definition, code-reading rules and the facts table the questions come from (`src/lib/complexity.ts`, tested in `complexity.test.ts`).
- **Exam 4 Sample (Spring 2026)**: the 33 questions (100 points) word for word, answers from the highlighted key, a worked solution with figures for each. Q20’s key answer is A only; the solution notes that B also describes open addressing.
- **Alternative Final**: 46 new questions (133 points) on every topic, more than half on graphs and trees (16 graph, 9 tree): BFS/DFS orders on a drawn graph, DFS edge classification from times, a Dijkstra trace (order, distance + path, how often a distance drops, O()), negative weights, Kruskal’s first rejection, MST weight, Prim’s order, MST vs shortest-path tree; plus BST traversals/remove, shapes, array indices, AVL rotations, red-black properties, heap insert/extract/build, Lomuto partition, probing, rehashing, Huffman bits, and C++ (references, pointer arithmetic, delete [], Rule of Three, const, include guards).
- **Exam 1 (Fall 2026)**: the 22 questions word for word (`src/lib/printed1.ts`), answers from the key, worked solutions. No point values are printed, so each counts 1 point; Q14’s partial credit (A full, B half) is noted.
- **Exam 2 (Fall 2026)**: the 23 questions (100 points) from the Version A key, word for word (`src/lib/printed2fall.ts`): algorithm performance, lists, trees. Q13’s key is “Either - Or” (A or D), supported by the `anyOf` question flag.
- **Exam 3 (Fall 2026)**: questions 1–28 (heaps, hash tables, Huffman, sorting; 100 points) plus Section 3 (Andhare): Self-Balancing Trees, printed as 1–6 and numbered 29–34 here (25 points), with the AVL and red-black trees redrawn (`src/lib/printed3fall.ts`).
- All of these have Practice and Mock modes; the mock timer has a 120-minute option (the final’s length).

Graph conventions in every trace: neighbors in alphabetical order, priority-queue ties to the alphabetically first vertex. Code: `src/lib/graph.ts` (BFS, DFS, Dijkstra, Kruskal, Prim), `src/lib/graphExamples.ts` (the drawn graphs), `src/lib/printed4.ts`, `src/lib/final.ts`; the `graph` figure kind is in `src/components/Figures.tsx`. `src/lib/final.test.ts` checks the Exam 4 key and recomputes every traced answer in the alternative final.

## Quiz 3 page

- **Quiz 3 Practice (written)**: the six questions from `CS310-Fall2026-Quiz-3-Practice Questions.pdf` (count list nodes, empty bucket, linear and double-hashing probe index, fill-in-the-blank linear-probing search and insert), plus six more (quadratic probing, the R − k mod R double hash, chaining insert/contains, linear-probing remove, double-hashing search) and a numeric probe-index drill. You type C++; Check translates it (`src/lib/quiz3.ts`) and runs it on test cases, including probe order, and gives counterexamples. Practice mode checks as you go; quiz mode grades at the end. Every question has a worked solution. "reset all" clears answers, results and progress.
- **Quiz 3 Practice B**: eight new questions in the same format: chain length, a string hash (h·31 + c, % m each step), quadratic probing with c1/c2, the next double-hashing probe from the previous one, double-hashing search (blanks), insert that rejects duplicates past removed slots (blanks), chaining remove, and rehash into a bigger table.

## Exam 3 pages

- **Study Guide**: every bullet from `refs/exam2notes.txt` answered, with figures and links to the pages below.
- **Hash Tables** (Learn): animated insert/find/remove with chaining, linear probing, quadratic probing and double hashing; the h(k) and probe formula for every step, probe order under each slot, clusters marked, NIL vs DELETE, a load-factor meter with expected probes, and animated rehashing. Demos for primary clustering, secondary clustering and why DELETE ≠ NIL. “Your turn” has you click every slot a probe examines.
- **Binary Heaps** (Learn): the heap as a tree and as its array, with nodes sliding during percolate-up/down; insert, extract-max/min, change-key, build-heap and heapsort, max or min, with the pseudo-code line highlighted. “Your turn” has you click each swap.
- **Sorting** (Learn): merge sort and quicksort (Lomuto) with the live runtime stack and a recursion tree that grows as calls are made; counting sort with the A / C / B arrays.
- **Build It** (you make every move; each move is checked, wrong moves get a nudge that explains the rule, 💡 Hint gives the answer with the reason, "Show me this step" does it for you; a few exam-style questions follow each finished build):
  - **Build: Hash Tables**: the two kinds of empty slot, empty-from-start (NIL) and empty-after-removal (DELETE). Each table comes with remove / find past the removed slot / find of a missing key / insert that reuses the removed slot; at every probe you choose keep probing, found, not found, insert here, or which empty remove leaves behind.
  - **Build: Heaps**: array → tree (place each A[i], then decide if it is a valid heap and find the bad node), insert, extract, change key (decrease-key, Q11–13), Floyd build-heap, and "Where can it be?" (Q15-style select-all on a tree of slots, with ancestors/descendants explained).
  - **Build: Huffman Tree**: click the two trees to merge at each step (the Q27 table, random tables, words, or your own); then the codes, average/total bits and the Q28 tall-vs-balanced point.
  - **Build: Quicksort**: be the Lomuto partition loop (≤ pivot → swap into the left zone, > pivot → leave it), predict where each pivot lands, place the pivot; first partition only or the whole sort with the runtime stack.
  - **Build: Merge Sort**: click where each call splits, then merge by picking the smaller front (ties → left), with the call tree and runtime stack filling in.
- **Exam 3 Sample (Spring 2026)**: questions 1–15 and 26–28 word for word from `refs/…Exam-3-questions-Mike.pdf`, answers from the highlighted key, each with a worked solution and figures. Questions 16–25 (Graphs, General Balancing Trees) are struck through in both PDFs, so they are on a separate **Struck Questions 16–25** page.
- **New Exam 3 Practice**: fresh questions in the sample's proportions. 🎲 makes a new set.
- **Drills**: recursion, sorting, hash tables, heaps, Huffman (Exam 3 style mixed with the Exam 2 generator), and mixed.

Open-addressing empties use the course's names: empty-from-start (NIL; find stops there) and empty-after-removal (DELETE; find keeps going, insert may reuse it).

Conventions used by Exam 3 questions (each question states its own): heap root at index 0; h(k) = k mod m; quadratic probe (h + i²) mod m; double hashing h₂(k) = R − (k mod R) with R the largest prime < m; chaining inserts at the front; quicksort uses the Lomuto partition with pivot = last element; merge sort mid = ⌊(lo + hi)/2⌋.

## Exam 2 pages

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

- Exam 3: `src/lib/printed3.ts` (the sample exam), `src/lib/hash.ts`, `src/lib/heap.ts`, `src/lib/sort.ts` (the mechanics, shared by questions and animations), `src/lib/hashAnim.ts`, `src/lib/gen/{recursion,sorting,hashing,heaps,huffman3}.ts`, `newExam3()` in `src/lib/exam.ts`. Build It: `src/lib/build/{heap,huff,sort}.ts` (move checking as small state machines, tested against the animation code in `src/lib/build.test.ts`) and `src/components/build/`.

- `src/lib/printed.ts`: the sample exam. `src/lib/gen/*.ts`: one generator per topic (a bank of fixed concept questions plus randomized ones). `src/lib/exam.ts`: assembles a new exam.
- `src/lib/bst.ts`: BST insert/remove/traversals/shape tests and array layout, which the tree questions are computed from.
- Every question has a worked solution: Why this works → Steps → Answer → Next time.
