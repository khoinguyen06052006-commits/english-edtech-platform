'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { GrammarProgressStatus } from '@/core/entities/grammar.entity';
import { createServerContainer } from '@/infrastructure/di/container';
import { isSupabaseConfigured } from '@/infrastructure/supabase/config';
import { recordStudyActivity } from '@/presentation/actions/profile.actions';

export type GrammarActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const SubmitGrammarPracticeSchema = z.object({
  topicId: z.string().min(1),
  topicSlug: z.string().min(1),
  scorePercent: z.number().min(0).max(100),
});

export async function submitGrammarPracticeAction(input: {
  topicId: string;
  topicSlug: string;
  scorePercent: number;
}): Promise<
  GrammarActionResult<{
    status: GrammarProgressStatus;
    bestScore: number;
    attemptsCount: number;
    currentStreak?: number;
    mode: 'SUPABASE' | 'DEMO_MODE';
  }>
> {
  const parsed = SubmitGrammarPracticeSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: 'Dữ liệu kết quả luyện tập không hợp lệ.' };
  }

  const roundedScore = Math.round(parsed.data.scorePercent);
  const earnedStatus: GrammarProgressStatus =
    roundedScore >= 80 ? 'mastered' : 'learning';

  if (!isSupabaseConfigured()) {
    return {
      ok: true,
      data: {
        status: earnedStatus,
        bestScore: roundedScore,
        attemptsCount: 1,
        mode: 'DEMO_MODE',
      },
    };
  }

  try {
    const { supabase } = createServerContainer();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return {
        ok: true,
        data: {
          status: earnedStatus,
          bestScore: roundedScore,
          attemptsCount: 1,
          mode: 'DEMO_MODE',
        },
      };
    }

    let finalStatus: GrammarProgressStatus = earnedStatus;
    let finalBestScore = roundedScore;
    let finalAttempts = 1;

    try {
      // Resolve real UUID if client used static fallback ID `local-...`
      let dbTopicId: string | null = null;
      if (UUID_REGEX.test(parsed.data.topicId)) {
        dbTopicId = parsed.data.topicId;
      } else {
        const { data: bySlug } = await supabase
          .from('grammar_topics')
          .select('id')
          .eq('slug', parsed.data.topicSlug)
          .maybeSingle();
        dbTopicId = bySlug?.id ?? null;
      }

      if (dbTopicId) {
        const { data: existing } = await supabase
          .from('user_grammar_progress')
          .select('id, status, best_score, attempts_count')
          .eq('user_id', user.id)
          .eq('topic_id', dbTopicId)
          .maybeSingle();

        if (existing) {
          finalStatus =
            existing.status === 'mastered' || roundedScore >= 80
              ? 'mastered'
              : 'learning';
          finalBestScore = Math.max(existing.best_score, roundedScore);
          finalAttempts = existing.attempts_count + 1;

          await supabase
            .from('user_grammar_progress')
            .update({
              status: finalStatus,
              best_score: finalBestScore,
              attempts_count: finalAttempts,
              last_practiced_at: new Date().toISOString(),
            })
            .eq('id', existing.id);
        } else {
          await supabase.from('user_grammar_progress').insert({
            user_id: user.id,
            topic_id: dbTopicId,
            status: finalStatus,
            best_score: finalBestScore,
            attempts_count: 1,
            last_practiced_at: new Date().toISOString(),
          });
        }
      }
    } catch {
      // Non-blocking if migration 0005 hasn't been applied on remote Supabase yet
    }

    // Log grammar practice + score into daily_study_logs & maintain Streak
    const streakResult = await recordStudyActivity(user.id, 1, roundedScore);

    revalidatePath('/grammar');
    revalidatePath(`/grammar/${parsed.data.topicSlug}`);
    revalidatePath('/profile');
    revalidatePath('/');

    return {
      ok: true,
      data: {
        status: finalStatus,
        bestScore: finalBestScore,
        attemptsCount: finalAttempts,
        currentStreak: streakResult?.currentStreak,
        mode: 'SUPABASE',
      },
    };
  } catch (err) {
    console.error('[submitGrammarPracticeAction]', err);
    return {
      ok: false,
      error: 'Không thể lưu tiến độ ngữ pháp lúc này. Vui lòng thử lại.',
    };
  }
}
