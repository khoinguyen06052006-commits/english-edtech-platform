import Link from 'next/link';
import { ArrowLeft, GraduationCap } from 'lucide-react';
import { fetchGrammarTopicBySlug } from '@/infrastructure/queries/grammar.queries';
import { GrammarStudioClient } from '@/presentation/components/features/grammar/GrammarStudioClient';

export const dynamic = 'force-dynamic';

export default async function GrammarTopicDetailPage({
  params,
}: {
  params: { slug: string };
}) {
  const detail = await fetchGrammarTopicBySlug(params.slug);

  if (!detail.topic) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/75">
        <GraduationCap className="mx-auto h-10 w-10 text-slate-300 dark:text-slate-600" />
        <h1 className="mt-3 text-xl font-extrabold text-slate-900 dark:text-slate-100">
          Không tìm thấy chủ điểm ngữ pháp này
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Hãy quay lại thư viện lộ trình 116 chủ điểm A1–C2 để chọn bài học khác.
        </p>
        <Link
          href="/grammar"
          className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-violet-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-violet-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Quay lại Thư viện Ngữ pháp
        </Link>
      </div>
    );
  }

  return (
    <GrammarStudioClient
      topic={detail.topic}
      initialProgress={detail.progress}
      prevTopic={detail.prevTopic}
      nextTopic={detail.nextTopic}
    />
  );
}
