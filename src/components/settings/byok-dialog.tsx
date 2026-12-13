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
import { lookupPrice } from '@/lib/ai/pricing';
import { ENDPOINT_PRESETS, isHttpsUrl, normalizeBaseUrl, presetByBaseUrl } from '@/lib/ai/presets';
import { updateSettings, useSettings } from '@/lib/settings/store';

type TestState = { baseUrl: string; model: string; status: 'running' | 'ok' | 'error'; message: string };

export function ByokDialog({ triggerLabel = 'API key & model' }: { triggerLabel?: string }) {
  const settings = useSettings();
  const { baseUrl, apiKey, model, label } = settings.byok;
  const override = lookupPrice(model, settings.prices);
  const preset = presetByBaseUrl(baseUrl);

  const [revealed, setRevealed] = useState(false);
  const [loaded, setLoaded] = useState<{ baseUrl: string; models: ModelInfo[] } | null>(null);
  const [loadState, setLoadState] = useState<{ baseUrl: string; status: 'running' | 'error'; message: string } | null>(null);
  const [test, setTest] = useState<TestState | null>(null);

  const modelOptions = loaded && normalizeBaseUrl(loaded.baseUrl) === normalizeBaseUrl(baseUrl) ? loaded.models : [];
  const suggestions = modelOptions.length > 0 ? modelOptions.map((entry) => entry.id) : (preset?.suggestedModels ?? []);
  const baseUrlValid = isHttpsUrl(baseUrl);

  function setBaseUrl(value: string): void {
    updateSettings((previous) => ({ ...previous, byok: { ...previous.byok, baseUrl: value } }));
  }

  function setKey(value: string): void {
    updateSettings((previous) => ({ ...previous, byok: { ...previous.byok, apiKey: value } }));
  }

  function setModel(value: string): void {
    updateSettings((previous) => {
      const info = modelOptions.find((entry) => entry.id === value);
      const next = { ...previous, byok: { ...previous.byok, model: value } };
      if (info?.inputPerMillion !== undefined && info.outputPerMillion !== undefined) {
        next.prices = {
          ...previous.prices,
          [value]: { input: info.inputPerMillion, output: info.outputPerMillion },
        };
      }
      return next;
    });
  }

  function setLabel(value: string): void {
    updateSettings((previous) => ({ ...previous, byok: { ...previous.byok, label: value } }));
  }

  function applyPreset(presetId: string): void {
    const next = ENDPOINT_PRESETS.find((p) => p.id === presetId);
    if (!next) return;
    updateSettings((previous) => ({
      ...previous,
      byok: {
        ...previous.byok,
        baseUrl: next.baseUrl || previous.byok.baseUrl,
        label: next.id === 'custom' ? previous.byok.label || 'Custom' : next.label,
        model: next.suggestedModels[0] ?? previous.byok.model,
      },
    }));
  }

  function setPrice(field: 'input' | 'output', raw: string): void {
    const amount = Number(raw);
    updateSettings((previous) => {
      const prices = { ...previous.prices };
      if (!raw.trim() || !Number.isFinite(amount) || amount < 0 || !model.trim()) {
        delete prices[model.trim()];
        return { ...previous, prices };
      }
      const current = prices[model.trim()] ?? { input: 0, output: 0 };
      prices[model.trim()] = { ...current, [field]: amount };
      return { ...previous, prices };
    });
  }

  async function loadModels(): Promise<void> {
    setLoadState({ baseUrl, status: 'running', message: '' });
    try {
      const models = await fetchModels(baseUrl, apiKey);
      setLoaded({ baseUrl, models });
      setLoadState(null);
    } catch (error) {
      setLoadState({
        baseUrl,
        status: 'error',
        message: error instanceof Error ? error.message : 'Could not load models.',
      });
    }
  }

  async function runTest(): Promise<void> {
    setTest({ baseUrl, model, status: 'running', message: '' });
    const result = await testConnection(baseUrl, apiKey, model);
    setTest({ baseUrl, model, status: result.ok ? 'ok' : 'error', message: result.message });
  }

  const showTest = test !== null && test.baseUrl === baseUrl && test.model === model;
  const showLoadState = loadState !== null && loadState.baseUrl === baseUrl;
  const loadStatus = showLoadState ? loadState.status : null;
  const testStatus = showTest ? test.status : null;
  const ready = baseUrlValid && Boolean(apiKey.trim()) && Boolean(model.trim());

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          {triggerLabel}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Bring your own API endpoint</DialogTitle>
          <DialogDescription>
            Any OpenAI-compatible endpoint works: paste a base URL, your API key, and a model id. Requests go
            directly from this browser to that endpoint — there is no server in between, and the key is never
            stored anywhere else.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-2">
          <Label htmlFor="byok-preset">Preset (optional)</Label>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Endpoint preset">
            {ENDPOINT_PRESETS.map((p) => (
              <Button
                key={p.id}
                size="sm"
                variant={preset?.id === p.id ? 'default' : 'outline'}
                aria-pressed={preset?.id === p.id}
                onClick={() => applyPreset(p.id)}
              >
                {p.label}
              </Button>
            ))}
          </div>
        </div>

        <div className="grid gap-2">
          <Label htmlFor="byok-base-url">Base URL</Label>
          <Input
            id="byok-base-url"
            type="url"
            autoComplete="off"
            spellCheck={false}
            placeholder="https://api.openai.com/v1"
            value={baseUrl}
            onChange={(event) => setBaseUrl(event.target.value)}
            aria-invalid={!baseUrlValid}
          />
          <p className="text-xs text-muted-foreground">
            The API root, e.g. <code>https://api.openai.com/v1</code>, <code>https://api.groq.com/openai/v1</code> or
            your own gateway. A trailing <code>/chat/completions</code> is stripped.
          </p>
          {!baseUrlValid ? <p className="text-xs text-destructive">Enter a valid http(s) base URL.</p> : null}
        </div>

        <div className="grid gap-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="byok-key">API key</Label>
            {preset?.keyUrl ? (
              <a
                className="text-xs text-primary underline-offset-4 hover:underline"
                href={preset.keyUrl}
                target="_blank"
                rel="noreferrer"
              >
                Create a key
              </a>
            ) : null}
          </div>
          <div className="flex gap-2">
            <Input
              id="byok-key"
              type={revealed ? 'text' : 'password'}
              autoComplete="off"
              spellCheck={false}
              placeholder="sk-..."
              value={apiKey}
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
            <Button variant="ghost" size="sm" onClick={loadModels} disabled={loadStatus === 'running' || !baseUrlValid}>
              {loadStatus === 'running' ? <Loader2 className="animate-spin" /> : <RefreshCw />}
              Load models
            </Button>
          </div>
          <Input
            id="byok-model"
            list="byok-model-options"
            autoComplete="off"
            spellCheck={false}
            placeholder="e.g. gpt-4o-mini"
            value={model}
            onChange={(event) => setModel(event.target.value)}
          />
          <datalist id="byok-model-options">
            {suggestions.map((id) => (
              <option key={id} value={id} />
            ))}
          </datalist>
          <p className="text-xs text-muted-foreground">
            Cheap chat models are enough for tutoring and quiz generation. Loading fetches <code>{'{baseUrl}'}/models</code>.
          </p>
          {loadStatus === 'error' ? <p className="text-xs text-destructive">{loadState?.message}</p> : null}
        </div>

        <div className="grid gap-2">
          <Label htmlFor="byok-label">Label (optional, shown in the header)</Label>
          <Input
            id="byok-label"
            autoComplete="off"
            spellCheck={false}
            placeholder="e.g. OpenAI, Groq, My gateway"
            value={label}
            onChange={(event) => setLabel(event.target.value)}
          />
        </div>

        <Separator />

        <div className="grid gap-2">
          <Label>Cost estimate (USD per million tokens, optional)</Label>
          <div className="grid grid-cols-2 gap-2">
            <div className="grid gap-1">
              <Label htmlFor="byok-price-in" className="text-xs text-muted-foreground">
                Input
              </Label>
              <Input
                id="byok-price-in"
                inputMode="decimal"
                placeholder="unknown"
                value={override?.input ?? ''}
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
                value={override?.output ?? ''}
                onChange={(event) => setPrice('output', event.target.value)}
              />
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            {override
              ? 'Using the price you entered for this model.'
              : 'No price for this model yet; enter one to see cost estimates, or load models from an endpoint that reports pricing.'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button onClick={runTest} disabled={!ready || testStatus === 'running'}>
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
