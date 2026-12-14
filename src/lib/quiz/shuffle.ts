import { shuffle } from '../content/client.ts';
import type { QuizQuestion } from './types';

export function shuffleAnswers(questions: QuizQuestion[]): QuizQuestion[] {
  // Balance key positions over the form, then shuffle the distractors independently for each item.
  const positions = shuffle([0, 1, 2, 3]);
  const keys = shuffle(questions.map((_, i) => positions[i % 4]));
  return questions.map((q, i) => {
    const options = shuffle(q.options.filter((_, j) => j !== q.answerIndex));
    options.splice(keys[i], 0, q.options[q.answerIndex]);
    return { ...q, options: [options[0], options[1], options[2], options[3]], answerIndex: keys[i] };
  });
}
