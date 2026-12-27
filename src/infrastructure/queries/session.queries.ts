import { cache } from 'react';
import type { User } from '@supabase/supabase-js';
import { isSupabaseConfigured } from '@/infrastructure/supabase/config';
import { createSupabaseServerClient } from '@/infrastructure/supabase/server';

export interface CachedSessionProfileSummary {
  user: User | null;
  isAuthenticated: boolean;
  currentStreak: number;
  fullName: string | null;
  displayName: string | null;
}

/**
 * Request-scoped cached auth lookup.
 * Deduplicates `supabase.auth.getUser()` calls across RootLayout, Page, and nested Server Components
 * within a single React Server Component render pass.
 */
export const getCachedAuthUser = cache(async (): Promise<User | null> => {
  if (!isSupabaseConfigured()) {
    return null;
  }
  try {
    const supabase = createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    return user ?? null;
  } catch {
    return null;
  }
});

/**
 * Request-scoped cached session + lightweight profile summary (streak + display name).
 * Prevents duplicate `profiles` queries between `RootLayout` (AppShell) and child route pages.
 */
export const getCachedUserSessionSummary = cache(
  async (): Promise<CachedSessionProfileSummary> => {
    const user = await getCachedAuthUser();
    if (!user) {
      return {
        user: null,
        isAuthenticated: false,
        currentStreak: 0,
        fullName: null,
        displayName: null,
      };
    }

    let currentStreak = 0;
    let fullName: string | null = null;

    try {
      const supabase = createSupabaseServerClient();
      const { data: profile } = await supabase
        .from('profiles')
        .select('current_streak, full_name')
        .eq('id', user.id)
        .maybeSingle();

      if (profile) {
        currentStreak = profile.current_streak ?? 0;
        fullName = profile.full_name ?? null;
      }
    } catch {
      // Fall back gracefully to auth metadata if profiles lookup fails
    }

    const displayName =
      fullName ||
      (typeof user.user_metadata?.full_name === 'string'
        ? user.user_metadata.full_name
        : null) ||
      user.email?.split('@')[0] ||
      null;

    return {
      user,
      isAuthenticated: true,
      currentStreak,
      fullName,
      displayName,
    };
  }
);
