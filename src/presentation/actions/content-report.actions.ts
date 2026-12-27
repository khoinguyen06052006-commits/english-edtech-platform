'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createSupabaseServerClient } from '@/infrastructure/supabase/server';

export type ReportContentType = 'card' | 'reading' | 'grammar' | 'quiz';

export type ReportIssueType =
  | 'wrong_translation'
  | 'wrong_ipa'
  | 'wrong_pos'
  | 'wrong_answer'
  | 'typo'
  | 'other';

export type ReportStatus = 'open' | 'resolved' | 'dismissed';

export interface ContentReportRecord {
  id: string;
  content_type: ReportContentType;
  content_id: string;
  content_label: string;
  issue_type: ReportIssueType;
  note: string | null;
  status: ReportStatus;
  created_at: string;
}

export type ContentReportActionResult<T = { id: string }> =
  | { ok: true; data: T }
  | { ok: false; error: string };

const SubmitContentReportSchema = z.object({
  contentType: z.enum(['card', 'reading', 'grammar', 'quiz']),
  contentId: z.string().trim().min(1).max(160),
  contentLabel: z.string().trim().min(1).max(200),
  issueType: z.enum([
    'wrong_translation',
    'wrong_ipa',
    'wrong_pos',
    'wrong_answer',
    'typo',
    'other',
  ]),
  note: z
    .string()
    .trim()
    .max(500, 'Ghi chú tối đa 500 ký tự.')
    .optional()
    .nullable(),
});

// Lightweight server-side burst throttle (10s per user)
const LAST_SUBMIT_BY_USER = new Map<string, number>();
const COOLDOWN_MS = 10_000;

function isMissingTableError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  const code = error.code ?? '';
  const msg = (error.message ?? '').toLowerCase();
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    msg.includes('content_reports') && (msg.includes('does not exist') || msg.includes('schema cache'))
  );
}

export async function submitContentReportAction(input: {
  contentType: ReportContentType;
  contentId: string;
  contentLabel: string;
  issueType: ReportIssueType;
  note?: string | null;
}): Promise<ContentReportActionResult<{ id: string }>> {
  const parsed = SubmitContentReportSchema.safeParse(input);
  if (!parsed.success) {
    const firstMsg = parsed.error.issues[0]?.message ?? 'Dữ liệu báo lỗi không hợp lệ.';
    return { ok: false, error: firstMsg };
  }

  const supabase = createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      ok: false,
      error: 'Vui lòng đăng nhập để gửi báo lỗi học liệu.',
    };
  }

  // 10-second rate-limit guard (memory + DB check)
  const now = Date.now();
  const lastTs = LAST_SUBMIT_BY_USER.get(user.id) ?? 0;
  if (now - lastTs < COOLDOWN_MS) {
    const waitSec = Math.ceil((COOLDOWN_MS - (now - lastTs)) / 1000);
    return {
      ok: false,
      error: `Bạn vừa gửi một báo lỗi. Vui lòng đợi ${waitSec} giây trước khi gửi tiếp.`,
    };
  }

  try {
    // Dynamic table client cast since 0009_content_reports.sql may not yet be in generated database.types.ts
    const reportsTable = (supabase as unknown as {
      from: (table: string) => {
        select: (cols: string) => {
          eq: (col: string, val: string) => {
            order: (col: string, opts: { ascending: boolean }) => {
              limit: (n: number) => Promise<{
                data: Array<{ created_at: string }> | null;
                error: { code?: string; message?: string } | null;
              }>;
            };
          };
        };
        insert: (row: Record<string, unknown>) => {
          select: (cols: string) => {
            single: () => Promise<{
              data: { id: string } | null;
              error: { code?: string; message?: string } | null;
            }>;
          };
        };
      };
    }).from('content_reports');

    // Cross-instance 10-second cooldown check via DB
    const recentRes = await reportsTable
      .select('created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(1);

    if (isMissingTableError(recentRes.error)) {
      return {
        ok: false,
        error:
          'Tính năng Báo lỗi học liệu cần chạy migration 0009_content_reports.sql trên Supabase trước khi lưu.',
      };
    }

    const latestCreated = recentRes.data?.[0]?.created_at;
    if (latestCreated) {
      const diffMs = now - new Date(latestCreated).getTime();
      if (diffMs >= 0 && diffMs < COOLDOWN_MS) {
        const waitSec = Math.ceil((COOLDOWN_MS - diffMs) / 1000);
        return {
          ok: false,
          error: `Vui lòng đợi ${waitSec} giây trước khi gửi báo lỗi tiếp theo.`,
        };
      }
    }

    const insertRes = await reportsTable
      .insert({
        user_id: user.id,
        content_type: parsed.data.contentType,
        content_id: parsed.data.contentId,
        content_label: parsed.data.contentLabel,
        issue_type: parsed.data.issueType,
        note: parsed.data.note ? parsed.data.note : null,
      })
      .select('id')
      .single();

    if (insertRes.error) {
      if (isMissingTableError(insertRes.error)) {
        return {
          ok: false,
          error:
            'Bảng content_reports chưa được khởi tạo trên Supabase. Vui lòng chạy migration 0009_content_reports.sql.',
        };
      }
      return {
        ok: false,
        error: 'Không thể lưu báo lỗi lúc này. Vui lòng thử lại sau.',
      };
    }

    LAST_SUBMIT_BY_USER.set(user.id, now);
    revalidatePath('/profile');

    return {
      ok: true,
      data: { id: insertRes.data?.id ?? 'submitted' },
    };
  } catch {
    return {
      ok: false,
      error: 'Không thể kết nối máy chủ để gửi báo lỗi. Vui lòng thử lại.',
    };
  }
}

export async function getMyContentReportsForServer(
  supabase: ReturnType<typeof createSupabaseServerClient>,
  userId: string
): Promise<{ reports: ContentReportRecord[]; tableReady: boolean }> {
  try {
    const res = await (supabase as unknown as {
      from: (table: string) => {
        select: (cols: string) => {
          eq: (col: string, val: string) => {
            order: (col: string, opts: { ascending: boolean }) => {
              limit: (n: number) => Promise<{
                data: ContentReportRecord[] | null;
                error: { code?: string; message?: string } | null;
              }>;
            };
          };
        };
      };
    })
      .from('content_reports')
      .select('id, content_type, content_id, content_label, issue_type, note, status, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(100);

    if (res.error) {
      return { reports: [], tableReady: !isMissingTableError(res.error) };
    }

    return { reports: res.data ?? [], tableReady: true };
  } catch {
    return { reports: [], tableReady: false };
  }
}
