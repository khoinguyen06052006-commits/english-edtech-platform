import { config as loadEnv } from 'dotenv';
import { createClient } from '@supabase/supabase-js';
import { seedSampleVocabQuizzes } from '../src/application/use-cases/quiz/seed-sample-vocab-quizzes.use-case';
import { Database } from '../src/infrastructure/supabase/database.types';

loadEnv({ path: '.env.local' });
loadEnv();

async function main() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    console.error(
      '❌ Thiếu NEXT_PUBLIC_SUPABASE_URL hoặc SUPABASE_SERVICE_ROLE_KEY trong .env.local'
    );
    process.exit(1);
  }

  const supabase = createClient<Database>(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  console.log('🚀 Đang tạo bộ đề thi công khai mẫu từ kho từ vựng Supabase...');
  const result = await seedSampleVocabQuizzes(supabase, {
    maxDecks: 15,
    questionCount: 10,
  });

  console.log('✅ Hoàn tất seed-vocab-quizzes:');
  console.log(`  • Số đề mới tạo   : ${result.createdCount}`);
  console.log(`  • Đề đã tồn tại   : ${result.skippedCount}`);
  if (result.createdQuizSlugs.length > 0) {
    console.log('  • Slugs mới       :', result.createdQuizSlugs.join(', '));
  }
}

main().catch((err) => {
  console.error(
    '❌ seed-vocab-quizzes thất bại:',
    err instanceof Error ? err.message : err
  );
  process.exit(1);
});
