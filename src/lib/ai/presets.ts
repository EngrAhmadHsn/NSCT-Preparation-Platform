/** Well-known OpenAI-compatible endpoints offered as one-click presets. */
export interface EndpointPreset {
  id: string;
  label: string;
  baseUrl: string;
  keyUrl: string;
  suggestedModels: string[];
}

export const ENDPOINT_PRESETS: EndpointPreset[] = [
  {
    id: 'openai',
    label: 'OpenAI',
    baseUrl: 'https://api.openai.com/v1',
    keyUrl: 'https://platform.openai.com/api-keys',
    suggestedModels: ['gpt-4o-mini', 'gpt-4.1-mini', 'gpt-4.1', 'gpt-5.4-mini'],
  },
  {
    id: 'groq',
    label: 'Groq',
    baseUrl: 'https://api.groq.com/openai/v1',
    keyUrl: 'https://console.groq.com/keys',
    suggestedModels: [],
  },
  {
    id: 'openrouter',
    label: 'OpenRouter',
    baseUrl: 'https://openrouter.ai/api/v1',
    keyUrl: 'https://openrouter.ai/keys',
    suggestedModels: [],
  },
  {
    id: 'google-openai',
    label: 'Google Gemini (OpenAI-compatible)',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    keyUrl: 'https://aistudio.google.com/apikey',
    suggestedModels: ['gemini-2.5-flash', 'gemini-2.5-pro'],
  },
  {
    id: 'custom',
    label: 'Custom endpoint',
    baseUrl: '',
    keyUrl: '',
    suggestedModels: [],
  },
];

export function presetByBaseUrl(baseUrl: string): EndpointPreset | undefined {
  const normalized = normalizeBaseUrl(baseUrl);
  return ENDPOINT_PRESETS.find((p) => p.baseUrl && normalizeBaseUrl(p.baseUrl) === normalized);
}

/** Strips trailing slashes and a redundant trailing /chat/completions or /models. */
export function normalizeBaseUrl(input: string): string {
  let url = input.trim().replace(/\/+$/, '');
  url = url.replace(/\/(chat\/completions|models)$/, '');
  return url.replace(/\/+$/, '');
}

export function isHttpsUrl(input: string): boolean {
  try {
    const url = new URL(input);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}
