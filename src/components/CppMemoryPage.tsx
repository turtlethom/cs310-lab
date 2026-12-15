import { useState } from 'react';
import { MEM_PROGRAMS, type MemProgram, type MStep } from '../lib/memAnim';
import { MemView } from './MemView';
import { CodePanel, PlayerBar, useStepper } from './Player';
import { Rich } from './QuestionCard';

function CheckBox({ p }: { p: MemProgram }) {
  const [pick, setPick] = useState<number | null>(null);
  return (
    <div className="card">
      <h3>Check yourself</h3>
      <p>
        <Rich text={p.check.q} />
      </p>
      <div className="row">
        {p.check.options.map((o, i) => (
          <button key={o} className={pick === null ? 'chip' : i === p.check.answer ? 'chip on' : pick === i ? 'chip bad' : 'chip'} onClick={() => setPick(i)}>
            {o}
          </button>
        ))}
      </div>
      {pick !== null && (
        <p className={pick === p.check.answer ? 'good' : 'bad-text'}>
          {pick === p.check.answer ? '✓ Right. ' : '✗ Not quite. '}
          <Rich text={p.check.why} />
        </p>
      )}
    </div>
  );
}

function Program({ p }: { p: MemProgram }) {
  const s = useStepper<MStep>(p.steps, false);
  const st = s.step;
  return (
    <>
      <div className="card explain">
        <h3>{p.title}</h3>
        <p>
          <Rich text={p.idea} />
        </p>
      </div>
      <div className="cpp-grid">
        <div className="card">
          <h4>The code</h4>
          <CodePanel lines={p.code} on={st.line} />
          <h4>Output</h4>
          <div className="mem-out">{st.out || <span className="muted">(nothing printed yet)</span>}</div>
        </div>
        <div className="card">
          <PlayerBar p={s} />
          <p className="mem-msg">
            <Rich text={st.msg} />
          </p>
          <MemView {...st.st} still={false} />
          <p className="muted small">
            Arrow = pointer (holds an address) · dashed blue = reference (another name, no box of its own) · slash = nullptr · red dashed = dangling (points at deleted memory) · red “leaked!” = allocated, never deleted, and nothing points to it.
          </p>
        </div>
      </div>
      <CheckBox key={p.id} p={p} />
    </>
  );
}

export function CppMemoryPage() {
  const [id, setId] = useState(MEM_PROGRAMS[0].id);
  const p = MEM_PROGRAMS.find((x) => x.id === id)!;
  return (
    <div className="page wide">
      <header className="page-head">
        <h1>C++ Memory: Stack, Heap, Pointers</h1>
        <p className="muted">Step through short C++ programs and watch every variable, pointer and heap allocation change. Use ◀ / ▶ or the arrow keys.</p>
      </header>

      <div className="card explain">
        <h3>The big idea</h3>
        <p>
          A running C++ program keeps variables in three places. The <b>stack</b> holds a <b>frame</b> per function call, with its local variables and parameters; a frame disappears when the function returns. The <b>heap</b> holds what you make with <code>new</code>; it stays until you{' '}
          <code>delete</code> it. The <b>static area</b> holds globals, alive for the whole program.
        </p>
        <p>
          A <b>pointer</b> is a variable that holds an address — an arrow to another box. A <b>reference</b> is another name for an existing box. Nearly every C++ question on the final (parameter passing, constructors, deep vs shallow copy, memory errors) is a question about these pictures. For linked-list
          insert and remove animations, see the <b>Linked Lists</b> page (Exam 2 · Learn).
        </p>
      </div>

      <div className="card controls">
        <div className="row">
          {MEM_PROGRAMS.map((x) => (
            <button key={x.id} className={x.id === id ? 'chip on' : 'chip'} onClick={() => setId(x.id)} title={x.sub}>
              {x.title}
            </button>
          ))}
        </div>
      </div>

      <Program key={p.id} p={p} />
    </div>
  );
}
