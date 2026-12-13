'use client';

import { logUsage } from '../db/mutations';
import { readSettings } from '../settings/store';
import type { UsageFeature } from '../db/database';
import { estimateCostUsd, lookupPrice, type TokenUsage } from './pricing';

/** Records one provider call locally so the session and lifetime counters stay accurate. */
export async function recordUsage(feature: UsageFeature, usage: TokenUsage): Promise<void> {
  const settings = readSettings();
  const model = settings.models[settings.provider] ?? '';
  const price = lookupPrice(settings.provider, model, settings.prices);

  await logUsage({
    startedAt: new Date().toISOString(),
    provider: settings.provider,
    model,
    feature,
    inputTokens: usage.inputTokens ?? 0,
    outputTokens: usage.outputTokens ?? 0,
    estCostUsd: estimateCostUsd(usage, price),
  });
}
