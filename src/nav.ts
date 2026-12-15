// The sidebar: pages grouped by topic (the final is cumulative), then the earlier exams.
// Each entry is [page id, kind, short label]. Every page appears exactly once (nav.test.ts).

export type Kind = 'learn' | 'build' | 'quiz' | 'drill' | 'exam';
export type NavItem = [id: string, kind: Kind, label?: string];
export type NavGroup = { title: string; items: NavItem[] };
export type NavSection = { title: string; note?: string; groups: NavGroup[] };

export const KIND_LABEL: Record<Kind, string> = { learn: 'Learn', build: 'Build', quiz: 'Quiz', drill: 'Drill', exam: 'Exam' };

export const NAV: NavSection[] = [
  {
    title: 'Final exam',
    note: 'by topic: learn → quiz → drill',
    groups: [
      { title: 'Start here', items: [['guide4', 'learn', 'Final Study Guide']] },
      {
        title: 'Graphs & MST',
        items: [
          ['graphlearn', 'learn', 'BFS, DFS, Dijkstra'],
          ['mstlearn', 'learn', 'Minimum Spanning Trees'],
          ['graphquiz', 'quiz', 'Graphs & MST Quiz'],
          ['graphdrill', 'drill', 'Graphs & MST Drill'],
        ],
      },
      {
        title: 'Trees & Heaps',
        items: [
          ['traversals', 'learn', 'Tree Traversals'],
          ['bstops', 'learn', 'BST Insert & Remove'],
          ['heapanim', 'learn', 'Binary Heaps'],
          ['huffanim', 'learn', 'Huffman Trees'],
          ['buildheap', 'build', 'Heaps'],
          ['buildhuff', 'build', 'Huffman Tree'],
          ['treequiz', 'quiz', 'Trees & Heaps Quiz'],
          ['treedrill', 'drill', 'Trees & Heaps Drill'],
          ['trees', 'drill', 'BSTs'],
          ['arraytree', 'drill', 'Array-Based Trees'],
          ['drill-heaps', 'drill', 'Binary Heaps'],
          ['huffman', 'drill', 'Huffman (codes, bits)'],
          ['drill-huffman', 'drill', 'Huffman (Exam 3 style)'],
        ],
      },
      {
        title: 'Hash Tables & Sorting',
        items: [
          ['hashanim', 'learn', 'Hash Tables'],
          ['sortanim', 'learn', 'Sorting'],
          ['buildhash', 'build', 'Hash Tables'],
          ['buildquick', 'build', 'Quicksort'],
          ['buildmerge', 'build', 'Merge Sort'],
          ['hashsortquiz', 'quiz', 'Hash Tables & Sorting Quiz'],
          ['hashsortdrill', 'drill', 'Hash Tables & Sorting Drill'],
          ['drill-hashing', 'drill', 'Hash Tables'],
          ['drill-sorting', 'drill', 'Sorting'],
          ['drill-recursion', 'drill', 'Recursion'],
        ],
      },
      {
        title: 'Linked Lists & C++',
        items: [
          ['cppmem', 'learn', 'C++ Memory: Stack & Heap'],
          ['listanim', 'learn', 'Linked Lists'],
          ['circanim', 'learn', 'Circular Arrays'],
          ['listcppquiz', 'quiz', 'Linked Lists & C++ Quiz'],
          ['listcppdrill', 'drill', 'Linked Lists & C++ Drill'],
          ['lists', 'drill', 'Lists, Stacks, Queues'],
          ['circular', 'drill', 'Circular Arrays'],
        ],
      },
      {
        title: 'Time Complexity',
        items: [
          ['bigotable', 'learn', 'Every O(): Time & Space'],
          ['bigocheat', 'learn', 'Cheat Sheet'],
          ['bigoquiz', 'quiz', 'Time Complexity Quiz'],
          ['bigodrill', 'drill', 'Complexity Drill'],
          ['bigo', 'drill', 'Big-O (Exam 2 style)'],
        ],
      },
      {
        title: 'Practice exams',
        items: [
          ['final4', 'exam', 'Exam 4 Sample (Spring 2026)'],
          ['finalalt', 'exam', 'Alternative Final'],
          ['exam1fall', 'exam', 'Exam 1 (Fall 2026)'],
          ['exam2fall', 'exam', 'Exam 2 (Fall 2026)'],
          ['exam3fall', 'exam', 'Exam 3 (Fall 2026)'],
        ],
      },
    ],
  },
  {
    title: 'Earlier exams',
    note: 'samples, mixed drills, Quiz 3',
    groups: [
      {
        title: 'Exam 3',
        items: [
          ['guide3', 'learn', 'Exam 3 Study Guide'],
          ['exam3', 'exam', 'Exam 3 Sample (Spring 2026)'],
          ['exam3new', 'exam', 'New Exam 3 Practice'],
          ['exam3struck', 'exam', 'Struck Questions 16–25'],
          ['mixed3', 'drill', 'Mixed Exam 3 Drill'],
        ],
      },
      {
        title: 'Quiz 3',
        items: [
          ['quiz3', 'quiz', 'Quiz 3 Practice (written)'],
          ['quiz3b', 'quiz', 'Quiz 3 Practice B'],
        ],
      },
      {
        title: 'Exam 2',
        items: [
          ['printed', 'exam', 'Exam 2 Sample (Spring 2026)'],
          ['new', 'exam', 'New Exam 2 Practice'],
          ['mixed', 'drill', 'Mixed Exam 2 Drill'],
        ],
      },
    ],
  },
];
