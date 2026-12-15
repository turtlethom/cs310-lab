// Hash Tables & Sorting quiz for the final. Reuses the tested Exam 3 generators
// (gen/hashing.ts, gen/sorting.ts, heapsort from gen/heaps.ts) and adds new questions
// worded like the final's: Exam 4 Q20–23 and Q26, Fall Exam 3 Q5, Q13, Q24–28.
import type { Question } from './types';
import { pick, shuffle } from './util';
import { fromStatic, type Static } from './gen/common';
import { genHashing, hashingQuestions as HQ } from './gen/hashing';
import { genSorting, sortingQuestions as SQ } from './gen/sorting';
import { heapQuestions } from './gen/heaps';

export const FINAL_HASH: Static[] = [
  {
    prompt: 'Which of the following could be true of a hash table that uses *open addressing*, but does *not* describe a hash table that uses chaining? Select all correct answers, one or more.',
    right: ['The load factor is always ≤ 1.0', 'Removed slots must be marked empty-after-removal [DELETE] rather than empty-from-start [NIL]'],
    wrong: ['Supports worst-case O(1) insert no matter the load factor', 'The load factor can be greater than 1.0', 'Each slot holds a linked list of keys'],
    hint: 'In open addressing every key lives in its own slot of the array.',
    solution: { why: 'Open addressing stores at most one key per slot, so N ≤ m (λ ≤ 1), and a removal must leave a DELETE marker so later finds keep probing past it. Chaining can have λ > 1, never needs DELETE markers, and can insert at the front of a chain in O(1) worst case (Exam 4 Q20, Exam 3 Q5).', steps: ['Open addressing: λ ≤ 1, NIL vs DELETE.', 'Chaining: λ can exceed 1, O(1) front insert, linked lists.'], answer: 'The first two', next: 'Know which features belong to which strategy.' },
  },
  {
    prompt: 'Which of the following could be true of a hash table that uses *chaining*, but does *not* describe a hash table that uses open addressing? Select all correct answers, one or more.',
    right: ['The load factor could be > 1.0', 'Supports worst-case O(1) insert (at the front of a chain) no matter the load factor'],
    wrong: ['Contains both empty-from-start [NIL] and empty-after-removal [DELETE] markers', 'The number of buckets should be a prime number', 'A full table cannot accept another insert without rehashing'],
    hint: 'Chains can grow without limit; slots can’t.',
    solution: { why: 'Chains let N exceed m, and linking at the head is O(1) regardless of chain length (with no duplicate check). NIL/DELETE belong to open addressing. A prime table size helps both strategies, so it doesn’t distinguish them (Exam 3 Q5).', steps: ['λ > 1 only possible with chaining.', 'O(1) worst-case insert at a chain’s head.'], answer: 'The first two', next: 'Prime sizes help both strategies.' },
  },
  {
    prompt: 'A hash table with chaining (unordered linked lists) has N keys in M buckets with uniform hashing and load factor α = N/M. What is the expected cost of an *unsuccessful* search?',
    right: ['Θ(1 + α)'],
    wrong: ['Θ(1)', 'Θ(α)', 'Θ(N)'],
    hint: 'Count the work to find the bucket, plus the expected length of the chain you walk to the end.',
    solution: { why: '1 for computing the hash and finding the bucket, plus α expected nodes in that chain, all of which are checked because the key isn’t there (Exam 4 Q21).', steps: ['Θ(α) alone forgets the hashing step, which matters when α is tiny.'], answer: 'Θ(1 + α)', next: 'With α kept constant by rehashing, that is O(1) on average.' },
  },
  {
    prompt: 'A student says, “Hash tables always search in O(1) time.” Which correction is most accurate?',
    right: ['Hash tables have average-case O(1) search, but worst-case search can be O(N)'],
    wrong: ['Hash tables never search in O(1) time', 'Hash tables always search in O(log N) time', 'Hash tables are slower than arrays in every situation'],
    hint: 'What happens if every key collides?',
    solution: { why: 'With a good hash and a bounded load factor, the expected cost is O(1). If all keys land in one bucket (or one probe cluster), search degrades to linear (Exam 4 Q23).', steps: ['Average O(1), worst O(N).'], answer: 'Average O(1), worst O(N)', next: 'Watch “always” in answer choices.' },
  },
  {
    prompt: 'Why are prime numbers often chosen as hash table sizes?',
    right: ['They reduce repeating probe and bucket patterns caused by keys that share common factors with the table size'],
    wrong: ['They guarantee there are no collisions', 'They make division-based hash functions faster to compute', 'They allow chaining to run in O(1) in the worst case'],
    hint: 'Think of keys 10, 20, 30, 40 in a table of size 10 vs size 11.',
    solution: { why: 'With m = 10, keys that are multiples of 10 all map to slot 0. A prime m shares no factor with such patterns, so they spread out. It also guarantees that a double-hashing step h₂ visits every slot (Exam 3 Q6).', steps: ['10, 20, 30, 40 mod 10 → all 0. mod 11 → 10, 9, 8, 7.'], answer: 'Fewer patterns from common factors', next: 'Nothing guarantees no collisions.' },
  },
  {
    prompt: 'Many keys hash to the same bucket of a chaining hash table, making searches slow. Which change best improves the *worst-case* search within a bucket, while keeping chaining?',
    right: ['Replace each bucket’s linked list with a self-balancing BST such as an AVL tree'],
    wrong: ['Replace each linked list with an ordinary, unbalanced BST', 'Increase the table size but keep the same hash function, assuming collisions disappear', 'Replace each linked list with an unsorted dynamic array'],
    hint: 'Which structure guarantees O(log n) search no matter the insertion order?',
    solution: { why: 'A balanced BST makes a bucket of b keys searchable in O(log b) worst case. An unbalanced BST can still degrade to a stick, an unsorted array is still linear, and a bigger table doesn’t help if the hash function keeps sending keys to one bucket (Fall Exam 3 Q13).', steps: ['O(b) → O(log b) per bucket.'], answer: 'Self-balancing BST buckets', next: 'Java’s HashMap does exactly this for long chains.' },
  },
];

export const FINAL_SORT: Static[] = [
  {
    prompt: 'Which of the following are accurate statements about choosing the pivot for quicksort? Select all correct answers, one or more.',
    right: ['For quicksort to sort correctly, any element of the sub-array can serve as the pivot', 'For quicksort to run efficiently, the pivot should be expected to split off some fraction of the sub-array into each part'],
    wrong: ['For quicksort to sort correctly, the pivot must be the median of all the elements', 'The pivot must always be the last element, or quicksort gives the wrong answer'],
    hint: 'Separate correctness (does it sort?) from efficiency (how fast?).',
    solution: { why: 'Partition works for any pivot: everything ≤ pivot goes left and the pivot lands in its final spot. Speed depends on balance: fractional splits give O(N log N), while always-extreme pivots give O(N²) (Fall Exam 3 Q24).', steps: ['Correctness: any pivot.', 'Efficiency: balanced-ish splits.'], answer: 'The first two', next: 'Median-of-three and random pivots aim for balance.' },
  },
  {
    prompt: 'What is the tight upper bound O() of the *final* merge operation performed when merge sort runs on N elements?',
    right: ['O(N)'],
    wrong: ['O(1)', 'O(log N)', 'O(N log N)'],
    hint: 'How much work does one merge of two sorted halves do per output element?',
    solution: { why: 'Merging repeatedly takes the smaller front element, outputting one element per comparison: N elements → O(N). N log N is the cost of the whole sort (log N levels of merging), not of one merge (Fall Exam 3 Q25).', steps: ['One merge: linear in its total size.'], answer: 'O(N)', next: 'Whole sort = O(N) per level × log N levels.' },
  },
  {
    prompt: 'Which is easier to perform in place (that is, with O(1) extra storage)?',
    right: ['Partition (and therefore quicksort)'],
    wrong: ['Merge (and therefore merge sort)', 'The two are equally easy to do in place'],
    hint: 'Which one only swaps elements within the array?',
    solution: { why: 'Lomuto/Hoare partition just swaps inside the sub-array. A standard merge needs a temporary array of size N (Fall Exam 3 Q26).', steps: ['Quicksort: in-place partition, O(log N) average stack.', 'Merge sort: O(N) extra array.'], answer: 'Partition', next: 'Heapsort is also in place: O(1) extra.' },
  },
  {
    prompt: 'Which assumptions must hold for counting sort to sort N integers in worst case O(N) time? Select all correct answers.',
    right: ['The values fall within a limited range (the range size k is O(N) or constant)'],
    wrong: ['The values must not contain duplicates', 'The values must be consecutive integers with no gaps', 'The values must already be nearly sorted'],
    hint: 'Counting sort is O(N + k). What has to be true of k?',
    solution: { why: 'It allocates a count array with one slot per possible value: O(N + k). That is O(N) only when k is limited. Duplicates are fine (that is what the counts are for), and gaps just leave zero counts (Fall Exam 3 Q27).', steps: ['k = O(N) → O(N + k) = O(N).'], answer: 'A limited range of values', next: 'Counting sort never compares keys, so the N log N lower bound doesn’t apply.' },
  },
  {
    prompt: 'Considering the best possible implementation of each, which of these sorts has the worst *average-case* O()?',
    right: ['Bubble sort'],
    wrong: ['Quicksort', 'Merge sort', 'Heapsort'],
    hint: 'Three of them are O(N log N) on average.',
    solution: { why: 'Quicksort, merge sort and heapsort average O(N log N). Bubble sort averages O(N²) (Fall Exam 3 Q28).', steps: ['Quicksort’s O(N²) is its worst case, not its average.'], answer: 'Bubble sort', next: 'Average vs worst: quicksort is the classic trap.' },
  },
  {
    prompt: 'Which of the following are true statements about an excellent implementation of heapsort? Select all correct answers, one or more.',
    right: ['It sorts in place, using O(1) extra storage', 'To sort into ascending order in place, the most straightforward version uses a binary *max* heap', 'Its worst-case running time is O(N log N)'],
    wrong: ['Its running time is O(N)', 'It is typically implemented as a recursive algorithm', 'It needs a second array of size N to hold the sorted output'],
    hint: 'Where does each extracted maximum go?',
    solution: { why: 'Build a max heap in the array (O(N)). Then repeatedly swap the root (the max) with the last heap slot and percolate down, so the sorted part grows from the right. Nothing extra is allocated, and it is a simple loop (Exam 4 Q26, Fall Exam 3 Q5).', steps: ['Max heap → largest goes to the end first → ascending order.', 'N extractions × O(log N) = O(N log N).'], answer: 'In place, max heap, O(N log N)', next: 'Ascending in place → max heap.' },
  },
];

const fs = (bank: Static[], topic: 'hashing' | 'sorting') => fromStatic(topic, pick(bank), 3);

/** ~33 questions: 16 hash tables, 17 sorting. */
export function hashSortQuiz(): Question[] {
  return [
    HQ.whereQuestion(),
    HQ.whereQuestion(),
    HQ.sequenceQuestion(),
    HQ.findProbesQuestion(),
    HQ.chainQuestion(),
    HQ.rehashQuestion(),
    HQ.loadQuestion(),
    HQ.whichMethodQuestion(),
    HQ.removeResultQuestion(),
    HQ.missingFindQuestion(),
    HQ.reuseQuestion(),
    ...shuffle(FINAL_HASH).slice(0, 4).map((s) => fromStatic('hashing', s, 3)),
    genHashing(),
    SQ.partitionQuestion(),
    SQ.partitionQuestion(),
    SQ.pivotFinalQuestion(),
    SQ.mergeStackQuestion(),
    SQ.mergeStateQuestion(),
    SQ.countingQuestion(),
    SQ.quickStackQuestion(),
    SQ.propertiesQuestion(),
    SQ.propertiesQuestion(),
    heapQuestions.heapsortQuestion(),
    ...shuffle(FINAL_SORT).slice(0, 5).map((s) => fromStatic('sorting', s, 3)),
    genSorting(),
    genSorting(),
  ];
}

export function hashSortGenerator() {
  const gens = [genHashing, genHashing, genSorting, genSorting, () => fs(FINAL_HASH, 'hashing'), () => fs(FINAL_SORT, 'sorting'), heapQuestions.heapsortQuestion];
  return (): Question => gens[Math.floor(Math.random() * gens.length)]();
}
