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
import { Quiz3Page } from './components/Quiz3Page';
import { BuildHeapPage } from './components/build/BuildHeapPage';
import { BuildHuffPage } from './components/build/BuildHuffPage';
import { BuildQuickPage } from './components/build/BuildQuickPage';
import { BuildMergePage } from './components/build/BuildMergePage';
import { BuildHashPage } from './components/build/BuildHashPage';
import { PRINTED } from './lib/printed';
import { PRINTED3, PRINTED3_STRUCK } from './lib/printed3';
import { EXAM3_GENERATORS, GENERATORS, mixedGenerator, mixedGenerator3, newExam, newExam3 } from './lib/exam';
import { EXAM2_TOPICS, TOPIC_NAMES, type Topic } from './lib/types';
import type { Question } from './lib/types';

const printed = () => PRINTED;
const printed3 = () => PRINTED3;
const struck3 = () => PRINTED3_STRUCK;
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

type Group = 'Quiz 3' | 'Exam 3 · Learn' | 'Exam 3 · Build It' | 'Exam 3 · Exams' | 'Exam 3 · Drills' | 'Exam 2 · Learn' | 'Exam 2 · Exams' | 'Exam 2 · Drills';
const GROUPS: Group[] = ['Quiz 3', 'Exam 3 · Learn', 'Exam 3 · Build It', 'Exam 3 · Exams', 'Exam 3 · Drills', 'Exam 2 · Learn', 'Exam 2 · Exams', 'Exam 2 · Drills'];

type Page = { id: string; title: string; sub: string; group: Group; el: () => ReactNode };

const PAGES: Page[] = [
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
  return PAGES.some((p) => p.id === h) ? h : 'exam3';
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
          <small>Exam 3: recursion · sorting · hashing · heaps · Huffman</small>
        </div>
        {GROUPS.map((g) => (
          <nav key={g} className={g === 'Exam 2 · Learn' ? 'exam-break' : ''}>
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
