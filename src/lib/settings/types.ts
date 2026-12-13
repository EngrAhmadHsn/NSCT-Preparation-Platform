export type ThemePreference = 'system' | 'light' | 'dark';

export interface ExamProfile {
  programme: string;
  courseIds: string[];
}

export interface UiSettings {
  theme: ThemePreference;
  reduceMotion: boolean;
}

/** USD per one million tokens. */
export interface ModelPrice {
  input: number;
  output: number;
}

/**
 * Single BYOK connection: any OpenAI-compatible endpoint.
 * `baseUrl` is the API root (e.g. https://api.openai.com/v1); the client
 * appends /chat/completions, /models etc. via the AI SDK.
 */
export interface ByokSettings {
  baseUrl: string;
  apiKey: string;
  model: string;
  /** Optional free-form label shown in the header (e.g. "OpenAI", "Groq"). */
  label: string;
}

export const DEFAULT_BYOK: ByokSettings = {
  baseUrl: 'https://api.openai.com/v1',
  apiKey: '',
  model: 'gpt-4o-mini',
  label: 'OpenAI',
};

export interface Settings {
  byok: ByokSettings;
  /** User-entered prices keyed by model id. */
  prices: Record<string, ModelPrice>;
  examProfile: ExamProfile;
  ui: UiSettings;
}

export const DEFAULT_SETTINGS: Settings = {
  byok: { ...DEFAULT_BYOK },
  prices: {},
  examProfile: { programme: '', courseIds: [] },
  ui: { theme: 'system', reduceMotion: false },
};

export const SETTINGS_STORAGE_KEY = 'nsct-prep:settings:v1';
