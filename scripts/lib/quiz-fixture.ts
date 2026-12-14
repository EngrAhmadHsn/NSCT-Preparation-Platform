import { createHash } from 'node:crypto';
import type { McqGeneration } from '../../src/lib/ai/schemas';

interface Input {
  slots: { id: string; bloomLevel: string; gaTag: string; isAiArtifactReview: boolean }[];
  courseName: string; section: 'I' | 'II'; outcomes: { id: string }[];
  passages: { sourceRef: string; text: string }[]; avoidStems: string[]; sessionNonce: string; attempt: number;
}

// Transport fixture, not a bank of pedagogically reviewed questions.
export function fixtureResponse(prompt: string, repeat?: string): McqGeneration {
  const data: Input = JSON.parse(prompt);
  return { questions: data.slots.map(slot => {
    const tokens = createHash('sha256').update(slot.id).digest('hex').match(/.{4}/g)!;
    const scenario = `AI proposes storing ${tokens[0]} in ${tokens[1]} and routing ${tokens[2]} through ${tokens[3]} before ${tokens[4]} records ${tokens[5]}. Which review check addresses ${tokens[6]}?`;
    return { ...slot, section: data.section, courseName: data.courseName, questionStem: repeat ?? scenario,
      options: ['Check the retained record', 'Discard the reference', 'Ignore the change', 'Repeat the write'], correctOptionIndex: 0,
      competencyTag: 'software and system design', cloCode: data.outcomes[0].id, expectedDifficulty: 'medium',
      explanation: 'Check the retained record to verify its contents. Discarding, ignoring or repeating the write does not verify it.' };
  }) };
}
