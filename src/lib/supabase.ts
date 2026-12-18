'use client';

import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import { wilsonLowerBound, type AdaptiveRollup } from './quiz/adaptive';
import { withBase } from './content/client';

export type Profile = {
  id: string;
  full_name: string;
  avatar_url: string | null;
  roll_no: string | null;
  show_roll_no_publicly: boolean;
  programme: string | null;
  updated_at: string;
};
export type ProfilePatch = Pick<Profile, 'programme' | 'roll_no' | 'show_roll_no_publicly'>;
const profileColumns = 'id,full_name,avatar_url,roll_no,show_roll_no_publicly,programme,updated_at';

export type LearningAttemptSubmission = {
  client_attempt_id: string;
  mode: 'practice' | 'ai' | 'review';
  source: 'bank' | 'ai' | 'starter' | 'review';
  course_id: string | null;
  programme: string | null;
  is_adaptive: boolean;
  started_at: string;
  finished_at: string;
  imported: boolean;
  import_batch_id: string | null;
};

export type LearningItemSubmission = {
  question_id: string;
  course_id: string;
  section: 'I' | 'II' | 'unknown';
  programme: string | null;
  bloom_level: string;
  competency: string;
  clo_code: string;
  difficulty_estimate: 'easy' | 'medium' | 'hard' | 'unknown';
  is_artifact_review: boolean;
  correct: boolean;
  response_ms: number | null;
  review_rating: number | null;
  answer_sequence: number;
};

export type FeedbackSubmission = {
  user_id: string | null;
  category: 'wrong_answer' | 'broken_ui' | 'too_easy_or_out_of_scope' | 'other';
  course_code: string | null;
  question_id: string | null;
  question_preview: string | null;
  page_url: string;
  notes: string | null;
  device_info: string;
};

const eventNames = ['page_view', 'mock_started', 'mock_completed', 'card_shared', 'feedback_submitted', 'adaptive_practice_started'] as const;
export type AnalyticsEventName = typeof eventNames[number];
export type AnalyticsEventMetadata = { source?: 'ai' | 'bank' | 'starter' | 'review' };

const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
export const hasCloudConfig = Boolean(url && anonKey && URL.canParse(url) && /^https?:\/\//i.test(url));
let browserClient: SupabaseClient | undefined;

export function getSupabase(): SupabaseClient | null {
  if (!hasCloudConfig || !url || !anonKey || typeof window === 'undefined') return null;
  return browserClient ??= createClient(url, anonKey);
}

function requireSupabase(): SupabaseClient {
  const client = getSupabase();
  if (!client) throw new Error('Cloud sync is not configured. Continue in guest mode.');
  return client;
}

export async function signInWithGoogle(): Promise<void> {
  const redirectTo = `${window.location.origin}${withBase('/')}`;
  const { error } = await requireSupabase().auth.signInWithOAuth({ provider: 'google', options: { redirectTo } });
  if (error) throw error;
}

export async function signOut(): Promise<void> {
  const { error } = await requireSupabase().auth.signOut();
  if (error) throw error;
}

export async function fetchProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await requireSupabase().from('profiles').select(profileColumns).eq('id', userId).maybeSingle();
  if (error) throw error;
  return data;
}

export async function upsertProfile(user: User): Promise<Profile> {
  const metadata = user.user_metadata;
  const name = [metadata.full_name, metadata.name].find(value => typeof value === 'string' && value.trim());
  const { data, error } = await requireSupabase().from('profiles').upsert({
    id: user.id,
    full_name: typeof name === 'string' ? name.trim().slice(0, 100) : 'NSCT Candidate',
    avatar_url: typeof metadata.avatar_url === 'string' && metadata.avatar_url.startsWith('https://')
      ? metadata.avatar_url.slice(0, 500) : null,
    updated_at: new Date().toISOString(),
  }, { onConflict: 'id' }).select(profileColumns).single();
  if (error) throw error;
  return data;
}

export async function updateProfile(userId: string, patch: ProfilePatch): Promise<Profile> {
  const { data, error } = await requireSupabase().from('profiles').update({ ...patch, updated_at: new Date().toISOString() })
    .eq('id', userId).select(profileColumns).single();
  if (error) throw error;
  return data;
}

export type MockSubmission = {
  client_attempt_id: string;
  mode: 'mini_20' | 'full';
  source: 'ai' | 'bank';
  programme: string;
  score: number;
  total: number;
  percentage: number;
  core_questions: number;
  domain_questions: number;
  fallback_questions: number;
  fallback_reason: string | null;
  strongest_course: string | null;
  weakest_course: string | null;
  started_at: string;
  finished_at: string;
  schema_version: number;
};

export async function submitMockAttempt(userId: string, attempt: MockSubmission): Promise<unknown> {
  const { data, error } = await requireSupabase().rpc('submit_mock_attempt', {
    p_user_id: userId,
    p_attempt: {
      client_attempt_id: attempt.client_attempt_id, mode: attempt.mode, source: attempt.source,
      programme: attempt.programme, score: attempt.score, total: attempt.total, percentage: attempt.percentage,
      core_questions: attempt.core_questions, domain_questions: attempt.domain_questions,
      fallback_questions: attempt.fallback_questions, fallback_reason: attempt.fallback_reason,
      strongest_course: attempt.strongest_course, weakest_course: attempt.weakest_course,
      started_at: attempt.started_at, finished_at: attempt.finished_at, schema_version: attempt.schema_version,
    } satisfies MockSubmission,
  });
  if (error) throw error;
  return data;
}

export type LeaderboardEntry = Pick<MockSubmission, 'mode' | 'source' | 'programme' | 'score' | 'total' | 'percentage' | 'fallback_questions'> & {
  user_id: string;
  display_name: string;
  avatar_url: string | null;
  roll_no: string | null;
  achieved_at: string;
};

export async function fetchLeaderboard(mode: MockSubmission['mode'], programme: string | null): Promise<LeaderboardEntry[]> {
  const client = requireSupabase();
  const rows: LeaderboardEntry[] = [];
  const pageSize = 250;
  for (;;) {
    let query = client.from('leaderboard_entries')
      .select('user_id,display_name,avatar_url,roll_no,programme,mode,source,score,total,percentage,fallback_questions,achieved_at')
      .eq('mode', mode);
    if (programme) query = query.eq('programme', programme);
    const { data, error } = await query.order('percentage', { ascending: false })
      .order('achieved_at').order('user_id').range(rows.length, rows.length + pageSize - 1);
    if (error) throw error;
    rows.push(...data);
    if (data.length < pageSize) return rows;
  }
}

export async function ingestLearningBatch(userId: string, attempt: LearningAttemptSubmission, items: LearningItemSubmission[]): Promise<string> {
  const { data, error } = await requireSupabase().rpc('ingest_learning_batch', { p_user_id: userId, p_attempt: attempt, p_items: items });
  if (error) throw error;
  return String(data);
}

type RollupRow = {
  dimension_type: AdaptiveRollup['dimensionType']; dimension_key: string; difficulty_bucket: AdaptiveRollup['difficulty'];
  attempted_count: number; correct_count: number; percentage: number;
  weighted_attempts: number; weighted_correct: number; last_seen_at: string;
};

export async function fetchLearningSnapshot(userId: string) {
  const { data, error } = await requireSupabase().rpc('get_learning_snapshot', { p_user_id: userId });
  if (error) throw error;
  const snapshot = data as { rollups: RollupRow[]; attempt_ids: string[] };
  const cloudRollups: AdaptiveRollup[] = snapshot.rollups.map(row => ({
    dimensionType: row.dimension_type, dimensionKey: row.dimension_key, difficulty: row.difficulty_bucket,
    attempted: row.attempted_count, correct: row.correct_count, percentage: row.percentage,
    weightedAttempted: row.weighted_attempts, weightedCorrect: row.weighted_correct,
    confidence: Math.min(1, row.attempted_count / 5), lowerBound: wilsonLowerBound(row.correct_count, row.attempted_count),
    lastSeenAt: row.last_seen_at,
  }));
  return { cloudRollups, cloudCoveredIds: new Set(snapshot.attempt_ids) };
}

export async function submitFeedbackReport(payload: FeedbackSubmission): Promise<void> {
  const { error } = await requireSupabase().from('feedback_reports').insert({
    user_id: payload.user_id, category: payload.category, course_code: payload.course_code?.slice(0, 32) ?? null,
    question_id: payload.question_id?.slice(0, 128) ?? null,
    notes: payload.notes?.slice(0, 1000) ?? null,
    question_preview: payload.question_preview?.slice(0, 160) ?? null,
    page_url: payload.page_url.slice(0, 300),
    device_info: payload.device_info.slice(0, 200),
  });
  if (error) throw error;
}

let memorySessionId: string | undefined;
function analyticsSession() {
  if (memorySessionId) return memorySessionId;
  const key = 'nsct-prep:analytics-session:v1';
  try {
    memorySessionId = sessionStorage.getItem(key) || crypto.randomUUID();
    sessionStorage.setItem(key, memorySessionId);
  } catch {
    memorySessionId ??= crypto.randomUUID();
  }
  return memorySessionId;
}

export async function trackEvent(name: AnalyticsEventName, { source }: AnalyticsEventMetadata = {}): Promise<void> {
  if (!hasCloudConfig || !eventNames.includes(name)) return;
  try {
    const client = requireSupabase();
    const sessionId = analyticsSession();
    const path = window.location.pathname.slice(0, 200);
    const { data: { session } } = await client.auth.getSession();
    await client.from('site_events').insert({
      session_id: sessionId,
      user_id: session?.user.id ?? null,
      event_name: name,
      metadata: { source },
      path,
    });
  } catch {
    // Analytics must never affect the study flow.
  }
}
