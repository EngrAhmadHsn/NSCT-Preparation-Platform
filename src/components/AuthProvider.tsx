'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  fetchLearningSnapshot, fetchProfile, getSupabase, hasCloudConfig, signInWithGoogle, signOut,
  updateProfile, upsertProfile, type Profile, type ProfilePatch,
} from '@/lib/supabase';
import { LearningSync } from './LearningSync';
import { MockSync } from './MockSync';

type Snapshot = Awaited<ReturnType<typeof fetchLearningSnapshot>>;
const emptySnapshot: Snapshot = { cloudRollups: [], cloudCoveredIds: new Set() };
type AuthValue = Snapshot & {
  user: User | null; profile: Profile | null; loading: boolean; configured: boolean;
  signInWithGoogle: typeof signInWithGoogle; signOut: typeof signOut; updateProfile: (patch: ProfilePatch) => Promise<void>;
};
const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null | undefined>(hasCloudConfig ? undefined : null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [snapshot, setSnapshot] = useState<{ ownerId: string; data: Snapshot }>();
  const generation = useRef(0);
  const ownerId = user?.id;
  const currentProfile = profile?.id === ownerId ? profile : null;

  useEffect(() => {
    const client = getSupabase();
    if (!client) return;
    let active = true;
    let received = false;
    const { data: { subscription } } = client.auth.onAuthStateChange((_event, session) => {
      received = true;
      if (active) setUser(session?.user ?? null);
    });
    void client.auth.getSession().then(({ data }) => {
      if (active && !received) setUser(data.session?.user ?? null);
    }).catch(() => { if (active && !received) setUser(null); });
    return () => { active = false; subscription.unsubscribe(); };
  }, []);

  const refresh = useCallback(async () => {
    if (!ownerId) return;
    const current = ++generation.current;
    try {
      const data = await fetchLearningSnapshot(ownerId);
      if (generation.current === current) setSnapshot({ ownerId, data });
    } catch { /* Keep the last consistent snapshot when offline. */ }
  }, [ownerId]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    async function load(account: User) {
      const result = await fetchProfile(account.id) ?? await upsertProfile(account);
      if (active) setProfile(result);
    }
    function connect() {
      if (!user) return;
      void load(user).catch(() => { /* Retry the profile on reconnect. */ });
      void refresh();
    }
    connect();
    window.addEventListener('online', connect);
    return () => { active = false; window.removeEventListener('online', connect); };
  }, [user, refresh]);

  const evidence = snapshot && snapshot.ownerId === ownerId ? snapshot.data : emptySnapshot;
  return <AuthContext.Provider value={{ ...evidence, profile: currentProfile, user: user ?? null, loading: user === undefined, configured: hasCloudConfig,
    signInWithGoogle, signOut, updateProfile: async patch => {
      if (!ownerId) throw new Error('Sign in to update your profile.');
      const result = await updateProfile(ownerId, patch);
      setProfile(previous => previous?.id === ownerId ? result : previous);
    },
  }}>
    {children}
    {currentProfile && ownerId && <MockSync key={ownerId} />}
    {currentProfile && ownerId && <LearningSync key={`practice:${ownerId}`} ownerId={ownerId} refresh={refresh} />}
  </AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider.');
  return value;
}
