'use client';

import { useSessionUsage, useUsageTotals } from '@/lib/db/queries';
import { formatUsd } from '@/lib/ai/pricing';

const numberFormat = new Intl.NumberFormat('en-US');

function Line({ label, tokens, cost }: { label: string; tokens: number; cost: number }) {
  return (
    <div className="flex items-baseline justify-between gap-3 text-xs">
      <span className="text-muted-foreground">{label}</span>
      <span className="tabular-nums">
        {numberFormat.format(tokens)} tokens · {formatUsd(cost)}
      </span>
    </div>
  );
}

export function UsageMeter() {
  const session = useSessionUsage();
  const lifetime = useUsageTotals();

  return (
    <div className="hidden grid gap-0.5 min-[420px]:grid" aria-label="Token usage">
      <Line
        label="This session"
        tokens={session.inputTokens + session.outputTokens}
        cost={session.estCostUsd}
      />
      <Line
        label="All time"
        tokens={lifetime.inputTokens + lifetime.outputTokens}
        cost={lifetime.estCostUsd}
      />
    </div>
  );
}
