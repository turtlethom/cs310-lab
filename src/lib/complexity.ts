// Time-complexity quiz for the final, modeled on every O() question in the course's exams:
// code → tight O() (Exam 2 Q24–26, Exam 4 Q15/Q17), which loops are N log N (Fall Exam 2 Q4),
// dominant term / which O() claims are true (Exam 2 Q1, Exam 4 Q16, Fall Exam 2 Q6),
// the formal definition: always/sometimes, c and n₀, N = 500 (Exam 4 Q18, Fall Exam 2 Q1–3, Q7),
// growth order and "unique" growth rates (Exam 2 Q5, Fall Exam 2 Q8), and the O() of
// data-structure operations: lists, BSTs, heaps, hashing, sorting, graphs (all exams).
import type { Question, Topic } from './types';
import { LETTERS, pick, randInt, shuffle, uid } from './util';
import { LOOPS } from './gen/bigo';

// ============================== facts: the O() of operations ==============================

type Ladder = 'n' | 'h' | 'g' | 'a';
export type Fact = { t: Topic; area: string; q: string; a: string; lad: Ladder; why: string; trap?: string };

const LADDERS: Record<Ladder, string[]> = {
  n: ['O(1)', 'O(log N)', 'O(N)', 'O(N log N)', 'O(N²)', 'O(N³)', 'O(2ᴺ)'],
  h: ['O(1)', 'O(log N)', 'O(h)', 'O(N)', 'O(N log N)'],
  g: ['O(1)', 'O(V)', 'O(E)', 'O(V + E)', 'O(V²)', 'O(E log E)', 'O((V + E) log V)', 'O(V · E)'],
  a: ['Θ(1)', 'Θ(log N)', 'Θ(α)', 'Θ(1 + α)', 'Θ(N)'],
};

export const FACTS: Fact[] = [
  // ---- lists, stacks, queues, arrays
  { t: 'lists', area: 'Lists & arrays', q: 'get the element at index i of an array (static or dynamic)', a: 'O(1)', lad: 'n', why: 'Address = start + i × size: one calculation, no matter how big the array is.' },
  { t: 'lists', area: 'Lists & arrays', q: 'get the i-th element of a singly linked list (worst case)', a: 'O(N)', lad: 'n', why: 'There is no index arithmetic. You must follow next pointers i times, and i can be N − 1.', trap: 'O(1)' },
  { t: 'lists', area: 'Lists & arrays', q: 'find(value) in an unordered array or linked list (worst case)', a: 'O(N)', lad: 'n', why: 'Linear search. The worst case is the last element, or a value that is not there at all: every element gets compared.' },
  { t: 'lists', area: 'Lists & arrays', q: 'find(value) in an unordered linked list (best case)', a: 'O(1)', lad: 'n', why: 'The best case is the value sitting at the head: one comparison. Best case is about the luckiest input of size N, not a small N.' },
  { t: 'lists', area: 'Lists & arrays', q: 'binary search for a value in a sorted array (worst case)', a: 'O(log N)', lad: 'n', why: 'Each step halves the range: N → N/2 → … → 1 takes log₂N steps.' },
  { t: 'lists', area: 'Lists & arrays', q: 'search for a value in a sorted singly linked list (worst case)', a: 'O(N)', lad: 'n', why: 'Being sorted doesn’t help a linked list: binary search needs to jump to the middle in O(1), and a list can’t do that (Exam 4 Q8).', trap: 'O(log N)' },
  { t: 'lists', area: 'Lists & arrays', q: 'addToFront on a singly linked list with a head pointer', a: 'O(1)', lad: 'n', why: 'New node → next = head; head = new node. A fixed number of pointer changes.' },
  { t: 'lists', area: 'Lists & arrays', q: 'addToBack on a singly linked list with head and tail pointers', a: 'O(1)', lad: 'n', why: 'tail → next = new node; tail = new node.' },
  { t: 'lists', area: 'Lists & arrays', q: 'addToBack on a singly linked list with only a head pointer', a: 'O(N)', lad: 'n', why: 'Without a tail pointer you must walk the whole list to find the last node.' },
  { t: 'lists', area: 'Lists & arrays', q: 'removeFromBack on a singly linked list with head and tail pointers', a: 'O(N)', lad: 'n', why: 'The tail pointer finds the last node, but you need the node *before* it to become the new tail, and a singly linked list can only reach that by walking from the head (Exam 4 Q19 C).', trap: 'O(1)' },
  { t: 'lists', area: 'Lists & arrays', q: 'removeFromBack on a doubly linked list with head and tail pointers', a: 'O(1)', lad: 'n', why: 'tail → prev gives the new tail directly (Exam 4 Q19 D).' },
  { t: 'lists', area: 'Lists & arrays', q: 'insert at the front of a dynamic array (worst case)', a: 'O(N)', lad: 'n', why: 'Every existing element has to shift one slot to the right.' },
  { t: 'lists', area: 'Lists & arrays', q: 'push or pop on a stack stored in a singly linked list', a: 'O(1)', lad: 'n', why: 'Push and pop both happen at the head.' },
  { t: 'circular', area: 'Lists & arrays', q: 'enqueue or dequeue on a circular-array queue that has room', a: 'O(1)', lad: 'n', why: 'front/rear move with (i + 1) % capacity, so nothing shifts. That is the whole point of a circular array.' },
  { t: 'lists', area: 'Lists & arrays', q: 'append (push_back) to a dynamic array that doubles when full: one append, worst case', a: 'O(N)', lad: 'n', why: 'The append that finds the array full has to copy all N elements into the new, bigger array.', trap: 'O(1)' },
  { t: 'lists', area: 'Lists & arrays', q: 'append (push_back) to a dynamic array that doubles when full: amortized cost per append', a: 'O(1)', lad: 'n', why: 'Copies happen at sizes 1, 2, 4, …, N, totaling < 2N over N appends, so each append costs O(1) on average over the sequence.' },
  { t: 'lists', area: 'Lists & arrays', q: 'find the maximum in a sorted (ascending) singly linked list, head = smallest, no tail pointer', a: 'O(N)', lad: 'n', why: 'The max is the last node, and the only way to get there is to walk the whole list (Fall Exam 2 Q5 A).' },
  { t: 'lists', area: 'Lists & arrays', q: 'find the median of a sorted dynamic array that tracks its size', a: 'O(1)', lad: 'n', why: 'It is at index size/2: one array access (Fall Exam 2 Q5 B).' },
  { t: 'lists', area: 'Lists & arrays', q: 'reverse a singly linked list', a: 'O(N)', lad: 'n', why: 'One pass, flipping each next pointer.' },
  { t: 'lists', area: 'Lists & arrays', q: 'dequeue on a queue built from two stacks (one dequeue, worst case, n items)', a: 'O(N)', lad: 'n', why: 'When S2 is empty, all n items are moved from S1 to S2 first (Fall Exam 2 Q9).', trap: 'O(1)' },
  { t: 'lists', area: 'Lists & arrays', q: 'dequeue on a queue built from two stacks (amortized over a sequence of operations)', a: 'O(1)', lad: 'n', why: 'Each item is pushed and popped at most twice in its life, so m operations cost O(m) in total (Fall Exam 2 Q9 C).' },

  // ---- BSTs
  { t: 'trees', area: 'BSTs', q: 'find in a BST of height h (worst case)', a: 'O(h)', lad: 'h', why: 'Find walks one root-to-leaf path, so it does at most h + 1 comparisons.' },
  { t: 'trees', area: 'BSTs', q: 'find in a BST of height h (best case)', a: 'O(1)', lad: 'h', why: 'The key is at the root: one comparison (Exam 4 Q14, Exam 2 Q17). Best case = luckiest input.', trap: 'O(h)' },
  { t: 'trees', area: 'BSTs', q: 'remove a node with two children from a BST of height h', a: 'O(h)', lad: 'h', why: 'Find the node, then walk down to its successor (right once, then left all the way). Both stay on one root-to-leaf path (Exam 4 Q12).' },
  { t: 'trees', area: 'BSTs', q: 'insert into a BST of height h', a: 'O(h)', lad: 'h', why: 'Search down to the null where the key belongs: one path.' },
  { t: 'trees', area: 'BSTs', q: 'find in an arbitrary BST with N nodes (worst case, nothing else known)', a: 'O(N)', lad: 'n', why: 'An unbalanced BST can be a stick (keys inserted in sorted order), with height N − 1. Find is not necessarily O(log N) (Exam 2 Q16 D).', trap: 'O(log N)' },
  { t: 'trees', area: 'BSTs', q: 'find in a balanced BST with N nodes (worst case)', a: 'O(log N)', lad: 'n', why: 'Balanced ⇒ h = O(log N), and find is O(h).' },
  { t: 'trees', area: 'BSTs', q: 'inorder traversal of a balanced BST with N nodes', a: 'O(N)', lad: 'n', why: 'A traversal visits every node once. Being balanced doesn’t make visiting N nodes take log N (Exam 2 Q16 A, Fall Exam 2 Q20).', trap: 'O(log N)' },
  { t: 'trees', area: 'BSTs', q: 'insert N keys in sorted order into an initially empty (unbalanced) BST', a: 'O(N²)', lad: 'n', why: 'Each insert goes to the bottom of a growing stick: 0 + 1 + … + (N − 1) = N(N − 1)/2 steps.' },
  { t: 'balancing', area: 'BSTs', q: 'insert into an AVL or red-black tree with N nodes (worst case)', a: 'O(log N)', lad: 'n', why: 'The height stays O(log N), and fixing it up takes at most O(log N) recolorings/rotations on the way back up.' },
  { t: 'balancing', area: 'BSTs', q: 'one rotation in an AVL or red-black tree', a: 'O(1)', lad: 'n', why: 'A rotation re-links a constant number of pointers. Subtrees move as whole units.' },
  { t: 'trees', area: 'BSTs', q: 'extra space for a binary tree stored as linked nodes (left/right pointers)', a: 'O(N)', lad: 'n', why: 'Every node carries two pointers: 2N pointers in total (Exam 2 Q11, Fall Exam 2 Q19).', trap: 'O(1)' },

  // ---- heaps
  { t: 'heaps', area: 'Heaps', q: 'insert into a binary heap with N items (worst case)', a: 'O(log N)', lad: 'n', why: 'Put it at the end, then percolate up at most the height ⌊log₂N⌋ levels (Fall Exam 3 Q8 A).' },
  { t: 'heaps', area: 'Heaps', q: 'extract-max from a binary max heap (worst case)', a: 'O(log N)', lad: 'n', why: 'Move the last item to the root, then percolate down at most the height.' },
  { t: 'heaps', area: 'Heaps', q: 'find-max (peek) on a binary max heap', a: 'O(1)', lad: 'n', why: 'The max is always at the root, index 0.' },
  { t: 'heaps', area: 'Heaps', q: 'find(value) in a binary heap (worst case)', a: 'O(N)', lad: 'n', why: 'The heap order says nothing about left vs right, so there is no search path. You may have to check every slot (Fall Exam 3 Q8 E).', trap: 'O(log N)' },
  { t: 'heaps', area: 'Heaps', q: 'find the minimum in a binary max heap', a: 'O(N)', lad: 'n', why: 'The min is one of the ~N/2 leaves, and any of them could be it.' },
  { t: 'heaps', area: 'Heaps', q: 'build a heap from N arbitrary items with Floyd’s bottom-up heapify', a: 'O(N)', lad: 'n', why: 'Most nodes are near the bottom and percolate down only a little: Σ (nodes at height k) × k = O(N) (Fall Exam 3 Q8 C is *not* O(log N)).', trap: 'O(N log N)' },
  { t: 'heaps', area: 'Heaps', q: 'build a heap by calling insert N times', a: 'O(N log N)', lad: 'n', why: 'N inserts, each up to O(log N).' },
  { t: 'heaps', area: 'Heaps', q: 'increase-key (or decrease-key) at a given index in a binary heap (worst case)', a: 'O(log N)', lad: 'n', why: 'The changed item percolates up or down one path (Exam 4 Q25, Exam 3 Q12).' },
  { t: 'heaps', area: 'Heaps', q: 'decrease-key at a random index of a max heap (average case)', a: 'O(1)', lad: 'n', why: 'Half the nodes are leaves (they can’t move down at all) and a quarter are one level up. The average distance to percolate down is a constant, just like the heapify analysis (Exam 3 Q13).', trap: 'O(log N)' },
  { t: 'sorting', area: 'Heaps', q: 'heapsort on N items (worst case)', a: 'O(N log N)', lad: 'n', why: 'Build-heap is O(N), then N extract-maxes at O(log N) each. It sorts in place with O(1) extra space (Exam 4 Q26).' },

  // ---- hashing
  { t: 'hashing', area: 'Hash tables', q: 'find(key) in a hash table (average case, constant load factor)', a: 'O(1)', lad: 'n', why: 'A good hash spreads keys out, so a bucket or probe sequence has O(1) expected length (Exam 4 Q23).' },
  { t: 'hashing', area: 'Hash tables', q: 'find(key) in a hash table (worst case)', a: 'O(N)', lad: 'n', why: 'All keys could hash to the same bucket (or one long probe cluster), making search linear (Exam 4 Q23).', trap: 'O(1)' },
  { t: 'hashing', area: 'Hash tables', q: 'unsuccessful search, chaining, N keys in M buckets, uniform hashing (expected)', a: 'Θ(1 + α)', lad: 'a', why: '1 to hash and find the bucket, plus α = N/M expected nodes to walk in an unordered chain (Exam 4 Q21).', trap: 'Θ(α)' },
  { t: 'hashing', area: 'Hash tables', q: 'insert at the front of a chain (no duplicate check), worst case, any load factor', a: 'O(1)', lad: 'n', why: 'Hash, then link at the head of the list. The chain length doesn’t matter (Exam 3 Q5 C).' },
  { t: 'hashing', area: 'Hash tables', q: 'rehash a table holding N keys into a bigger table', a: 'O(N)', lad: 'n', why: 'Every key is re-inserted once, at O(1) each on average.' },
  { t: 'hashing', area: 'Hash tables', q: 'find in a chaining hash table whose buckets are AVL trees (worst case)', a: 'O(log N)', lad: 'n', why: 'Even if every key lands in one bucket, a balanced BST searches it in O(log N) (Fall Exam 3 Q13).' },
  { t: 'hashing', area: 'Hash tables', q: 'find the smallest key stored in a hash table', a: 'O(N)', lad: 'n', why: 'Hashing scatters keys with no order, so you have to look at all of them.' },

  // ---- sorting
  { t: 'sorting', area: 'Sorting', q: 'merge sort on N items (worst case)', a: 'O(N log N)', lad: 'n', why: 'log N levels of halving, with O(N) merge work per level. Same in every case.' },
  { t: 'sorting', area: 'Sorting', q: 'the final merge of merge sort (two halves of N/2)', a: 'O(N)', lad: 'n', why: 'Each step of a merge outputs one element, so merging N elements is O(N) (Fall Exam 3 Q25).', trap: 'O(N log N)' },
  { t: 'sorting', area: 'Sorting', q: 'extra space used by (array) merge sort', a: 'O(N)', lad: 'n', why: 'Merging needs a temporary array. It is hard to do in place (Fall Exam 3 Q26).' },
  { t: 'sorting', area: 'Sorting', q: 'quicksort on N items (average case)', a: 'O(N log N)', lad: 'n', why: 'Pivots split into fractions on average, so the depth is O(log N) levels with O(N) partition work per level.' },
  { t: 'sorting', area: 'Sorting', q: 'quicksort (pivot = last element) on an already sorted array', a: 'O(N²)', lad: 'n', why: 'Every pivot is the max, so the partitions are N − 1 and 0: N + (N − 1) + … = O(N²).', trap: 'O(N log N)' },
  { t: 'sorting', area: 'Sorting', q: 'one Lomuto partition of N elements', a: 'O(N)', lad: 'n', why: 'One pass comparing each element with the pivot.' },
  { t: 'sorting', area: 'Sorting', q: 'counting sort of N integers whose range of values is a constant k', a: 'O(N)', lad: 'n', why: 'O(N + k) for counting and placing. With a limited range k, that is O(N) (Fall Exam 3 Q27).' },
  { t: 'sorting', area: 'Sorting', q: 'bubble sort / insertion sort / selection sort (average case)', a: 'O(N²)', lad: 'n', why: 'About N²/4 comparisons or swaps on average. That is the worst of the usual sorts (Fall Exam 3 Q28).' },
  { t: 'sorting', area: 'Sorting', q: 'insertion sort on an already sorted array', a: 'O(N)', lad: 'n', why: 'Each new element is compared once with its left neighbor and stays put.' },

  // ---- graphs
  { t: 'graphs', area: 'Graphs', q: 'BFS or DFS on a graph stored as adjacency lists', a: 'O(V + E)', lad: 'g', why: 'Each vertex is handled once, and each adjacency list is scanned once (the degrees sum to 2E undirected, or E directed).' },
  { t: 'graphs', area: 'Graphs', q: 'BFS or DFS on a graph stored as an adjacency matrix', a: 'O(V²)', lad: 'g', why: 'Finding a vertex’s neighbors scans a whole row of V entries, for each of the V vertices.', trap: 'O(V + E)' },
  { t: 'graphs', area: 'Graphs', q: 'check whether edge (u, v) exists, adjacency matrix', a: 'O(1)', lad: 'g', why: 'Read M[u][v] (Exam 4 Q27).' },
  { t: 'graphs', area: 'Graphs', q: 'check whether edge (u, v) exists, adjacency list (worst case)', a: 'O(V)', lad: 'g', why: 'Scan u’s list, which can hold up to V − 1 neighbors.' },
  { t: 'graphs', area: 'Graphs', q: 'space for an adjacency matrix', a: 'O(V²)', lad: 'g', why: 'A V × V array, whether or not the edges exist.' },
  { t: 'graphs', area: 'Graphs', q: 'space for adjacency lists', a: 'O(V + E)', lad: 'g', why: 'V list heads, plus one node per edge (two per undirected edge).' },
  { t: 'graphs', area: 'Graphs', q: 'Dijkstra with adjacency lists and a binary min-heap', a: 'O((V + E) log V)', lad: 'g', why: 'V extract-mins and up to E decrease-keys, each O(log V).' },
  { t: 'graphs', area: 'Graphs', q: 'Dijkstra with an adjacency matrix and a plain array (no heap)', a: 'O(V²)', lad: 'g', why: 'V rounds, each scanning all V vertices for the minimum and one matrix row to relax.' },
  { t: 'graphs', area: 'Graphs', q: 'Kruskal’s algorithm (sort + union-find)', a: 'O(E log E)', lad: 'g', why: 'Sorting the edges dominates. Union-find operations are nearly O(1) each. (E log E = O(E log V), since E ≤ V².)' },
  { t: 'graphs', area: 'Graphs', q: 'Prim’s algorithm with adjacency lists and a binary heap', a: 'O((V + E) log V)', lad: 'g', why: 'Same shape as Dijkstra: V extract-mins and up to E key decreases, each O(log V).' },
  { t: 'graphs', area: 'Graphs', q: 'topological sort with DFS', a: 'O(V + E)', lad: 'g', why: 'One DFS, then list the vertices by decreasing finish time (push each onto a list as it finishes).' },

  // ---- recursion / space
  { t: 'recursion', area: 'Recursion & space', q: 'naive recursive Fibonacci: fib(n) = fib(n − 1) + fib(n − 2)', a: 'O(2ᴺ)', lad: 'n', why: 'Each call makes two more, so the call tree roughly doubles at every level of depth n.' },
  { t: 'recursion', area: 'Recursion & space', q: 'runtime stack depth of recursive binary search on N items', a: 'O(log N)', lad: 'n', why: 'Each call halves the range, so there are at most log₂N frames on the stack at once.' },
  { t: 'recursion', area: 'Recursion & space', q: 'runtime stack depth of a recursive inorder traversal of a stick-shaped BST (N nodes)', a: 'O(N)', lad: 'n', why: 'The stack holds one frame per level of the tree, and a stick has N levels. In general it is O(h).' },
  { t: 'huffman', area: 'Recursion & space', q: 'build a Huffman tree for N symbols using a min-heap', a: 'O(N log N)', lad: 'n', why: 'N − 1 merges, each doing two extract-mins and one insert at O(log N).' },
];

// ============================== helpers ==============================

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

function ladderOptions(lad: Ladder, answer: string, must?: string): string[] {
  const L = LADDERS[lad];
  const i = L.indexOf(answer);
  if (lad !== 'n') {
    const pool = shuffle(L.filter((x) => x !== answer && x !== must)).slice(0, must ? 2 : 3);
    return L.filter((x) => x === answer || x === must || pool.includes(x));
  }
  const lo = Math.max(0, Math.min(i - randInt(0, 3), L.length - 4));
  const opts = L.slice(lo, lo + 4);
  if (must && !opts.includes(must)) {
    const drop = opts.find((x) => x !== answer && x !== must)!;
    opts.splice(opts.indexOf(drop), 1, must);
  }
  return L.filter((x) => opts.includes(x));
}

function mcq(p: Omit<Question, 'id' | 'answer' | 'options' | 'multi'> & { options: string[]; right: string[]; multi?: boolean }): Question {
  const { right, options, multi, ...rest } = p;
  return { ...rest, id: uid(rest.topic), options, multi: multi ?? right.length > 1, answer: right.map((r) => options.indexOf(r)).sort((a, b) => a - b) };
}

const letters = (options: string[], right: string[]) =>
  right
    .map((r) => options.indexOf(r))
    .sort((a, b) => a - b)
    .map((i) => LETTERS[i])
    .join(', ');

// ============================== 1. operation → O() ==============================

export function factQuestion(f: Fact = pick(FACTS)): Question {
  const options = ladderOptions(f.lad, f.a, f.trap);
  return mcq({
    topic: f.t,
    points: 3,
    prompt: `What is the tight upper bound O() runtime complexity of the best possible implementation of: *${f.q}*? Select the one best answer.`,
    options,
    right: [f.a],
    hint: f.trap ? `It’s tempting to say ${f.trap}. Picture the worst input of size N (or the case the question names), and count what actually has to happen.` : 'Picture the steps the operation must take on an input of size N, and count them in the case the question names.',
    solution: {
      why: f.why,
      steps: [`${cap(f.q)}: ${f.a}.`, ...(f.trap ? [`Not ${f.trap}: ${f.why}`] : [])],
      answer: `${LETTERS[options.indexOf(f.a)]} — ${f.a}`,
      next: `Cheat sheet, ${f.area}: ${f.q} → ${f.a}.`,
    },
  });
}

/** "Which of these have a tight upper bound of exactly X?" (Fall Exam 2 Q5, Fall Exam 3 Q8 style) */
export function factSelectAll(): Question {
  const target = pick(['O(1)', 'O(log N)', 'O(N)', 'O(N log N)']);
  const nFacts = FACTS.filter((f) => f.lad === 'n');
  const yes = shuffle(nFacts.filter((f) => f.a === target)).slice(0, randInt(1, 3));
  const L = LADDERS.n;
  const near = (f: Fact) => Math.abs(L.indexOf(f.a) - L.indexOf(target)) === 1;
  const no = shuffle(nFacts.filter((f) => f.a !== target)).sort((a, b) => Number(near(b)) - Number(near(a)) || (Math.random() < 0.5 ? -1 : 1)).slice(0, 5 - yes.length);
  const all = shuffle([...yes, ...no]);
  const options = all.map((f) => cap(f.q));
  const right = yes.map((f) => cap(f.q));
  const topic = pick(all).t;
  return mcq({
    topic,
    points: 4,
    multi: true,
    prompt: `Considering the best possible implementation, which of the following are tight upper bound ${target}? Do not select an answer whose tight upper bound grows faster *or* slower than ${target.slice(2, -1)}. Select all that apply, one or more.`,
    options,
    right,
    hint: `Work out each one on its own. It must be exactly ${target}: O(1) is not “also O(log N)” here, because the question asks for the tight bound.`,
    solution: {
      why: 'Judge every option on its own, by the operation’s tight upper bound in the case it names.',
      steps: all.map((f) => `${f.a === target ? '✔' : '✘'} ${cap(f.q)}: ${f.a}. ${f.why}`),
      answer: `${letters(options, right)}`,
      next: 'Select-all questions: decide each option independently. Exactly-this-bound questions exclude faster and slower ones.',
    },
  });
}

type OpSet = { c: string; ops: string; all: boolean; why: string };
const OPSETS: OpSet[] = [
  { c: 'a FIFO queue', ops: '{enqueue(value), dequeue(), find(value)}', all: false, why: 'find(value) has to search the queue: O(N).' },
  { c: 'a LIFO stack', ops: '{push(value), pop(), peek(), isEmpty()}', all: true, why: 'All four work at the top only.' },
  { c: 'a singly linked list with head and tail pointers', ops: '{addToFront, addToBack, removeFromFront, removeFromBack}', all: false, why: 'removeFromBack needs the node before the tail: O(N).' },
  { c: 'a doubly linked list with head and tail pointers', ops: '{addToFront, addToBack, removeFromFront, removeFromBack}', all: true, why: 'tail → prev makes removeFromBack O(1) too.' },
  { c: 'a binary max heap', ops: '{insert(value), findMax(), extractMax()}', all: false, why: 'insert and extractMax percolate: O(log N).' },
  { c: 'a binary max heap', ops: '{findMax(), size(), isEmpty()}', all: true, why: 'The max is at the root, and the size is stored.' },
  { c: 'a dynamic array', ops: '{get(i), set(i, value), size()}', all: true, why: 'Index arithmetic and a stored count.' },
  { c: 'a dynamic array', ops: '{get(i), addToFront(value)}', all: false, why: 'addToFront shifts every element: O(N).' },
  { c: 'a circular-array queue with spare capacity', ops: '{enqueue(value), dequeue(), size()}', all: true, why: 'Only front/rear indices move (with %).' },
  { c: 'a singly linked list with a head pointer only', ops: '{addToFront, removeFromFront, peekFront}', all: true, why: 'All at the head.' },
  { c: 'a hash table with chaining (worst case)', ops: '{insert(key) at the chain’s front, find(key), remove(key)}', all: false, why: 'Worst case every key is in one chain, so find and remove are O(N).' },
  { c: 'a balanced BST', ops: '{find(key), findMin()}', all: false, why: 'Both walk down a path: O(log N).' },
];

/** Exam 4 Q19 style. */
export function opSetQuestion(): Question {
  const notAll = shuffle(OPSETS.filter((s) => !s.all)).slice(0, randInt(1, 3));
  const fine = shuffle(OPSETS.filter((s) => s.all)).slice(0, 4 - notAll.length);
  const all = shuffle([...notAll, ...fine]);
  const options = all.map((s) => `${s.ops} on ${s.c}`);
  const right = notAll.map((s) => `${s.ops} on ${s.c}`);
  return mcq({
    topic: 'lists',
    points: 4,
    multi: true,
    prompt: 'Which of the following sets of operations can *not* all be done in O(1) time? In other words, select a set if at least one of its operations needs worse than O(1) time on the indicated container. Assume the operations do what their names say. Select all correct answers, one or more.',
    options,
    right,
    hint: 'One slow operation spoils the whole set. For each set, look for the one operation that must search, shift or walk.',
    solution: {
      why: 'A set qualifies as soon as any one of its operations is worse than O(1).',
      steps: all.map((s) => `${s.all ? '✘ all O(1)' : '✔ not all O(1)'}: ${s.ops} on ${s.c}. ${s.why}`),
      answer: letters(options, right),
      next: 'Know the ends of each container: singly linked removeFromBack is O(N) even with a tail pointer; doubly linked is O(1).',
    },
  });
}

// ============================== 2. code → O() ==============================

type Code = { code: string; a: string; steps: string[]; next: string; topic?: Topic };

const EXTRA_CODE: (() => Code)[] = [
  () => ({
    code: 'for (int i = 0; i < N; i++)\n    for (int j = i; j < N; j++)\n        count++;',
    a: 'O(N²)',
    steps: ['Inner runs N, N − 1, …, 1 times.', 'Sum = N(N + 1)/2 ≈ N²/2 → O(N²).'],
    next: 'Starting the inner loop at i (or ending it at i) halves the work, which is still N².',
  }),
  () => ({
    code: 'for (int i = N; i > 0; i -= 2)\n    for (int j = N; j >= 1; j /= 2)\n        doSomething();',
    a: 'O(N log N)',
    steps: ['Outer: i drops by 2 → N/2 times.', 'Inner: j halves from N → log N times.', 'N/2 · log N → O(N log N) (Fall Exam 2 Q4 C).'],
    next: 'Subtracting a constant → linear; dividing → log.',
  }),
  () => ({
    code: 'for (int i = 1; i < N / 2; i *= 2)\n    for (int j = 1; j < N; j++)\n        doSomething();',
    a: 'O(N log N)',
    steps: ['Outer: i doubles up to N/2 → log(N/2) = log N − 1 times.', 'Inner: N times.', 'O(N log N) (Fall Exam 2 Q4 B).'],
    next: 'Stopping at N/2 instead of N only removes one iteration of a doubling loop.',
  }),
  () => ({
    code: 'for (int i = 0; i < N; i++) {\n    for (int j = 0; j < N; j++) {\n        count++;\n        break;\n    }\n}',
    a: 'O(N)',
    steps: ['The break leaves the inner loop after its first pass.', 'So the inner loop body runs once per i → N total.'],
    next: 'Read the body: break and return can cut a loop short.',
  }),
  () => ({
    code: 'for (int i = 0; i < N; i++)\n    for (int j = 0; j < N; j++)\n        if (j == 0)\n            for (int k = 0; k < N; k++)\n                count++;',
    a: 'O(N²)',
    steps: ['i, j: N² iterations (the `if` is checked every time).', 'j == 0 is true once per i → the k loop runs N times, N times → N².', 'N² + N² → O(N²).'],
    next: 'Same idea as Exam 4 Q17 (if i == j): count how often the condition is true.',
  }),
  () => ({
    code: 'int f(int n) {\n    if (n <= 1) return 1;\n    return f(n - 1) + f(n - 1);\n}',
    a: 'O(2ᴺ)',
    topic: 'recursion',
    steps: ['Each call makes two calls on n − 1.', 'Calls: 1 + 2 + 4 + … + 2ⁿ⁻¹ ≈ 2ⁿ.'],
    next: 'Two recursive calls that each shrink n by only 1 → exponential. (Storing f(n − 1) in a variable and using it twice would make it O(N).)',
  }),
  () => ({
    code: 'int f(int n) {\n    if (n <= 1) return 0;\n    return 1 + f(n / 2);\n}',
    a: 'O(log N)',
    topic: 'recursion',
    steps: ['One call per level, n halves each time.', 'Depth log₂N → O(log N) time and stack space.'],
    next: 'One recursive call on n/2 = a loop that halves.',
  }),
  () => ({
    code: 'int f(int n) {\n    if (n <= 0) return 0;\n    return n + f(n - 1);\n}',
    a: 'O(N)',
    topic: 'recursion',
    steps: ['One call per value n, n − 1, …, 0 → N + 1 calls, O(1) each.'],
    next: 'One recursive call on n − 1 = a simple loop (but it also uses O(N) stack).',
  }),
  () => ({
    code: 'void f(int a[], int lo, int hi) {\n    if (hi - lo < 1) return;\n    int mid = (lo + hi) / 2;\n    f(a, lo, mid);\n    f(a, mid + 1, hi);\n    for (int i = lo; i <= hi; i++)\n        a[i] += 1;\n}',
    a: 'O(N log N)',
    topic: 'recursion',
    steps: ['Two calls on halves, plus a loop over the whole range: the merge-sort pattern.', 'Each level of the call tree does N total loop work, and there are log N levels.'],
    next: 'T(N) = 2T(N/2) + N → N log N (merge sort).',
  }),
  () => ({
    code: '// a is a sorted array of N ints\nfor (int i = 0; i < N; i++)\n    binarySearch(a, N, i);',
    a: 'O(N log N)',
    steps: ['N calls.', 'Each binary search is O(log N).', 'N · log N.'],
    next: 'A function call costs its own O(): multiply by how many times it is called.',
  }),
  () => ({
    code: '// list: singly linked, head pointer only\nfor (int i = 0; i < N; i++)\n    list.addToBack(i);',
    a: 'O(N²)',
    topic: 'lists',
    steps: ['addToBack without a tail walks the list: 0, 1, 2, …, N − 1 steps.', 'Sum ≈ N²/2 → O(N²).'],
    next: 'With a tail pointer each addToBack is O(1), and the loop is O(N).',
  }),
  () => ({
    code: '// heap: binary min heap, initially empty\nfor (int i = 0; i < N; i++)\n    heap.insert(rand());\nwhile (!heap.isEmpty())\n    cout << heap.extractMin();',
    a: 'O(N log N)',
    topic: 'heaps',
    steps: ['N inserts at O(log N) each: N log N.', 'N extract-mins at O(log N) each: N log N.', 'Sum → O(N log N) (it is heapsort).'],
    next: 'Sequential phases add; the biggest wins.',
  }),
  () => ({
    code: '// v: std::vector<int>, starts empty (doubles when full)\nfor (int i = 0; i < N; i++)\n    v.push_back(i);',
    a: 'O(N)',
    topic: 'lists',
    steps: ['One push_back can cost O(N) (a resize copy), but the copies total < 2N over all N pushes.', 'Amortized O(1) each → O(N) for the loop.'],
    next: 'Amortized cost: total work over the whole sequence, divided by the number of operations.',
  }),
  () => ({
    code: '// graph: V vertices, adjacency lists\nfor (int u = 0; u < V; u++)\n    for (int v : adj[u])\n        count++;',
    a: 'O(V + E)',
    topic: 'graphs',
    steps: ['The outer loop runs V times (even for a vertex with no edges).', 'The inner loop runs degree(u) times, and the degrees sum to 2E (or E).', 'V + E.'],
    next: 'This is why BFS/DFS with lists are O(V + E), not O(V · E).',
  }),
  () => ({
    code: '// graph: V vertices, adjacency matrix M\nfor (int u = 0; u < V; u++)\n    for (int v = 0; v < V; v++)\n        if (M[u][v]) count++;',
    a: 'O(V²)',
    topic: 'graphs',
    steps: ['Every one of the V × V cells is checked, edge or not.'],
    next: 'Matrix traversals cost V² even for sparse graphs.',
  }),
];

const G_LADDER = ['O(V)', 'O(E)', 'O(V + E)', 'O(V²)', 'O(V · E)'];

export function codeQuestion(): Question {
  const useExtra = Math.random() < 0.55;
  const c: Code = useExtra
    ? pick(EXTRA_CODE)()
    : (() => {
        const L = pick(LOOPS)();
        return { code: L.code, a: L.answer, steps: L.steps, next: L.next };
      })();
  const options = c.a.includes('V') ? G_LADDER : ladderOptions('n', c.a);
  return mcq({
    topic: c.topic ?? 'bigo',
    points: 4,
    prompt: 'Assuming N is the problem size, what is the most informative tight upper bound O() of the following code? Select the one best answer.',
    code: c.code,
    options,
    right: [c.a],
    hint: 'Count how many times the innermost statement runs, as a function of N. For each loop, ask: does its bound depend on N, on another loop’s variable, or on nothing? Does the variable go up by adding or by multiplying?',
    solution: {
      why: 'O() counts how the number of basic operations grows with N, ignoring constant factors and lower-order terms.',
      steps: c.steps,
      answer: `${LETTERS[options.indexOf(c.a)]} — ${c.a}`,
      next: c.next,
    },
  });
}

type Loop2 = { code: string; a: string; why: string };
const LOOP2: Loop2[] = [
  { code: 'for (int i = 1; i < N/2; i++)\n      for (int j = 1; j < N; j++)\n            doSomething();', a: 'O(N²)', why: 'N/2 × N.' },
  { code: 'for (int i = 1; i < N/2; i *= 2)\n      for (int j = 1; j < N; j++)\n            doSomething();', a: 'O(N log N)', why: 'log N × N.' },
  { code: 'for (int i = N; i > 0; i -= 2)\n      for (int j = N; j >= 1; j /= 2)\n            doSomething();', a: 'O(N log N)', why: 'N/2 × log N.' },
  { code: 'for (int i = 1; i < N; i += 2)\n      for (int j = 1; j <= N; j *= 2)\n            doSomething();', a: 'O(N log N)', why: 'N/2 × log N.' },
  { code: 'for (int i = 1; i <= N; i *= 2)\n      for (int j = 1; j <= i; j++)\n            doSomething();', a: 'O(N)', why: '1 + 2 + 4 + … + N < 2N (the inner bound is i, not N).' },
  { code: 'for (int i = 1; i <= N; i *= 2)\n      for (int j = 1; j <= N; j *= 2)\n            doSomething();', a: 'O(log² N)', why: 'log N × log N, which is slower-growing than N log N.' },
  { code: 'for (int i = 0; i < N; i++)\n      for (int j = 0; j < 100; j++)\n            doSomething();', a: 'O(N)', why: 'N × 100.' },
  { code: 'for (int i = 0; i < N; i++)\n      for (int j = N; j > 0; j /= 3)\n            doSomething();', a: 'O(N log N)', why: 'N × log₃N, and the base doesn’t matter.' },
  { code: 'for (int i = 0; i < N * N; i++)\n      for (int j = 1; j < N; j *= 2)\n            doSomething();', a: 'O(N² log N)', why: 'N² × log N.' },
  { code: 'for (int i = 0; i < N; i++)\n      for (int j = 0; j < i; j++)\n            doSomething();', a: 'O(N²)', why: '0 + 1 + … + (N − 1) ≈ N²/2.' },
];

/** Fall Exam 2 Q4 style. */
export function loopSelectAll(): Question {
  const target = 'O(N log N)';
  const yes = shuffle(LOOP2.filter((l) => l.a === target)).slice(0, randInt(1, 3));
  const no = shuffle(LOOP2.filter((l) => l.a !== target)).slice(0, 4 - yes.length);
  const all = shuffle([...yes, ...no]);
  const options = all.map((l) => l.code);
  const right = yes.map((l) => l.code);
  return mcq({
    topic: 'bigo',
    points: 4,
    multi: true,
    prompt: 'Assuming that doSomething() must be called and takes worst case O(1) time, which of the following loops has worst case (tight) O(N log N) time complexity? Select all correct answers, one or more.',
    options,
    right,
    hint: 'For each loop: how many times does the outer loop run (adding → N, multiplying/dividing → log N)? The inner? Multiply. Watch for an inner bound that depends on i.',
    solution: {
      why: 'Nested loop cost = (outer count) × (inner count), when the inner count doesn’t depend on the outer variable.',
      steps: all.map((l) => `${l.a === target ? '✔' : '✘'} ${l.code.replace(/\s+/g, ' ').replace(' doSomething();', '')}: ${l.a}. ${l.why}`),
      answer: letters(options, right),
      next: 'i += c or i −= c → linear count. i *= c or i /= c → log count.',
    },
  });
}

// ============================== 3. dominant term ==============================

type Term = { s: string; r: number };
const TERMS: Term[] = [
  { s: 'log N', r: 1 },
  { s: 'N', r: 2 },
  { s: 'N log N', r: 3 },
  { s: 'N²', r: 4 },
  { s: 'N² log N', r: 4.5 },
  { s: 'N³', r: 5 },
  { s: 'N⁴', r: 6 },
];

/** Exam 2 Q1, Exam 4 Q16, Fall Exam 2 Q6 style. */
export function dominantQuestion(): Question {
  const topIdx = randInt(2, 5);
  const top = TERMS[topIdx];
  const lower = shuffle(TERMS.slice(0, topIdx)).slice(0, randInt(1, 2)).sort((a, b) => b.r - a.r);
  const f = [top, ...lower];
  const expr = f.map((t) => `${randInt(2, 9)}${t.s.startsWith('log') ? ' ' : ''}${t.s}`).join(' + ') + (Math.random() < 0.5 ? ` + ${randInt(1, 20)}` : '');
  const above = TERMS.filter((t) => t.r > top.r);
  const below = TERMS.filter((t) => t.r < top.r);
  const second = lower[0];
  const opts: { s: string; ok: boolean; why: string }[] = [
    { s: `A is O(${top.s}) and in this case ${top.s} is a tight upper bound`, ok: true, why: `${top.s} is the fastest-growing term.` },
    ...(above.length ? [pick(above)].map((t) => ({ s: `A is O(${t.s})`, ok: true, why: `${t.s} grows faster than ${top.s}: a true but loose upper bound.` })) : []),
    { s: `A is O(${second.s})`, ok: false, why: `${second.s} grows slower than ${top.s}, so it can’t bound it.` },
    ...[pick(below.filter((t) => t !== second).length ? below.filter((t) => t !== second) : below)].map((t) => ({ s: `A is O(${t.s})`, ok: false, why: `${t.s} grows slower than ${top.s}.` })),
  ];
  if (above.length && Math.random() < 0.5) {
    const t = pick(above);
    opts.push({ s: `A is O(${t.s}) and in this case ${t.s} is a tight upper bound`, ok: false, why: `${t.s} is an upper bound, but not tight: ${top.s} grows strictly slower.` });
  }
  const uniq = opts.filter((o, i) => opts.findIndex((x) => x.s === o.s) === i);
  const sh = shuffle(uniq);
  const options = sh.map((o) => o.s);
  const right = sh.filter((o) => o.ok).map((o) => o.s);
  return mcq({
    topic: 'bigo',
    points: 4,
    multi: true,
    prompt: `Suppose we count the number of basic operations that Algorithm A incurs, and determine it to be ${expr} for the best, average, *and* worst cases. Which of the following are true statements about the runtime complexity of A? Recall that O() does not necessarily mean a tight upper bound, and note whether an answer claims a tight upper bound. Select all of the correct answers, one or more.`,
    options,
    right,
    hint: 'Find the fastest-growing term. Every bound at least that big is true; only the dominant term itself is tight.',
    solution: {
      why: `f(N) = O(g(N)) means f(N) ≤ c·g(N) for all N ≥ n₀. Here the dominant term is ${top.s}, so O(g) is true exactly when g grows at least as fast as ${top.s}, and tight only for g = ${top.s}.`,
      steps: sh.map((o) => `${o.ok ? '✔' : '✘'} ${o.s}: ${o.why}`),
      answer: letters(options, right),
      next: 'Order to remember: log N < N < N log N < N² < N² log N < N³. A log factor sits between powers.',
    },
  });
}

// ============================== 4. the formal definition ==============================

type Fn = { s: string; up: string; down: string };
const FNS: Fn[] = [
  { s: 'N', up: 'N²', down: 'log N' },
  { s: 'N log N', up: 'N²', down: 'N' },
  { s: 'N²', up: 'N³', down: 'N log N' },
];

/** Fall Exam 2 Q1 / Q2 style: "as few as c, as many as aN + b". */
export function reportQuestion(): Question {
  const F = pick(FNS);
  const c = randInt(3, 9);
  const a = randInt(2, 9);
  const b = randInt(2, 9);
  const worst = `${a}${F.s} + ${b}`;
  const lead = `Suppose we analyze the number of basic operations that an algorithm requires, in terms of N. Sometimes the number of operations could be as few as ${c}. For some inputs and situations it might require as many as ${worst}.`;
  const options = ['O(1)', `O(${c})`, `O(${F.s})`, `O(${a}${F.s})`, `O(${F.up === 'N²' && F.s === 'N' ? 'N⁵' : F.up})`];
  const loose = options[4];
  if (Math.random() < 0.5) {
    return mcq({
      topic: 'bigo',
      points: 4,
      prompt: `${lead} Which of the following is the best way to report the tight upper bound worst case O() of this algorithm? Select the one best answer.`,
      options,
      right: [`O(${F.s})`],
      hint: 'Worst case uses the most operations. Then drop constant factors and lower-order terms.',
      solution: {
        why: `The worst case is the maximum, ${worst}. Its tight bound, written conventionally, drops the constants: O(${F.s}).`,
        steps: [`Worst case: ${worst} → O(${F.s}).`, `O(1) and O(${c}) describe the best case (and are the same class).`, `O(${a}${F.s}) is the same set as O(${F.s}), but constants are never written.`, `${loose} is true but not tight.`],
        answer: `C — O(${F.s})`,
        next: 'Tight + conventional = dominant term, no coefficient.',
      },
    });
  }
  return mcq({
    topic: 'bigo',
    points: 4,
    multi: true,
    prompt: `${lead} Which of the following are *true* (technically accurate, even if loose or unconventional) statements of the worst case O() of this algorithm? Select one or more correct answers.`,
    options,
    right: [`O(${F.s})`, `O(${a}${F.s})`, loose],
    hint: 'Any function that grows at least as fast as the worst-case count is a correct (if loose) upper bound.',
    solution: {
      why: `O(g) is an upper bound: ${worst} is in O(g) whenever g grows at least as fast as ${F.s}. Constants don’t change the class.`,
      steps: [`O(1), O(${c}) ✘: constant, and ${worst} eventually exceeds any constant.`, `O(${F.s}) ✔ tight.`, `O(${a}${F.s}) ✔ the same class as O(${F.s}), just unconventional.`, `${loose} ✔ true but loose.`],
      answer: 'C, D, E',
      next: 'On Fall Exam 2 Q2 the key marked only the unconventional ones (D, E), since the plain tight one was Q1’s answer. Know why every one of them is true.',
    },
  });
}

/** Fall Exam 2 Q3 style. */
export function definitionTrapQuestion(): Question {
  const F = pick(['N²', 'N log N', 'N³']);
  const n = pick([100, 500, 1000]);
  const val = F === 'N²' ? n * n : F === 'N³' ? n ** 3 : Math.round(n * Math.log2(n));
  const all = [
    { s: `This is not necessarily true, because N = ${n} may not be a big enough problem size to guarantee that the upper bound applies`, ok: true, why: `O() only promises f(N) ≤ c·g(N) for N ≥ n₀, and n₀ could be bigger than ${n}.` },
    { s: `This is not necessarily true, because when the bound applies, ${F} is not necessarily bigger than the number of basic operations; it is a *multiple* of ${F} that is bigger`, ok: true, why: `The constant c can be bigger than 1. For example 10·${F} is O(${F}).` },
    { s: `This is true, because ${n} is a large problem size and this is the implication of O()`, ok: false, why: 'O() hides both c and n₀, so no specific count is promised.' },
    { s: 'This is not necessarily true because “basic operations” is not defined specifically and concretely enough to be able to count', ok: false, why: 'For a given algorithm, basic operations can be counted. That is not the reason.' },
    { s: 'This is true for every N ≥ 1, because O() is an upper bound', ok: false, why: 'O() is an upper bound only up to a constant, and only beyond n₀.' },
  ];
  const sh = shuffle(all).slice(0, 4);
  if (!sh.some((x) => x.ok)) sh[0] = all[0];
  const options = sh.map((x) => x.s);
  const right = sh.filter((x) => x.ok).map((x) => x.s);
  return mcq({
    topic: 'bigo',
    points: 4,
    multi: true,
    prompt: `Consider the following statement:\n● If an algorithm’s runtime performance is worst case O(${F}), then on a problem of size N = ${n}, it takes fewer than ${F === 'N log N' ? `${n} log₂ ${n} ≈ ${val.toLocaleString()}` : `${val.toLocaleString()}`} basic operations to complete.\nSelect all correct statements, one or more.`,
    options,
    right,
    hint: 'Write out the definition: f(N) ≤ c·g(N) for all N ≥ n₀. Which two unknowns does it hide?',
    solution: {
      why: 'f(N) = O(g(N)) ⇔ there exist constants c > 0 and n₀ such that f(N) ≤ c·g(N) for every N ≥ n₀. Neither c nor n₀ is known.',
      steps: sh.map((x) => `${x.ok ? '✔' : '✘'} ${x.why}`),
      answer: letters(options, right),
      next: 'O() never promises a specific count at a specific N.',
    },
  });
}

/** Exam 4 Q18 style. */
export function alwaysSometimesQuestion(): Question {
  const F = pick(FNS);
  const all = [
    { s: `It might sometimes also be worst case O(${F.down})`, ok: true, why: `O(${F.s}) need not be tight, so the real worst case could be smaller, even ${F.down}.` },
    { s: `It is always also worst case O(${F.up})`, ok: true, why: `${F.up} grows faster than ${F.s}, so anything bounded by c·${F.s} is also bounded by c·${F.up}.` },
    { s: 'It might sometimes be best case O(1)', ok: true, why: 'The best case can be anything that is no bigger than the worst case.' },
    { s: `It is always worst case tight O(${F.s})`, ok: false, why: '“Always tight” is wrong: the hint says O() here is not necessarily tight.' },
    { s: `It might sometimes be best case tight O(${F.up})`, ok: false, why: `The best case can’t exceed the worst case, which is at most c·${F.s}.` },
    { s: `The number of basic operations that it requires on a problem of size N = 1000 is always less than the number that every algorithm with a tight upper bound of O(${F.up}) requires`, ok: false, why: 'O() says nothing about any specific N, and nothing about constants. A tight O(N²) algorithm could be 0.001·N².' },
    { s: `It is never worst case O(${F.down})`, ok: false, why: '“Never” is wrong: a loose bound leaves room for a smaller one.' },
  ];
  const sh = shuffle(all).slice(0, 4);
  if (!sh.some((x) => x.ok)) sh[0] = all[1];
  if (sh.every((x) => x.ok)) sh[3] = all[3];
  const options = sh.map((x) => x.s);
  const right = sh.filter((x) => x.ok).map((x) => x.s);
  return mcq({
    topic: 'bigo',
    points: 4,
    multi: true,
    lead: 'For this question, think theoretically, not intuitively. In other words, consider the formal definition of what O() means. And pay special attention to the use of the terms *always*, *sometimes*, and *never*, in the prospective answers.',
    prompt: `If an algorithm is worst case O(${F.s}) [hint: but not necessarily tight upper bound O(${F.s})], which of the following is also a true statement about the algorithm? Select all correct answers, one or more.`,
    options,
    right,
    hint: 'An O() that is not tight is just a ceiling: the real worst case may be lower. Best ≤ average ≤ worst. And O() never compares specific counts.',
    solution: {
      why: `Worst case O(${F.s}) means: worst-case cost ≤ c·${F.s} for N ≥ n₀. That allows any smaller true worst case, implies every bigger bound, and says nothing about constants or a particular N.`,
      steps: sh.map((x) => `${x.ok ? '✔' : '✘'} ${x.s}: ${x.why}`),
      answer: letters(options, right),
      next: '“Sometimes / might” ⇒ check whether one example exists. “Always / never” ⇒ check whether one counterexample exists.',
    },
  });
}

/** Fall Exam 2 Q7 style. */
export function casesQuestion(): Question {
  const [X, Y] = pick([
    ['N', 'log N'],
    ['N²', 'N log N'],
    ['N log N', 'N'],
  ] as const);
  const all = [
    { s: `A2 might be best case tight upper bound O(${X})`, ok: false, why: `A2’s best case can’t exceed its worst case, which is tight O(${Y}).` },
    { s: 'A2 might be best case tight upper bound O(1)', ok: true, why: 'Best case can be much smaller than worst. Binary search, for example, is O(1) at best.' },
    { s: `A1 is always tight upper bound best case O(${X})`, ok: false, why: `“Always” is wrong: A1’s best case could be smaller (linear search finds the key first: O(1)).` },
    { s: `A2 might be average case tight upper bound O(${X === 'N' ? 'N log N' : 'N³'})`, ok: false, why: 'The average case can’t exceed the worst case.' },
    { s: `A1 might be average case tight upper bound O(${X})`, ok: true, why: 'The average can equal the worst. Linear search averages N/2.' },
    { s: 'For every problem size N, A2 needs fewer basic operations than A1 in the worst case', ok: false, why: 'Constants and small N: a tight bound only describes growth for large N.' },
    { s: 'For large enough N, A2’s worst case needs fewer basic operations than A1’s worst case', ok: true, why: `Both bounds are tight, so A1’s worst case grows like ${X} and A2’s like ${Y}. Eventually ${Y} is far smaller.` },
  ];
  const sh = shuffle(all).slice(0, 4);
  if (!sh.some((x) => x.ok)) sh[0] = all[1];
  const options = sh.map((x) => x.s);
  const right = sh.filter((x) => x.ok).map((x) => x.s);
  return mcq({
    topic: 'bigo',
    points: 4,
    multi: true,
    prompt: `Suppose problem P has two algorithms that solve it, A1 and A2. A1 is worst case tight upper bound O(${X}) and A2 is worst case tight upper bound O(${Y}). Which of the following are true statements? Select all that are correct, one or more.`,
    options,
    right,
    hint: 'For one algorithm: best ≤ average ≤ worst. Watch “always” and “for every N”.',
    solution: {
      why: 'Best, average and worst case are three functions of N for the *same* algorithm, and best ≤ average ≤ worst. A tight bound describes growth only for large N.',
      steps: sh.map((x) => `${x.ok ? '✔' : '✘'} ${x.s}: ${x.why}`),
      answer: letters(options, right),
      next: 'Best case = the luckiest input of size N, not a small N.',
    },
  });
}

/** c and n₀ from the definition. */
export function cN0Question(): Question {
  const a = randInt(2, 6);
  const b = randInt(4, 20);
  const valid = (c: number, n0: number) => c > a && c * n0 >= a * n0 + b;
  const cands: [number, number][] = shuffle([
    [a, b],
    [a + 1, b],
    [a + 1, b - 1],
    [a + b, 1],
    [2 * a, Math.ceil(b / a)],
    [1, 1000],
    [a - 1 || 1, 10000],
  ]);
  const pickd: [number, number][] = [];
  for (const p of cands) if (!pickd.some((q) => q[0] === p[0] && q[1] === p[1])) pickd.push(p);
  let four = pickd.slice(0, 4);
  if (!four.some(([c, n]) => valid(c, n))) four[0] = [a + 1, b];
  if (four.every(([c, n]) => valid(c, n))) four[3] = [a, b];
  four = four.filter((p, i) => four.findIndex((q) => q[0] === p[0] && q[1] === p[1]) === i);
  const options = four.map(([c, n]) => `c = ${c}, n₀ = ${n}`);
  const right = four.filter(([c, n]) => valid(c, n)).map(([c, n]) => `c = ${c}, n₀ = ${n}`);
  return mcq({
    topic: 'bigo',
    points: 3,
    multi: true,
    prompt: `To prove that f(N) = ${a}N + ${b} is O(N), we need constants c and n₀ with f(N) ≤ c·N for every N ≥ n₀. Which of these pairs work? Select all that apply, one or more.`,
    options,
    right,
    hint: `Need ${a}N + ${b} ≤ cN, i.e. (c − ${a})·N ≥ ${b}. So c must be bigger than ${a}, and then N must be at least ${b}/(c − ${a}).`,
    solution: {
      why: `${a}N + ${b} ≤ cN ⇔ (c − ${a})N ≥ ${b}. If c ≤ ${a} this fails for every large N. If c > ${a} it holds exactly when N ≥ ${b}/(c − ${a}), so n₀ must be at least that.`,
      steps: four.map(([c, n]) => (c <= a ? `✘ c = ${c} ≤ ${a}: the ${a}N term alone is already ≥ cN, so the + ${b} breaks it for every N.` : valid(c, n) ? `✔ c = ${c}: need N ≥ ${b}/${c - a} = ${(b / (c - a)).toFixed(2).replace(/\.00$/, '')}; n₀ = ${n} is enough (check N = ${n}: ${a * n + b} ≤ ${c * n}).` : `✘ c = ${c}: need N ≥ ${(b / (c - a)).toFixed(2).replace(/\.00$/, '')}, but n₀ = ${n} is too small (at N = ${n}: ${a * n + b} > ${c * n}).`)),
      answer: letters(options, right),
      next: 'Many (c, n₀) pairs work; you only need one. A bigger c lets you use a smaller n₀.',
    },
  });
}

// ============================== 5. growth rates ==============================

const RANKED: [string, number][] = [
  ['1', 0],
  ['log N', 1],
  ['N', 2],
  ['N log N', 3],
  ['N²', 4],
  ['N³', 5],
  ['2ᴺ', 6],
  ['N!', 7],
];

/** Exam 2 Q5 style. */
export function orderQuestion(): Question {
  const chosen = shuffle(RANKED.slice(1, 7)).slice(0, 4).sort((a, b) => a[1] - b[1]);
  const right = chosen.map((x) => x[0]).join(', ');
  const perms = new Set<string>([right]);
  const ws: string[] = [];
  const tries = [
    [...chosen].reverse(),
    [chosen[1], chosen[0], chosen[2], chosen[3]],
    [chosen[0], chosen[2], chosen[1], chosen[3]],
    [chosen[0], chosen[1], chosen[3], chosen[2]],
    shuffle(chosen),
  ];
  for (const t of tries) {
    const s = t.map((x) => x[0]).join(', ');
    if (!perms.has(s)) {
      perms.add(s);
      ws.push(s);
    }
    if (ws.length === 3) break;
  }
  const options = shuffle([right, ...ws]);
  return mcq({
    topic: 'bigo',
    points: 3,
    prompt: 'Which of the following lists of functions is in order from slowest growing to fastest growing? Select one answer.',
    options,
    right: [right],
    hint: 'The ladder: 1 < log N < N < N log N < N² < N³ < 2ᴺ < N!. N log N sits between N and N².',
    solution: {
      why: 'For large N: constants < logarithms < polynomials (by degree) < exponentials < factorials. Multiplying by log N moves a function just a bit up, but not past the next power.',
      steps: [`Slowest → fastest: ${right}.`, 'Check: N log N / N = log N → ∞, but N log N / N² = log N / N → 0.'],
      answer: `${LETTERS[options.indexOf(right)]} — ${right}`,
      next: 'Memorize the ladder, and know where N log N sits.',
    },
  });
}

const CLASSES: string[][] = [
  ['O(1)', 'O(1000)', 'O(5)'],
  ['O(log N)', 'O(2 + log N)', 'O(log₁₀ N)', 'O(log N²)'],
  ['O(N)', 'O(N + 2)', 'O(3N + log N)', 'O(N/2)'],
  ['O(N log N)', 'O(4N log N + N)'],
  ['O(3N²)', 'O(N² + N)', 'O(N(N − 1)/2)'],
  ['O(N³)', 'O(N³ + N²)'],
  ['O(2ᴺ)', 'O(2ᴺ⁺¹)'],
];
const CLASS_NAME = ['constant', 'log N', 'N', 'N log N', 'N²', 'N³', '2ᴺ'];

/** Fall Exam 2 Q8 style. */
export function uniqueQuestion(): Question {
  const idx = shuffle(CLASSES.map((_, i) => i)).slice(0, 4);
  const pairs = idx.slice(0, randInt(1, 2));
  const singles = idx.filter((i) => !pairs.includes(i));
  const items: { s: string; c: number }[] = [];
  for (const i of pairs) for (const s of shuffle(CLASSES[i]).slice(0, 2)) items.push({ s, c: i });
  for (const i of singles) items.push({ s: pick(CLASSES[i]), c: i });
  const sh = shuffle(items);
  const options = sh.map((x) => x.s);
  const right = sh.filter((x) => singles.includes(x.c)).map((x) => x.s);
  return mcq({
    topic: 'bigo',
    points: 4,
    multi: true,
    prompt: 'Which of the following functions is “unique” among the others, in the sense that no other function in the set of choices grows at the same tight bound O() rate? Some of these are not typical functions you would find inside O() notation, but that’s OK. Select all that apply, one or more.',
    options,
    right,
    hint: 'Simplify each one: drop constants and lower-order terms. Note that log N² = 2 log N, and 2ᴺ⁺¹ = 2·2ᴺ.',
    solution: {
      why: 'Two functions have the same tight bound if they simplify to the same dominant term after dropping constant factors.',
      steps: sh.map((x) => `${x.s} → ${CLASS_NAME[x.c]}${singles.includes(x.c) ? ' (no partner ✔)' : ' (has a partner)'}`),
      answer: letters(options, right),
      next: 'Constant factors and added smaller terms never change the class, including inside a log (log N² = 2 log N) and in an exponent shift (2ᴺ⁺¹).',
    },
  });
}

// ============================== assembling ==============================

/** One quiz ≈ the sample final's size, in the exams' proportions. */
export function complexityQuiz(): Question[] {
  const facts = shuffle(FACTS).slice(0, 12);
  return [
    ...Array.from({ length: 7 }, codeQuestion),
    loopSelectAll(),
    dominantQuestion(),
    dominantQuestion(),
    reportQuestion(),
    definitionTrapQuestion(),
    alwaysSometimesQuestion(),
    casesQuestion(),
    cN0Question(),
    orderQuestion(),
    uniqueQuestion(),
    ...facts.map((f) => factQuestion(f)),
    factSelectAll(),
    factSelectAll(),
    opSetQuestion(),
    factSelectAll(),
  ];
}

const GENS: [number, () => Question][] = [
  [5, codeQuestion],
  [1, loopSelectAll],
  [2, dominantQuestion],
  [1, reportQuestion],
  [1, definitionTrapQuestion],
  [1, alwaysSometimesQuestion],
  [1, casesQuestion],
  [1, cN0Question],
  [1, orderQuestion],
  [1, uniqueQuestion],
  [6, () => factQuestion()],
  [2, factSelectAll],
  [1, opSetQuestion],
];

/** Endless drill: weighted toward code and operation questions. */
export function complexityGenerator() {
  const total = GENS.reduce((s, [w]) => s + w, 0);
  return (): Question => {
    let r = Math.random() * total;
    for (const [w, g] of GENS) if ((r -= w) < 0) return g();
    return codeQuestion();
  };
}
