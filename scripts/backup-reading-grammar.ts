import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { fetchAllPaginated, loadEnvLocal } from './backup-flashcards';

function formatTimestamp(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
}

async function main(): Promise<void> {
  const { supabaseUrl, serviceRoleKey } = loadEnvLocal();
  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  console.log('=== LinguaCore Reading & Grammar Backup ===');
  console.log(
    'Đang tải 100% public.reading_passages, public.grammar_topics và tiến trình người học (phân trang 1.000 dòng/lượt)...'
  );

  const [readingPassages, grammarTopics, readingProgress, grammarProgress] =
    await Promise.all([
      fetchAllPaginated<Record<string, unknown>>(async (from, to) => {
        const res = await supabase
          .from('reading_passages')
          .select('*')
          .order('cefr_level', { ascending: true })
          .order('slug', { ascending: true })
          .range(from, to);
        return {
          data: res.data as Record<string, unknown>[] | null,
          error: res.error,
        };
      }),
      fetchAllPaginated<Record<string, unknown>>(async (from, to) => {
        const res = await supabase
          .from('grammar_topics')
          .select('*')
          .order('position', { ascending: true })
          .order('code', { ascending: true })
          .range(from, to);
        return {
          data: res.data as Record<string, unknown>[] | null,
          error: res.error,
        };
      }),
      fetchAllPaginated<Record<string, unknown>>(async (from, to) => {
        const res = await supabase
          .from('user_reading_progress')
          .select('id, user_id, passage_id, status, quiz_score')
          .order('id', { ascending: true })
          .range(from, to);
        return {
          data: res.data as Record<string, unknown>[] | null,
          error: res.error,
        };
      }),
      fetchAllPaginated<Record<string, unknown>>(async (from, to) => {
        const res = await supabase
          .from('user_grammar_progress')
          .select('id, user_id, topic_id, status, best_score, attempts_count')
          .order('id', { ascending: true })
          .range(from, to);
        return {
          data: res.data as Record<string, unknown>[] | null,
          error: res.error,
        };
      }),
    ]);

  const now = new Date();
  const backupDir = path.resolve(process.cwd(), 'backups');
  fs.mkdirSync(backupDir, { recursive: true });

  const fileName = `reading-grammar-backup-${formatTimestamp(now)}.json`;
  const outPath = path.join(backupDir, fileName);

  const payload = {
    meta: {
      created_at: now.toISOString(),
      supabase_url: supabaseUrl,
      total_reading_passages: readingPassages.length,
      total_grammar_topics: grammarTopics.length,
      total_user_reading_progress: readingProgress.length,
      total_user_grammar_progress: grammarProgress.length,
    },
    reading_passages: readingPassages,
    grammar_topics: grammarTopics,
    user_reading_progress_snapshot: readingProgress,
    user_grammar_progress_snapshot: grammarProgress,
  };

  fs.writeFileSync(outPath, JSON.stringify(payload, null, 2), 'utf-8');
  const sizeMb = (fs.statSync(outPath).size / (1024 * 1024)).toFixed(2);

  console.log(`✔ Đã sao lưu thành công: ${outPath}`);
  console.log(`  - Tổng số bài đọc (reading_passages): ${readingPassages.length}`);
  console.log(`  - Tổng số chủ điểm ngữ pháp (grammar_topics): ${grammarTopics.length}`);
  console.log(
    `  - Tiến trình được bảo vệ: ${readingProgress.length} user_reading_progress, ${grammarProgress.length} user_grammar_progress`
  );
  console.log(`  - Kích thước file: ${sizeMb} MB`);
}

main().catch((err) => {
  console.error(
    '✖ Sao lưu thất bại:',
    err instanceof Error ? err.message : err
  );
  process.exit(1);
});
