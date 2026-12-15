import { useEffect, useState, type ReactNode } from 'react';
import { ExamPage } from './components/ExamPage';
import { DrillPage } from './components/DrillPage';
import { TraversalPage } from './components/TraversalPage';
import { BstOpsPage } from './components/BstOpsPage';
import { CircularPage } from './components/CircularPage';
import { LinkedListPage } from './components/LinkedListPage';
import { HuffmanPage } from './components/HuffmanPage';
import { HashTablePage } from './components/HashTablePage';
import { HeapPage } from './components/HeapPage';
import { SortingPage } from './components/SortingPage';
import { StudyGuidePage } from './components/StudyGuidePage';
import { FinalGuidePage } from './components/FinalGuidePage';
import { GraphLearnPage } from './components/GraphLearnPage';
import { MstLearnPage } from './components/MstLearnPage';
import { ComplexityCheatSheet } from './components/ComplexityCheatSheet';
import { complexityGenerator, complexityQuiz } from './lib/complexity';
import { graphGenerator, graphQuiz } from './lib/graphQuiz';
import { treeHeapGenerator, treeHeapQuiz } from './lib/treeHeapQuiz';
import { hashSortGenerator, hashSortQuiz } from './lib/hashSortQuiz';
import { listCppGenerator, listCppQuiz } from './lib/listCppQuiz';
import { CppMemoryPage } from './components/CppMemoryPage';
import { Quiz3Page } from './components/Quiz3Page';
import { BuildHeapPage } from './components/build/BuildHeapPage';
import { BuildHuffPage } from './components/build/BuildHuffPage';
import { BuildQuickPage } from './components/build/BuildQuickPage';
import { BuildMergePage } from './components/build/BuildMergePage';
import { BuildHashPage } from './components/build/BuildHashPage';
import { PRINTED } from './lib/printed';
import { PRINTED3, PRINTED3_STRUCK } from './lib/printed3';
import { PRINTED4 } from './lib/printed4';
import { FINAL_ALT } from './lib/final';
import { PRINTED1 } from './lib/printed1';
import { PRINTED3_FALL } from './lib/printed3fall';
import { PRINTED2_FALL } from './lib/printed2fall';
import { EXAM3_GENERATORS, GENERATORS, mixedGenerator, mixedGenerator3, newExam, newExam3 } from './lib/exam';
import { EXAM2_TOPICS, TOPIC_NAMES, type Topic } from './lib/types';
import type { Question } from './lib/types';

const printed = () => PRINTED;
const printed3 = () => PRINTED3;
const struck3 = () => PRINTED3_STRUCK;
const printed4 = () => PRINTED4;
const finalAlt = () => FINAL_ALT;
const printed1 = () => PRINTED1;
const printed3fall = () => PRINTED3_FALL;
const printed2fall = () => PRINTED2_FALL;
const maker = (g: () => Question) => () => g;

const SUBS: Partial<Record<Topic, string>> = {
  bigo: 'loops, growth, c and n₀',
  lists: 'linked lists, stacks, queues',
  circular: 'wrap-around queues',
  trees: 'BST ops, traversals, shapes',
  arraytree: 'child/parent indices',
  huffman: 'codes and total bits',
};

const BLURBS: Partial<Record<Topic, string>> = {
  bigo: 'Loop snippets, dominant terms, growth order, c and n₀, best/average/worst case.',
  lists: 'Stacks, queues, singly/doubly linked lists, dummy nodes, array implementations, runtimes and code snippets.',
  circular: 'Trace enqueue/dequeue with wrap-around — both the “count” and the “one empty slot” conventions.',
  trees: 'BST insert/find/remove (3 cases), traversals, height, search paths, full/complete/perfect/balanced, BST sort.',
  arraytree: 'Left child, right child and parent indices — root at 0 and root at 1 — and drawing a tree into an array.',
  huffman: 'Build the tree, code lengths, codes, total bits, decoding, prefix-free codes.',
};

const DRILLS3: { t: Topic; sub: string; blurb: string }[] = [
  { t: 'recursion', sub: 'base cases, tail calls, stack depth', blurb: 'Trace recursive functions, count calls and stack frames, spot tail recursion, and find the O() of recursive code.' },
  { t: 'sorting', sub: 'partition, merge, counting, heapsort', blurb: 'Lomuto partitions, merge order and the runtime stack, counting-sort arrays, heapsort rounds, and the properties of each sort.' },
  { t: 'hashing', sub: 'probing, the two empties, rehash', blurb: 'Insert with linear/quadratic/double hashing, probe sequences, finds past empty-after-removal (DELETE) slots, reusing them on insert, chains, load factor and rehashing — plus every concept from the notes.' },
  { t: 'heaps', sub: 'insert, extract, build, change-key', blurb: 'Insert / extract / build-heap / change-key results, index arithmetic, valid heaps, where values can be, and the O() of every operation.' },
  { t: 'huffman', sub: 'purpose, first merge, shape', blurb: 'Exam 3 style (purpose, first merge from a percentage table, tree shape) mixed with codes, total bits and decoding.' },
];

type Group = 'Final' | 'Quiz 3' | 'Exam 3 · Learn' | 'Exam 3 · Build It' | 'Exam 3 · Exams' | 'Exam 3 · Drills' | 'Exam 2 · Learn' | 'Exam 2 · Exams' | 'Exam 2 · Drills';
const GROUPS: Group[] = ['Final', 'Quiz 3', 'Exam 3 · Learn', 'Exam 3 · Build It', 'Exam 3 · Exams', 'Exam 3 · Drills', 'Exam 2 · Learn', 'Exam 2 · Exams', 'Exam 2 · Drills'];

type Page = { id: string; title: string; sub: string; group: Group; el: () => ReactNode };

const PAGES: Page[] = [
  // ---------------- Final (Exam 4) ----------------
  { id: 'guide4', title: 'Final Study Guide', sub: 'graphs & trees first, then all', group: 'Final', el: () => <FinalGuidePage /> },
  { id: 'graphlearn', title: 'Graphs: BFS, DFS, Dijkstra', sub: 'animated + your turn, the why', group: 'Final', el: () => <GraphLearnPage /> },
  {
    id: 'graphquiz',
    title: 'Graphs & MST Quiz',
    sub: 'new random graphs every time',
    group: 'Final',
    el: () => (
      <ExamPage
        title="Graphs & MST Quiz"
        subtitle="About 30 questions, each group on a freshly generated graph: adjacency matrix and lists, BFS and DFS orders, DFS times, edge kinds and cycles, Dijkstra (order, distance and path, how often a distance drops, a table entry, relaxing), Kruskal (k-th edge, first rejection), Prim’s order, MST weight and edges, the cut property, MST vs shortest-paths tree, plus concept questions modeled on Exam 4 Q27–33. Every solution shows the trace. 🎲 makes new graphs."
        slot="graphquiz"
        makeQuestions={graphQuiz}
        regenerable
        defaultMinutes={50}
      />
    ),
  },
  { id: 'graphdrill', title: 'Graphs & MST Drill', sub: 'one question at a time, new graph each', group: 'Final', el: () => <DrillPage title="Graphs & MST Drill" blurb="One graph or MST question at a time, each on a new random graph, with the full trace in every solution." make={graphGenerator} /> },
  {
    id: 'treequiz',
    title: 'Trees & Heaps Quiz',
    sub: 'BST, AVL, red-black, heaps',
    group: 'Final',
    el: () => (
      <ExamPage
        title="Trees & Heaps Quiz"
        subtitle="31 fresh questions: BSTs (traversals, height, remove with successor, search paths, full/complete/perfect/balanced, BST sort, rebuild from preorder), array-stored trees (parent/child indices), self-balancing trees (which rotation, the AVL tree after inserts, balance factors, minimum AVL size, red-black rules; BF = height(left) − height(right), a single node has height 0), and heaps (insert, extract, build-heap, heapsort, indices, valid heaps, change-key, where a value can be, O()). 🎲 makes a new quiz."
        slot="treequiz"
        makeQuestions={treeHeapQuiz}
        regenerable
        defaultMinutes={50}
      />
    ),
  },
  { id: 'treedrill', title: 'Trees & Heaps Drill', sub: 'one question at a time', group: 'Final', el: () => <DrillPage title="Trees & Heaps Drill" blurb="One BST, array-tree, AVL / red-black or heap question at a time, each with a worked solution." make={treeHeapGenerator} /> },
  {
    id: 'hashsortquiz',
    title: 'Hash Tables & Sorting Quiz',
    sub: 'probing, chaining, quick/merge/heap/counting',
    group: 'Final',
    el: () => (
      <ExamPage
        title="Hash Tables & Sorting Quiz"
        subtitle="33 fresh questions. Hash tables: where keys land and probe sequences (linear, quadratic, double hashing), finds past removed slots, empty-from-start vs empty-after-removal, chaining, load factor, rehashing, plus the final’s open-addressing vs chaining, Θ(1 + α), prime sizes and worst case. Sorting: Lomuto partitions and pivot positions, merge-sort states and call stacks, quicksort stack depth, counting-sort arrays, heapsort, O() and properties, plus the final’s pivot choice, final merge, in-place and counting-sort questions. 🎲 makes a new quiz."
        slot="hashsortquiz"
        makeQuestions={hashSortQuiz}
        regenerable
        defaultMinutes={50}
      />
    ),
  },
  { id: 'hashsortdrill', title: 'Hash Tables & Sorting Drill', sub: 'one question at a time', group: 'Final', el: () => <DrillPage title="Hash Tables & Sorting Drill" blurb="One hash-table or sorting question at a time, each with a worked solution." make={hashSortGenerator} /> },
  { id: 'cppmem', title: 'C++ Memory: Stack & Heap', sub: 'animated pointers, copies, new/delete', group: 'Final', el: () => <CppMemoryPage /> },
  {
    id: 'listcppquiz',
    title: 'Linked Lists & C++ Quiz',
    sub: 'pointer code, parameters, memory',
    group: 'Final',
    el: () => (
      <ExamPage
        title="Linked Lists & C++ Quiz"
        subtitle="34 fresh questions, with box-and-arrow pictures. Linked lists: trace pointer code on a drawn list, pick the code that turns one picture into another, predict what traversals print, runtimes, stacks and queues, plus the final’s delete-given-pointer, binary search, O(1) sets and deep vs shallow copy. C++: signatures from output (Exam 4 Q1), value vs reference vs pointer, pointer and reference traces, pointer arithmetic, which constructor runs, memory errors, and Exam 1 / Exam 4 style questions on files, Makefiles, new/delete and the rule of three. Solutions draw the stack and heap. 🎲 makes a new quiz."
        slot="listcppquiz"
        makeQuestions={listCppQuiz}
        regenerable
        defaultMinutes={50}
      />
    ),
  },
  { id: 'listcppdrill', title: 'Linked Lists & C++ Drill', sub: 'one question at a time', group: 'Final', el: () => <DrillPage title="Linked Lists & C++ Drill" blurb="One linked-list or C++ question at a time, each with a worked solution and a picture of the pointers." make={listCppGenerator} /> },
  {
    id: 'bigoquiz',
    title: 'Time Complexity Quiz',
    sub: 'every O() question type, new each time',
    group: 'Final',
    el: () => (
      <ExamPage
        title="Time Complexity Quiz"
        subtitle="33 questions modeled on every O() question on your exams and the sample final: code → tight O(), which loops are N log N, dominant terms and which O() claims are true, the formal definition (always / sometimes, c and n₀, the N = 500 trap, best vs worst case), growth order, and the O() of operations on lists, BSTs, heaps, hash tables, sorts and graphs. 🎲 makes a new quiz. See the cheat sheet for the rules."
        slot="bigoquiz"
        makeQuestions={complexityQuiz}
        regenerable
        defaultMinutes={50}
      />
    ),
  },
  { id: 'bigocheat', title: 'Complexity Cheat Sheet', sub: 'the definition, code rules, every O()', group: 'Final', el: () => <ComplexityCheatSheet /> },
  { id: 'bigodrill', title: 'Complexity Drill', sub: 'endless O() questions, one at a time', group: 'Final', el: () => <DrillPage title="Time Complexity Drill" blurb="One question at a time, all O() question types, weighted toward code and data-structure operations." make={complexityGenerator} /> },
  { id: 'mstlearn', title: 'Minimum Spanning Trees', sub: 'cut property, Kruskal, Prim', group: 'Final', el: () => <MstLearnPage /> },
  {
    id: 'final4',
    title: 'Exam 4 Sample (Spring 2026)',
    sub: 'the 33 questions, word for word',
    group: 'Final',
    el: () => (
      <ExamPage
        title="CS 310 Exam 4 — Spring 2026 (Version A)"
        subtitle="The sample final word for word, with the highlighted answers from the key and a worked solution (with figures) for every question. 33 questions, 100 points."
        slot="final4"
        makeQuestions={printed4}
        defaultMinutes={120}
      />
    ),
  },
  {
    id: 'finalalt',
    title: 'Alternative Final',
    sub: 'new questions, heavy on graphs & trees',
    group: 'Final',
    el: () => (
      <ExamPage
        title="Alternative Final Practice"
        subtitle="New questions on every final topic in the same style — C++, lists, Big-O, BSTs, AVL/red-black, heaps, sorting, hashing, Huffman — with more than half on graphs and trees: BFS/DFS orders, DFS times and edge kinds, a full Dijkstra trace, Kruskal and Prim."
        slot="finalalt"
        makeQuestions={finalAlt}
        defaultMinutes={120}
      />
    ),
  },
  {
    id: 'exam1fall',
    title: 'Exam 1 (Fall 2026)',
    sub: 'your Exam 1, word for word',
    group: 'Final',
    el: () => (
      <ExamPage
        title="CS 310 Exam 1 — Fall 2026"
        subtitle="Your graded Exam 1 word for word, with the answers from the key and a worked solution for each. The exam prints no point values, so each question counts 1 point here. On Q14 the key gives full credit for A and half credit for B as well as C."
        slot="exam1fall"
        makeQuestions={printed1}
      />
    ),
  },
  {
    id: 'exam2fall',
    title: 'Exam 2 (Fall 2026)',
    sub: 'your Exam 2, word for word',
    group: 'Final',
    el: () => (
      <ExamPage
        title="CS 310 Fall 2026 Exam 2 (Version A)"
        subtitle="Your graded Exam 2 word for word: algorithm performance, lists and trees (23 questions, 100 points), with the answers from the key and a worked solution for each. Q13 is marked “Either - Or” on the key, so A or D counts."
        slot="exam2fall"
        makeQuestions={printed2fall}
      />
    ),
  },
  {
    id: 'exam3fall',
    title: 'Exam 3 (Fall 2026)',
    sub: 'your Exam 3 + self-balancing section',
    group: 'Final',
    el: () => (
      <ExamPage
        title="CS 310 Exam 3 — Fall 2026 (11/18/26)"
        subtitle="Your graded Exam 3 word for word: heaps, hash tables, Huffman trees and sorting (questions 1–28, 100 points), followed by Section 3 (Andhare): Self-Balancing Trees, printed as its questions 1–6 and numbered 29–34 here (25 points). Answers from the key, a worked solution for each."
        slot="exam3fall"
        makeQuestions={printed3fall}
      />
    ),
  },
  { id: 'quiz3', title: 'Quiz 3 Practice (written)', sub: 'write the C++: chains, probing', group: 'Quiz 3', el: () => <Quiz3Page which="a" /> },
  { id: 'quiz3b', title: 'Quiz 3 Practice B', sub: 'new questions, same format', group: 'Quiz 3', el: () => <Quiz3Page which="b" /> },
  // ---------------- Exam 3 ----------------
  { id: 'guide3', title: 'Study Guide', sub: 'every bullet from the notes', group: 'Exam 3 · Learn', el: () => <StudyGuidePage /> },
  { id: 'hashanim', title: 'Hash Tables', sub: 'animated probing, chains, rehash', group: 'Exam 3 · Learn', el: () => <HashTablePage /> },
  { id: 'heapanim', title: 'Binary Heaps', sub: 'tree + array, percolate, heapsort', group: 'Exam 3 · Learn', el: () => <HeapPage /> },
  { id: 'sortanim', title: 'Sorting', sub: 'merge, quick, counting + stack', group: 'Exam 3 · Learn', el: () => <SortingPage /> },
  { id: 'huffanim', title: 'Huffman Trees', sub: 'animated build (Exams 2 & 3)', group: 'Exam 3 · Learn', el: () => <HuffmanPage /> },
  { id: 'buildhash', title: 'Build: Hash Tables', sub: 'empty-from-start vs after-removal', group: 'Exam 3 · Build It', el: () => <BuildHashPage /> },
  { id: 'buildheap', title: 'Build: Heaps', sub: 'insert, extract, array → tree, Q15', group: 'Exam 3 · Build It', el: () => <BuildHeapPage /> },
  { id: 'buildhuff', title: 'Build: Huffman Tree', sub: 'pick every merge yourself', group: 'Exam 3 · Build It', el: () => <BuildHuffPage /> },
  { id: 'buildquick', title: 'Build: Quicksort', sub: 'be the partition loop', group: 'Exam 3 · Build It', el: () => <BuildQuickPage /> },
  { id: 'buildmerge', title: 'Build: Merge Sort', sub: 'split and merge by hand', group: 'Exam 3 · Build It', el: () => <BuildMergePage /> },
  {
    id: 'exam3',
    title: 'Exam 3 Sample (Spring 2026)',
    sub: 'questions 1–15, 26–28, word for word',
    group: 'Exam 3 · Exams',
    el: () => (
      <ExamPage
        title="CS 310 Exam 3 — Spring 2026 (4/29/26)"
        subtitle="The sample exam word for word, with the highlighted answers from the key and a worked solution for every question. Questions 16–25 (Graphs, General Balancing Trees) are struck through in the key, so they are on their own page."
        slot="exam3"
        makeQuestions={printed3}
      />
    ),
  },
  {
    id: 'exam3new',
    title: 'New Exam 3 Practice',
    sub: 'same topics, fresh questions',
    group: 'Exam 3 · Exams',
    el: () => (
      <ExamPage
        title="New Exam 3 Practice"
        subtitle="Fresh questions in the sample exam’s proportions: recursion, hash tables, binary heaps, sorting (from the notes) and Huffman trees. 🎲 makes another one."
        slot="exam3new"
        makeQuestions={newExam3}
        regenerable
      />
    ),
  },
  {
    id: 'exam3struck',
    title: 'Struck Questions 16–25',
    sub: 'graphs & balancing (not on exam)',
    group: 'Exam 3 · Exams',
    el: () => (
      <ExamPage
        title="Exam 3 Sample — Questions 16–25"
        subtitle="These Graphs and General Balancing Trees questions are struck through in both PDFs, so they are not on this exam. Kept here word for word, with answers, in case you want them."
        slot="exam3struck"
        makeQuestions={struck3}
      />
    ),
  },
  { id: 'mixed3', title: 'Mixed Exam 3 Drill', sub: 'all Exam 3 topics', group: 'Exam 3 · Drills', el: () => <DrillPage title="Mixed Exam 3 Drill" blurb="Endless questions, rotating through recursion, sorting, hash tables, heaps and Huffman trees." make={mixedGenerator3} /> },
  ...DRILLS3.map(
    ({ t, sub, blurb }): Page => ({
      id: `drill-${t}`,
      title: TOPIC_NAMES[t].replace(' (Quick, Merge, Counting, Heap)', ''),
      sub,
      group: 'Exam 3 · Drills',
      el: () => <DrillPage title={TOPIC_NAMES[t]} blurb={blurb} make={maker(EXAM3_GENERATORS[t]!)} />,
    }),
  ),

  // ---------------- Exam 2 ----------------
  { id: 'traversals', title: 'Tree Traversals', sub: 'animated pre/in/postorder', group: 'Exam 2 · Learn', el: () => <TraversalPage /> },
  { id: 'bstops', title: 'BST Insert & Remove', sub: 'animated, all 3 remove cases', group: 'Exam 2 · Learn', el: () => <BstOpsPage /> },
  { id: 'circanim', title: 'Circular Arrays', sub: 'animated queue, wrap-around', group: 'Exam 2 · Learn', el: () => <CircularPage /> },
  { id: 'listanim', title: 'Linked Lists', sub: 'animated pointers, insert/remove', group: 'Exam 2 · Learn', el: () => <LinkedListPage /> },
  {
    id: 'printed',
    title: 'Exam 2 Sample (Spring 2026)',
    sub: 'the 27 sample questions',
    group: 'Exam 2 · Exams',
    el: () => <ExamPage title="CS 310 Exam 2 — Spring 2026 (Version A)" subtitle="The sample exam, word for word. Every question has a worked solution." slot="printed" makeQuestions={printed} />,
  },
  {
    id: 'new',
    title: 'New Exam 2 Practice',
    sub: 'same format, fresh questions',
    group: 'Exam 2 · Exams',
    el: () => (
      <ExamPage
        title="New Practice Exam"
        subtitle="27 new questions in the sample exam’s style, mixing every topic (no heaps, no sorting algorithms). 🎲 makes another one."
        slot="new"
        makeQuestions={newExam}
        regenerable
      />
    ),
  },
  { id: 'mixed', title: 'Mixed Exam 2 Drill', sub: 'all topics, one at a time', group: 'Exam 2 · Drills', el: () => <DrillPage title="Mixed Drill" blurb="Endless questions, rotating through every topic." make={mixedGenerator} /> },
  ...EXAM2_TOPICS.map(
    (t): Page => ({
      id: t,
      title: TOPIC_NAMES[t],
      sub: SUBS[t]!,
      group: 'Exam 2 · Drills',
      el: () => <DrillPage title={TOPIC_NAMES[t]} blurb={BLURBS[t]!} make={maker(GENERATORS[t]!)} />,
    }),
  ),
];

const fromHash = () => {
  const h = window.location.hash.replace('#', '');
  return PAGES.some((p) => p.id === h) ? h : 'guide4';
};

export function App() {
  const [page, setPage] = useState(fromHash);
  useEffect(() => {
    const on = () => setPage(fromHash());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  const current = PAGES.find((p) => p.id === page)!;
  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          CS 310 Study Lab
          <small>Final: cumulative + graphs · Dec 15</small>
        </div>
        {GROUPS.map((g) => (
          <nav key={g} className={g === 'Exam 2 · Learn' || g === 'Quiz 3' ? 'exam-break' : ''}>
            <div className="group">{g}</div>
            {PAGES.filter((p) => p.group === g).map((p) => (
              <a key={p.id} href={`#${p.id}`} className={p.id === page ? 'on' : ''}>
                {p.title}
                <small>{p.sub}</small>
              </a>
            ))}
          </nav>
        ))}
      </aside>
      <main key={page}>{current.el()}</main>
    </div>
  );
}
