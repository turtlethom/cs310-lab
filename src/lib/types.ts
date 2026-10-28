export type Topic = 'bigo' | 'lists' | 'circular' | 'trees' | 'arraytree' | 'huffman';

export const TOPIC_NAMES: Record<Topic, string> = {
  bigo: 'Big-O & Algorithm Performance',
  lists: 'Lists, Stacks, Queues & Linked Lists',
  circular: 'Circular Arrays',
  trees: 'Trees & BSTs',
  arraytree: 'Array-Based Trees',
  huffman: 'Huffman Trees',
};

export type Key = string | number;

export type TreeNode = { key: Key; left: TreeNode | null; right: TreeNode | null; label?: string };

export type Figure =
  | { kind: 'tree'; root: TreeNode | null; highlight?: Key[]; caption?: string; edgeLabels?: boolean }
  | {
      kind: 'array';
      cells: (Key | null)[];
      /** labels drawn under a cell, e.g. { 2: 'front' } */
      marks?: Record<number, string>;
      caption?: string;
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
  /** may use `code` and *emphasis* */
  prompt: string;
  code?: string;
  figure?: Figure;
  /** true = "select all that apply" */
  multi: boolean;
  options: string[];
  /** indices into options */
  answer: number[];
  /** shown after a wrong check: a nudge, never the answer */
  hint: string;
  solution: Solution;
};
