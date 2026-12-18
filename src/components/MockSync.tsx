'use client';

import { useEffect } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { db } from '@/lib/db/database';
import { submitMockAttempt } from '@/lib/supabase';

const savedEvent = 'nsct:mock-saved';

export function notifyMockSaved(clientAttemptId: string) {
  window.dispatchEvent(new CustomEvent(savedEvent, { detail: clientAttemptId }));
}

export function MockSync() {
  const { user } = useAuth();
  const ownerId = user?.id;
  useEffect(() => {
    if (!ownerId) return;
    let active = true;
    const inFlight = new Set<string>();

    async function submit(id: string) {
      if (!active || !ownerId || inFlight.has(id)) return;
      inFlight.add(id);
      const send = async () => {
        const row = await db.mockSubmissions.get(id);
        if (!active || row?.ownerId !== ownerId || row.attempt.client_attempt_id !== id) return;
        await submitMockAttempt(ownerId, row.attempt);
        await db.mockSubmissions.delete(id);
      };
      try {
        if (navigator.locks) {
          await navigator.locks.request(`nsct:mock:${id}`, { ifAvailable: true }, lock => lock ? send() : undefined);
        } else await send();
      } catch {
        // Keep the same idempotency key until an explicit reconnect or reload.
      } finally {
        inFlight.delete(id);
      }
    }

    const saved = (event: Event) => void submit((event as CustomEvent<string>).detail);
    const retry = () => {
      void db.mockSubmissions.where('ownerId').equals(ownerId).primaryKeys().then(async ids => {
        for (const id of ids) await submit(id);
      }).catch(() => { /* Local storage may be temporarily unavailable. */ });
    };
    window.addEventListener(savedEvent, saved);
    window.addEventListener('online', retry);
    retry();
    return () => {
      active = false;
      window.removeEventListener(savedEvent, saved);
      window.removeEventListener('online', retry);
    };
  }, [ownerId]);
  return null;
}
