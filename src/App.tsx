import { useEffect, useState, type ReactNode } from 'react';
import { ExamPage } from './components/ExamPage';
import { DrillPage } from './components/DrillPage';
import { TraversalPage } from './components/TraversalPage';
import { BstOpsPage } from './components/BstOpsPage';
import { CircularPage } from './components/CircularPage';
import { LinkedListPage } from './components/LinkedListPage';
import { HuffmanPage } from './components/HuffmanPage';
import { PRINTED } from './lib/printed';
import { GENERATORS, mixedGenerator, newExam } from './lib/exam';
import { TOPIC_NAMES, type Topic } from './lib/types';

const printed = () => PRINTED;
const topicMakers = Object.fromEntries((Object.keys(GENERATORS) as Topic[]).map((t) => [t, () => GENERATORS[t]])) as Record<Topic, () => () => ReturnType<(typeof GENERATORS)[Topic]>>;

const SUBS: Record<Topic, string> = {
  bigo: 'loops, growth, c and n₀',
  lists: 'linked lists, stacks, queues',
  circular: 'wrap-around queues',
  trees: 'BST ops, traversals, shapes',
  arraytree: 'child/parent indices',
  huffman: 'codes and total bits',
};

const BLURBS: Record<Topic, string> = {
  bigo: 'Loop snippets, dominant terms, growth order, c and n₀, best/average/worst case.',
  lists: 'Stacks, queues, singly/doubly linked lists, dummy nodes, array implementations, runtimes and code snippets.',
  circular: 'Trace enqueue/dequeue with wrap-around — both the “count” and the “one empty slot” conventions.',
  trees: 'BST insert/find/remove (3 cases), traversals, height, search paths, full/complete/perfect/balanced, BST sort.',
  arraytree: 'Left child, right child and parent indices — root at 0 and root at 1 — and drawing a tree into an array.',
  huffman: 'Build the tree, code lengths, codes, total bits, decoding, prefix-free codes.',
};

type Page = { id: string; title: string; sub: string; group: 'Learn' | 'Exams' | 'Topic drills'; el: () => ReactNode };

const PAGES: Page[] = [
  {
    id: 'traversals',
    title: 'Tree Traversals',
    sub: 'animated pre/in/postorder',
    group: 'Learn',
    el: () => <TraversalPage />,
  },
  {
    id: 'bstops',
    title: 'BST Insert & Remove',
    sub: 'animated, all 3 remove cases',
    group: 'Learn',
    el: () => <BstOpsPage />,
  },
  {
    id: 'circanim',
    title: 'Circular Arrays',
    sub: 'animated queue, wrap-around',
    group: 'Learn',
    el: () => <CircularPage />,
  },
  {
    id: 'listanim',
    title: 'Linked Lists',
    sub: 'animated pointers, insert/remove',
    group: 'Learn',
    el: () => <LinkedListPage />,
  },
  {
    id: 'huffanim',
    title: 'Huffman Trees',
    sub: 'animated build, encode, decode',
    group: 'Learn',
    el: () => <HuffmanPage />,
  },
  {
    id: 'printed',
    title: 'Practice Exam (Spring 2026)',
    sub: 'the 27 sample questions',
    group: 'Exams',
    el: () => <ExamPage title="CS 310 Exam 2 — Spring 2026 (Version A)" subtitle="The sample exam, word for word. Every question has a worked solution." slot="printed" makeQuestions={printed} />,
  },
  {
    id: 'new',
    title: 'New Practice Exam',
    sub: 'same format, fresh questions',
    group: 'Exams',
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
  {
    id: 'mixed',
    title: 'Mixed Drill',
    sub: 'all topics, one at a time',
    group: 'Topic drills',
    el: () => <DrillPage title="Mixed Drill" blurb="Endless questions, rotating through every topic." make={mixedGenerator} />,
  },
  ...(Object.keys(TOPIC_NAMES) as Topic[]).map(
    (t): Page => ({
      id: t,
      title: TOPIC_NAMES[t],
      sub: SUBS[t],
      group: 'Topic drills',
      el: () => <DrillPage title={TOPIC_NAMES[t]} blurb={BLURBS[t]} make={topicMakers[t]} />,
    }),
  ),
];

const fromHash = () => {
  const h = window.location.hash.replace('#', '');
  return PAGES.some((p) => p.id === h) ? h : 'printed';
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
          CS 310 Exam 2 Lab
          <small>lists · Big-O · trees</small>
        </div>
        {(['Learn', 'Exams', 'Topic drills'] as const).map((g) => (
          <nav key={g}>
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
