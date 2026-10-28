import { useMemo, useState } from 'react';
import type { Question } from '../lib/types';
import { freshState, QuestionCard, type QState } from './QuestionCard';

type Props = { title: string; blurb: string; make: () => () => Question };

/** One question at a time, endless, with a session tally. */
export function DrillPage({ title, blurb, make }: Props) {
  const gen = useMemo(make, [make]);
  const [q, setQ] = useState<Question>(gen);
  const [st, setSt] = useState<QState>(freshState);
  const [tally, setTally] = useState({ first: 0, done: 0 });
  const [n, setN] = useState(1);

  const next = () => {
    if (st.status === 'right' || st.status === 'shown') {
      setTally((t) => ({ first: t.first + (st.status === 'right' && st.tries === 1 ? 1 : 0), done: t.done + 1 }));
    }
    setQ(gen());
    setSt(freshState());
    setN((x) => x + 1);
    window.scrollTo(0, 0);
  };

  return (
    <div className="page">
      <header className="page-head">
        <h1>{title}</h1>
        <p className="muted">{blurb}</p>
        <p className="scoreline muted">
          This session: {tally.first} right on the first try out of {tally.done} finished.
        </p>
      </header>
      <QuestionCard
        key={q.id}
        q={q}
        n={n}
        state={st}
        mode="practice"
        onChange={setSt}
        footer={
          <div className="qactions next">
            <button className={st.status === 'right' || st.status === 'shown' ? 'primary' : ''} onClick={next}>
              {st.status === 'right' || st.status === 'shown' ? 'Next question →' : 'Skip →'}
            </button>
          </div>
        }
      />
    </div>
  );
}
