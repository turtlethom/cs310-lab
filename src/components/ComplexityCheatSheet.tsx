import { FACTS } from '../lib/complexity';
import { T } from './graph/GraphKit';

const AREAS = [...new Set(FACTS.map((f) => f.area))];

const RULES: [string, string, string][] = [
  ['i++ / i += c (up to N)', 'N iterations (N/c)', 'O(N)'],
  ['i *= 2, or n /= 2 each pass', 'log N iterations (any base)', 'O(log N)'],
  ['loop with a constant bound (i < 237)', 'a constant factor', 'O(1) × body'],
  ['nested: inner bound doesn’t depend on i', 'multiply the counts', 'e.g. N · log N'],
  ['nested: inner j < i (or j from i to N)', '1 + 2 + … + N = N(N + 1)/2', 'O(N²)'],
  ['outer i *= 2, inner j <= i', '1 + 2 + 4 + … + N < 2N', 'O(N) (Exam 4 Q15)'],
  ['blocks one after another', 'add, then keep the biggest', 'N + N² → O(N²)'],
  ['if (i == j) { loop of N } inside N² loops', 'true N times: N · N, plus the N² checks', 'O(N²) (Exam 4 Q17)'],
  ['a function call inside a loop', 'multiply by the call’s own O()', 'N × binary search = N log N'],
  ['recursion: one call on n − 1', 'like a loop of N', 'O(N)'],
  ['recursion: one call on n/2', 'like a halving loop', 'O(log N)'],
  ['recursion: two calls on n/2 + O(n) work', 'merge-sort pattern', 'O(N log N)'],
  ['recursion: two calls on n − 1', 'call tree doubles per level', 'O(2ᴺ)'],
];

export function ComplexityCheatSheet() {
  return (
    <div className="page wide">
      <header className="page-head">
        <h1>Time Complexity Cheat Sheet</h1>
        <p className="muted">
          Everything the <a href="#bigoquiz">Time Complexity Quiz</a> asks, on one page: the definition, how to read code, and the O() of every operation from the course. The tables are the same data the quiz questions are generated from. For best / average / worst time and space side by side, see <a href="#bigotable">Every O(): Time &amp; Space</a>.
        </p>
      </header>

      <div className="card explain lg-big">
        <h3>The definition (Exam 4 Q16, Q18; Fall Exam 2 Q1–3, Q7)</h3>
        <ul>
          <li>
            <T s="f(N) = O(g(N)) ⇔ there are constants c > 0 and n₀ with f(N) ≤ c·g(N) for *every* N ≥ n₀. It is an *upper bound*, so it can be loose: 3N + 5 is O(N), and also O(N²), O(N⁵)…" />
          </li>
          <li>
            <T s="*Tight* upper bound (Θ) = the smallest such class: the dominant term, with constants and smaller terms dropped. 3N³ + 4N² log N + 3N → tight O(N³)." />
          </li>
          <li>
            <T s="O() hides c and n₀, so it promises *nothing* about a specific N. “O(N²) ⇒ fewer than 500² operations at N = 500” is false: c may be > 1, and n₀ may be > 500." />
          </li>
          <li>
            <T s="*Best / average / worst case* are three different functions of N for the *same* algorithm, with best ≤ average ≤ worst. Best case = the luckiest input of size N (key at the head, at the root…), *not* a small N." />
          </li>
          <li>
            <T s="A bound that is “not necessarily tight” leaves room below it: the algorithm *might* be smaller. Bigger bounds are *always* also true. Watch *always / sometimes / never*." />
          </li>
          <li>
            <T s="Constants never change the class: O(5N) = O(N) = O(N/2), O(1000) = O(1), all log bases are equal (log₁₀N = log₂N / log₂10), log N² = 2 log N, 2ᴺ⁺¹ = 2·2ᴺ." />
          </li>
          <li>
            <T s="Growth ladder: 1 < log N < N < N log N < N² < N² log N < N³ < 2ᴺ < N!" />
          </li>
          <li>
            <T s="*Amortized* = total cost of a sequence ÷ the number of operations. Dynamic-array push_back and the two-stack queue’s dequeue are O(N) once in a while, but O(1) amortized." />
          </li>
        </ul>
      </div>

      <div className="card">
        <h3>Reading code</h3>
        <table className="ftable">
          <thead>
            <tr>
              <th>pattern</th>
              <th>count</th>
              <th>O()</th>
            </tr>
          </thead>
          <tbody>
            {RULES.map((r) => (
              <tr key={r[0]}>
                <td className="mono">{r[0]}</td>
                <td>{r[1]}</td>
                <td>{r[2]}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="muted small">Method: for each loop, ask what its count depends on (N, another loop variable, or nothing) and whether the variable grows by adding (linear) or by multiplying (log). Then multiply nested counts and add sequential ones.</p>
      </div>

      {AREAS.map((area) => (
        <div className="card" key={area}>
          <h3>{area}</h3>
          <table className="ftable">
            <thead>
              <tr>
                <th>operation</th>
                <th>tight O()</th>
                <th>why</th>
              </tr>
            </thead>
            <tbody>
              {FACTS.filter((f) => f.area === area).map((f) => (
                <tr key={f.q}>
                  <td>{f.q}</td>
                  <td className="mono" style={{ whiteSpace: 'nowrap' }}>
                    <b>{f.a}</b>
                  </td>
                  <td className="small">
                    <T s={f.why} />
                    {f.trap && <span className="bad-text"> Trap: {f.trap}.</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  );
}
