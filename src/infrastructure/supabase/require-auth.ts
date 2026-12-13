import { NextResponse } from 'next/server';
import type { User } from '@supabase/supabase-js';
import { isSupabaseConfigured } from '@/infrastructure/supabase/config';
import { createSupabaseServerClient } from '@/infrastructure/supabase/server';

export const UNAUTHORIZED_MESSAGE =
  'Vui lòng đăng nhập để sử dụng tính năng học tập này.';

export type ServerAuthCheckResult =
  | {
      ok: true;
      user: User;
      supabase: ReturnType<typeof createSupabaseServerClient>;
    }
  | {
      ok: false;
      error: string;
    };

/**
 * Enforces an authenticated Supabase user in Server Actions.
 */
export async function requireActionUser(): Promise<ServerAuthCheckResult> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      error: 'Hệ thống xác thực Supabase chưa được cấu hình.',
    };
  }

  const supabase = createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return {
      ok: false,
      error: UNAUTHORIZED_MESSAGE,
    };
  }

  return { ok: true, user, supabase };
}

/**
 * Enforces an authenticated Supabase user in Route Handlers (`src/app/api/**`).
 * Returns a ready-to-send 401 JSON NextResponse when unauthenticated.
 */
export async function requireApiUser(): Promise<
  | {
      ok: true;
      user: User;
      supabase: ReturnType<typeof createSupabaseServerClient>;
    }
  | { ok: false; response: NextResponse }
> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Hệ thống xác thực Supabase chưa được cấu hình.' },
        { status: 503 }
      ),
    };
  }

  const supabase = createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: UNAUTHORIZED_MESSAGE },
        { status: 401 }
      ),
    };
  }

  return { ok: true, user, supabase };
}
