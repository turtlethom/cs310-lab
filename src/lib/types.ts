export type Topic =
  | 'bigo'
  | 'lists'
  | 'circular'
  | 'trees'
  | 'arraytree'
  | 'huffman'
  // Exam 3
  | 'recursion'
  | 'sorting'
  | 'hashing'
  | 'heaps'
  // struck from Exam 3, on the final
  | 'graphs'
  | 'balancing'
  // Exam 1 material (on the final)
  | 'cpp';

export const TOPIC_NAMES: Record<Topic, string> = {
  bigo: 'Big-O & Algorithm Performance',
  lists: 'Lists, Stacks, Queues & Linked Lists',
  circular: 'Circular Arrays',
  trees: 'Trees & BSTs',
  arraytree: 'Array-Based Trees',
  huffman: 'Huffman Trees',
  recursion: 'Recursion',
  sorting: 'Sorting (Quick, Merge, Counting, Heap)',
  hashing: 'Hash Tables',
  heaps: 'Binary Heaps',
  graphs: 'Graphs (BFS, DFS, Dijkstra, MST)',
  balancing: 'Self-Balancing Trees (AVL, Red-Black)',
  cpp: 'C++ (files, functions, pointers, classes)',
};

export const EXAM2_TOPICS: Topic[] = ['bigo', 'lists', 'circular', 'trees', 'arraytree', 'huffman'];
export const EXAM3_TOPICS: Topic[] = ['recursion', 'sorting', 'hashing', 'heaps', 'huffman'];

export type Key = string | number;

export type TreeNode = { key: Key; left: TreeNode | null; right: TreeNode | null; label?: string };

/** One slot of an open-addressing table: a key, never used (null), or a tombstone. */
export type OpenCell = Key | null | 'DEL';

export type Figure =
  | { kind: 'tree'; root: TreeNode | null; highlight?: Key[]; caption?: string; edgeLabels?: boolean }
  | {
      kind: 'array';
      cells: (Key | null)[];
      /** labels drawn under a cell, e.g. { 2: 'front' } */
      marks?: Record<number, string>;
      caption?: string;
    }
  | { kind: 'table'; head?: string[]; rows: string[][]; caption?: string }
  /** chaining: `chains[i]` is bucket i front→back. open addressing: `cells`. */
  | { kind: 'hash'; chains?: Key[][]; cells?: OpenCell[]; highlight?: number[]; caption?: string }
  /** a binary heap drawn as a tree and as its array (root at index 0) */
  | { kind: 'heap'; arr: number[]; highlight?: number[]; caption?: string }
  /**
   * a graph drawn from node positions (x, y in a ~360×220 box). Edges are [u, v, weight?];
   * `highlight` names edges as "A-B" (either direction), `marks` puts a small label under a node.
   */
  | {
      kind: 'graph';
      nodes: Record<string, [number, number]>;
      edges: [string, string, number?][];
      directed?: boolean;
      highlight?: string[];
      hot?: string[];
      marks?: Record<string, string>;
      caption?: string;
    }
  /**
   * a linked list drawn as boxes and arrows. `nodes` are in drawing order (left to right);
   * next / prev / head / tail / vars hold indices into `nodes`. `low` drops a node below the row
   * (a new node, or one cut out). `changed` names what to highlight: 'head', 'tail', 'next:I', 'prev:I', 'data:I', 'var:NAME'.
   */
  | {
      kind: 'list';
      nodes: { val: number | 'dummy'; next: number | null; prev?: number | null; low?: boolean; doomed?: boolean }[];
      head: number | null;
      tail?: number | null;
      doubly?: boolean;
      hasTail?: boolean;
      vars?: Record<string, number | null>;
      changed?: string[];
      caption?: string;
    }
  /** C++ memory: stack frames on the left, heap blocks on the right, pointers as arrows */
  | ({ kind: 'mem'; caption?: string } & MemState);

/**
 * One box of memory. `to` makes it a pointer: the id of a cell or heap block, or null for nullptr.
 * `alias` makes it a reference (no storage of its own): the id of the cell it names.
 */
export type MemCell = { id?: string; name?: string; val?: string; to?: string | null; alias?: string };
export type MemBlock = { id: string; title?: string; cells: MemCell[]; freed?: boolean };
export type MemState = {
  frames: { fn: string; cells: MemCell[] }[];
  /** heap blocks, one array per drawn row */
  heap: MemBlock[][];
  /** ids of cells / blocks that just changed */
  changed?: string[];
  /** a static/global area, drawn above the stack */
  globals?: MemCell[];
};

/** The worked solution: Why this works → Steps → Answer → Next time. */
export type Solution = {
  why: string;
  steps: string[];
  answer: string;
  next: string;
  figures?: Figure[];
};

export type Question = {
  id: string;
  topic: Topic;
  points: number;
  /** printed question number, when it differs from the position on the page */
  num?: number;
  /** shared text printed above a group of questions ("For the next 3 questions, …") */
  lead?: string;
  leadCode?: string;
  /** may use `code`, *emphasis* and _{subscript} */
  prompt: string;
  code?: string;
  figure?: Figure;
  /** more figures after `figure`, e.g. a before / after pair */
  figures?: Figure[];
  /** question text printed after the code/figure */
  after?: string;
  /** true = "select all that apply" */
  multi: boolean;
  options: string[];
  /** indices into options */
  answer: number[];
  /** single-choice question where the key accepts any one of `answer` (an “either – or” key) */
  anyOf?: boolean;
  /** shown after a wrong check: a nudge, never the answer */
  hint: string;
  solution: Solution;
};
