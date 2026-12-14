'use client';

import { Eye, EyeOff } from 'lucide-react';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { ModelInfo, TestResult } from '@/lib/ai/client';
import { ENDPOINT_PRESETS, isHttpsUrl, normalizeBaseUrl, presetByBaseUrl } from '@/lib/ai/presets';
import { updateSettings, useSettings } from '@/lib/settings/store';
import { DEFAULT_BYOK, type ByokSettings } from '@/lib/settings/types';

export function ByokDialog({ triggerLabel = 'API key & model' }: { triggerLabel?: string }) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger ref={trigger} asChild>
        <Button type="button" variant="outline" size="sm">{triggerLabel}</Button>
      </DialogTrigger>
      <DialogContent className="max-w-md" onCloseAutoFocus={(event) => {
        if (!trigger.current?.isConnected) {
          event.preventDefault();
          document.getElementById('main')?.focus();
        }
      }}>
        <DialogHeader className="pr-8">
          <DialogTitle>API key &amp; model</DialogTitle>
          <DialogDescription>Your key is stored in this browser and sent directly to the OpenAI-compatible endpoint you choose.</DialogDescription>
        </DialogHeader>
        <ConnectionForm onSave={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

function ConnectionForm({ onSave }: { onSave: () => void }) {
  const { byok: saved, prices } = useSettings();
  const [draft, setDraft] = useState(saved);
  const [custom, setCustom] = useState(() => !presetByBaseUrl(saved.baseUrl));
  const [revealed, setRevealed] = useState(false);
  const [models, setModels] = useState<ModelInfo[]>([]);
  const [pending, setPending] = useState<'models' | 'test' | null>(null);
  const [notice, setNotice] = useState<Pick<TestResult, 'ok' | 'message'> | null>(null);
  const revision = useRef(0);
  const id = useId();
  const { baseUrl, apiKey, model } = draft;
  const preset = custom ? undefined : presetByBaseUrl(baseUrl);
  const validUrl = isHttpsUrl(baseUrl);
  const urlError = baseUrl.trim() !== '' && !validUrl;
  const modelId = model.trim();
  const ready = validUrl && Boolean(apiKey.trim()) && Boolean(modelId);
  const suggestions = models.length ? models.map((entry) => entry.id) : preset?.suggestedModels ?? [];
  const modelInfo = models.find((entry) => entry.id === modelId);
  const inputPrice = prices[modelId]?.input ?? modelInfo?.inputPerMillion;
  const outputPrice = prices[modelId]?.output ?? modelInfo?.outputPerMillion;

  useEffect(() => () => { revision.current++; }, []);

  function edit(patch: Partial<ByokSettings>) {
    revision.current++;
    setNotice(null);
    setPending(null);
    if ('baseUrl' in patch || 'apiKey' in patch) setModels([]);
    setDraft({ ...draft, ...patch });
  }

  function chooseProvider(providerId: string) {
    const next = ENDPOINT_PRESETS.find((entry) => entry.id === providerId);
    if (!next) return;
    const savedId = presetByBaseUrl(saved.baseUrl)?.id ?? 'custom';
    setCustom(next.id === 'custom');
    setRevealed(false);
    edit(next.id === savedId ? saved : {
      baseUrl: next.baseUrl, apiKey: '', model: next.suggestedModels[0] ?? '', label: next.id === 'custom' ? 'Custom' : next.label,
    });
  }

  function changeUrl(value: string) {
    const changedOrigin = validUrl && (!isHttpsUrl(value) || new URL(baseUrl).origin !== new URL(value).origin);
    edit({ baseUrl: value, apiKey: changedOrigin ? '' : apiKey });
  }

  async function check(action: 'models' | 'test') {
    const current = ++revision.current;
    setPending(action);
    setNotice(null);
    try {
      const { fetchModels, testConnection } = await import('@/lib/ai/client');
      if (current !== revision.current) return;
      if (action === 'models') {
        const items = await fetchModels(baseUrl, apiKey);
        if (current !== revision.current) return;
        setModels(items);
        setNotice({ ok: true, message: items.length ? `${items.length} ${items.length === 1 ? 'model' : 'models'} available. Type a model ID to filter.` : 'No models listed. Enter the model ID manually.' });
      } else {
        const result = await testConnection(baseUrl, apiKey, modelId);
        if (current === revision.current) setNotice(result);
      }
    } catch (error) {
      if (current === revision.current) setNotice({ ok: false, message: error instanceof Error ? error.message : 'Could not reach the endpoint.' });
    } finally {
      if (current === revision.current) setPending(null);
    }
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    event.stopPropagation();
    if (!validUrl || (apiKey.trim() && !modelId)) return;
    const data = new FormData(event.currentTarget);
    const input = data.get('inputPrice');
    const output = data.get('outputPrice');
    updateSettings((previous) => {
      const nextPrices = { ...previous.prices };
      if (modelId && (input || output)) nextPrices[modelId] = { input: Number(input), output: Number(output) };
      else if (modelId) delete nextPrices[modelId];
      return { ...previous, byok: { baseUrl: normalizeBaseUrl(baseUrl), apiKey: apiKey.trim(), model: modelId, label: draft.label.trim() }, prices: nextPrices };
    });
    onSave();
  }

  return (
    <form className="grid min-w-0 gap-4" onSubmit={save}>
      <div className="grid gap-1">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor={`${id}-provider`}>{custom ? 'Base URL' : 'Provider'}</Label>
          <Button type="button" variant="link" size="sm" className="px-1" onClick={() => chooseProvider(custom ? (presetByBaseUrl(saved.baseUrl) ?? presetByBaseUrl(DEFAULT_BYOK.baseUrl))!.id : 'custom')}>
            {custom ? 'Use a preset' : 'Custom endpoint'}
          </Button>
        </div>
        {custom ? (
          <Input key="url" id={`${id}-provider`} type="url" autoFocus required autoComplete="off" spellCheck={false}
            value={baseUrl} onChange={(event) => changeUrl(event.target.value)} placeholder="https://your-provider.example/v1"
            aria-invalid={urlError || undefined} aria-describedby={urlError ? `${id}-url-error` : undefined} />
        ) : (
          <select id={`${id}-provider`} autoFocus className="min-h-11 w-full min-w-0 rounded-md border border-input bg-card px-3 text-base"
            value={preset?.id} onChange={(event) => chooseProvider(event.target.value)}>
            {ENDPOINT_PRESETS.map((entry) => <option key={entry.id} value={entry.id}>{entry.label}</option>)}
          </select>
        )}
        {urlError ? <p id={`${id}-url-error`} className="text-sm text-destructive">Enter an HTTP or HTTPS base URL.</p> : null}
      </div>

      <div className="grid gap-1">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor={`${id}-key`}>API key</Label>
          {preset?.keyUrl ? <a href={preset.keyUrl} target="_blank" rel="noreferrer" aria-label={`Create a key at ${preset.label} (opens in a new tab)`}
            className="inline-flex min-h-11 items-center text-sm text-primary underline underline-offset-4">Create a key</a> : null}
        </div>
        <div className="relative">
          <Input id={`${id}-key`} type={revealed ? 'text' : 'password'} autoComplete="off" spellCheck={false}
            value={apiKey} onChange={(event) => edit({ apiKey: event.target.value })} placeholder="Paste API key" className="pr-12" />
          <Button type="button" variant="ghost" size="icon" className="absolute inset-y-0 right-0" aria-label={revealed ? 'Hide API key' : 'Show API key'} onClick={() => setRevealed(!revealed)}>
            {revealed ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
          </Button>
        </div>
      </div>

      <div className="grid gap-1">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor={`${id}-model`}>Model ID</Label>
          <Button type="button" variant="link" size="sm" className="px-1" disabled={!validUrl || pending !== null} onClick={() => void check('models')}>
            {pending === 'models' ? 'Loading…' : 'Load models'}
          </Button>
        </div>
        <Input id={`${id}-model`} list={`${id}-models`} required={Boolean(apiKey.trim())} autoComplete="off" spellCheck={false}
          value={model} onChange={(event) => edit({ model: event.target.value })} placeholder="Enter model ID" />
        <datalist id={`${id}-models`}>{suggestions.map((value) => <option key={value} value={value} />)}</datalist>
      </div>

      <details className="border-y border-border">
        <summary className="min-h-11 cursor-pointer content-center text-sm font-medium">Advanced settings</summary>
        <div className="grid gap-3 pb-4 pt-1">
          <div className="grid gap-2">
            <Label htmlFor={`${id}-label`}>Display name</Label>
            <Input id={`${id}-label`} value={draft.label} onChange={(event) => setDraft({ ...draft, label: event.target.value })} />
          </div>
          <fieldset key={`${modelId}:${inputPrice}:${outputPrice}`} disabled={!modelId} className="min-w-0">
            <legend className="mb-2 text-sm text-muted-foreground">Optional pricing · USD per million tokens</legend>
            <div className="grid grid-cols-2 gap-2">
              <div className="grid gap-2"><Label htmlFor={`${id}-in`}>Input</Label><Input id={`${id}-in`} name="inputPrice" type="number" inputMode="decimal" min="0" step="any" defaultValue={inputPrice ?? ''} /></div>
              <div className="grid gap-2"><Label htmlFor={`${id}-out`}>Output</Label><Input id={`${id}-out`} name="outputPrice" type="number" inputMode="decimal" min="0" step="any" defaultValue={outputPrice ?? ''} /></div>
            </div>
          </fieldset>
        </div>
      </details>

      {notice ? <p role={notice.ok ? 'status' : 'alert'} className={`wrap-anywhere text-sm ${notice.ok ? 'text-success' : 'text-destructive'}`}>{notice.message}</p> : null}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button type="button" variant="outline" size="sm" disabled={!ready || pending !== null} onClick={() => void check('test')}>
          {pending === 'test' ? 'Testing…' : 'Test connection'}
        </Button>
        <div className="ml-auto flex gap-1">
          <DialogClose asChild><Button type="button" variant="ghost" size="sm">Cancel</Button></DialogClose>
          <Button type="submit" size="sm" disabled={!validUrl || (Boolean(apiKey.trim()) && !modelId)}>Save</Button>
        </div>
      </div>
    </form>
  );
}
