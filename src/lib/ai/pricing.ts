import type { ModelPrice } from '../settings/types';

export interface TokenUsage {
  inputTokens?: number;
  outputTokens?: number;
  totalTokens?: number;
}

/** User-entered price for a model id (USD per million tokens), if set. */
export function lookupPrice(model: string, overrides: Record<string, ModelPrice>): ModelPrice | null {
  if (!model) return null;
  return overrides[model] ?? null;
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
