import type { Figure, Question, Solution, Topic } from '../types';
import { choices, LETTERS, shuffle, uid } from '../util';

export type Static = {
  prompt: string;
  code?: string;
  figure?: Figure;
  /** right answers first in `right`, distractors in `wrong` (both get shuffled) */
  right: string[];
  wrong: string[];
  multi?: boolean;
  /** keep options in the order given (right and wrong merged by `order`) */
  order?: string[];
  hint: string;
  solution: Solution;
};

export function fromStatic(topic: Topic, s: Static, points = 4): Question {
  const { options, answer } = s.order
    ? { options: s.order, answer: s.right.map((r) => s.order!.indexOf(r)).sort((a, b) => a - b) }
    : choices(s.right, s.wrong, s.right.length + s.wrong.length);
  return {
    id: uid(topic),
    topic,
    points,
    prompt: s.prompt,
    code: s.code,
    figure: s.figure,
    multi: s.multi ?? s.right.length > 1,
    options,
    answer,
    hint: s.hint,
    solution: { ...s.solution, answer: answerText(options, answer, s.solution.answer) },
  };
}

/** Options get shuffled, so the answer line names the letters after shuffling. */
function answerText(options: string[], answer: number[], summary: string) {
  const letters = answer.map((i) => LETTERS[i]).join(', ');
  if (/^The first/.test(summary)) return `${letters}: ${answer.map((i) => options[i]).join('; ')}`;
  return `${letters} — ${summary}`;
}

/** A generator per topic draws from a static bank and from number generators. */
export function makeTopic(topic: Topic, bank: Static[], gens: (() => Question)[], staticShare = 0.4) {
  let deck: Static[] = [];
  return (): Question => {
    if (bank.length && (Math.random() < staticShare || !gens.length)) {
      if (!deck.length) deck = shuffle(bank);
      return fromStatic(topic, deck.pop()!);
    }
    return gens[Math.floor(Math.random() * gens.length)]();
  };
}

export const BIG_O = ['O(1)', 'O(log N)', 'O(N)', 'O(N log N)', 'O(N²)', 'O(N³)', 'O(2ᴺ)'];
