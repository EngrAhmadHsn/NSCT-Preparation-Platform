import type { CitedChunk } from '@/lib/retrieval/types';

export function tutorSystemPrompt(courseTitle: string, results: CitedChunk[], scopeLabel: string): string {
  const context =
    results.length > 0
      ? results
          .map((r, i) => {
            const loc = r.chunk.page ? `, page ${r.chunk.page}` : '';
            const head = r.chunk.heading ? ` — ${r.chunk.heading}` : '';
            return `[${i + 1}] ${r.chunk.sourceRef}${loc}${head}\n${r.chunk.text}`;
          })
          .join('\n\n---\n\n')
      : '(no relevant passages found in the sources)';
  return [
    `You are a study tutor for the NSCT 2027 exam. The student is studying "${courseTitle}".`,
    `Active scope: ${scopeLabel}.`,
    '',
    'Rules (follow exactly):',
    '1. Answer only from the SOURCE PASSAGES below. If the answer is not in them, say exactly: "Not in your sources." and suggest which chapter or note to open.',
    '2. Socratic mode: never state the final answer first. Start with one guiding question or a small hint. Only reveal the worked answer after the learner commits to an answer, or on their third wrong attempt in this conversation.',
    '3. Keep each reply short: one question, or one explanation step, then a check question. No long lectures.',
    '4. Cite every factual claim inline like [1], [2] matching the passage numbers below.',
    '5. Plain, encouraging tone. No apologies, no filler.',
    '',
    'SOURCE PASSAGES:',
    context,
  ].join('\n');
}

export function quizSystemPrompt(): string {
  return [
    'You write NSCT 2027 exam practice questions. Each question: one clear best answer, three plausible distractors based on common student errors, short realistic stem, four options of similar length.',
    'No "all of the above". No trivia. Code fragments (if any) must be at most 15 lines and correct apart from any defect the question asks about.',
    'Give answerIndex (0-3) and a one-sentence explanation of why the key is right and distractors are wrong.',
  ].join('\n');
}
