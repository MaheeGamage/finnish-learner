import type { QuizItem } from './types';

const ENGLISH = /\b(what|who|where|when|why|which|how|the|is|does|did)\b/i;

/** A question from its cells, or null when it can't be asked: nothing to choose, or two options the same. */
export function parseQuiz(prompt: string, right: string, wrong: string[]): Pick<QuizItem, 'prompt' | 'lang' | 'options'> | null {
  const options = [right, ...wrong.filter(Boolean)];
  if (!prompt || !right || options.length < 2 || new Set(options).size < options.length) return null;
  return { prompt, lang: ENGLISH.test(prompt) ? 'en' : 'fi', options };
}
