import type { ProviderId } from '../../settings/types';
import { isProviderId } from '../providers';

export interface ByokContext {
  provider: ProviderId;
  model: string;
  apiKey: string;
}

export class ByokError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'ByokError';
  }
}

/**
 * The key travels only in this request's headers. It is never logged, stored
 * or forwarded anywhere except the provider call itself.
 */
export function readByok(request: Request): ByokContext {
  const context = readProviderKey(request);
  if (!context.model) throw new ByokError('Missing model id. Choose a model in Settings.', 400);
  return { ...context, model: context.model };
}

/** Used by endpoints that must work before a model has been chosen. */
export function readProviderKey(request: Request): Omit<ByokContext, 'model'> & { model: string } {
  const provider = request.headers.get('x-nsct-provider') ?? '';
  const model = (request.headers.get('x-nsct-model') ?? '').trim();
  const apiKey = (request.headers.get('x-nsct-key') ?? '').trim();

  if (!isProviderId(provider)) throw new ByokError('Unsupported provider.', 400);
  if (!apiKey && provider !== 'openrouter') {
    throw new ByokError('Missing API key. Add your key in Settings.', 401);
  }

  return { provider, model, apiKey };
}

/** Keeps the proxy from being used as an open relay for other sites' scripts. */
export function assertSameOrigin(request: Request): void {
  const origin = request.headers.get('origin');
  const host = request.headers.get('host');
  if (!origin || !host) return;
  let originHost: string;
  try {
    originHost = new URL(origin).host;
  } catch {
    throw new ByokError('Malformed Origin header.', 403);
  }
  if (originHost !== host) throw new ByokError('Cross-origin request rejected.', 403);
}

export function redact(text: string, secret: string): string {
  return secret ? text.split(secret).join('***') : text;
}

export function jsonResponse(body: unknown, status = 200): Response {
  return Response.json(body, {
    status,
    headers: { 'Cache-Control': 'no-store, max-age=0' },
  });
}

export function errorResponse(error: unknown, secret = ''): Response {
  if (error instanceof ByokError) return jsonResponse({ error: error.message }, error.status);
  const raw = error instanceof Error ? error.message : 'Unexpected error.';
  return jsonResponse({ error: redact(raw, secret) }, 502);
}
