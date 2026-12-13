'use client';

import { logUsage } from '../db/mutations';
import { readSettings } from '../settings/store';
import type { UsageFeature } from '../db/database';
import { estimateCostUsd, lookupPrice, type TokenUsage } from './pricing';

/** Records one endpoint call locally so the session and lifetime counters stay accurate. */
export async function recordUsage(feature: UsageFeature, usage: TokenUsage): Promise<void> {
  const settings = readSettings();
  const model = settings.byok.model.trim();
  const price = lookupPrice(model, settings.prices);
  const provider = settings.byok.label || new URL(settings.byok.baseUrl || 'https://api.openai.com/v1').hostname;

  await logUsage({
    startedAt: new Date().toISOString(),
    provider,
    model,
    feature,
    inputTokens: usage.inputTokens ?? 0,
    outputTokens: usage.outputTokens ?? 0,
    estCostUsd: estimateCostUsd(usage, price),
  });
}
