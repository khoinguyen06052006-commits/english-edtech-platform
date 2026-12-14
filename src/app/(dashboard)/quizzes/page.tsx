import Link from 'next/link';
import { CheckSquare, Clock } from 'lucide-react';
import { seedSampleVocabQuizzes } from '@/application/use-cases/quiz/seed-sample-vocab-quizzes.use-case';
import { createServerContainer } from '@/infrastructure/di/container';
import { loadDeckCatalogData } from '@/infrastructure/queries/flashcard.queries';
import {
  createSupabaseAdminClient,
  isSupabaseAdminConfigured,
} from '@/infrastructure/supabase/admin';
import { isSupabaseConfigured } from '@/infrastructure/supabase/config';
import { SmartQuizWorkspace } from '@/presentation/components/features/quizzes/SmartQuizWorkspace';
import { DEMO_QUIZ } from '@/shared/data/demo-learning-data';

export const dynamic = 'force-dynamic';

export default async function QuizzesPage({
  searchParams,
}: {
  searchParams?: { mode?: string };
}) {
  const [{ decks, currentUserId }, initialMode] = [
    await loadDeckCatalogData(),
    searchParams?.mode === 'ai' ? ('ai' as const) : ('vocab' as const),
  ];

  let quizzes = [DEMO_QUIZ];

  if (isSupabaseConfigured()) {
    try {
      const { repositories } = createServerContainer();
      let dbQuizzes = await repositories.quizRepository.findPublishedQuizzes();

      // Bootstrap sample public vocab quizzes once if none exist yet so guests can try immediately
      if (
        !dbQuizzes.some((q) => q.skill === 'vocabulary') &&
        isSupabaseAdminConfigured()
      ) {
        await seedSampleVocabQuizzes(createSupabaseAdminClient(), {
          maxDecks: 12,
          questionCount: 10,
        }).catch(() => null);
        dbQuizzes = await repositories.quizRepository.findPublishedQuizzes();
      }

      if (dbQuizzes.length > 0) {
        quizzes = dbQuizzes;
      }
    } catch {
      // Keep demo quiz when database is not seeded yet
    }
  }

  return (
    <div className="space-y-10">
      {/* Vocab & AI Test Configurator -> QuizRoom -> QuizResult */}
      <SmartQuizWorkspace
        decks={decks}
        isAuthenticated={Boolean(currentUserId)}
        initialMode={initialMode}
      />

      {/* Saved / Curated Quiz Bank */}
      <section className="mx-auto max-w-4xl space-y-4">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-slate-100">
            Ngân hàng đề có sẵn
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Mở nhanh các bộ đề chuẩn hóa hoặc đề ôn tập từ vựng để luyện tập ngay (không cần đăng nhập).
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {quizzes.map((quiz) => (
            <div
              key={quiz.id}
              className="flex flex-col justify-between rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm backdrop-blur-md transition hover:-translate-y-0.5 hover:shadow-md dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-white/20"
            >
              <div>
                <div className="flex items-center gap-2 text-xs font-bold">
                  <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200">
                    {quiz.cefrLevel}
                  </span>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-200">
                    {quiz.skill}
                  </span>
                  {quiz.examTag && (
                    <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200">
                      {quiz.examTag}
                    </span>
                  )}
                </div>
                <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-slate-100">
                  {quiz.title}
                </h3>
                {quiz.description && (
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {quiz.description}
                  </p>
                )}
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3.5 dark:border-white/10">
                <div className="flex items-center gap-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <CheckSquare className="h-3.5 w-3.5" />
                    {quiz.questionsCount} câu
                  </span>
                  {quiz.timeLimitSeconds && (
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {Math.round(quiz.timeLimitSeconds / 60)} phút
                    </span>
                  )}
                </div>
                <Link
                  href={`/quizzes/${quiz.id}`}
                  className="rounded-xl border-b-2 border-indigo-800 bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-indigo-700"
                >
                  Làm bài
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
