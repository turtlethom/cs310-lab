import { useEffect, useMemo, useState } from 'react';
import type { Question } from '../lib/types';
import { TOPIC_NAMES } from '../lib/types';
import { jumbleAll } from '../lib/jumble';
import { credit, fmtPts, freshState, QuestionCard, type QState } from './QuestionCard';

type Scores = Record<string, { best: number; last: number; max: number }>;
const SCORE_KEY = 'cs310-lab.scores';

function loadScores(): Scores {
  try {
    return JSON.parse(localStorage.getItem(SCORE_KEY) ?? '{}');
  } catch {
    return {};
  }
}
function saveScore(slot: string, pts: number, max: number) {
  try {
    const s = loadScores();
    const prev = s[slot];
    s[slot] = { best: Math.max(prev?.best ?? 0, pts), last: pts, max };
    localStorage.setItem(SCORE_KEY, JSON.stringify(s));
  } catch {
    /* storage unavailable */
  }
}

const TIMERS = [0, 30, 50, 75, 120];

type Props = {
  title: string;
  subtitle: string;
  slot: string;
  /** called for "New exam" pages; printed exam passes none */
  makeQuestions: () => Question[];
  regenerable?: boolean;
  /** starting value for the mock-exam timer (minutes) */
  defaultMinutes?: number;
};

export function ExamPage({ title, subtitle, slot, makeQuestions, regenerable, defaultMinutes = 50 }: Props) {
  const [tab, setTab] = useState<'practice' | 'mock'>('practice');
  // options are re-shuffled (and the solutions' letters relabeled) on every load and restart
  const [qs, setQs] = useState<Question[]>(() => jumbleAll(makeQuestions()));
  const [st, setSt] = useState<QState[]>(() => qs.map(freshState));
  const [mock, setMock] = useState<{ phase: 'setup' | 'running' | 'done'; minutes: number; endsAt: number }>({ phase: 'setup', minutes: defaultMinutes, endsAt: 0 });
  const [now, setNow] = useState(Date.now());
  const [scores, setScores] = useState<Scores>(loadScores);
  const [onlyMissed, setOnlyMissed] = useState(false);
  const max = qs.reduce((s, q) => s + q.points, 0);

  const reset = (fresh: boolean) => {
    const next = jumbleAll(fresh ? makeQuestions() : qs);
    setQs(next);
    setSt(next.map(freshState));
    setMock((m) => ({ ...m, phase: 'setup' }));
    setOnlyMissed(false);
    window.scrollTo(0, 0);
  };

  useEffect(() => {
    if (mock.phase !== 'running' || !mock.minutes) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [mock.phase, mock.minutes]);

  const mockScore = useMemo(() => qs.reduce((s, q, i) => s + Math.round(credit(q, st[i].picked) * q.points * 2) / 2, 0), [qs, st]);

  const submit = () => {
    setMock((m) => ({ ...m, phase: 'done' }));
    saveScore(`${slot}-mock`, mockScore, max);
    setScores(loadScores());
    window.scrollTo(0, 0);
  };

  useEffect(() => {
    if (mock.phase === 'running' && mock.minutes && now >= mock.endsAt) submit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now]);

  // practice score: first try = full, after a nudge = half, shown = 0
  const practicePts = qs.reduce((s, q, i) => s + (st[i].status === 'right' ? (st[i].tries === 1 ? q.points : q.points / 2) : 0), 0);
  const practiceDone = st.every((x) => x.status === 'right' || x.status === 'shown');
  useEffect(() => {
    if (tab === 'practice' && practiceDone && st.length) {
      saveScore(`${slot}-practice`, practicePts, max);
      setScores(loadScores());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [practiceDone]);

  const answered = st.filter((x) => x.picked.length).length;
  const left = Math.max(0, Math.round((mock.endsAt - now) / 1000));
  const mode = tab === 'practice' ? 'practice' : mock.phase === 'done' ? 'graded' : 'mock';
  const showQs = tab === 'practice' || mock.phase !== 'setup';

  const byTopic = useMemo(() => {
    const m = new Map<string, { got: number; max: number }>();
    qs.forEach((q, i) => {
      const e = m.get(q.topic) ?? { got: 0, max: 0 };
      e.got += Math.round(credit(q, st[i].picked) * q.points * 2) / 2;
      e.max += q.points;
      m.set(q.topic, e);
    });
    return [...m.entries()];
  }, [qs, st]);

  const sc = (k: string) => scores[`${slot}-${k}`];

  return (
    <div className="page">
      <header className="page-head">
        <h1>{title}</h1>
        <p className="muted">{subtitle}</p>
        <div className="tabs">
          {(['practice', 'mock'] as const).map((t) => (
            <button
              key={t}
              className={tab === t ? 'tab on' : 'tab'}
              onClick={() => {
                if (t === tab) return;
                setTab(t);
                setSt(qs.map(freshState));
                setMock((m) => ({ ...m, phase: 'setup' }));
              }}
            >
              {t === 'practice' ? 'Practice' : 'Mock exam'}
            </button>
          ))}
          {regenerable && (
            <button className="ghost" onClick={() => reset(true)}>
              🎲 New questions
            </button>
          )}
          <button className="ghost" onClick={() => reset(false)}>
            ↺ Start over
          </button>
        </div>
        <p className="scoreline muted">
          {sc(tab) ? `Best ${fmtPts(sc(tab).best)} / ${sc(tab).max} · last ${fmtPts(sc(tab).last)} / ${sc(tab).max}` : 'No finished runs yet on this tab.'}
        </p>
      </header>

      {tab === 'practice' && (
        <div className="scorebar">
          <span>
            Score: <b>{fmtPts(practicePts)}</b> / {max}
          </span>
          <span className="muted">
            {st.filter((x) => x.status === 'right' || x.status === 'shown').length} / {qs.length} done · first try = full points, after a nudge = half, “Show answer” = 0
          </span>
        </div>
      )}

      {tab === 'mock' && mock.phase === 'setup' && (
        <div className="card">
          <h3>Mock exam</h3>
          <p>
            Paper-exam conditions: no Check, no hints, no answers until you submit. {qs.length} questions, {max} points. Select-all questions earn partial credit: (right picks − wrong picks) ÷ number of right answers, never below 0.
          </p>
          <div className="row">
            <span>Timer:</span>
            {TIMERS.map((m) => (
              <button key={m} className={mock.minutes === m ? 'chip on' : 'chip'} onClick={() => setMock((x) => ({ ...x, minutes: m }))}>
                {m ? `${m} min` : 'off'}
              </button>
            ))}
          </div>
          <button
            className="primary"
            onClick={() => {
              setSt(qs.map(freshState));
              setNow(Date.now());
              setMock((m) => ({ ...m, phase: 'running', endsAt: Date.now() + m.minutes * 60000 }));
            }}
          >
            Start
          </button>
        </div>
      )}

      {tab === 'mock' && mock.phase === 'done' && (
        <div className="card result">
          <h3>
            Score: {fmtPts(mockScore)} / {max} ({Math.round((mockScore / max) * 100)}%)
          </h3>
          <table className="topics">
            <tbody>
              {byTopic.map(([t, e]) => (
                <tr key={t}>
                  <td>{TOPIC_NAMES[t as keyof typeof TOPIC_NAMES]}</td>
                  <td>
                    {fmtPts(e.got)} / {e.max}
                  </td>
                  <td>
                    <div className="meter">
                      <div style={{ width: `${(e.got / e.max) * 100}%` }} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <label className="row">
            <input type="checkbox" checked={onlyMissed} onChange={(e) => setOnlyMissed(e.target.checked)} /> Show only questions I didn’t get full credit on
          </label>
          <p className="muted">Every question below shows its worked solution. The highlighted options are the right answers.</p>
        </div>
      )}

      {showQs &&
        qs.map((q, i) =>
          onlyMissed && mode === 'graded' && credit(q, st[i].picked) === 1 ? null : (
            <QuestionCard key={q.id} q={q} n={q.num ?? i + 1} state={st[i]} mode={mode} onChange={(s) => setSt((all) => all.map((x, j) => (j === i ? s : x)))} />
          ),
        )}

      {tab === 'mock' && mock.phase === 'running' && (
        <div className="submitbar">
          <span>
            {answered} / {qs.length} answered
          </span>
          {mock.minutes > 0 && <span className={left < 300 ? 'timer low' : 'timer'}>⏱ {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</span>}
          <button
            className="primary"
            onClick={() => {
              if (answered < qs.length && !confirm(`${qs.length - answered} question(s) are blank. Submit anyway?`)) return;
              submit();
            }}
          >
            Submit
          </button>
        </div>
      )}
    </div>
  );
}
