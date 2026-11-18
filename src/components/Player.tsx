import { useEffect, useState } from 'react';

export const SPEEDS = [
  { name: 'slow', ms: 2600 },
  { name: 'normal', ms: 1500 },
  { name: 'fast', ms: 700 },
];

/** Step-through state for an animation: play/pause, back/step, arrow keys. */
export function useStepper<T>(initial: T[], autoplay = true) {
  const [steps, setSteps] = useState<T[]>(initial);
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(autoplay);
  const [speed, setSpeed] = useState(1);
  const last = steps.length - 1;

  useEffect(() => {
    if (!playing) return;
    if (i >= last) {
      setPlaying(false);
      return;
    }
    const id = setTimeout(() => setI((v) => v + 1), SPEEDS[speed].ms);
    return () => clearTimeout(id);
  }, [playing, i, last, speed]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowRight') setI((v) => Math.min(v + 1, last));
      else if (e.key === 'ArrowLeft') setI((v) => Math.max(v - 1, 0));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [last]);

  const play = (s: T[]) => {
    setSteps(s);
    setI(0);
    setPlaying(true);
  };

  return { steps, step: steps[Math.min(i, last)], i, setI, playing, setPlaying, speed, setSpeed, play, done: i >= last };
}

type P = ReturnType<typeof useStepper<unknown>>;

export function PlayerBar({ p }: { p: Pick<P, 'i' | 'setI' | 'playing' | 'setPlaying' | 'speed' | 'setSpeed' | 'done' | 'steps'> }) {
  return (
    <div className="row player">
      <button onClick={() => p.setI((v) => Math.max(v - 1, 0))} disabled={p.i === 0}>
        ◀ Back
      </button>
      <button className="primary" onClick={() => (p.done ? (p.setI(0), p.setPlaying(true)) : p.setPlaying((x) => !x))}>
        {p.playing ? '⏸ Pause' : p.done ? '↺ Replay' : '▶ Play'}
      </button>
      <button onClick={() => p.setI((v) => Math.min(v + 1, p.steps.length - 1))} disabled={p.done}>
        Step ▶
      </button>
      <span className="muted">
        step {p.i + 1} / {p.steps.length}
      </span>
      <span className="speed">
        {SPEEDS.map((s, j) => (
          <button key={s.name} className={p.speed === j ? 'chip on' : 'chip'} onClick={() => p.setSpeed(j)}>
            {s.name}
          </button>
        ))}
      </span>
    </div>
  );
}

export function CodePanel({ lines, on, wrap }: { lines: string[]; on?: number; wrap?: boolean }) {
  return (
    <pre className={`code trav-code${wrap ? ' wrap' : ''}`}>
      {lines.map((l, k) => (
        <div key={k} className={k === on ? 'cl on' : 'cl'}>
          {l || ' '}
        </div>
      ))}
    </pre>
  );
}

export function StackPanel({ frames, title = 'Runtime stack' }: { frames: string[]; title?: string }) {
  return (
    <div className="card">
      <h4>
        {title} <span className="muted small">(top first)</span>
      </h4>
      {frames.length ? (
        <div className="stack">
          {[...frames].reverse().map((f, k) => (
            <div key={`${f}-${frames.length - k}`} className={k === 0 ? 'frame top' : 'frame'}>
              {f}
            </div>
          ))}
        </div>
      ) : (
        <p className="muted small">(empty)</p>
      )}
      <p className="muted small">depth {frames.length}</p>
    </div>
  );
}

export const parseNums = (s: string) =>
  s
    .split(/[\s,]+/)
    .filter(Boolean)
    .map(Number)
    .filter((x) => Number.isFinite(x) && Number.isInteger(x));
