import type { ProviderId } from '../settings/types';

export interface ProviderDefinition {
  id: ProviderId;
  label: string;
  keyUrl: string;
  keyPlaceholder: string;
  /** Model ids verified to exist; other providers list models live from their API. */
  suggestedModels: string[];
  defaultModel: string | null;
  notes: string;
}

export const PROVIDERS: Record<ProviderId, ProviderDefinition> = {
  openai: {
    id: 'openai',
    label: 'OpenAI',
    keyUrl: 'https://platform.openai.com/api-keys',
    keyPlaceholder: 'sk-...',
    suggestedModels: [
      'gpt-4o-mini',
      'gpt-4.1-mini',
      'gpt-5.4-nano',
      'gpt-5.4-mini',
      'gpt-4.1',
      'gpt-5.1',
      'gpt-5.2',
      'gpt-5.4',
      'gpt-5.5',
      'gpt-6-luna',
      'gpt-6.1-terra',
      'gpt-6.1-sol',
      'gpt-6.2-sol',
      'gpt-6.3-astra',
    ],
    defaultModel: 'gpt-4o-mini',
    notes: 'Cheap models such as gpt-4o-mini are enough for tutoring and quiz generation.',
  },
  anthropic: {
    id: 'anthropic',
    label: 'Anthropic Claude',
    keyUrl: 'https://platform.claude.com/settings/keys',
    keyPlaceholder: 'sk-ant-...',
    suggestedModels: [],
    defaultModel: null,
    notes: 'Load the model list after pasting your key; model ids change often.',
  },
  google: {
    id: 'google',
    label: 'Google Gemini',
    keyUrl: 'https://aistudio.google.com/apikey',
    keyPlaceholder: 'AIza...',
    suggestedModels: [],
    defaultModel: null,
    notes: 'Load the model list after pasting your key; only text models are shown.',
  },
  groq: {
    id: 'groq',
    label: 'Groq',
    keyUrl: 'https://console.groq.com/keys',
    keyPlaceholder: 'gsk_...',
    suggestedModels: [],
    defaultModel: null,
    notes: 'OpenAI-compatible endpoint with very low latency.',
  },
  openrouter: {
    id: 'openrouter',
    label: 'OpenRouter',
    keyUrl: 'https://openrouter.ai/keys',
    keyPlaceholder: 'sk-or-...',
    suggestedModels: [],
    defaultModel: null,
    notes: 'One key for many providers. The model list includes live per-token prices.',
  },
};

export const PROVIDER_ORDER: ProviderId[] = ['openai', 'anthropic', 'google', 'groq', 'openrouter'];

export function isProviderId(value: string): value is ProviderId {
  return Object.hasOwn(PROVIDERS, value);
}
