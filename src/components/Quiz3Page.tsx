import { useEffect, useState, type KeyboardEvent, type ReactNode } from 'react';
import {
  QUESTIONS,
  gradeBlank,
  runQuestion,
  newProbeTask,
  probeAt,
  probeSteps,
  type BlankQ,
  type BlankVerdict,
  type ProbeMethod,
  type ProbeTask,
  type RunOutcome,
  type WrittenQ,
} from '../lib/quiz3';

// ---------------------------------------------------------------- question text + worked solutions

type Sol = { answer: string; why: ReactNode; steps?: ReactNode; mistakes: ReactNode[]; remember?: ReactNode };
type Info = { n: string; title: string; prompt: ReactNode; sol: Sol };

const NODE = `struct Node {
    int key;
    Node* next;
};`;

const INFO: Record<string, Info> = {
  q1: {
    n: '1',
    title: 'Count the nodes in a singly linked list',
    prompt: (
      <>
        <p>Write a function that counts the nodes in a singly linked list.</p>
        <pre className="code">{NODE}</pre>
      </>
    ),
    sol: {
      answer: `int countNodes(Node* head)
{
    int count = 0;
    while (head != nullptr) {
        count++;
        head = head->next;
    }
    return count;
}`,
      why: (
        <p>
          Walk the list from the first node and follow <code>next</code> until you reach <code>nullptr</code>, adding 1 for every node you pass. <code>head</code> is a copy of
          the caller’s pointer (it was passed by value), so moving it forward doesn’t change the caller’s list. An empty list has <code>head == nullptr</code>: the loop body never
          runs and the function returns 0, so it needs no special case.
        </p>
      ),
      steps: (
        <ol>
          <li>
            List <code>3 → 8 → nullptr</code>: count = 0, head points to 3.
          </li>
          <li>head ≠ nullptr → count = 1, head moves to 8.</li>
          <li>head ≠ nullptr → count = 2, head moves to nullptr.</li>
          <li>head == nullptr → loop stops, return 2. One step per node, so O(n).</li>
        </ol>
      ),
      mistakes: [
        <>
          <code>while (head-&gt;next != nullptr)</code> skips the last node (returns n − 1) and crashes on an empty list, because it uses <code>-&gt;</code> on nullptr.
        </>,
        <>
          Forgetting <code>head = head-&gt;next;</code> makes an infinite loop: the pointer never moves.
        </>,
        <>
          <code>int count;</code> without <code>= 0</code> starts from garbage in C++.
        </>,
      ],
      remember: (
        <>
          The recursive version is one line: <code>return head == nullptr ? 0 : 1 + countNodes(head-&gt;next);</code>. Both are O(n). The checker accepts either.
        </>
      ),
    },
  },
  q2: {
    n: '2',
    title: 'Is the key’s bucket empty? (separate chaining)',
    prompt: (
      <p>
        Using the same node structure, determine whether the bucket corresponding to a given key is empty. (<code>table</code> is an array of <code>m</code> chain heads.)
      </p>
    ),
    sol: {
      answer: `bool isBucketEmpty(Node* table[], int m, int key)
{
    return table[key % m] == nullptr;
}`,
      why: (
        <p>
          In separate chaining, slot <code>b</code> of the table holds the head pointer of a linked list (the “bucket” or chain). The key belongs in bucket{' '}
          <code>h(key) = key % m</code>. A bucket is empty exactly when its head pointer is <code>nullptr</code>. That is one array access and one comparison: O(1).
        </p>
      ),
      steps: (
        <ol>
          <li>
            m = 7, key = 15 → bucket 15 % 7 = 1.
          </li>
          <li>
            If <code>table[1]</code> points to a node (say it holds 8), the bucket is <b>not</b> empty → false, even though 15 itself isn’t in it.
          </li>
          <li>
            If <code>table[1] == nullptr</code> → true.
          </li>
        </ol>
      ),
      mistakes: [
        <>Searching the chain for the key answers a different question (“is the key present?”). The bucket can hold other keys that hash to the same slot.</>,
        <>
          <code>table[key]</code> instead of <code>table[key % m]</code> reads past the end of the table for any key ≥ m.
        </>,
        <>
          <code>table[key % m]-&gt;key == …</code> crashes when the bucket is empty: you can’t follow a nullptr.
        </>,
      ],
      remember: (
        <>
          <code>return !table[key % m];</code> is the same thing. Use the hash function to find the slot, then look only at that slot.
        </>
      ),
    },
  },
  q3: {
    n: '3',
    title: 'Linear probing index',
    prompt: <p>Given key, m and probe number i (starting at 0), calculate the current probe index using linear probing.</p>,
    sol: {
      answer: 'int index = (key % m + i) % m;',
      why: (
        <p>
          The home slot is <code>h(key) = key % m</code>. Linear probing tries the home slot, then the next slot, then the next: probe i is i slots past home. The final{' '}
          <code>% m</code> wraps around from the last slot back to slot 0.
        </p>
      ),
      steps: (
        <ol>
          <li>key = 23, m = 7 → h = 23 % 7 = 2.</li>
          <li>i = 0, 1, 2, 3 → (2 + 0) % 7 = 2, 3, 4, 5.</li>
          <li>key = 13, m = 7 → h = 6; i = 1 → (6 + 1) % 7 = 0 (wrapped).</li>
        </ol>
      ),
      mistakes: [
        <>
          <code>key % m + i</code> without the outer <code>% m</code> gives 7, 8, … for a table of size 7.
        </>,
        <>
          <code>(key + i) % m</code> gives the same index (the inner % m doesn’t change the result), so it is accepted, but writing <code>key % m</code> first shows the hash step.
        </>,
      ],
    },
  },
  q4: {
    n: '4',
    title: 'Double hashing index',
    prompt: (
      <p>
        Calculate the current probe index using double hashing, with two hash functions implemented as <code>h1(key) = key % m</code> and{' '}
        <code>h2(key) = 1 + key % (m - 1)</code>. Assume m is prime.
      </p>
    ),
    sol: {
      answer: 'int index = (key % m + i * (1 + key % (m - 1))) % m;',
      why: (
        <p>
          Double hashing is <code>(h1(key) + i · h2(key)) % m</code>: start at h1, then jump h2 slots each probe. Substitute both functions. The <code>1 +</code> makes sure the
          step is never 0 (a step of 0 would probe the same slot forever). Because m is prime, every step 1 … m − 1 shares no factor with m, so the probes visit every slot
          before repeating.
        </p>
      ),
      steps: (
        <ol>
          <li>key = 17, m = 7 → h1 = 17 % 7 = 3; h2 = 1 + 17 % 6 = 1 + 5 = 6.</li>
          <li>i = 0: (3 + 0) % 7 = 3. i = 1: (3 + 6) % 7 = 2. i = 2: (3 + 12) % 7 = 1. i = 3: (3 + 18) % 7 = 0.</li>
        </ol>
      ),
      mistakes: [
        <>
          <code>key % m - 1</code> means <code>(key % m) - 1</code>. You need the parentheses: <code>key % (m - 1)</code>.
        </>,
        <>
          <code>i * 1 + key % (m - 1)</code> multiplies only the 1. Put h2 in parentheses: <code>i * (1 + key % (m - 1))</code>.
        </>,
        <>Leaving off the final % m.</>,
      ],
      remember: (
        <>
          On the Exam 3 sample the second hash was <code>h2(key) = R − key % R</code> (R a prime smaller than m). Same pattern, different h2: see question X2 below.
        </>
      ),
    },
  },
  q5: {
    n: '5',
    title: 'Linear probing search (fill in the blanks)',
    prompt: (
      <p>
        Complete the linear probing search function. Return the index if the key is found, or -1 otherwise. An empty-since-start slot has never been occupied; an
        empty-after-removal slot previously held a key.
      </p>
    ),
    sol: {
      answer: `(1) key % m
(2) (h + i) % m
(3) table[index] == EMPTY_SINCE_START
(4) table[index] == key
(5) index`,
      why: (
        <>
          <p>
            Search follows exactly the probe sequence insert used, so it finds the key wherever insert put it. The one subtle line is (3), when to give up:
          </p>
          <ul>
            <li>
              <b>Empty-since-start</b> (−1): no key has ever been here. If our key were in the table, insert would have put it here or earlier, so it can’t be further along.
              Stop: return −1.
            </li>
            <li>
              <b>Empty-after-removal</b> (−2): a key used to be here. When our key was inserted this slot may have been full, pushing our key further along. Keep probing.
            </li>
          </ul>
          <p>
            The loop runs at most m times, so a table with no empty-since-start slots still stops. (5) returns <code>index</code>, the slot where the key is, not{' '}
            <code>h</code> (the home slot) or <code>table[index]</code> (the key itself).
          </p>
        </>
      ),
      steps: (
        <ol>
          <li>
            m = 7, table <code>[·, ·, ×, 16, ·, ·, ·]</code> (· = −1, × = −2; 9 was in slot 2 and has been removed). Search 16: h = 16 % 7 = 2.
          </li>
          <li>i = 0 → index 2 holds −2: not −1, not 16 → keep going.</li>
          <li>i = 1 → index 3 holds 16 → return 3. If (3) also stopped at −2, this search would wrongly return −1.</li>
          <li>Search 9: index 2 (−2, keep going), 3 (16, keep going), 4 (−1) → return −1.</li>
        </ol>
      ),
      mistakes: [
        <>Stopping at empty-after-removal too (or <code>table[index] &lt; 0</code>): finds miss keys that sit past a removed slot.</>,
        <>
          Writing <code>=</code> instead of <code>==</code> in a condition assigns to the slot.
        </>,
        <>
          <code>h + i</code> without <code>% m</code> runs off the end of the array.
        </>,
      ],
      remember: <>Search stops at empty-since-start only. Insert can use either kind of empty.</>,
    },
  },
  q6: {
    n: '6',
    title: 'Linear probing insert (fill in the blanks)',
    prompt: <p>Complete the linear probing insertion function. Assume the key does not already exist in the hash table. Return true if inserted, or false if no slot is available.</p>,
    sol: {
      answer: `(1) key % m
(2) i < m
(3) (h + i) % m
(4) table[index] == EMPTY_SINCE_START ||
    table[index] == EMPTY_AFTER_REMOVAL
(5) table[index] = key`,
      why: (
        <>
          <p>
            Insert walks the same probe sequence as search and drops the key into the <b>first free slot</b>. Both kinds of empty are free: a removed slot holds no key, so
            it can be reused. That’s why empty-after-removal exists in the first place: it keeps searches going and still lets inserts reuse the space.
          </p>
          <p>
            (2) <code>i &lt; m</code>: there are m slots, so probes 0 … m − 1 visit each one once (linear probing visits every slot). If none is free the table is full and
            the function falls through to <code>return false</code>.
          </p>
          <p>
            The question says the key isn’t already in the table. Without that promise, insert would first have to search past removed slots to rule out a duplicate before
            reusing one.
          </p>
        </>
      ),
      steps: (
        <ol>
          <li>
            m = 7, table <code>[·, ·, ×, 16, ·, ·, ·]</code>, insert 23: h = 23 % 7 = 2.
          </li>
          <li>i = 0 → index 2 holds −2 → free → table[2] = 23, return true.</li>
          <li>Full table [7, 8, 9, 10, 11, 12, 13], insert 14: all 7 probes hit keys → loop ends → return false.</li>
        </ol>
      ),
      mistakes: [
        <>Checking only EMPTY_SINCE_START: removed slots are never reused and the table fills up with dead slots.</>,
        <>
          <code>&amp;&amp;</code> instead of <code>||</code>: a slot can’t hold −1 and −2 at once, so nothing is ever inserted.
        </>,
        <>
          <code>i &lt;= m</code> makes m + 1 probes (the last one revisits the home slot).
        </>,
        <>
          <code>table[index] == key</code> compares instead of storing. <code>table[h] = key</code> stores at the home slot, which may be taken.
        </>,
      ],
      remember: (
        <>
          <code>table[index] &lt; 0</code> works for (4) here, since both empties are negative and keys aren’t, but writing out both constants is what the grader expects.
        </>
      ),
    },
  },

  // ------------------------------------------------------------ beyond the sheet
  x1: {
    n: 'X1',
    title: 'Quadratic probing index',
    prompt: (
      <p>
        Given key, m and probe number i, calculate the current probe index using quadratic probing with <code>h(key) = key % m</code>.
      </p>
    ),
    sol: {
      answer: 'int index = (key % m + i * i) % m;',
      why: <p>Quadratic probing adds i² instead of i: offsets 0, 1, 4, 9, 16, … from the home slot, wrapped with % m. This breaks up primary clustering (the long runs linear probing builds), but keys with the same home slot still follow the same sequence (secondary clustering), and it isn’t guaranteed to visit every slot.</p>,
      steps: (
        <ol>
          <li>key = 23, m = 7 → h = 2.</li>
          <li>i = 0, 1, 2, 3 → (2 + 0) % 7 = 2, (2 + 1) % 7 = 3, (2 + 4) % 7 = 6, (2 + 9) % 7 = 4.</li>
        </ol>
      ),
      mistakes: [<>Using 2·i or i + i (that’s linear with step 2).</>, <>Squaring the whole sum: (h + i)² % m.</>],
    },
  },
  x2: {
    n: 'X2',
    title: 'Double hashing, the Exam 3 sample’s version',
    prompt: (
      <p>
        Calculate the probe index for double hashing with <code>h1(key) = key % m</code> and <code>h2(key) = R - key % R</code>, where R is a prime smaller than m (it is
        given to you as the variable <code>R</code>).
      </p>
    ),
    sol: {
      answer: 'int index = (key % m + i * (R - key % R)) % m;',
      why: <p>Same shape as question 4, (h1 + i · h2) % m, with a different h2. key % R is 0 … R − 1, so R − key % R is 1 … R: never 0.</p>,
      steps: (
        <ol>
          <li>key = 23, m = 11, R = 7 → h1 = 23 % 11 = 1; h2 = 7 − 23 % 7 = 7 − 2 = 5.</li>
          <li>i = 0, 1, 2 → 1, (1 + 5) % 11 = 6, (1 + 10) % 11 = 0.</li>
        </ol>
      ),
      mistakes: [<>R − key % m (h2 uses R both times).</>, <>Forgetting the parentheses around h2.</>],
    },
  },
  x3: {
    n: 'X3',
    title: 'Separate chaining: insert at the front',
    prompt: <p>Using the Node struct, insert key at the front of its bucket’s chain.</p>,
    sol: {
      answer: `void insertFront(Node* table[], int m, int key)
{
    int b = key % m;
    Node* n = new Node{key, table[b]};
    table[b] = n;
}`,
      why: <p>The new node’s next is the old head of the chain, then the bucket points at the new node. The order matters: if you set table[b] = n first, the old chain is lost. O(1), no walking needed.</p>,
      mistakes: [<>Setting table[b] = n before n-&gt;next = table[b] (the rest of the chain is lost, or n points at itself).</>, <>Inserting at table[key] instead of table[key % m].</>],
      remember: (
        <>
          Without brace-init: <code>Node* n = new Node; n-&gt;key = key; n-&gt;next = table[b]; table[b] = n;</code>
        </>
      ),
    },
  },
  x4: {
    n: 'X4',
    title: 'Separate chaining: contains',
    prompt: <p>Return true if key is in the hash table (separate chaining, same Node struct).</p>,
    sol: {
      answer: `bool contains(Node* table[], int m, int key)
{
    for (Node* p = table[key % m]; p != nullptr; p = p->next)
        if (p->key == key)
            return true;
    return false;
}`,
      why: <p>Only one chain can hold the key: the one at key % m. Walk it like question 1, comparing each node’s key. Returning false is only correct after the whole chain has been checked, so it goes after the loop.</p>,
      mistakes: [<>return false inside the loop (in an else) checks only the first node.</>, <>Walking every bucket: correct but O(n) instead of O(1 + load factor).</>],
    },
  },
  x5: {
    n: 'X5',
    title: 'Linear probing: remove',
    prompt: (
      <p>
        Write the whole function. Find key with linear probing. If it’s there, mark its slot as removed and return true; otherwise return false. Use{' '}
        <code>EMPTY_SINCE_START</code> (−1) and <code>EMPTY_AFTER_REMOVAL</code> (−2).
      </p>
    ),
    sol: {
      answer: `bool remove(int table[], int m, int key)
{
    int h = key % m;
    for (int i = 0; i < m; i++)
    {
        int index = (h + i) % m;
        if (table[index] == EMPTY_SINCE_START)
            return false;
        if (table[index] == key)
        {
            table[index] = EMPTY_AFTER_REMOVAL;
            return true;
        }
    }
    return false;
}`,
      why: <p>Remove is a search (question 5) plus one write. The slot gets EMPTY_AFTER_REMOVAL, not EMPTY_SINCE_START: other keys may have probed past this slot when they were inserted, and marking it never-used would make later searches stop here and miss them.</p>,
      mistakes: [<>Writing EMPTY_SINCE_START into the slot.</>, <>Stopping the search at a removed slot.</>],
    },
  },
  x6: {
    n: 'X6',
    title: 'Double hashing: search',
    prompt: (
      <p>
        Write the whole search function for double hashing with <code>h1(key) = key % m</code> and <code>h2(key) = 1 + key % (m - 1)</code>. Return the index, or −1 if the
        key isn’t there. Same two constants.
      </p>
    ),
    sol: {
      answer: `int searchDouble(int table[], int m, int key)
{
    int h1 = key % m;
    int h2 = 1 + key % (m - 1);
    for (int i = 0; i < m; i++)
    {
        int index = (h1 + i * h2) % m;
        if (table[index] == EMPTY_SINCE_START)
            return -1;
        if (table[index] == key)
            return index;
    }
    return -1;
}`,
      why: <p>Question 5 with question 4’s probe formula. Every open-addressing method has this same loop; only the index line changes. Compute h2 once, before the loop.</p>,
      mistakes: [<>Using (h1 + i) % m: that’s linear probing.</>, <>Adding h2 to the previous index instead of computing h1 + i·h2 is fine only if you also wrap each step with % m.</>],
    },
  },
  // ------------------------------------------------------------ Quiz B
  b1: {
    n: 'B1',
    title: 'Length of a key’s chain',
    prompt: (
      <p>
        <code>table</code> is a separate-chaining hash table of <code>m</code> buckets using the Node struct. Return the number of nodes in the bucket that{' '}
        <code>key</code> hashes to (<code>h(key) = key % m</code>).
      </p>
    ),
    sol: {
      answer: `int chainLength(Node* table[], int m, int key)
{
    int count = 0;
    Node* p = table[key % m];
    while (p != nullptr) {
        count++;
        p = p->next;
    }
    return count;
}`,
      why: <p>Practice-sheet Q2 (find the bucket with key % m) followed by Q1 (count a list). An empty bucket starts with p == nullptr and returns 0 without a special case.</p>,
      steps: (
        <ol>
          <li>m = 7, key = 9 → bucket 2 = 23 → 9 → 2 → nullptr → 3.</li>
          <li>key = 16 → bucket 2 as well → also 3. The count is for the bucket, whether or not 16 is in it.</li>
        </ol>
      ),
      mistakes: [<>Counting only nodes whose key equals the given key.</>, <>Indexing table[key] instead of table[key % m].</>],
    },
  },
  b2: {
    n: 'B2',
    title: 'Hash function for a string',
    prompt: (
      <p>
        Write a hash function for a string. Start with <code>h = 0</code>; for each character <code>c</code> from left to right, set{' '}
        <code>h = (h * 31 + c) % m</code>. Return h. (A <code>char</code> is used as its ASCII code, e.g. <code>'a'</code> is 97.)
      </p>
    ),
    sol: {
      answer: `int hashString(string s, int m)
{
    int h = 0;
    for (int i = 0; i < s.length(); i++)
        h = (h * 31 + s[i]) % m;
    return h;
}`,
      why: (
        <p>
          This is Horner’s rule: it treats the string as a number in base 31, so the order of the characters matters ("cat" and "act" hash differently, which a plain sum
          of the characters can’t do). Taking % m at <b>every</b> step keeps h below m, so <code>h * 31</code> never overflows an int, and the result is the same as taking %
          m once at the end of an exact computation.
        </p>
      ),
      steps: (
        <ol>
          <li>s = "hash", m = 7. Codes: h = 104, a = 97, s = 115, h = 104.</li>
          <li>h = (0·31 + 104) % 7 = 104 % 7 = 6</li>
          <li>h = (6·31 + 97) % 7 = 283 % 7 = 3</li>
          <li>h = (3·31 + 115) % 7 = 208 % 7 = 5</li>
          <li>h = (5·31 + 104) % 7 = 259 % 7 = 0 → return 0.</li>
        </ol>
      ),
      mistakes: [
        <>Taking % m only at the end: right on paper, but h · 31 overflows int after about 6 characters, so the C++ answer is wrong for long strings.</>,
        <>Adding the characters without multiplying by 31 (anagrams collide).</>,
        <>Starting h at 1, or going through the string right to left.</>,
      ],
      remember: (
        <>
          <code>for (char c : s) h = (h * 31 + c) % m;</code> is the same loop.
        </>
      ),
    },
  },
  b3: {
    n: 'B3',
    title: 'Quadratic probing with constants',
    prompt: (
      <p>
        Quadratic probing is sometimes written with two constants: probe i goes to <code>(h(key) + c1·i + c2·i²) mod m</code>, with h(key) = key % m. Given key, m, i, c1 and
        c2, compute the index.
      </p>
    ),
    sol: {
      answer: 'int index = (key % m + c1 * i + c2 * i * i) % m;',
      why: <p>Translate the formula directly. With c1 = 0, c2 = 1 it is the plain (h + i²) % m from X1; with c2 = 0 it is linear probing with a step of c1.</p>,
      steps: (
        <ol>
          <li>key = 23, m = 11, c1 = 1, c2 = 3 → h = 1.</li>
          <li>i = 0: 1. i = 1: (1 + 1 + 3) % 11 = 5. i = 2: (1 + 2 + 12) % 11 = 4. i = 3: (1 + 3 + 27) % 11 = 9.</li>
        </ol>
      ),
      mistakes: [<>c2 * i * 2 (that’s 2i, not i²).</>, <>(c1 + c2) * i * i.</>],
    },
  },
  b4: {
    n: 'B4',
    title: 'Next double-hashing probe from the previous one',
    prompt: (
      <p>
        Double hashing with <code>h2(key) = 1 + key % (m - 1)</code> (m prime). You know <code>prev</code>, the index of the probe you just tried. Compute the index of the
        next probe <b>without</b> using i.
      </p>
    ),
    sol: {
      answer: 'int next = (prev + 1 + key % (m - 1)) % m;',
      why: (
        <p>
          (h1 + (i+1)·h2) % m = ((h1 + i·h2) + h2) % m = (prev + h2) % m. Each probe is one more step of h2 past the last one, wrapped. Loops are often written this way:{' '}
          <code>index = (index + step) % m;</code>. Linear probing is the same with a step of 1: <code>(prev + 1) % m</code>.
        </p>
      ),
      steps: (
        <ol>
          <li>key = 17, m = 7 → h2 = 6. prev = 3 → (3 + 6) % 7 = 2 → next (2 + 6) % 7 = 1.</li>
        </ol>
      ),
      mistakes: [<>Restarting from key % m.</>, <>Forgetting % m, so the index grows past the table.</>],
    },
  },
  b5: {
    n: 'B5',
    title: 'Double hashing search (fill in the blanks)',
    prompt: <p>Complete the search function for double hashing. Return the index of key, or −1. EMPTY_SINCE_START = −1 and EMPTY_AFTER_REMOVAL = −2 as before.</p>,
    sol: {
      answer: `(1) key % m
(2) 1 + key % (m - 1)
(3) (h1 + i * h2) % m
(4) table[index] == EMPTY_SINCE_START
(5) table[index] == key`,
      why: <p>The practice sheet’s Q5 with a different index line. The stopping rule doesn’t depend on the probing method: only an empty-since-start slot proves the key was never pushed past this point.</p>,
      steps: (
        <ol>
          <li>m = 7, table [·, ·, 17, ×, ·, ·, ·], search 17: h1 = 3, h2 = 1 + 17 % 6 = 6.</li>
          <li>i = 0 → index 3 is × (removed) → keep going.</li>
          <li>i = 1 → (3 + 6) % 7 = 2 → holds 17 → return 2.</li>
        </ol>
      ),
      mistakes: [<>(h1 + i) * h2 or h1 + h2 (no i).</>, <>key % m - 1 without parentheses.</>, <>Stopping at removed slots.</>],
    },
  },
  b6: {
    n: 'B6',
    title: 'Insert without duplicates (the tricky one)',
    prompt: (
      <p>
        Unlike the practice sheet’s Q6, the key <b>might already be in the table</b>. Insert it only if it isn’t there; reuse the first removed slot seen if there is one.
        Return true if inserted, false if it was a duplicate or the table is full. Fill in the blanks.
      </p>
    ),
    sol: {
      answer: `(1) false
(2) firstFree == -1
(3) table[index] == EMPTY_AFTER_REMOVAL
(4) index
(5) firstFree == -1`,
      why: (
        <>
          <p>
            You can’t drop the key into the first removed slot right away: the same key might sit further along, past that slot, and you’d create a duplicate. So the loop
            keeps searching (like Q5) and only <b>remembers</b> the first removed slot in <code>firstFree</code>.
          </p>
          <ul>
            <li>Find the key → it’s a duplicate → return false.</li>
            <li>Reach empty-since-start → the key can’t be further along, so the search is over. Use this slot only if no removed slot was seen earlier.</li>
            <li>Pass a removed slot → remember it if it’s the first.</li>
          </ul>
          <p>After the loop, firstFree == −1 means no usable slot anywhere: the table is full.</p>
        </>
      ),
      steps: (
        <ol>
          <li>m = 7, table [·, ·, ×, 16, ·, ·, ·]. Insert 16: index 2 is × → firstFree = 2; index 3 is 16 → return false (no duplicate).</li>
          <li>Insert 23: index 2 × → firstFree = 2; index 3 is 16; index 4 is · → firstFree already set → break → table[2] = 23.</li>
        </ol>
      ),
      mistakes: [
        <>Inserting at the first removed slot immediately: inserts 16 a second time in the example above.</>,
        <>Using the empty-since-start slot even when a removed slot came earlier: works, but wastes the earlier slot and makes searches longer.</>,
        <>Testing firstFree != -1 at the end (the logic is flipped).</>,
      ],
    },
  },
  b7: {
    n: 'B7',
    title: 'Separate chaining: remove a key',
    prompt: <p>Remove the node holding key from its bucket’s chain and free it. Return true if it was removed, false if the key wasn’t there.</p>,
    sol: {
      answer: `bool removeKey(Node* table[], int m, int key)
{
    int b = key % m;
    Node* cur = table[b];
    Node* prev = nullptr;
    while (cur != nullptr && cur->key != key) {
        prev = cur;
        cur = cur->next;
    }
    if (cur == nullptr)
        return false;            // not found
    if (prev == nullptr)
        table[b] = cur->next;    // removing the head
    else
        prev->next = cur->next;  // unlink from the middle / end
    delete cur;
    return true;
}`,
      why: (
        <p>
          To unlink a node in a singly linked list you need the node <b>before</b> it, so walk with two pointers. Removing the head is the special case: there is no previous
          node, so the bucket pointer itself changes. The two-pointer loop handles the empty bucket, the only node, the middle and the last node with one check each.
        </p>
      ),
      steps: (
        <ol>
          <li>Bucket 2 = 23 → 9 → 2. Remove 9: cur = 23 (prev nullptr) → cur = 9 (prev = 23) → found.</li>
          <li>prev ≠ nullptr → 23-&gt;next = 2 → bucket 2 = 23 → 2.</li>
          <li>Remove 23 instead: found at once with prev == nullptr → table[2] = 9.</li>
        </ol>
      ),
      mistakes: [
        <>Forgetting the head case: the bucket still points at the deleted node.</>,
        <>
          <code>while (cur-&gt;next != nullptr)</code> crashes on an empty bucket and never checks the head.
        </>,
        <>Calling delete before relinking, then reading cur-&gt;next from freed memory.</>,
      ],
    },
  },
  b8: {
    n: 'B8',
    title: 'Rehash into a bigger table',
    prompt: (
      <p>
        Move every key from <code>oldT</code> (size oldM) into <code>newT</code> (size newM, already filled with EMPTY_SINCE_START) using linear probing with{' '}
        <code>h(key) = key % newM</code>. Go through oldT from slot 0 to oldM − 1. Removed and empty slots are not copied.
      </p>
    ),
    sol: {
      answer: `void rehash(int oldT[], int oldM, int newT[], int newM)
{
    for (int j = 0; j < oldM; j++)
    {
        int k = oldT[j];
        if (k == EMPTY_SINCE_START || k == EMPTY_AFTER_REMOVAL)
            continue;
        int h = k % newM;
        for (int i = 0; i < newM; i++)
        {
            int index = (h + i) % newM;
            if (newT[index] == EMPTY_SINCE_START)
            {
                newT[index] = k;
                break;
            }
        }
    }
}`,
      why: (
        <p>
          A key’s home slot depends on m, so after resizing every key must be hashed again with the <b>new</b> size; you can’t copy slot j to slot j. Removed markers are
          dropped, which is the other benefit of rehashing: the new table has no empty-after-removal slots, so searches get shorter. The inner loop is Q6’s insert on the new
          table.
        </p>
      ),
      steps: (
        <ol>
          <li>old (m = 7) [14, ×, 23, 3, ·, 12, 6] → new m = 11.</li>
          <li>14 % 11 = 3 → slot 3. × skipped. 23 % 11 = 1 → slot 1. 3 % 11 = 3 → taken by 14 → slot 4.</li>
          <li>12 % 11 = 1 → taken → slot 2. 6 → slot 6.</li>
        </ol>
      ),
      mistakes: [<>Using % oldM in the new table.</>, <>Copying newT[j] = oldT[j].</>, <>Copying the −2 markers across.</>, <>Writing newT[k % newM] = k without probing (collisions overwrite keys).</>],
    },
  },
};

const SHEET = ['q1', 'q2', 'q3', 'q4', 'q5', 'q6'];
const EXTRA = ['x1', 'x2', 'x3', 'x4', 'x5', 'x6'];
const QUIZ_B = ['b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7', 'b8'];
const ALL = [...SHEET, ...EXTRA, ...QUIZ_B];

// ---------------------------------------------------------------- state

type Status = 'open' | 'passed';
type QS = { text: string; blanks: string[]; status: Status; peeked: boolean; tries: number };
type Saved = Record<string, QS>;
const KEY = 'cs310-quiz3-written';

const fresh = (id: string): QS => {
  const q = QUESTIONS[id];
  return { text: '', blanks: q.kind === 'blanks' ? q.blanks.map(() => '') : [], status: 'open', peeked: false, tries: 0 };
};
const load = (): Saved => {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Saved;
    return Object.fromEntries(ALL.map((id) => [id, { ...fresh(id), ...s[id] }]));
  } catch {
    return Object.fromEntries(ALL.map((id) => [id, fresh(id)]));
  }
};

type Result = { run?: RunOutcome; blanks?: BlankVerdict[]; ok: boolean };

function grade(q: WrittenQ, s: QS): Result {
  if (q.kind === 'code') {
    const run = runQuestion(q, s.text);
    return { run, ok: !run.error && run.tests.length > 0 && run.tests.every((t) => t.ok) };
  }
  const blanks = q.blanks.map((_, k) => gradeBlank(q, k, s.blanks[k] ?? ''));
  const allFilled = blanks.every((b) => !b.empty);
  const run = allFilled && q.check ? runQuestion(q, s.blanks) : undefined;
  const ok = blanks.every((b) => b.ok) && (!run || (!run.error && run.tests.every((t) => t.ok)));
  return { blanks, run, ok };
}

// ---------------------------------------------------------------- UI pieces

/** Tab inserts four spaces instead of leaving the box. */
function tabKey(e: KeyboardEvent<HTMLTextAreaElement>, set: (v: string) => void) {
  if (e.key !== 'Tab') return;
  e.preventDefault();
  const el = e.currentTarget;
  const { selectionStart: a, selectionEnd: b, value } = el;
  set(value.slice(0, a) + '    ' + value.slice(b));
  requestAnimationFrame(() => el.setSelectionRange(a + 4, a + 4));
}

function BlankCode({ q, values, verdicts, onChange, locked }: { q: BlankQ; values: string[]; verdicts?: BlankVerdict[]; onChange: (k: number, v: string) => void; locked: boolean }) {
  const parts = q.template.split(/(\{\d+\})/);
  return (
    <pre className="code blanks">
      {parts.map((p, i) => {
        const m = /^\{(\d+)\}$/.exec(p);
        if (!m) return <span key={i}>{p}</span>;
        const k = +m[1];
        const v = verdicts?.[k];
        const cls = v && !v.unchecked ? (v.ok ? ' ok' : ' bad') : '';
        return (
          <span key={i} className="blank-wrap">
            {q.blanks.length > 1 && <sup className="blank-num">({k + 1})</sup>}
            <input
              className={`blank${cls}`}
              value={values[k] ?? ''}
              size={Math.max(14, (values[k] ?? '').length + 2)}
              spellCheck={false}
              autoCapitalize="off"
              autoComplete="off"
              disabled={locked}
              placeholder={`blank ${k + 1}`}
              onChange={(e) => onChange(k, e.target.value)}
            />
          </span>
        );
      })}
    </pre>
  );
}

function Tests({ run }: { run: RunOutcome }) {
  const [all, setAll] = useState(false);
  if (run.error) return <p className="nudge">✗ {run.error}</p>;
  const failed = run.tests.filter((t) => !t.ok);
  const shown = all ? run.tests : failed.length ? failed.slice(0, 3) : [];
  return (
    <div className="wtests">
      <p className={failed.length ? 'bad-text' : 'good'}>
        {failed.length ? `✗ ${failed.length} of ${run.tests.length} test cases failed` : `✓ All ${run.tests.length} test cases pass`}
        <button className="linkish" onClick={() => setAll(!all)}>
          {all ? 'hide cases' : 'show every case'}
        </button>
      </p>
      {shown.length > 0 && (
        <ul>
          {shown.map((t, i) => (
            <li key={i} className={t.ok ? 'ok' : 'bad'}>
              <div>
                {t.ok ? '✓' : '✗'} {t.label}
              </div>
              <div className="mono small">expected: {t.expected}</div>
              <div className="mono small">yours:&nbsp;&nbsp;&nbsp; {t.got}</div>
              {t.note && <div className="small wnote">{t.note}</div>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Solution({ s }: { s: Sol }) {
  return (
    <div className="worked">
      <h4>Answer</h4>
      <pre className="code">{s.answer}</pre>
      <h4>Why this works</h4>
      {s.why}
      {s.steps && (
        <>
          <h4>Trace it</h4>
          {s.steps}
        </>
      )}
      <h4>Common mistakes</h4>
      <ul>
        {s.mistakes.map((m, i) => (
          <li key={i}>{m}</li>
        ))}
      </ul>
      {s.remember && (
        <>
          <h4>Remember</h4>
          <p>{s.remember}</p>
        </>
      )}
    </div>
  );
}

function Card({ id, s, set, mode, submitted }: { id: string; s: QS; set: (s: QS) => void; mode: 'practice' | 'quiz'; submitted: boolean }) {
  const q = QUESTIONS[id];
  const info = INFO[id];
  const [res, setRes] = useState<Result | null>(null);
  const [solOpen, setSolOpen] = useState(false);
  useEffect(() => {
    if (submitted) setRes(grade(q, s));
    else if (mode === 'quiz') setRes(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [submitted, mode]);
  const locked = mode === 'quiz' && submitted;
  const check = () => {
    const r = grade(q, s);
    setRes(r);
    set({ ...s, tries: s.tries + 1, status: r.ok ? 'passed' : s.status });
  };
  const edit = (patch: Partial<QS>) => {
    // a stale result would keep showing green/red for an answer that has changed
    if ('text' in patch || 'blanks' in patch) setRes(null);
    set({ ...s, ...patch });
  };
  const showSol = mode === 'practice' ? solOpen : submitted;
  const cls = res ? (res.ok ? 'ok' : 'bad') : s.status === 'passed' && mode === 'practice' ? 'ok' : '';
  return (
    <section className={`qcard ${cls}`} id={id}>
      <div className="qhead">
        <span className="qnum">{info.n}.</span>
        <span>{info.title}</span>
        {mode === 'practice' && s.status === 'passed' && <span className="qscore good">{s.peeked ? '✓ solved (after peeking)' : '✓ mastered'}</span>}
        {mode === 'quiz' && submitted && res && <span className={`qscore ${res.ok ? 'good' : 'bad-text'}`}>{res.ok ? '1 / 1' : '0 / 1'}</span>}
      </div>
      <div className="prompt">{info.prompt}</div>
      {q.kind === 'code' ? (
        <>
          <pre className="code whead">{q.header}</pre>
          <textarea
            className="wcode"
            value={s.text}
            rows={Math.max(7, s.text.split('\n').length + 1)}
            spellCheck={false}
            disabled={locked}
            placeholder={'{\n    // Write your code here\n}'}
            onChange={(e) => edit({ text: e.target.value })}
            onKeyDown={(e) => tabKey(e, (v) => edit({ text: v }))}
          />
        </>
      ) : (
        <BlankCode q={q} values={s.blanks} verdicts={res?.blanks} locked={locked} onChange={(k, v) => edit({ blanks: s.blanks.map((x, i) => (i === k ? v : x)) })} />
      )}
      {mode === 'practice' && (
        <div className="qactions">
          <button className="primary" onClick={check}>
            Check
          </button>
          {!showSol && (
            <button
              onClick={() => {
                setSolOpen(true);
                if (s.status !== 'passed') edit({ peeked: true });
              }}
            >
              Show solution
            </button>
          )}
          {showSol && <button onClick={() => setSolOpen(false)}>Hide solution</button>}
          {(s.text || s.blanks.some(Boolean)) && (
            <button className="linkish" onClick={() => { setRes(null); set({ ...fresh(id), peeked: s.peeked }); }}>
              clear my answer
            </button>
          )}
        </div>
      )}
      {res?.blanks && res.blanks.some((b) => !b.ok) && (
        <ul className="wblanks">
          {res.blanks.map((b, k) =>
            b.ok ? null : (
              <li key={k}>
                <b>{q.kind === 'blanks' && q.blanks.length > 1 ? `(${k + 1}) ` : ''}</b>
                {b.empty ? 'Empty.' : b.msg}
              </li>
            ),
          )}
        </ul>
      )}
      {res?.blanks && res.blanks.every((b) => b.ok) && !res.run && <p className="good">✓ Matches the correct answer on every input tried.</p>}
      {res?.run && <Tests run={res.run} />}
      {showSol && <Solution s={info.sol} />}
    </section>
  );
}

// ---------------------------------------------------------------- probe drill

const METHOD_NAMES: Record<ProbeMethod, string> = {
  linear: 'linear: (h1 + i) % m',
  quadratic: 'quadratic: (h1 + i²) % m',
  double: 'double: h2 = 1 + key % (m − 1)',
  doubleR: 'double: h2 = R − key % R',
};

function ProbeDrill() {
  const [only, setOnly] = useState<ProbeMethod | 'any'>('any');
  const [t, setT] = useState<ProbeTask>(() => newProbeTask());
  const [vals, setVals] = useState(['', '', '', '']);
  const [checked, setChecked] = useState(false);
  const [shown, setShown] = useState(false);
  const [streak, setStreak] = useState(0);
  const next = (m: ProbeMethod | 'any' = only) => {
    setT(newProbeTask(m === 'any' ? undefined : m));
    setVals(['', '', '', '']);
    setChecked(false);
    setShown(false);
  };
  const ok = vals.map((v, i) => v.trim() !== '' && +v === probeAt(t, i));
  const allOk = ok.every(Boolean);
  const check = () => {
    setChecked(true);
    setStreak(allOk && !shown ? streak + 1 : 0);
  };
  return (
    <section className="qcard">
      <div className="qhead">
        <span className="qnum">P.</span>
        <span>Probe calculator drill</span>
        <span className="qscore muted">streak {streak}</span>
      </div>
      <div className="row">
        {(['any', 'linear', 'quadratic', 'double', 'doubleR'] as const).map((m) => (
          <button
            key={m}
            className={`chip${only === m ? ' on' : ''}`}
            onClick={() => {
              setOnly(m);
              next(m);
            }}
          >
            {m === 'any' ? 'mixed' : m === 'doubleR' ? 'double (R)' : m}
          </button>
        ))}
      </div>
      <p className="prompt">
        <b>{METHOD_NAMES[t.method]}</b>. key = <b>{t.key}</b>, m = <b>{t.m}</b>
        {t.method === 'doubleR' && (
          <>
            , R = <b>{t.R}</b>
          </>
        )}
        . What are the indices for probes i = 0, 1, 2, 3?
      </p>
      <div className="row">
        {vals.map((v, i) => (
          <label key={i} className="probe-in">
            i = {i}
            <input
              className={`keybox${checked ? (ok[i] ? ' ok' : ' bad') : ''}`}
              value={v}
              inputMode="numeric"
              onChange={(e) => {
                setVals(vals.map((x, j) => (j === i ? e.target.value : x)));
                setChecked(false);
              }}
              onKeyDown={(e) => e.key === 'Enter' && check()}
            />
          </label>
        ))}
      </div>
      <div className="qactions">
        <button className="primary" onClick={check}>
          Check
        </button>
        <button onClick={() => setShown(true)}>Show work</button>
        <button onClick={() => next()}>Next ↻</button>
        {checked && (allOk ? <span className="good">✓ All four right</span> : <span className="bad-text">✗ {ok.filter((x) => !x).length} wrong</span>)}
      </div>
      {shown && (
        <div className="worked">
          <h4>Work</h4>
          <pre className="code">{probeSteps(t).join('\n')}</pre>
        </div>
      )}
      {checked && !allOk && !shown && <p className="nudge">Compute h1 = key % m first{t.method.startsWith('double') ? ', then h2' : ''}, then plug in each i and take % m at the end.</p>}
    </section>
  );
}

// ---------------------------------------------------------------- page

type Section = { title: string; ids: string[]; optional?: boolean };
type QuizDef = { title: string; intro: ReactNode; sections: Section[]; drill: boolean };

const QUIZZES: Record<'a' | 'b', QuizDef> = {
  a: {
    title: 'Quiz 3 Practice (written)',
    intro: (
      <>
        The six questions from <i>CS310-Fall2026-Quiz-3-Practice Questions.pdf</i>, plus six more on the other collision-resolution methods.
      </>
    ),
    sections: [
      { title: 'From the practice sheet', ids: SHEET },
      { title: 'Beyond the sheet: the other collision methods', ids: EXTRA, optional: true },
    ],
    drill: true,
  },
  b: {
    title: 'Quiz 3 Practice B',
    intro: (
      <>
        A second quiz in the same format with new questions: a string hash function, a chain length, quadratic probing with constants, the next probe from the previous
        one, double-hashing search, insert that has to check for duplicates past removed slots, removing a node from a chain, and rehashing. Use it after Practice A, or as a
        cold mock quiz.
      </>
    ),
    sections: [{ title: 'Quiz B', ids: QUIZ_B }],
    drill: true,
  },
};

export function Quiz3Page({ which = 'a' }: { which?: 'a' | 'b' }) {
  const def = QUIZZES[which];
  const [saved, setSaved] = useState<Saved>(load);
  const [mode, setMode] = useState<'practice' | 'quiz'>('practice');
  const [submitted, setSubmitted] = useState(false);
  const [quizScore, setQuizScore] = useState<number | null>(null);
  const [withOptional, setWithOptional] = useState(false);
  // bumped on reset/retake so every card remounts and forgets its last Check result and open solution
  const [epoch, setEpoch] = useState(0);
  useEffect(() => localStorage.setItem(KEY, JSON.stringify(saved)), [saved]);
  const sections = def.sections.filter((sec) => !sec.optional || withOptional);
  const ids = sections.flatMap((sec) => sec.ids);
  const pageIds = def.sections.flatMap((sec) => sec.ids);
  const hasOptional = def.sections.some((sec) => sec.optional);
  const update = (id: string) => (s: QS) => setSaved((x) => ({ ...x, [id]: s }));
  const isMastered = (id: string) => saved[id].status === 'passed' && !saved[id].peeked;
  const core = def.sections.filter((sec) => !sec.optional).flatMap((sec) => sec.ids);

  const startQuiz = () => {
    setMode('quiz');
    setSubmitted(false);
    setQuizScore(null);
    setEpoch((e) => e + 1);
    setSaved((x) => ({ ...x, ...Object.fromEntries(ids.map((id) => [id, { ...fresh(id), status: x[id].status, peeked: x[id].peeked }])) }));
  };
  const submit = () => {
    const score = ids.filter((id) => grade(QUESTIONS[id], saved[id]).ok).length;
    setQuizScore(score);
    setSubmitted(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const resetAll = () => {
    if (!confirm('Clear every answer and your progress on this page?')) return;
    setSaved((x) => ({ ...x, ...Object.fromEntries(pageIds.map((id) => [id, fresh(id)])) }));
    setEpoch((e) => e + 1);
  };

  return (
    <div className="page">
      <header className="page-head">
        <h1>{def.title}</h1>
        <p className="muted">
          {def.intro} Write your answers in C++ as you would on paper. <b>Check</b> runs your code on test cases (including tables with removed slots, wrap-around and full
          tables) and shows a counterexample when something is off. Any correct form is accepted, not only the key’s exact wording.
        </p>
        <p className="convbox small">
          From the sheet: <i>“You should be able to write C++ code to implement hash functions and calculate probe indices for all collision resolution methods discussed in class.”</i>
        </p>
        <div className="tabs">
          <button
            className={`tab${mode === 'practice' ? ' on' : ''}`}
            onClick={() => {
              setMode('practice');
              setSubmitted(false);
            }}
          >
            Practice (check as you go)
          </button>
          <button className={`tab${mode === 'quiz' ? ' on' : ''}`} onClick={startQuiz}>
            Take it as a quiz (blank sheet, grade at the end)
          </button>
          {hasOptional && (
            <>
              <span className="muted small" style={{ marginLeft: 8 }}>
                Questions:
              </span>
              <button className={`chip${!withOptional ? ' on' : ''}`} onClick={() => setWithOptional(false)} disabled={mode === 'quiz' && !submitted}>
                the sheet ({core.length})
              </button>
              <button className={`chip${withOptional ? ' on' : ''}`} onClick={() => setWithOptional(true)} disabled={mode === 'quiz' && !submitted}>
                sheet + beyond ({pageIds.length})
              </button>
            </>
          )}
        </div>
      </header>

      <div className="scorebar">
        {mode === 'practice' ? (
          <>
            <span>
              <b>
                {core.filter(isMastered).length} / {core.length}
              </b>{' '}
              {hasOptional ? 'sheet questions' : 'questions'} mastered
            </span>
            <span className="muted">
              {hasOptional && `${pageIds.filter(isMastered).length} / ${pageIds.length} overall · `}“mastered” = passed without opening the solution first
            </span>
            <button className="linkish" style={{ marginLeft: 'auto' }} onClick={resetAll}>
              reset all
            </button>
          </>
        ) : submitted ? (
          <>
            <span>
              <b>
                Score: {quizScore} / {ids.length}
              </b>
            </span>
            <span className="muted">Every solution is open below. Red cards show what to fix.</span>
            <button style={{ marginLeft: 'auto' }} onClick={startQuiz}>
              Retake (clear answers)
            </button>
          </>
        ) : (
          <span>
            <b>Quiz mode</b>: no checks, no hints. Answer all {ids.length}, then submit.
          </span>
        )}
      </div>

      {sections.map((sec) => (
        <div key={sec.title}>
          <h2 className="wsection">{sec.title}</h2>
          {sec.ids.map((id) => (
            <Card key={`${id}-${mode}-${epoch}`} id={id} s={saved[id]} set={update(id)} mode={mode} submitted={submitted} />
          ))}
        </div>
      ))}

      {mode === 'quiz' && !submitted && (
        <div className="submitbar">
          <span className="muted">
            {ids.filter((id) => saved[id].text.trim() || saved[id].blanks.some((b) => b.trim())).length} / {ids.length} answered
          </span>
          <button className="primary" onClick={submit}>
            Submit quiz
          </button>
        </div>
      )}

      {mode === 'practice' && def.drill && (
        <>
          <h2 className="wsection">Probe index drill (numbers, not code)</h2>
          <ProbeDrill />
        </>
      )}
    </div>
  );
}
