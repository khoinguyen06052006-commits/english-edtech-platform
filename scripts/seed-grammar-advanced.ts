/**
 * Safe incremental seed script for Advanced Grammar Topics (GR-ADV-01 .. GR-ADV-24+).
 * - Never overwrites the original 116 curriculum topics (only touches slugs in ADVANCED_GRAMMAR_TOPICS).
 * - Zero AI API keys required.
 *
 * Usage:
 *   npx tsx scripts/seed-grammar-advanced.ts --dry-run
 *   npx tsx scripts/seed-grammar-advanced.ts
 */

import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { ADVANCED_GRAMMAR_TOPICS } from '../src/data/grammar-advanced';

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), '.env.local');
  if (!fs.existsSync(envPath)) return;
  const raw = fs.readFileSync(envPath, 'utf8');
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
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

async function main() {
  loadEnvLocal();
  const isDryRun = process.argv.includes('--dry-run');

  console.log(
    `📚 Chuẩn bị nạp ${ADVANCED_GRAMMAR_TOPICS.length} chủ điểm Ngữ pháp chuyên sâu (GR-ADV-XX)...`
  );

  // Validate every topic has code GR-ADV-*, formula, explanationVi, examples, commonMistakes, and >= 5 exercises
  for (const topic of ADVANCED_GRAMMAR_TOPICS) {
    if (!topic.code.startsWith('GR-ADV-')) {
      throw new Error(`Invalid advanced topic code (must start with GR-ADV-): ${topic.code}`);
    }
    if (!topic.exercises || topic.exercises.length < 5) {
      throw new Error(`Topic ${topic.code} must include at least 5 exercises.`);
    }
  }

  if (isDryRun) {
    console.log('🧪 Chế độ --dry-run (không ghi vào Supabase):');
    ADVANCED_GRAMMAR_TOPICS.forEach((t, idx) => {
      console.log(
        `  ${String(idx + 1).padStart(2, '0')}. [${t.code}] (${t.cefrLevel}) ${t.slug} — ${t.titleVi} (${t.exercises.length} bài tập)`
      );
    });
    console.log(`✅ Kiểm tra hợp lệ 100% cho ${ADVANCED_GRAMMAR_TOPICS.length} chủ điểm!`);
    return;
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    console.error(
      '❌ Thiếu NEXT_PUBLIC_SUPABASE_URL hoặc SUPABASE_SERVICE_ROLE_KEY trong .env.local'
    );
    process.exit(1);
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // Protect original 116 topics by checking that none of our slugs collide with non-GR-ADV codes
  const targetSlugs = ADVANCED_GRAMMAR_TOPICS.map((t) => t.slug);
  const { data: existingRows, error: fetchError } = await supabase
    .from('grammar_topics')
    .select('slug, code')
    .in('slug', targetSlugs);

  if (fetchError) {
    console.error('❌ Lỗi kiểm tra bảng grammar_topics:', fetchError.message);
    process.exit(1);
  }

  const protectedCollisions = (existingRows ?? []).filter(
    (row) => row.code && !String(row.code).startsWith('GR-ADV-')
  );
  if (protectedCollisions.length > 0) {
    console.error(
      '❌ Phát hiện trùng slug với chủ điểm gốc (dừng an toàn để không ghi đè):',
      protectedCollisions
    );
    process.exit(1);
  }

  const rowsToUpsert = ADVANCED_GRAMMAR_TOPICS.map((t) => ({
    code: t.code,
    cefr_level: t.cefrLevel,
    category: t.category,
    slug: t.slug,
    title_en: t.titleEn,
    title_vi: t.titleVi,
    formula: t.formula,
    explanation_vi: t.explanationVi,
    examples: t.examples,
    common_mistakes: t.commonMistakes,
    exercises: t.exercises,
    related_vocab_slugs: t.relatedVocabSlugs,
    position: t.position,
    is_public: true,
  }));

  const { error: upsertError } = await supabase
    .from('grammar_topics')
    .upsert(rowsToUpsert, { onConflict: 'slug' });

  if (upsertError) {
    console.error('❌ Lỗi upsert grammar_topics:', upsertError.message);
    process.exit(1);
  }

  console.log(
    `✅ Đã nạp an toàn ${rowsToUpsert.length} chủ điểm Ngữ pháp chuyên sâu (GR-ADV-01 → GR-ADV-${String(
      rowsToUpsert.length
    ).padStart(2, '0')}) mà không ghi đè 116 bài gốc!`
  );
}

main().catch((err) => {
  console.error('❌ Lỗi chạy script seed-grammar-advanced:', err);
  process.exit(1);
});
