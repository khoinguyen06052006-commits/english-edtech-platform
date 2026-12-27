import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';

export interface EnvConfig {
  supabaseUrl: string;
  serviceRoleKey: string;
}

export function loadEnvLocal(): EnvConfig {
  const candidates = ['.env.local', '.env'];
  for (const filename of candidates) {
    const filePath = path.resolve(process.cwd(), filename);
    if (!fs.existsSync(filePath)) continue;
    const content = fs.readFileSync(filePath, 'utf-8');
    for (const rawLine of content.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;
      const eqIdx = line.indexOf('=');
      if (eqIdx === -1) continue;
      const key = line.slice(0, eqIdx).trim();
      let val = line.slice(eqIdx + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!supabaseUrl || !serviceRoleKey) {
    const missing: string[] = [];
    if (!supabaseUrl) missing.push('NEXT_PUBLIC_SUPABASE_URL');
    if (!serviceRoleKey) missing.push('SUPABASE_SERVICE_ROLE_KEY');
    throw new Error(
      `Thiếu biến môi trường bắt buộc trong .env.local: ${missing.join(', ')}`
    );
  }

  return { supabaseUrl, serviceRoleKey };
}

export async function fetchAllPaginated<T>(
  fetchPage: (
    from: number,
    to: number
  ) => Promise<{ data: T[] | null; error: { message: string } | null }>
): Promise<T[]> {
  const all: T[] = [];
  const pageSize = 1000;
  let from = 0;

  while (true) {
    const to = from + pageSize - 1;
    const { data, error } = await fetchPage(from, to);
    if (error) {
      throw new Error(error.message);
    }
    const rows = data ?? [];
    all.push(...rows);
    if (rows.length < pageSize) break;
    from += pageSize;
  }

  return all;
}

function formatTimestamp(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
}

async function main(): Promise<void> {
  const { supabaseUrl, serviceRoleKey } = loadEnvLocal();
  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  console.log('=== LinguaCore Flashcard Backup ===');
  console.log('Đang tải 100% bảng public.decks và public.cards (phân trang 1.000 dòng/lượt)...');

  const decks = await fetchAllPaginated<Record<string, unknown>>(async (from, to) => {
    const res = await supabase
      .from('decks')
      .select('*')
      .order('created_at', { ascending: true })
      .order('id', { ascending: true })
      .range(from, to);
    return { data: res.data as Record<string, unknown>[] | null, error: res.error };
  });

  const cards = await fetchAllPaginated<Record<string, unknown>>(async (from, to) => {
    const res = await supabase
      .from('cards')
      .select('*')
      .order('deck_id', { ascending: true })
      .order('position', { ascending: true })
      .order('id', { ascending: true })
      .range(from, to);
    return { data: res.data as Record<string, unknown>[] | null, error: res.error };
  });

  const progressRows = await fetchAllPaginated<Record<string, unknown>>(async (from, to) => {
    const res = await supabase
      .from('user_card_progress')
      .select('id, user_id, card_id, deck_id, status, total_reviews')
      .order('id', { ascending: true })
      .range(from, to);
    return { data: res.data as Record<string, unknown>[] | null, error: res.error };
  });

  const now = new Date();
  const backupDir = path.resolve(process.cwd(), 'backups');
  fs.mkdirSync(backupDir, { recursive: true });

  const fileName = `flashcards-backup-${formatTimestamp(now)}.json`;
  const outPath = path.join(backupDir, fileName);

  const payload = {
    meta: {
      created_at: now.toISOString(),
      supabase_url: supabaseUrl,
      total_decks: decks.length,
      total_cards: cards.length,
      total_user_card_progress: progressRows.length,
    },
    decks,
    cards,
    user_card_progress_snapshot: progressRows,
  };

  fs.writeFileSync(outPath, JSON.stringify(payload, null, 2), 'utf-8');

  const sizeMb = (fs.statSync(outPath).size / (1024 * 1024)).toFixed(2);
  console.log(`✔ Đã sao lưu thành công: ${outPath}`);
  console.log(
    `  - Tổng số decks: ${decks.length}\n  - Tổng số cards: ${cards.length}\n  - Số bản ghi user_card_progress đang bảo vệ: ${progressRows.length}\n  - Kích thước file: ${sizeMb} MB`
  );
}

if (require.main === module) {
  main().catch((err) => {
    console.error('✖ Sao lưu thất bại:', err instanceof Error ? err.message : err);
    process.exit(1);
  });
}
