'use server';

import { DeckLevel, Card } from '@/core/entities/flashcard.entity';
import { createServerContainer } from '@/infrastructure/di/container';
import { requireActionUser } from '@/infrastructure/supabase/require-auth';
import { recordStudyActivity } from '@/presentation/actions/profile.actions';

const VALID_CEFR_LEVELS: DeckLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

export async function recordTargetRangeSessionAction(input: {
  correctCount: number;
  totalCount: number;
  accuracyPercent: number;
  totalScore: number;
}) {
  const auth = await requireActionUser();
  if (!auth.ok) {
    return { ok: false as const, error: auth.error };
  }

  try {
    const safeCards = Math.max(0, Math.round(input.correctCount));
    const safeScore = Math.max(0, Math.min(100, Math.round(input.accuracyPercent)));

    const streakStats = await recordStudyActivity(
      auth.user.id,
      safeCards,
      safeScore
    );

    return {
      ok: true as const,
      streakStats,
    };
  } catch (error) {
    return {
      ok: false as const,
      error:
        error instanceof Error
          ? error.message
          : 'Không thể lưu kết quả Bắn Mục Tiêu.',
    };
  }
}

export async function fetchTargetRangeCardsAction(input: {
  source: 'deck' | 'level';
  deckId?: string;
  cefrLevel?: string;
  limit?: number;
}): Promise<{ ok: boolean; cards: Card[]; error?: string }> {
  const auth = await requireActionUser();
  if (!auth.ok) {
    return { ok: false, cards: [], error: auth.error };
  }

  try {
    const container = createServerContainer();

    if (input.source === 'deck' && input.deckId) {
      const deck = await container.repositories.deckRepository.findById(
        input.deckId
      );
      if (!deck) {
        return { ok: false, cards: [], error: 'Không tìm thấy bộ thẻ đã chọn.' };
      }
      if (!deck.isPublic && deck.createdBy !== auth.user.id) {
        return { ok: false, cards: [], error: 'Bạn không có quyền truy cập bộ thẻ này.' };
      }
      const cards = await container.repositories.cardRepository.findByDeckId(
        deck.id
      );
      return { ok: true, cards };
    }

    if (input.source === 'level' && input.cefrLevel) {
      const normalized = input.cefrLevel.toUpperCase() as DeckLevel;
      if (!VALID_CEFR_LEVELS.includes(normalized)) {
        return { ok: false, cards: [], error: 'Cấp độ CEFR không hợp lệ.' };
      }
      const cards =
        await container.repositories.cardRepository.findPublicByLevels(
          [normalized],
          Math.max(10, Math.min(input.limit ?? 80, 120))
        );
      return { ok: true, cards };
    }

    return { ok: false, cards: [], error: 'Nguồn từ vựng không hợp lệ.' };
  } catch (error) {
    return {
      ok: false,
      cards: [],
      error:
        error instanceof Error
          ? error.message
          : 'Không thể tải danh sách từ vựng.',
    };
  }
}
