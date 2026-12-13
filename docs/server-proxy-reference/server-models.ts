import type { ProviderId } from '../../settings/types';

export interface ModelInfo {
  id: string;
  label?: string;
  /** USD per one million tokens, when the provider reports it. */
  inputPerMillion?: number;
  outputPerMillion?: number;
}

const OPENAI_EXCLUDE =
  /(embedding|whisper|tts|dall-e|gpt-image|moderation|realtime|audio|transcribe|sora|search)/i;

async function readJson(response: Response, provider: string): Promise<Record<string, unknown>> {
  const text = await response.text();
  if (!response.ok) {
    let detail = text.slice(0, 300);
    try {
      const parsed = JSON.parse(text) as { error?: { message?: string }; message?: string };
      detail = parsed.error?.message ?? parsed.message ?? detail;
    } catch {
      // keep raw excerpt
    }
    throw new Error(`${provider} returned ${response.status}: ${detail}`);
  }
  return JSON.parse(text) as Record<string, unknown>;
}

function entries(data: Record<string, unknown>): Array<Record<string, unknown>> {
  const list = (data.data ?? data.models) as unknown;
  return Array.isArray(list) ? (list as Array<Record<string, unknown>>) : [];
}

function perMillion(value: unknown): number | undefined {
  const amount = typeof value === 'string' ? Number(value) : typeof value === 'number' ? value : NaN;
  return Number.isFinite(amount) ? amount * 1_000_000 : undefined;
}

export async function listModels(provider: ProviderId, apiKey: string): Promise<ModelInfo[]> {
  switch (provider) {
    case 'openai': {
      const data = await readJson(
        await fetch('https://api.openai.com/v1/models', {
          headers: { Authorization: `Bearer ${apiKey}` },
          cache: 'no-store',
        }),
        'OpenAI',
      );
      return entries(data)
        .map((entry) => String(entry.id ?? ''))
        .filter((id) => id.startsWith('gpt-') || id.startsWith('o'))
        .filter((id) => !OPENAI_EXCLUDE.test(id))
        .sort()
        .map((id) => ({ id }));
    }
    case 'anthropic': {
      const data = await readJson(
        await fetch('https://api.anthropic.com/v1/models?limit=1000', {
          headers: { 'x-api-key': apiKey, 'anthropic-version': '2023-06-01' },
          cache: 'no-store',
        }),
        'Anthropic',
      );
      return entries(data).map((entry) => ({
        id: String(entry.id ?? ''),
        label: typeof entry.display_name === 'string' ? entry.display_name : undefined,
      }));
    }
    case 'google': {
      const data = await readJson(
        await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`,
          { cache: 'no-store' },
        ),
        'Google',
      );
      return entries(data)
        .filter((entry) => {
          const methods = entry.supportedGenerationMethods;
          return Array.isArray(methods) && methods.includes('generateContent');
        })
        .map((entry) => {
          const id = String(entry.name ?? '').replace(/^models\//, '');
          return {
            id,
            label: typeof entry.displayName === 'string' ? entry.displayName : undefined,
          };
        });
    }
    case 'groq': {
      const data = await readJson(
        await fetch('https://api.groq.com/openai/v1/models', {
          headers: { Authorization: `Bearer ${apiKey}` },
          cache: 'no-store',
        }),
        'Groq',
      );
      return entries(data)
        .map((entry) => String(entry.id ?? ''))
        .sort()
        .map((id) => ({ id }));
    }
    case 'openrouter': {
      const data = await readJson(
        await fetch('https://openrouter.ai/api/v1/models', { cache: 'no-store' }),
        'OpenRouter',
      );
      return entries(data)
        .map((entry) => {
          const pricing = (entry.pricing ?? {}) as Record<string, unknown>;
          return {
            id: String(entry.id ?? ''),
            label: typeof entry.name === 'string' ? entry.name : undefined,
            inputPerMillion: perMillion(pricing.prompt),
            outputPerMillion: perMillion(pricing.completion),
          };
        })
        .sort((a, b) => a.id.localeCompare(b.id));
    }
  }
}
