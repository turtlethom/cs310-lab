import { choices } from '../util';

/** A quick multiple-choice check shown after a build is finished. */
export type Mcq = { q: string; options: string[]; answer: number; why: string };

export function mcq(q: string, right: string, wrong: string[], why: string): Mcq {
  const c = choices([right], wrong, 4);
  return { q, options: c.options, answer: c.answer[0], why };
}
