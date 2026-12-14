'use client';

import { useState } from 'react';
import {
  BookOpen,
  Clock,
  GraduationCap,
  Loader2,
  MessageCircle,
  Sparkles,
  Wand2,
} from 'lucide-react';
import {
  TargetGoal,
  TestLevel,
} from '@/application/dtos/ai-quiz.dto';
import { QuestionPublicView } from '@/core/entities/quiz.entity';
import { Badge } from '@/presentation/components/ui/badge';
import { Button } from '@/presentation/components/ui/button';
import { Card } from '@/presentation/components/ui/card';
import { Input } from '@/presentation/components/ui/input';

export interface GeneratedQuizSession {
  quizId: string;
  title: string;
  description: string | null;
  timeLimitSeconds: number;
  passScorePercent: number;
  source:
    | 'database_cache'
    | 'ai_generated'
    | 'curated_fallback'
    | 'vocab_generator';
  persistedToDb: boolean;
  gradingToken?: string;
  questions: QuestionPublicView[];
}

interface TestConfiguratorProps {
  onQuizGenerated: (session: GeneratedQuizSession) => void;
}

const GOALS: Array<{
  id: TargetGoal;
  label: string;
  desc: string;
  icon: typeof GraduationCap;
}> = [
  {
    id: 'IELTS',
    label: 'IELTS',
    desc: 'Từ vựng học thuật, ngữ pháp nâng cao & đọc hiểu',
    icon: GraduationCap,
  },
  {
    id: 'TOEIC',
    label: 'TOEIC',
    desc: 'Ngữ pháp công sở, collocations & Part 5–6',
    icon: BookOpen,
  },
  {
    id: 'Giao tiếp',
    label: 'Giao tiếp',
    desc: 'Phrasal verbs, mẫu câu tự nhiên đời sống & công việc',
    icon: MessageCircle,
  },
  {
    id: 'Ngữ pháp',
    label: 'Ngữ pháp',
    desc: 'Các thì, câu điều kiện, đảo ngữ & mệnh đề quan hệ',
    icon: Sparkles,
  },
];

const LEVELS: Array<{
  id: TestLevel;
  cefr: string;
  hint: string;
}> = [
  { id: 'Mất gốc', cefr: 'A1–A2', hint: 'Cơ bản, câu ngắn dễ hiểu' },
  { id: 'Trung cấp', cefr: 'B1–B2', hint: 'Phổ biến cho công việc & thi' },
  { id: 'Nâng cao', cefr: 'C1–C2', hint: 'Học thuật & cấu trúc phức tạp' },
];

const TOPIC_SUGGESTIONS: Record<TargetGoal, string[]> = {
  IELTS: [
    'Environment & Climate',
    'Technology & AI',
    'Inversion & Complex Sentences',
    'Education & Society',
  ],
  TOEIC: [
    'Office Communication',
    'Business Contracts',
    'Parts of Speech & Tenses',
    'Finance & Marketing',
  ],
  'Giao tiếp': [
    'Travel & Airport',
    'Job Interview',
    'Daily Phrasal Verbs',
    'Meeting & Presentation',
  ],
  'Ngữ pháp': [
    'Thì động từ (Tenses)',
    'Câu điều kiện (Conditionals)',
    'Đảo ngữ (Inversion)',
    'Mệnh đề quan hệ & Bị động',
  ],
};

const COUNTS: Array<10 | 20 | 30> = [10, 20, 30];

export function TestConfigurator({ onQuizGenerated }: TestConfiguratorProps) {
  const [targetGoal, setTargetGoal] = useState<TargetGoal>('IELTS');
  const [level, setLevel] = useState<TestLevel>('Trung cấp');
  const [topic, setTopic] = useState('');
  const [questionCount, setQuestionCount] = useState<10 | 20 | 30>(10);
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleStart = async () => {
    if (isGenerating) return;
    setIsGenerating(true);
    setErrorMessage(null);

    try {
      const response = await fetch('/api/quiz/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetGoal,
          level,
          topic: topic.trim(),
          questionCount,
        }),
      });

      const payload = (await response.json()) as GeneratedQuizSession & {
        error?: string;
      };

      if (!response.ok || !payload.questions) {
        setErrorMessage(
          payload.error ?? 'Không thể tạo đề thi. Vui lòng thử lại.'
        );
        setIsGenerating(false);
        return;
      }

      onQuizGenerated(payload);
    } catch {
      setErrorMessage('Lỗi kết nối máy chủ khi tạo đề thi.');
    } finally {
      setIsGenerating(false);
    }
  };

  const estimatedMinutes = Math.round((questionCount * 45) / 60);

  return (
    <Card className="mx-auto max-w-4xl space-y-8 p-6 shadow-sm sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-6 dark:border-white/10">
        <div className="space-y-1.5">
          <Badge className="bg-indigo-50 text-indigo-700 hover:bg-indigo-50 dark:border dark:border-indigo-400/35 dark:bg-indigo-500/20 dark:text-indigo-200">
            <Wand2 className="mr-1.5 h-3.5 w-3.5" />
            AI Automated Test Generator
          </Badge>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
            Cấu hình bài Test thông minh
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Hệ thống ưu tiên lấy đề chuẩn từ ngân hàng Supabase hoặc dùng AI sinh đề mới theo đúng mục tiêu của bạn.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-700 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200">
          <Clock className="h-4 w-4 text-indigo-600 dark:text-indigo-300" />
          <span>
            45s/câu · ~{estimatedMinutes} phút
          </span>
        </div>
      </div>

      {/* 1. Target Goal */}
      <div className="space-y-3">
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          1. Chọn mục tiêu luyện tập
        </label>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {GOALS.map((item) => {
            const Icon = item.icon;
            const selected = targetGoal === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTargetGoal(item.id)}
                className={`flex flex-col items-start rounded-2xl border-2 p-4 text-left transition ${
                  selected
                    ? 'border-indigo-500 bg-indigo-50/70 shadow-sm dark:border-indigo-400/50 dark:bg-indigo-500/20'
                    : 'border-slate-200/80 bg-white hover:border-slate-300 hover:bg-slate-50 dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-white/20 dark:hover:bg-slate-800'
                }`}
              >
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                    selected
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-600 dark:border dark:border-white/10 dark:bg-slate-900/70 dark:text-slate-300'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <span className="mt-3 text-sm font-extrabold text-slate-900 dark:text-slate-100">
                  {item.label}
                </span>
                <span className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  {item.desc}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Level & 3. Question Count */}
      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-3">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            2. Trình độ hiện tại
          </label>
          <div className="grid grid-cols-3 gap-2.5">
            {LEVELS.map((lvl) => {
              const selected = level === lvl.id;
              return (
                <button
                  key={lvl.id}
                  type="button"
                  onClick={() => setLevel(lvl.id)}
                  className={`rounded-2xl border-2 p-3 text-left transition ${
                    selected
                      ? 'border-emerald-500 bg-emerald-50/70 dark:border-emerald-400/50 dark:bg-emerald-500/20'
                      : 'border-slate-200/80 bg-white hover:bg-slate-50 dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-white/20 dark:hover:bg-slate-800'
                  }`}
                >
                  <p className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
                    {lvl.id}
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] font-bold text-indigo-600 dark:text-indigo-300">
                    {lvl.cefr}
                  </p>
                  <p className="mt-1 text-[11px] leading-tight text-slate-500 dark:text-slate-400">
                    {lvl.hint}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-3">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            3. Số lượng câu hỏi
          </label>
          <div className="grid grid-cols-3 gap-2.5">
            {COUNTS.map((count) => {
              const selected = questionCount === count;
              return (
                <button
                  key={count}
                  type="button"
                  onClick={() => setQuestionCount(count)}
                  className={`rounded-2xl border-2 p-3.5 text-center transition ${
                    selected
                      ? 'border-indigo-500 bg-indigo-50/70 dark:border-indigo-400/50 dark:bg-indigo-500/20'
                      : 'border-slate-200/80 bg-white hover:bg-slate-50 dark:border-white/10 dark:bg-slate-800/75 dark:hover:border-white/20 dark:hover:bg-slate-800'
                  }`}
                >
                  <p className="text-xl font-extrabold text-slate-900 dark:text-slate-100">
                    {count}
                  </p>
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    câu hỏi
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 4. Optional Custom Topic */}
      <div className="space-y-3">
        <label
          htmlFor="quiz-topic-input"
          className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
        >
          4. Chủ đề tùy chọn (không bắt buộc)
        </label>
        <Input
          id="quiz-topic-input"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="Nhập chủ đề bất kỳ (VD: Business Email, Conditionals, AI & Tech)..."
          className="h-12"
        />

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-400">Gợi ý:</span>
          {TOPIC_SUGGESTIONS[targetGoal].map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => setTopic(suggestion)}
              className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                topic === suggestion
                  ? 'border-indigo-300 bg-indigo-50 text-indigo-700 dark:border-indigo-400/50 dark:bg-indigo-500/20 dark:text-indigo-200'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {suggestion}
            </button>
          ))}
        </div>
      </div>

      {errorMessage && (
        <p className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700 dark:border-rose-400/40 dark:bg-rose-500/15 dark:text-rose-200">
          {errorMessage}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-6 dark:border-white/10">
        <p className="text-xs text-slate-500">
          Bao gồm <strong>Trắc nghiệm 4 đáp án</strong> (phím tắt A–D) và{' '}
          <strong>Điền từ vào chỗ trống</strong> (chuẩn hóa tự động).
        </p>

        <Button
          type="button"
          size="lg"
          disabled={isGenerating}
          onClick={() => void handleStart()}
          className="border-b-4 border-emerald-700 bg-emerald-500 px-8 font-extrabold text-white hover:bg-emerald-600 active:translate-y-0.5 active:border-b-2"
        >
          {isGenerating ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Đang khởi tạo đề thi...
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              Bắt đầu làm bài
            </>
          )}
        </Button>
      </div>
    </Card>
  );
}
