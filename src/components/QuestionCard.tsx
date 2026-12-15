import { Fragment, type ReactNode } from 'react';
import type { Question, Solution } from '../lib/types';
import { LETTERS } from '../lib/util';
import { FigureView } from './Figures';

/** `code` and *emphasis* inside question text */
export function Rich({ text }: { text: string }) {
  const parts = text.split(/(`[^`]+`|\*[^*\s][^*]*\*|_\{[^}]+\})/g);
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith('`') && p.endsWith('`') && p.length > 1 ? (
          <code key={i}>{p.slice(1, -1)}</code>
        ) : p.startsWith('*') && p.endsWith('*') && p.length > 2 ? (
          <em key={i}>{p.slice(1, -1)}</em>
        ) : p.startsWith('_{') && p.endsWith('}') ? (
          <sub key={i}>{p.slice(2, -1)}</sub>
        ) : (
          <Fragment key={i}>{p}</Fragment>
        ),
      )}
    </>
  );
}

export function Worked({ s }: { s: Solution }) {
  return (
    <div className="worked">
      <h4>Why this works</h4>
      <p>
        <Rich text={s.why} />
      </p>
      {s.figures?.map((f, i) => <FigureView key={i} f={f} />)}
      <h4>Steps</h4>
      <ol>
        {s.steps.map((x, i) => (
          <li key={i}>
            {/^\s|[{};]\s*$/.test(x) ? <code className="step-code">{x}</code> : <Rich text={x} />}
          </li>
        ))}
      </ol>
      <h4>Answer</h4>
      <p className="worked-answer">{s.answer}</p>
      <h4>Next time</h4>
      <p>
        <Rich text={s.next} />
      </p>
    </div>
  );
}

export type QStatus = 'open' | 'wrong' | 'right' | 'shown';
export type QState = { picked: number[]; status: QStatus; tries: number };
export const freshState = (): QState => ({ picked: [], status: 'open', tries: 0 });

export const isRight = (q: Question, picked: number[]) =>
  q.anyOf ? picked.length === 1 && q.answer.includes(picked[0]) : picked.length === q.answer.length && q.answer.every((a) => picked.includes(a));

/** Mock-exam credit 0…1: single = all or nothing; multi = (right picks − wrong picks) / #right, floored at 0. */
export function credit(q: Question, picked: number[]): number {
  if (!q.multi) return isRight(q, picked) ? 1 : 0;
  const hits = picked.filter((p) => q.answer.includes(p)).length;
  const misses = picked.length - hits;
  return Math.max(0, (hits - misses) / q.answer.length);
}

type Props = {
  q: Question;
  n: number;
  state: QState;
  onChange: (s: QState) => void;
  /** practice: Check + Show answer. mock: just picking. graded: read-only with the solution. */
  mode: 'practice' | 'mock' | 'graded';
  footer?: ReactNode;
};

export function QuestionCard({ q, n, state, onChange, mode, footer }: Props) {
  const locked = mode === 'graded' || state.status === 'right' || state.status === 'shown';
  const toggle = (i: number) => {
    if (locked) return;
    const picked = q.multi ? (state.picked.includes(i) ? state.picked.filter((x) => x !== i) : [...state.picked, i].sort()) : [i];
    onChange({ ...state, picked, status: state.status === 'wrong' ? 'open' : state.status });
  };
  const check = () => {
    if (!state.picked.length) return;
    const ok = isRight(q, state.picked);
    onChange({ ...state, status: ok ? 'right' : 'wrong', tries: state.tries + 1 });
  };
  const reveal = () => onChange({ ...state, status: 'shown' });
  const showSolution = mode === 'graded' || state.status === 'right' || state.status === 'shown';
  const showKey = mode === 'graded' || state.status === 'shown' || state.status === 'right';
  const graded = mode === 'graded' ? credit(q, state.picked) : null;
  return (
    <section className={`qcard ${mode === 'graded' ? (graded === 1 ? 'ok' : graded! > 0 ? 'part' : 'bad') : state.status}`} id={`q${n}`}>
      {q.lead && (
        <div className="lead">
          <Rich text={q.lead} />
          {q.leadCode && <pre className="code">{q.leadCode}</pre>}
        </div>
      )}
      <div className="qhead">
        <span className="qnum">{n}.</span>
        <span className="qpts">[{q.points} pts]</span>
        {q.multi && <span className="tag">select all that apply</span>}
        {mode === 'graded' && <span className="qscore">{fmtPts(graded! * q.points)} / {q.points}</span>}
      </div>
      <p className="prompt">
        <Rich text={q.prompt} />
      </p>
      {q.code && <pre className="code">{q.code}</pre>}
      {q.figure && <FigureView f={q.figure} />}
      {q.figures?.map((f, i) => <FigureView key={i} f={f} />)}
      {q.after && (
        <p className="prompt">
          <Rich text={q.after} />
        </p>
      )}
      <ul className="opts">
        {q.options.map((o, i) => {
          const picked = state.picked.includes(i);
          const key = showKey && q.answer.includes(i);
          const wrongPick = showKey && picked && !q.answer.includes(i);
          return (
            <li key={i}>
              <label className={`opt${picked ? ' picked' : ''}${key ? ' key' : ''}${wrongPick ? ' wrongpick' : ''}${locked ? ' locked' : ''}`}>
                <input type={q.multi ? 'checkbox' : 'radio'} name={`${q.id}`} checked={picked} onChange={() => toggle(i)} disabled={locked} />
                <span className="letter">{LETTERS[i]}.</span>
                {o.includes('\n') ? <pre className="code opt-code">{o}</pre> : <span><Rich text={o} /></span>}
              </label>
            </li>
          );
        })}
      </ul>
      {mode === 'practice' && (
        <div className="qactions">
          {state.status !== 'right' && state.status !== 'shown' && (
            <>
              <button className="primary" onClick={check} disabled={!state.picked.length}>
                Check
              </button>
              <button onClick={reveal}>Show answer</button>
            </>
          )}
          {state.status === 'right' && <span className="good">✓ Correct{state.tries > 1 ? ' (after a nudge)' : ''}</span>}
          {state.status === 'shown' && <span className="muted">Answer shown</span>}
        </div>
      )}
      {mode === 'practice' && state.status === 'wrong' && (
        <p className="nudge">
          ✗ Not quite. <Rich text={q.hint} />
        </p>
      )}
      {showSolution && <Worked s={q.solution} />}
      {footer}
    </section>
  );
}

export const fmtPts = (x: number) => (Math.round(x * 2) / 2).toString();
