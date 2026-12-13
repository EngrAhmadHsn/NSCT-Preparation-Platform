import type { UIMessage } from 'ai';
import type { ProviderId } from '../settings/types';
import type { TokenUsage } from './pricing';

export interface TutorMetadata {
  totalUsage?: TokenUsage;
  model?: string;
  provider?: ProviderId;
}

export type TutorMessage = UIMessage<TutorMetadata>;
