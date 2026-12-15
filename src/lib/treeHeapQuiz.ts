// Trees & Heaps quiz for the final: BSTs, array-based trees, self-balancing trees (AVL,
// red-black) and binary heaps / heapsort. Reuses the tested Exam 2 / Exam 3 generators
// and adds gen/balancing.ts for AVL and red-black trees.
import type { Question } from './types';
import { shuffle } from './util';
import { bstSortQuestion, genTrees, heightQuestion, propertiesQuestion, reconstructQuestion, removeQuestion, searchPathQuestion, terminologyQuestion, traversalQuestion } from './gen/trees';
import { formulaQuestion, relationQuestion, toArrayQuestion } from './gen/arraytree';
import { genHeaps, heapQuestions as H } from './gen/heaps';
import { avlResultQuestion, balancingStatic, bfQuestion, genBalancing, minNodesQuestion, rbQuestion, rotationQuestion } from './gen/balancing';

/** ~31 questions: 10 BST, 3 array-tree, 8 AVL/red-black, 10 heap. */
export function treeHeapQuiz(): Question[] {
  return [
    traversalQuestion(),
    traversalQuestion(),
    heightQuestion(),
    removeQuestion(),
    searchPathQuestion(),
    propertiesQuestion(),
    terminologyQuestion(),
    bstSortQuestion(),
    reconstructQuestion(),
    genTrees(),
    relationQuestion(),
    formulaQuestion(),
    toArrayQuestion(),
    rotationQuestion(),
    rotationQuestion(),
    avlResultQuestion(),
    bfQuestion(),
    minNodesQuestion(),
    rbQuestion(),
    ...shuffle([0, 1, 2, 3, 4, 5, 6, 7]).slice(0, 2).map(() => balancingStatic()),
    H.insertQuestion(),
    H.extractQuestion(),
    H.buildQuestion(),
    H.heapsortQuestion(),
    H.indexQuestion(),
    H.validQuestion(),
    H.changeKeyQuestion(),
    H.whereQuestion(),
    H.bigOQuestion(),
    genHeaps(),
  ];
}

/** Endless drill across the four areas. */
export function treeHeapGenerator() {
  const gens = [genTrees, genTrees, () => (Math.random() < 0.5 ? relationQuestion() : toArrayQuestion()), genBalancing, genBalancing, genHeaps, genHeaps];
  return (): Question => gens[Math.floor(Math.random() * gens.length)]();
}
