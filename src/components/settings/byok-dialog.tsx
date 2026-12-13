'use client';

import { Eye, EyeOff, Loader2, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { fetchModels, testConnection, type ModelInfo } from '@/lib/ai/client';
import { PRICING_SOURCES, PRICING_VERIFIED_AT, lookupPrice, priceKey } from '@/lib/ai/pricing';
import { PROVIDER_ORDER, PROVIDERS } from '@/lib/ai/providers';
import { updateSettings, useSettings } from '@/lib/settings/store';
import type { ProviderId } from '@/lib/settings/types';

type TestState = { provider: ProviderId; model: string; status: 'running' | 'ok' | 'error'; message: string };

export function ByokDialog({ triggerLabel = 'API key & model' }: { triggerLabel?: string }) {
  const settings = useSettings();
  const provider = settings.provider;
  const definition = PROVIDERS[provider];
  const model = settings.models[provider] ?? '';
  const key = settings.keys[provider] ?? '';
  const override = settings.prices[priceKey(provider, model)];
  const knownPrice = lookupPrice(provider, model, settings.prices);

  const [revealed, setRevealed] = useState(false);
  const [loaded, setLoaded] = useState<{ provider: ProviderId; models: ModelInfo[] } | null>(null);
  const [loadState, setLoadState] = useState<{ provider: ProviderId; status: 'running' | 'error'; message: string } | null>(
    null,
  );
  const [test, setTest] = useState<TestState | null>(null);

  const modelOptions = loaded?.provider === provider ? loaded.models : [];
  const suggestions = modelOptions.length > 0 ? modelOptions.map((entry) => entry.id) : definition.suggestedModels;

  function setProvider(next: ProviderId): void {
    updateSettings({ provider: next });
  }

  function setKey(value: string): void {
    updateSettings((previous) => ({ ...previous, keys: { ...previous.keys, [provider]: value } }));
  }

  function setModel(value: string): void {
    updateSettings((previous) => {
      const info = modelOptions.find((entry) => entry.id === value);
      const next = { ...previous, models: { ...previous.models, [provider]: value } };
      if (info?.inputPerMillion !== undefined && info.outputPerMillion !== undefined) {
        next.prices = {
          ...previous.prices,
          [priceKey(provider, value)]: { input: info.inputPerMillion, output: info.outputPerMillion },
        };
      }
      return next;
    });
  }

  function setPrice(field: 'input' | 'output', raw: string): void {
    const amount = Number(raw);
    updateSettings((previous) => {
      const id = priceKey(provider, model);
      const prices = { ...previous.prices };
      if (!raw.trim() || !Number.isFinite(amount) || amount < 0) {
        delete prices[id];
        return { ...previous, prices };
      }
      const current = prices[id] ?? knownPrice ?? { input: 0, output: 0 };
      prices[id] = { ...current, [field]: amount };
      return { ...previous, prices };
    });
  }

  async function loadModels(): Promise<void> {
    setLoadState({ provider, status: 'running', message: '' });
    try {
      const models = await fetchModels(provider);
      setLoaded({ provider, models });
      setLoadState(null);
    } catch (error) {
      setLoadState({
        provider,
        status: 'error',
        message: error instanceof Error ? error.message : 'Could not load models.',
      });
    }
  }

  async function runTest(): Promise<void> {
    setTest({ provider, model, status: 'running', message: '' });
    const result = await testConnection(provider, model);
    setTest({ provider, model, status: result.ok ? 'ok' : 'error', message: result.message });
  }

  const showTest = test !== null && test.provider === provider && test.model === model;
  const showLoadState = loadState !== null && loadState.provider === provider;
  const loadStatus = showLoadState ? loadState.status : null;
  const testStatus = showTest ? test.status : null;

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          {triggerLabel}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Bring your own API key</DialogTitle>
          <DialogDescription>
            Your key stays in this browser. Each request goes directly from your browser to {definition.label} —
            there is no server in between, and nothing is stored or logged anywhere else.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Provider">
          {PROVIDER_ORDER.map((id) => (
            <Button
              key={id}
              size="sm"
              variant={id === provider ? 'default' : 'outline'}
              aria-pressed={id === provider}
              onClick={() => setProvider(id)}
            >
              {PROVIDERS[id].label}
            </Button>
          ))}
        </div>

        <div className="grid gap-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="byok-key">{definition.label} API key</Label>
            <a
              className="text-xs text-primary underline-offset-4 hover:underline"
              href={definition.keyUrl}
              target="_blank"
              rel="noreferrer"
            >
              Create a key
            </a>
          </div>
          <div className="flex gap-2">
            <Input
              id="byok-key"
              type={revealed ? 'text' : 'password'}
              autoComplete="off"
              spellCheck={false}
              placeholder={definition.keyPlaceholder}
              value={key}
              onChange={(event) => setKey(event.target.value)}
            />
            <Button
              variant="outline"
              size="icon"
              aria-label={revealed ? 'Hide key' : 'Show key'}
              onClick={() => setRevealed((previous) => !previous)}
            >
              {revealed ? <EyeOff /> : <Eye />}
            </Button>
          </div>
        </div>

        <div className="grid gap-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="byok-model">Model id</Label>
            <Button variant="ghost" size="sm" onClick={loadModels} disabled={loadStatus === 'running'}>
              {loadStatus === 'running' ? <Loader2 className="animate-spin" /> : <RefreshCw />}
              Load models
            </Button>
          </div>
          <Input
            id="byok-model"
            list="byok-model-options"
            autoComplete="off"
            spellCheck={false}
            placeholder={definition.defaultModel ?? 'e.g. model-id from the provider docs'}
            value={model}
            onChange={(event) => setModel(event.target.value)}
          />
          <datalist id="byok-model-options">
            {suggestions.map((id) => (
              <option key={id} value={id} />
            ))}
          </datalist>
          <p className="text-xs text-muted-foreground">{definition.notes}</p>
          {loadStatus === 'error' ? <p className="text-xs text-destructive">{loadState?.message}</p> : null}
        </div>

        <Separator />

        <div className="grid gap-2">
          <Label>Cost estimate (USD per million tokens)</Label>
          <div className="grid grid-cols-2 gap-2">
            <div className="grid gap-1">
              <Label htmlFor="byok-price-in" className="text-xs text-muted-foreground">
                Input
              </Label>
              <Input
                id="byok-price-in"
                inputMode="decimal"
                placeholder="unknown"
                value={override?.input ?? knownPrice?.input ?? ''}
                onChange={(event) => setPrice('input', event.target.value)}
              />
            </div>
            <div className="grid gap-1">
              <Label htmlFor="byok-price-out" className="text-xs text-muted-foreground">
                Output
              </Label>
              <Input
                id="byok-price-out"
                inputMode="decimal"
                placeholder="unknown"
                value={override?.output ?? knownPrice?.output ?? ''}
                onChange={(event) => setPrice('output', event.target.value)}
              />
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            {override
              ? 'Using the price you entered.'
              : knownPrice
                ? `Bundled price verified on ${PRICING_VERIFIED_AT}${
                    PRICING_SOURCES[provider] ? ` from ${new URL(PRICING_SOURCES[provider]).hostname}` : ''
                  }.`
                : 'No price for this model yet; enter one to see cost estimates.'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button onClick={runTest} disabled={!key || !model || testStatus === 'running'}>
            {testStatus === 'running' ? <Loader2 className="animate-spin" /> : null}
            Test connection
          </Button>
          {showTest && testStatus !== 'running' ? (
            <p className={testStatus === 'ok' ? 'text-sm text-success' : 'text-sm text-destructive'}>{test.message}</p>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
