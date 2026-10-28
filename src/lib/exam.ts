import { dominantQuestion, genBigO, growthQuestion, loopQuestion } from './gen/bigo';
import { genLists, runtimeQuestion } from './gen/lists';
import { genCircular, simQuestion } from './gen/circular';
import { genTrees, heightQuestion, propertiesQuestion, removeQuestion, searchPathQuestion, traversalQuestion } from './gen/trees';
import { genArrayTree, relationQuestion } from './gen/arraytree';
import { genHuffman } from './gen/huffman';
import type { Question, Topic } from './types';
import { shuffle } from './util';

export const GENERATORS: Record<Topic, () => Question> = {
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
    return GENERATORS[order.pop()!]();
  };
}
