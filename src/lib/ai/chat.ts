import type { UIMessage } from 'ai';
import type { TokenUsage } from './pricing';

export interface TutorMetadata {
  totalUsage?: TokenUsage;
  model?: string;
  provider?: string;
}

export type TutorMessage = UIMessage<TutorMetadata>;
