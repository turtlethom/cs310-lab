import type { ReactNode } from 'react';
import type { Figure } from '../lib/types';
import { FigureView } from './Figures';
import { Rich } from './QuestionCard';
import { buildHeap } from '../lib/heap';
import { buildChains, buildOpen } from '../lib/hash';

export type Item = { q: string; a: string[]; fig?: Figure; figs?: Figure[]; links?: [string, string][]; closed?: boolean };
export type Section = { id: string; title: string; intro?: ReactNode; items: Item[] };

const linear = buildOpen([25, 47, 14, 36, 3], 11, 'linear')!;

const SECTIONS: Section[] = [
  {
    id: 'sorting',
    title: 'Sorting: Quicksort, Merge Sort, Counting Sort',
    intro: 'Notes: “Understand Quicksort and Merge Sort and how they operate and use the runtime stack for execution. Understand the concepts behind counting sort.”',
    items: [
      {
        q: 'How does merge sort work, and how does it use the runtime stack?',
        a: [
          'mergeSort(lo, hi): if one element, return (base case). Else mid = ⌊(lo+hi)/2⌋, mergeSort(lo, mid), mergeSort(mid+1, hi), then merge the two sorted halves into a temp array and copy back.',
          'Each call is a stack frame holding lo, hi, mid and the return address. A frame stays on the stack until both of its calls and its merge finish, so at any moment the stack = one root-to-node path in the recursion tree. Depth ⌈log₂ N⌉ + 1.',
          'Work per level of the recursion tree = O(N) (merging), log N levels → O(N log N) in every case. Extra space O(N) for the temp array (+ O(log N) stack). Stable.',
        ],
        links: [['Sorting page', 'sortanim']],
      },
      {
        q: 'How does quicksort work, and how does it use the runtime stack?',
        a: [
          'quickSort(lo, hi): partition around a pivot (Lomuto: pivot = A[hi]); the pivot lands in its final position with ≤ values left and > values right. Then quickSort the left part and the right part. No combine step.',
          'Stack depth = recursion depth: about log N with good pivots, but N with bad ones (sorted input + last-element pivot). Recursing on the smaller side first (and looping on the larger) caps the stack at O(log N).',
          'Average O(N log N), worst O(N²). In place (no temp array). Not stable.',
        ],
        fig: { kind: 'array', cells: [2, 1, 3, 4, 7, 5, 6, 8], marks: { 3: 'pivot' }, caption: 'CLRS example [2, 8, 7, 1, 3, 5, 6, 4] after the first Lomuto partition: 4 is in its final spot.' },
        links: [['Sorting page', 'sortanim'], ['Sorting drill', 'drill-sorting']],
      },
      {
        q: 'What is the idea behind counting sort?',
        a: [
          'For integer keys in 0..k: count how many times each key occurs (C[key]++), turn the counts into running totals (C[v] = number of keys ≤ v), then walk the input from right to left placing each key at B[C[key] − 1] and decrementing C[key].',
          'No comparisons → it is not bound by Ω(N log N). Time and extra space O(N + k): great when k is small, useless when k is huge. Right-to-left placement makes it stable.',
        ],
        fig: { kind: 'table', head: ['', '0', '1', '2', '3', '4', '5'], rows: [['counts', '2', '0', '2', '3', '0', '1'], ['prefix sums', '2', '2', '4', '7', '7', '8']], caption: 'A = [2, 5, 3, 0, 2, 3, 0, 3]' },
      },
      {
        q: 'Recursion basics (Exam 3 Q1–2)',
        a: [
          'Every recursive function needs a base case that returns without recursing, and each call must move toward it. Space = recursion depth × frame size.',
          'Tail recursive = the recursive call is the last action (`return f(...)`), nothing pending afterwards; an accumulator parameter makes this possible. `return n + f(n − 1)` is not tail recursive.',
          'Two recursive calls are not automatically exponential: merge sort (2 calls on N/2) is N log N; naive Fibonacci (calls on N−1 and N−2) is exponential.',
        ],
        links: [['Recursion drill', 'drill-recursion']],
      },
    ],
  },
  {
    id: 'hashing',
    title: 'Hash Tables',
    items: [
      {
        q: 'Direct indexing: what is it and when can we use it?',
        a: ['Use the key itself as the array index: T[k]. O(1) worst case for everything, no collisions. Only possible when keys are small non-negative integers from a small universe (e.g. 0..255); otherwise the array would be enormous and mostly empty.'],
      },
      {
        q: 'Hash functions: input, output, O(), and the % operator',
        a: [
          'Input: a key. Output: an index 0..m−1. Cost: O(1) for fixed-size keys. The job of a hash function is only to map key → index (Q4) — it does not search or resize.',
          'Division method: h(k) = k mod m. Pick m prime so keys with common factors (all even, all multiples of 10) don’t pile up on a few slots (Q6).',
        ],
      },
      {
        q: 'Good vs bad hash functions',
        a: ['Good: deterministic, fast, spreads keys uniformly over all m slots. Bad: clumps keys (e.g. h(k) = 0, or k mod 10 when keys all end in 0) → long chains / long probe runs → operations degrade toward O(N).'],
      },
      {
        q: '<key, satellite> data and the dictionary operations',
        a: ['A hash table stores records found by key; the satellite data rides along and isn’t hashed. It supports insert, remove, find by key (value) — and nothing ordered (min, max, sorted order are O(N) or worse).'],
      },
      {
        q: 'Collisions: chaining vs open addressing',
        a: [
          'Collision = two different keys hash to the same index (unavoidable: more keys than slots).',
          'Chaining: each slot is a linked list; insert at the front in O(1); λ can exceed 1 (Q5).',
          'Open addressing: every key in the array; on collision follow a probe sequence; λ ≤ 1; removal leaves empty-after-removal (DELETE) markers.',
        ],
        fig: { kind: 'hash', chains: buildChains([25, 47, 14, 36, 3, 58], 11), caption: 'Chaining, m = 11: 25, 47, 14, 36, 3 and 58 all hash to 3 → one chain (a bad set of keys for this m!).' },
        links: [['Hash Tables page', 'hashanim']],
      },
      {
        q: 'Load factor λ = N/m and its role in O()',
        a: [
          'Chaining: average chain length = λ; find costs O(1 + λ) (Q9: 250 keys / 100 buckets → 2.5).',
          'Open addressing (uniform hashing): unsuccessful search ≤ 1/(1 − λ) probes — 2 at λ = ½, 10 at λ = 0.9. Keep λ bounded (resize) and the expected cost is O(1). Worst case is always O(N).',
        ],
      },
      {
        q: 'Linear probing, quadratic probing, double hashing',
        a: [
          'Linear: (h(k) + i) mod m → primary clustering: occupied runs grow and merge.',
          'Quadratic: (h(k) + i²) mod m → fixes primary clustering, but keys with the same home follow the same path (secondary clustering, Q3), and it may not reach every slot (Q7) — keep m prime and λ ≤ ½.',
          'Double hashing: (h(k) + i·h₂(k)) mod m, h₂(k) ≠ 0 (e.g. R − k mod R) → key-dependent step, avoids both kinds of clustering; closest to uniform hashing (every key gets its own random-looking probe order).',
        ],
        fig: { kind: 'hash', cells: linear, highlight: [3, 4, 5, 6, 7], caption: 'Linear probing, m = 11, inserting 25, 47, 14, 36, 3: all five have home slot 3, so they form one cluster in slots 3–7.' },
      },
      {
        q: 'Empty-from-start (NIL) vs empty-after-removal (DELETE), and aging',
        a: [
          'find skips empty-after-removal slots (a later key may have probed past them) and stops only at empty-from-start. insert may reuse either kind of empty. If remove wrote empty-from-start, keys further along the path would become unfindable.',
          'Aging: after many inserts/removes, empty-after-removal slots clog the table; empty-from-start slots become rare, so unsuccessful searches approach O(m) even with few keys. Fix: rehash.',
        ],
        links: [['Two-empties demo', 'hashanim'], ['Build: Hash Tables', 'buildhash']],
      },
      {
        q: 'Table size, growth and rehashing',
        a: [
          'When λ passes a threshold (≈ ½ for open addressing, ≈ 1 for chaining), allocate about 2m (the next prime) and re-insert every live key. Keys can’t be copied to the same index: h(k) and the probe sequences depend on m, and in open addressing a key’s spot depended on which keys came before it (Q8). empty-after-removal slots are dropped.',
          'One rehash is O(N), but doubling means it is rare → amortized O(1) per insert.',
        ],
      },
    ],
  },
  {
    id: 'huffman',
    title: 'Huffman Trees',
    items: [
      {
        q: 'What is a Huffman tree for?',
        a: [
          'To produce a variable-length, prefix-free code: frequent characters get short bit strings, rare ones long, so messages take fewer bits (Q26). It is not a general-purpose container (no insert/remove/find), not a BST, not encryption.',
          'Biggest benefit when frequencies are very uneven → tall, lopsided tree (Q28). Equal frequencies → balanced tree → no better than fixed-length codes.',
        ],
      },
      {
        q: 'How do you build and use one?',
        a: [
          'Put every character in a min priority queue by frequency. Repeat: remove the two smallest, make them children of a new node weighted by their sum, insert it back (Q27: R 2% and P 6% merge first). n − 1 merges; O(n log n) with a heap.',
          'Code = path from root to the leaf (left 0, right 1). Decode by walking the tree bit by bit and restarting at the root at each leaf. Total bits = Σ freq × depth.',
        ],
        links: [['Huffman page (has the Q27 table preset)', 'huffanim']],
      },
    ],
  },
  {
    id: 'heaps',
    title: 'Binary Heaps',
    items: [
      {
        q: 'Characteristics and array representation',
        a: ['Complete binary tree + heap order (max heap: parent ≥ children). Stored in an array with no gaps: root at 0, children 2i+1, 2i+2, parent ⌊(i−1)/2⌋. Height ⌊log₂ N⌋. Only the root is “known”; siblings are unordered, so find(value) is O(N) (Q10).'],
        fig: { kind: 'heap', arr: buildHeap([4, 1, 3, 2, 16, 9, 10, 14, 8, 7], 'max').result, caption: 'build-heap of [4, 1, 3, 2, 16, 9, 10, 14, 8, 7] (CLRS).' },
        links: [['Binary Heaps page', 'heapanim']],
      },
      {
        q: 'insert, deleteMax (extract-max), readMax',
        a: [
          'insert: put the value at A[n], percolate up while it beats its parent. O(log N) worst (O(1) average).',
          'extractMax: save A[0], move A[n−1] to the root, shrink, percolate down swapping with the larger child. O(log N).',
          'readMax: return A[0]. O(1).',
        ],
      },
      {
        q: 'increaseKey and decreaseKey — when to percolate up vs down',
        a: [
          'Max heap: increaseKey → percolate up (only the parent can now be smaller). decreaseKey → percolate down (Q11). Min heap: the reverse.',
          'Worst case O(log N) (Q12). Average at a random index O(1), because half the nodes are leaves, a quarter one level up, … (Q13 — the same sum as build-heap).',
        ],
      },
      {
        q: 'Heapify (Build-Heap)',
        a: ['Percolate down every non-leaf from index ⌊n/2⌋ − 1 back to 0. O(N), not O(N log N): most nodes are near the bottom and can only sink a little. Inserting N values one at a time is O(N log N) and usually produces a different (also valid) heap.'],
      },
      {
        q: 'HeapSort',
        a: ['Build a max heap (O(N)), then N − 1 times: swap A[0] with the last heap slot, shrink the heap, percolate down. O(N log N) always, in place (O(1) extra), iterative, not stable. Ascending order uses a max heap (Q14).'],
      },
    ],
  },
];

export function StudyGuidePage() {
  return (
    <Guide
      title="Exam 3 Study Guide"
      blurb="Every bullet from the exam notes, answered, with links to the animated pages and drills. The Graphs and Balancing Trees sections were struck from the sample key, so they are not covered here."
      sections={SECTIONS}
    />
  );
}

/** A study guide: section chips at the top, then one card per section of collapsible Q&A items. */
export function Guide({ title, blurb, sections, children }: { title: string; blurb: ReactNode; sections: Section[]; children?: ReactNode }) {
  return (
    <div className="page">
      <header className="page-head">
        <h1>{title}</h1>
        <p className="muted">{blurb}</p>
        <div className="row">
          {sections.map((s) => (
            <a key={s.id} className="chip linkchip" href={`#guide-${s.id}`} onClick={(e) => (e.preventDefault(), document.getElementById(`guide-${s.id}`)?.scrollIntoView({ behavior: 'smooth' }))}>
              {s.title.split(':')[0]}
            </a>
          ))}
        </div>
      </header>
      {children}
      {sections.map((s) => (
        <section key={s.id} id={`guide-${s.id}`} className="card guide">
          <h2>{s.title}</h2>
          {s.intro && <p className="muted">{s.intro}</p>}
          {s.items.map((it) => (
            <details key={it.q} className="gitem" open={!it.closed}>
              <summary>{it.q}</summary>
              {it.a.map((x, i) => (
                <p key={i}>
                  <Rich text={x} />
                </p>
              ))}
              {it.fig && <FigureView f={it.fig} />}
              {it.figs?.map((f, i) => <FigureView key={i} f={f} />)}
              {it.links && (
                <p className="small">
                  {it.links.map(([label, id]) => (
                    <a key={id + label} className="glink" href={`#${id}`}>
                      → {label}
                    </a>
                  ))}
                </p>
              )}
            </details>
          ))}
        </section>
      ))}
    </div>
  );
}
