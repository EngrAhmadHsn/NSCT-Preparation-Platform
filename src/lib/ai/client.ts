'use client';

import {
  convertToModelMessages,
  Output,
  generateText,
  NoObjectGeneratedError,
  streamText,
  toUIMessageStream,
  type ChatRequestOptions,
  type ChatTransport,
  type LanguageModel,
  type UIMessageChunk,
} from 'ai';
import { createOpenAICompatible } from '@ai-sdk/openai-compatible';
import { hasByok, readSettings, useSettings } from '../settings/store';
import type { TutorMessage } from './chat';
import { InvalidQuizBatchError, OBJECT_SCHEMAS, type McqGeneration, type ObjectKind, type PartBJudge } from './schemas';
import { normalizeBaseUrl } from './presets';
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

export function activeEndpoint(): { baseUrl: string; apiKey: string; model: string; label: string } {
  const { byok } = readSettings();
  return {
    baseUrl: normalizeBaseUrl(byok.baseUrl || 'https://api.openai.com/v1'),
    apiKey: byok.apiKey.trim(),
    model: byok.model.trim(),
    label: byok.label || 'Custom',
  };
}

/** One OpenAI-compatible client for every endpoint. Reads settings at call time. */
export function createLanguageModel(baseUrl: string, apiKey: string, model: string): LanguageModel {
  return createOpenAICompatible({
    name: 'byok',
    baseURL: normalizeBaseUrl(baseUrl),
    apiKey: apiKey || undefined,
    includeUsage: true,
    supportsStructuredOutputs: true,
    fetch: (url, init) => fetch(url, { ...init, cache: 'no-store' }),
  })(model);
}

export function useByokReady(): boolean {
  return hasByok(useSettings().byok);
}

interface TutorChatBody {
  system?: string;
  temperature?: number;
  maxOutputTokens?: number;
}

/**
 * In-browser ChatTransport for the static GitHub Pages build: the user's own
 * key is sent by the AI SDK straight to their OpenAI-compatible endpoint.
 * Nothing goes through a server (there is none) and the key is never logged.
 */
class BrowserChatTransport implements ChatTransport<TutorMessage> {
  async sendMessages(options: {
    trigger: 'submit-message' | 'regenerate-message';
    chatId: string;
    messageId: string | undefined;
    messages: TutorMessage[];
    abortSignal: AbortSignal | undefined;
  } & ChatRequestOptions): Promise<ReadableStream<UIMessageChunk>> {
    const { baseUrl, apiKey, model, label } = activeEndpoint();
    if (!model) throw new Error('Missing model id. Choose a model in Settings.');
    if (!baseUrl) throw new Error('Missing base URL. Set your endpoint in Settings.');
    const body = (options.body ?? {}) as TutorChatBody;
    const result = streamText({
      model: createLanguageModel(baseUrl, apiKey, model),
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
          ? { totalUsage: part.totalUsage, model, provider: label }
          : undefined,
      onError: (error) => redact(error instanceof Error ? error.message : 'The endpoint failed to answer.', apiKey),
    }) as ReadableStream<UIMessageChunk>;
  }

  async reconnectToStream(): Promise<null> {
    return null;
  }
}

export function createChatTransport(): ChatTransport<TutorMessage> {
  return new BrowserChatTransport();
}

export async function testConnection(baseUrl: string, apiKey: string, model: string): Promise<TestResult> {
  const secret = apiKey.trim();
  try {
    const result = await generateText({
      model: createLanguageModel(baseUrl, secret, model),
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
      message: redact(error instanceof Error ? error.message : 'Network error.', secret),
    };
  }
}

async function readJson(response: Response): Promise<Record<string, unknown>> {
  const text = await response.text();
  if (!response.ok) {
    let detail = text.slice(0, 300);
    try {
      const parsed = JSON.parse(text) as { error?: { message?: string }; message?: string };
      detail =
        (typeof parsed.error === 'string' ? parsed.error : parsed.error?.message) ?? parsed.message ?? detail;
    } catch {
      // keep raw excerpt
    }
    throw new Error(`Endpoint returned ${response.status}: ${detail}`);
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

/** Lists models from `{baseUrl}/models}` (OpenAI-compatible). Pricing is included when the endpoint reports it. */
export async function fetchModels(baseUrl: string, apiKey: string): Promise<ModelInfo[]> {
  const secret = apiKey.trim();
  const base = normalizeBaseUrl(baseUrl);
  if (!base) throw new Error('Enter a base URL first (e.g. https://api.openai.com/v1).');
  try {
    const data = await readJson(
      await fetch(`${base}/models`, {
        headers: secret ? { Authorization: `Bearer ${secret}` } : {},
        cache: 'no-store',
      }),
    );
    return entries(data)
      .map((entry) => {
        const pricing = (entry.pricing ?? {}) as Record<string, unknown>;
        return {
          id: String(entry.id ?? ''),
          label: typeof entry.name === 'string' ? entry.name : typeof entry.display_name === 'string' ? entry.display_name : undefined,
          inputPerMillion: perMillion(pricing.prompt ?? pricing.input),
          outputPerMillion: perMillion(pricing.completion ?? pricing.output),
        };
      })
      .filter((m) => m.id)
      .sort((a, b) => a.id.localeCompare(b.id));
  } catch (error) {
    throw new Error(redact(error instanceof Error ? error.message : 'Could not load models.', secret));
  }
}

type StructuredInput = { system?: string; prompt: string; maxOutputTokens?: number; signal?: AbortSignal };
export function requestObject(kind: 'mcq', input: StructuredInput): Promise<ObjectResult<McqGeneration>>;
export function requestObject(kind: 'partb-judge', input: StructuredInput): Promise<ObjectResult<PartBJudge>>;
export async function requestObject(kind: ObjectKind, input: StructuredInput): Promise<ObjectResult<McqGeneration | PartBJudge>> {
  const { baseUrl, apiKey, model } = activeEndpoint();
  if (!model) throw new Error('Missing model id. Choose a model in Settings.');
  if (!baseUrl) throw new Error('Missing base URL. Set your endpoint in Settings.');
  try {
    const result = await generateText({
      model: createLanguageModel(baseUrl, apiKey, model),
      output: Output.object<McqGeneration | PartBJudge>({ schema: OBJECT_SCHEMAS[kind], name: kind === 'mcq' ? 'nsct_quiz' : 'part_b_judgement' }),
      system: input.system,
      prompt: input.prompt,
      maxOutputTokens: input.maxOutputTokens,
      ...(kind === 'mcq' ? { temperature: 0.8, maxRetries: 0, abortSignal: input.signal,
        providerOptions: { openaiCompatible: { strictJsonSchema: true } } } : {}),
    });
    if (kind === 'mcq' && result.finishReason !== 'stop') throw new Error('The model did not complete the quiz response. No quiz was served.');
    return {
      object: result.output,
      usage: { inputTokens: result.usage.inputTokens, outputTokens: result.usage.outputTokens },
    };
  } catch (error) {
    if (kind === 'mcq') {
      input.signal?.throwIfAborted();
      if (NoObjectGeneratedError.isInstance(error)) {
        if (error.finishReason === 'content-filter') throw new Error('The model declined this request. No quiz was served.');
        throw new InvalidQuizBatchError('The response was incomplete or did not match the question schema. Return complete JSON with four distinct choices.');
      }
      throw new Error('The quiz request failed. Check your connection, key, and model support for strict JSON Schema and temperature 0.8. No quiz was served.');
    }
    throw new Error(redact(error instanceof Error ? error.message : 'The endpoint failed to answer.', apiKey));
  }
}
