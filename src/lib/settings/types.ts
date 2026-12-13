export type ProviderId = 'openai' | 'anthropic' | 'google' | 'openrouter' | 'groq';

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

export interface Settings {
  provider: ProviderId;
  models: Partial<Record<ProviderId, string>>;
  keys: Partial<Record<ProviderId, string>>;
  /** User-entered or provider-reported prices, keyed by `${provider}:${model}`. */
  prices: Record<string, ModelPrice>;
  examProfile: ExamProfile;
  ui: UiSettings;
}

export const DEFAULT_SETTINGS: Settings = {
  provider: 'openai',
  models: {},
  keys: {},
  prices: {},
  examProfile: { programme: '', courseIds: [] },
  ui: { theme: 'system', reduceMotion: false },
};

export const SETTINGS_STORAGE_KEY = 'nsct-prep:settings:v1';
