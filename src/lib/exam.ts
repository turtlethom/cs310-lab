import { dominantQuestion, genBigO, growthQuestion, loopQuestion } from './gen/bigo';
import { genLists, runtimeQuestion } from './gen/lists';
import { genCircular, simQuestion } from './gen/circular';
import { genTrees, heightQuestion, propertiesQuestion, removeQuestion, searchPathQuestion, traversalQuestion } from './gen/trees';
import { genArrayTree, relationQuestion } from './gen/arraytree';
import { genHuffman } from './gen/huffman';
import { genRecursion, recursionQuestions as R } from './gen/recursion';
import { genSorting, sortingQuestions as S } from './gen/sorting';
import { genHashing, hashingQuestions as H } from './gen/hashing';
import { genHeaps, heapQuestions as P } from './gen/heaps';
import { genHuffman3, huffman3Questions as F } from './gen/huffman3';
import type { Question, Topic } from './types';
import { shuffle } from './util';

export const GENERATORS: Partial<Record<Topic, () => Question>> = {
  bigo: genBigO,
  lists: genLists,
  circular: genCircular,
  trees: genTrees,
  arraytree: genArrayTree,
  huffman: genHuffman,
};

const TOPIC_ORDER: Topic[] = ['bigo', 'lists', 'circular', 'trees', 'arraytree', 'huffman'];

/** A fresh exam laid out like the printed one: ~27 questions, mixed topics. */
export function newExam(): Question[] {
  const qs: Question[] = [
    dominantQuestion(),
    genBigO(),
    genLists(),
    runtimeQuestion(),
    growthQuestion(),
    loopQuestion(),
    genLists(),
    traversalQuestion(),
    simQuestion(),
    genLists(),
    genTrees(),
    removeQuestion(),
    genCircular(),
    propertiesQuestion(),
    traversalQuestion(),
    genTrees(),
    genBigO(),
    searchPathQuestion(),
    heightQuestion(),
    relationQuestion(),
    genArrayTree(),
    genTrees(),
    genHuffman(),
    loopQuestion(),
    loopQuestion(),
    genHuffman(),
    genLists(),
  ];
  return qs;
}

/** Mixed drill: round-robin over a shuffled topic order. */
export function mixedGenerator() {
  let order: Topic[] = [];
  return () => {
    if (!order.length) order = shuffle(TOPIC_ORDER);
    return GENERATORS[order.pop()!]!();
  };
}

// ---------------- Exam 3 ----------------

export const EXAM3_GENERATORS: Partial<Record<Topic, () => Question>> = {
  recursion: genRecursion,
  sorting: genSorting,
  hashing: genHashing,
  heaps: genHeaps,
  huffman: genHuffman3,
};

/**
 * A fresh Exam 3 in the sample's proportions (sections that were not struck):
 * recursion ~5, hashing ~25, heaps ~25, sorting (from the notes) ~20, Huffman ~15.
 */
export function newExam3(): Question[] {
  return [
    R.tailQuestion(),
    genRecursion(),
    H.whereQuestion(),
    genHashing(),
    H.findProbesQuestion(),
    genHashing(),
    H.sequenceQuestion(),
    genHashing(),
    H.chainQuestion(),
    P.insertQuestion(),
    P.extractQuestion(),
    P.buildQuestion(),
    genHeaps(),
    P.whereQuestion(),
    genHeaps(),
    S.partitionQuestion(),
    S.mergeStackQuestion(),
    S.countingQuestion(),
    P.heapsortQuestion(),
    genSorting(),
    F.firstMergeQuestion(),
    genHuffman3(),
    genHuffman3(),
  ];
}

/** Mixed Exam 3 drill: round-robin over a shuffled topic order. */
export function mixedGenerator3() {
  let order: Topic[] = [];
  return () => {
    if (!order.length) order = shuffle(Object.keys(EXAM3_GENERATORS) as Topic[]);
    return EXAM3_GENERATORS[order.pop()!]!();
  };
}
