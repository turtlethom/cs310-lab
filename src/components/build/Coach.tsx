import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Mcq } from '../../lib/build/quiz';

/** Score + nudge bookkeeping shared by the build-it pages. */
export function useCoach() {
  const [right, setRight] = useState(0);
  const [misses, setMisses] = useState(0);
  const [hints, setHints] = useState(0);
  const [nudge, setNudge] = useState<string | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  return {
    right,
    misses,
    hints,
    nudge,
    hint,
    good() {
      setRight((x) => x + 1);
      setNudge(null);
      setHint(null);
    },
    miss(msg: string) {
      setMisses((x) => x + 1);
      setNudge(msg);
      setHint(null);
    },
    showHint(msg: string) {
      setHints((x) => x + 1);
      setHint(msg);
      setNudge(null);
    },
    clear() {
      setNudge(null);
      setHint(null);
    },
    reset() {
      setRight(0);
      setMisses(0);
      setHints(0);
      setNudge(null);
      setHint(null);
    },
  };
}
export type Coach = ReturnType<typeof useCoach>;

export function ScoreLine({ c }: { c: Coach }) {
  return (
    <p className="build-score">
      <span className="good">✓ {c.right} right</span>
      <span className="bad-text">✗ {c.misses} nudge{c.misses === 1 ? '' : 's'}</span>
      <span className="muted">💡 {c.hints} hint{c.hints === 1 ? '' : 's'}</span>
    </p>
  );
}

/** "What to do now" box, nudges and hint text, and the hint / show-me buttons. */
export function Instruction({ c, children, onHint, onShow, actions }: { c: Coach; children: ReactNode; onHint?: () => void; onShow?: () => void; actions?: ReactNode }) {
  return (
    <div className="build-instr">
      <div className="msg">{children}</div>
      {actions && <div className="row build-actions">{actions}</div>}
      {c.nudge && <p className="nudge">✗ {c.nudge}</p>}
      {c.hint && <p className="build-hint">💡 {c.hint}</p>}
      {(onHint || onShow) && (
        <div className="row">
          {onHint && <button onClick={onHint}>💡 Hint</button>}
          {onShow && <button onClick={onShow}>Show me this step</button>}
          <ScoreLine c={c} />
        </div>
      )}
    </div>
  );
}

export function StepLog({ lines, title = 'Your steps' }: { lines: string[]; title?: string }) {
  const ref = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lines.length]);
  return (
    <div className="card">
      <h4>{title}</h4>
      {lines.length ? (
        <ol className="build-log" ref={ref}>
          {lines.map((l, i) => (
            <li key={i}>{l}</li>
          ))}
        </ol>
      ) : (
        <p className="muted small">Nothing yet.</p>
      )}
    </div>
  );
}

function OneMcq({ q, n }: { q: Mcq; n: number }) {
  const [pickd, setPick] = useState<number | null>(null);
  const done = pickd !== null;
  return (
    <div className={`build-mcq ${done ? (pickd === q.answer ? 'ok' : 'bad') : ''}`}>
      <p>
        <b>{n}.</b> {q.q}
      </p>
      <ul className="opts">
        {q.options.map((o, i) => (
          <li key={i}>
            <button
              className={['opt', done && 'locked', done && i === q.answer && 'key', done && i === pickd && i !== q.answer && 'wrongpick'].filter(Boolean).join(' ')}
              onClick={() => !done && setPick(i)}
            >
              <span className="letter">{'ABCDE'[i]}</span>
              <span>{o}</span>
            </button>
          </li>
        ))}
      </ul>
      {done && (
        <p className="small">
          {pickd === q.answer ? <span className="good">Right. </span> : <span className="bad-text">Not quite. </span>}
          {q.why}
        </p>
      )}
    </div>
  );
}

/** Exam-style follow-up questions shown once a build is finished. */
export function Followups({ qs }: { qs: Mcq[] }) {
  if (!qs.length) return null;
  return (
    <div className="build-follow">
      <h4>Check yourself</h4>
      {qs.map((q, i) => (
        <OneMcq key={`${i}-${q.q}`} q={q} n={i + 1} />
      ))}
    </div>
  );
}

export function Chips<T extends string>({ value, options, onChange }: { value: T; options: { id: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <span className="row inline build-chips">
      {options.map((o) => (
        <button key={o.id} className={value === o.id ? 'chip on' : 'chip'} onClick={() => onChange(o.id)}>
          {o.label}
        </button>
      ))}
    </span>
  );
}

export function DoneBox({ children }: { children: ReactNode }) {
  return <div className="build-done">🎉 {children}</div>;
}
