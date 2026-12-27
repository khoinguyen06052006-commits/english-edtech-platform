import { NextResponse } from 'next/server';
import { isSupabaseConfigured } from '@/infrastructure/supabase/config';
import { createSupabaseServerClient } from '@/infrastructure/supabase/server';

export const dynamic = 'force-dynamic';

const PAGE_SIZE = 1000;
const MAX_PAGES = 50; // Safety ceiling: up to 50,000 rows per table

interface LooseQueryBuilder {
  select: (cols: string) => {
    eq: (
      col: string,
      val: string
    ) => {
      range: (
        from: number,
        to: number
      ) => Promise<{
        data: Record<string, unknown>[] | null;
        error: { code?: string; message?: string } | null;
      }>;
    };
  };
}

function isMissingTableError(
  error: { code?: string; message?: string } | null
): boolean {
  if (!error) return false;
  const code = error.code ?? '';
  const msg = (error.message ?? '').toLowerCase();
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    msg.includes('does not exist') ||
    msg.includes('schema cache')
  );
}

async function fetchPaginatedUserRows(
  supabase: ReturnType<typeof createSupabaseServerClient>,
  tableName: string,
  ownerColumn: 'id' | 'user_id' | 'created_by',
  userId: string
): Promise<{ rows: Record<string, unknown>[]; skipped: boolean }> {
  const rows: Record<string, unknown>[] = [];
  const tableRef = (
    supabase as unknown as { from: (name: string) => LooseQueryBuilder }
  ).from(tableName);

  for (let page = 0; page < MAX_PAGES; page += 1) {
    const from = page * PAGE_SIZE;
    const to = from + PAGE_SIZE - 1;

    const { data, error } = await tableRef
      .select('*')
      .eq(ownerColumn, userId)
      .range(from, to);

    if (error) {
      if (isMissingTableError(error)) {
        return { rows: [], skipped: true };
      }
      // On non-fatal RLS/query error for an optional table, return what we have safely
      return { rows, skipped: true };
    }

    const batch = data ?? [];
    rows.push(...batch);
    if (batch.length < PAGE_SIZE) {
      break;
    }
  }

  return { rows, skipped: false };
}

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: 'Supabase chưa được cấu hình.' },
      { status: 503 }
    );
  }

  const supabase = createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      { error: 'Bạn cần đăng nhập để xuất dữ liệu cá nhân.' },
      { status: 401 }
    );
  }

  const specs: Array<{
    key: string;
    table: string;
    ownerColumn: 'id' | 'user_id' | 'created_by';
  }> = [
    { key: 'profile', table: 'profiles', ownerColumn: 'id' },
    {
      key: 'user_card_progress',
      table: 'user_card_progress',
      ownerColumn: 'user_id',
    },
    {
      key: 'daily_study_logs',
      table: 'daily_study_logs',
      ownerColumn: 'user_id',
    },
    { key: 'quiz_attempts', table: 'quiz_attempts', ownerColumn: 'user_id' },
    {
      key: 'user_reading_progress',
      table: 'user_reading_progress',
      ownerColumn: 'user_id',
    },
    {
      key: 'user_grammar_progress',
      table: 'user_grammar_progress',
      ownerColumn: 'user_id',
    },
    {
      key: 'journal_entries',
      table: 'journal_entries',
      ownerColumn: 'user_id',
    },
    {
      key: 'user_quest_state',
      table: 'user_quest_state',
      ownerColumn: 'user_id',
    },
    { key: 'time_capsules', table: 'time_capsules', ownerColumn: 'user_id' },
    {
      key: 'content_reports',
      table: 'content_reports',
      ownerColumn: 'user_id',
    },
    { key: 'personal_decks', table: 'decks', ownerColumn: 'created_by' },
  ];

  const results = await Promise.all(
    specs.map(async (spec) => ({
      spec,
      result: await fetchPaginatedUserRows(
        supabase,
        spec.table,
        spec.ownerColumn,
        user.id
      ),
    }))
  );

  const dataPayload: Record<string, unknown> = {};
  const counts: Record<string, number> = {};
  const skippedTables: string[] = [];

  for (const { spec, result } of results) {
    if (result.skipped) {
      skippedTables.push(spec.table);
    }
    if (spec.key === 'profile') {
      dataPayload[spec.key] = result.rows[0] ?? null;
      counts[spec.key] = result.rows.length;
    } else {
      dataPayload[spec.key] = result.rows;
      counts[spec.key] = result.rows.length;
    }
  }

  const today = new Date().toISOString().slice(0, 10);
  const exportBundle = {
    schemaVersion: '1.0',
    platform: 'LinguaCore',
    exportedAt: new Date().toISOString(),
    account: {
      id: user.id,
      email: user.email ?? null,
      createdAt: user.created_at ?? null,
    },
    summary: {
      counts,
      skippedOptionalTables: skippedTables,
    },
    data: dataPayload,
  };

  return new NextResponse(JSON.stringify(exportBundle, null, 2), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="linguacore-my-data-${today}.json"`,
      'Cache-Control': 'no-store, max-age=0',
    },
  });
}
