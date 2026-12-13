import type { ModelPrice, ProviderId } from '../settings/types';

export interface TokenUsage {
  inputTokens?: number;
  outputTokens?: number;
  totalTokens?: number;
}

/** Prices below were read from the provider's public pricing page on this date. */
export const PRICING_VERIFIED_AT = '2026-12-13';
export const PRICING_SOURCES: Partial<Record<ProviderId, string>> = {
  openai: 'https://developers.openai.com/api/docs/pricing',
  anthropic: 'https://platform.claude.com/docs/en/about-claude/pricing',
};

/**
 * USD per one million tokens, standard (non-batch, short-context) tier.
 * Only ids that appear verbatim on the pricing page are listed; anything else
 * must be entered by the user or reported by the provider's model listing.
 */
const BUNDLED_PRICES: Record<string, ModelPrice> = {
  'openai:gpt-4o-mini': { input: 0.15, output: 0.6 },
  'openai:gpt-4.1-mini': { input: 0.4, output: 1.6 },
  'openai:gpt-4.1': { input: 2, output: 8 },
  'openai:gpt-4o': { input: 2.5, output: 10 },
  'openai:gpt-5.1': { input: 1.25, output: 10 },
  'openai:gpt-5.2': { input: 1.75, output: 14 },
  'openai:gpt-5.4-nano': { input: 0.2, output: 1.25 },
  'openai:gpt-5.4-mini': { input: 0.75, output: 4.5 },
  'openai:gpt-5.4': { input: 2.5, output: 15 },
  'openai:gpt-5.5': { input: 5, output: 30 },
  'openai:gpt-6-luna': { input: 0.1, output: 0.5 },
  'openai:gpt-6.1-terra': { input: 1, output: 5 },
  'openai:gpt-6.1-sol': { input: 2, output: 10 },
  'openai:gpt-6.2-sol': { input: 2, output: 10 },
  'openai:gpt-6.3-astra': { input: 8, output: 40 },
};

export function priceKey(provider: ProviderId, model: string): string {
  return `${provider}:${model}`;
}

/** User overrides win over the bundled table so a wrong or stale price can be corrected. */
export function lookupPrice(
  provider: ProviderId,
  model: string,
  overrides: Record<string, ModelPrice>,
): ModelPrice | null {
  return overrides[priceKey(provider, model)] ?? BUNDLED_PRICES[priceKey(provider, model)] ?? null;
}

export function estimateCostUsd(usage: TokenUsage, price: ModelPrice | null): number {
  if (!price) return 0;
  const input = (usage.inputTokens ?? 0) * price.input;
  const output = (usage.outputTokens ?? 0) * price.output;
  return (input + output) / 1_000_000;
}

export function formatUsd(amount: number): string {
  if (amount === 0) return '$0.00';
  if (amount < 0.01) return `$${amount.toFixed(5)}`;
  return `$${amount.toFixed(2)}`;
}
