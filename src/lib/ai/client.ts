'use client';

import {
  convertToModelMessages,
  generateObject,
  generateText,
  streamText,
  toUIMessageStream,
  type ChatRequestOptions,
  type ChatTransport,
  type LanguageModel,
  type UIMessageChunk,
} from 'ai';
import { createAnthropic } from '@ai-sdk/anthropic';
import { createGoogle } from '@ai-sdk/google';
import { createGroq } from '@ai-sdk/groq';
import { createOpenAI } from '@ai-sdk/openai';
import { createOpenAICompatible } from '@ai-sdk/openai-compatible';
import { readSettings } from '../settings/store';
import type { ProviderId } from '../settings/types';
import type { TutorMessage } from './chat';
import { OBJECT_SCHEMAS, type ObjectKind } from './schemas';
import type { TokenUsage } from './pricing';

export interface ModelInfo {
  id: string;
  label?: string;
  inputPerMillion?: number;
  outputPerMillion?: number;
}

export interface TestResult {
  ok: boolean;
  message: string;
  usage?: TokenUsage;
}

export interface ObjectResult<T> {
  object: T;
  usage: TokenUsage;
}

function redact(text: string, secret: string): string {
  return secret ? text.split(secret).join('***') : text;
}

/** Reads readSettings() at call time so switching provider/key takes effect immediately. */
export function createLanguageModel(provider: ProviderId, model: string, apiKey: string): LanguageModel {
  switch (provider) {
    case 'openai':
      return createOpenAI({ apiKey })(model);
    case 'anthropic':
      // Anthropic rejects browser calls without this opt-in header.
      return createAnthropic({
        apiKey,
        headers: { 'anthropic-dangerous-direct-browser-access': 'true' },
      })(model);
    case 'google':
      return createGoogle({ apiKey })(model);
    case 'groq':
      return createGroq({ apiKey })(model);
    case 'openrouter':
      return createOpenAICompatible({
        name: 'openrouter',
        baseURL: 'https://openrouter.ai/api/v1',
        apiKey,
        includeUsage: true,
      })(model);
  }
}

function activeByok(provider?: ProviderId, model?: string): { provider: ProviderId; model: string; apiKey: string } {
  const settings = readSettings();
  const active = provider ?? settings.provider;
  return {
    provider: active,
    model: model ?? settings.models[active] ?? '',
    apiKey: settings.keys[active] ?? '',
  };
}

export function isByokReady(): boolean {
  const settings = readSettings();
  return Boolean(settings.keys[settings.provider]) && Boolean(settings.models[settings.provider]);
}

interface TutorChatBody {
  system?: string;
  temperature?: number;
  maxOutputTokens?: number;
}

/**
 * In-browser ChatTransport for the static GitHub Pages build: the user's own
 * key is sent by the AI SDK straight to their chosen provider. Nothing goes
 * through a server (there is none) and the key is never logged.
 */
class BrowserChatTransport implements ChatTransport<TutorMessage> {
  async sendMessages(options: {
    trigger: 'submit-message' | 'regenerate-message';
    chatId: string;
    messageId: string | undefined;
    messages: TutorMessage[];
    abortSignal: AbortSignal | undefined;
  } & ChatRequestOptions): Promise<ReadableStream<UIMessageChunk>> {
    const { provider, model, apiKey } = activeByok();
    if (!model) throw new Error('Missing model id. Choose a model in Settings.');
    const body = (options.body ?? {}) as TutorChatBody;
    const result = streamText({
      model: createLanguageModel(provider, model, apiKey),
      system: body.system,
      messages: await convertToModelMessages(options.messages),
      temperature: body.temperature,
      maxOutputTokens: body.maxOutputTokens,
      abortSignal: options.abortSignal,
    });
    return toUIMessageStream({
      stream: result.stream,
      originalMessages: options.messages,
      messageMetadata: ({ part }) =>
        part.type === 'finish'
          ? { totalUsage: part.totalUsage, model, provider }
          : undefined,
      onError: (error) => redact(error instanceof Error ? error.message : 'The provider failed to answer.', apiKey),
    }) as ReadableStream<UIMessageChunk>;
  }

  async reconnectToStream(): Promise<null> {
    return null;
  }
}

export function createChatTransport(): ChatTransport<TutorMessage> {
  return new BrowserChatTransport();
}

export async function testConnection(provider: ProviderId, model: string): Promise<TestResult> {
  const { apiKey } = activeByok(provider, model);
  try {
    const result = await generateText({
      model: createLanguageModel(provider, model, apiKey),
      prompt: 'Reply with the single word: ready',
      maxOutputTokens: 16,
    });
    const text = result.text.trim();
    return {
      ok: true,
      message: text ? `Model replied “${text}”.` : 'Connection succeeded.',
      usage: { inputTokens: result.usage.inputTokens, outputTokens: result.usage.outputTokens },
    };
  } catch (error) {
    return {
      ok: false,
      message: redact(error instanceof Error ? error.message : 'Network error.', apiKey),
    };
  }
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

export async function fetchModels(provider: ProviderId): Promise<ModelInfo[]> {
  const { apiKey } = activeByok(provider);
  try {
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
            headers: {
              'x-api-key': apiKey,
              'anthropic-version': '2023-06-01',
              'anthropic-dangerous-direct-browser-access': 'true',
            },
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
  } catch (error) {
    throw new Error(redact(error instanceof Error ? error.message : 'Could not load models.', apiKey));
  }
}

export async function requestObject<T>(
  kind: ObjectKind,
  input: { system?: string; prompt: string; maxOutputTokens?: number },
): Promise<ObjectResult<T>> {
  const { provider, model, apiKey } = activeByok();
  if (!model) throw new Error('Missing model id. Choose a model in Settings.');
  try {
    const result = await generateObject({
      model: createLanguageModel(provider, model, apiKey),
      schema: OBJECT_SCHEMAS[kind],
      system: input.system,
      prompt: input.prompt,
      maxOutputTokens: input.maxOutputTokens,
    });
    return {
      object: result.object as T,
      usage: { inputTokens: result.usage.inputTokens, outputTokens: result.usage.outputTokens },
    };
  } catch (error) {
    throw new Error(redact(error instanceof Error ? error.message : 'The provider failed to answer.', apiKey));
  }
}
