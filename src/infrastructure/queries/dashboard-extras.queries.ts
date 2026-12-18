import { CEFRLevel } from '@/core/entities/flashcard.entity';
import {
  WeaknessDiagnosticReport,
  buildWeaknessDiagnosticReport,
} from '@/domain/diagnostics/weakness-analyzer';
import { DailyActivitySnapshot } from '@/domain/gamification/daily-quests';
import { getDateStringsInTimeZone } from '@/core/services/streak-calculator.service';
import { createServerContainer } from '@/infrastructure/di/container';

export interface WordOfTheDayData {
  id: string;
  dateStr: string;
  frontText: string;
  backText: string;
  partOfSpeech: string | null;
  cefrLevel: CEFRLevel;
  ipa: string | null;
  exampleSentence: string | null;
  exampleTranslation: string | null;
  deckTitle: string;
}

export interface DashboardPackageCData {
  todayStr: string;
  wordOfTheDay: WordOfTheDayData;
  dailySnapshot: DailyActivitySnapshot;
  questState: {
    chestClaimedDate: string | null;
    streakFreezeTickets: number;
    unlockedRewards: string[];
  } | null;
  weaknessReport: WeaknessDiagnosticReport;
}

const FALLBACK_WOTD_POOL: Array<Omit<WordOfTheDayData, 'dateStr'>> = [
  {
    id: 'wotd-fb-1',
    frontText: 'resilient',
    backText: 'kiên cường, có khả năng phục hồi nhanh',
    partOfSpeech: 'adjective',
    cefrLevel: 'B2',
    ipa: '/rɪˈzɪl.jənt/',
    exampleSentence: 'Resilient learners treat mistakes as helpful clues rather than failures.',
    exampleTranslation: 'Những người học kiên cường xem lỗi sai là manh mối hữu ích thay vì thất bại.',
    deckTitle: 'Từ vựng học thuật B2',
  },
  {
    id: 'wotd-fb-2',
    frontText: 'momentum',
    backText: 'đà phát triển, động lực tiến lên',
    partOfSpeech: 'noun',
    cefrLevel: 'B2',
    ipa: '/məˈmen.təm/',
    exampleSentence: 'Studying ten minutes every morning keeps your language momentum alive.',
    exampleTranslation: 'Học mười phút mỗi sáng giúp giữ vững đà tiến bộ ngoại ngữ của bạn.',
    deckTitle: 'Business & Productivity B2',
  },
  {
    id: 'wotd-fb-3',
    frontText: 'articulate',
    backText: 'diễn đạt rõ ràng, mạch lạc',
    partOfSpeech: 'verb',
    cefrLevel: 'C1',
    ipa: '/ɑːˈtɪk.jə.leɪt/',
    exampleSentence: 'Reading widely helps you articulate complex ideas with effortless clarity.',
    exampleTranslation: 'Đọc rộng giúp bạn diễn đạt những ý tưởng phức tạp một cách mạch lạc tự nhiên.',
    deckTitle: 'IELTS Academic C1',
  },
  {
    id: 'wotd-fb-4',
    frontText: 'pragmatic',
    backText: 'thực tế, chú trọng tính ứng dụng',
    partOfSpeech: 'adjective',
    cefrLevel: 'C1',
    ipa: '/præɡˈmæt.ɪk/',
    exampleSentence: 'They adopted a pragmatic approach to reduce office energy consumption.',
    exampleTranslation: 'Họ đã áp dụng cách tiếp cận thực tế để giảm mức tiêu thụ năng lượng văn phòng.',
    deckTitle: 'Business English C1',
  },
  {
    id: 'wotd-fb-5',
    frontText: 'versatile',
    backText: 'đa năng, linh hoạt trong nhiều tình huống',
    partOfSpeech: 'adjective',
    cefrLevel: 'B2',
    ipa: '/ˈvɜː.sə.taɪl/',
    exampleSentence: 'This versatile phrase fits naturally in both casual talks and business emails.',
    exampleTranslation: 'Cụm từ linh hoạt này phù hợp tự nhiên cả trong hội thoại thường ngày lẫn email công việc.',
    deckTitle: 'Core Vocabulary B2',
  },
];

function deterministicDateIndex(dateStr: string, length: number): number {
  let hash = 5381;
  for (let i = 0; i < dateStr.length; i += 1) {
    hash = ((hash << 5) + hash + dateStr.charCodeAt(i)) >>> 0;
  }
  return length > 0 ? hash % length : 0;
}

export async function loadDashboardPackageCData(params: {
  userId: string | null;
  timezone?: string;
}): Promise<DashboardPackageCData> {
  const { today: todayStr } = getDateStringsInTimeZone(
    params.timezone ?? 'Asia/Ho_Chi_Minh'
  );

  const fallbackPick =
    FALLBACK_WOTD_POOL[
      deterministicDateIndex(todayStr, FALLBACK_WOTD_POOL.length)
    ];

  let wordOfTheDay: WordOfTheDayData = {
    ...fallbackPick,
    dateStr: todayStr,
  };

  let dailySnapshot: DailyActivitySnapshot = {
    dateStr: todayStr,
    cardsReviewedToday: 0,
    readingCompletedToday: 0,
    quizzesOrGamesToday: 0,
    journalWrittenToday: 0,
  };

  let questState: DashboardPackageCData['questState'] = null;
  let weaknessReport = buildWeaknessDiagnosticReport({
    partOfSpeechCounts: {},
    levelCounts: {},
    grammarTopicCounts: {},
  });

  try {
    const container = createServerContainer();

    // 1. Word of the Day (prefer B1-C1 cards with example sentence & IPA)
    const { data: midDecks } = await container.supabase
      .from('decks')
      .select('id, title, cefr_level')
      .eq('is_public', true)
      .in('cefr_level', ['B1', 'B2', 'C1'])
      .limit(60);

    if (midDecks && midDecks.length > 0) {
      const deckMap = new Map(
        midDecks.map((d) => [
          d.id,
          { title: d.title, cefrLevel: d.cefr_level as CEFRLevel },
        ])
      );
      const deckIds = midDecks.map((d) => d.id);
      const { data: wotdCards } = await container.supabase
        .from('cards')
        .select(
          'id, deck_id, front_text, back_text, part_of_speech, ipa, example_sentence, example_translation'
        )
        .in('deck_id', deckIds.slice(0, 25))
        .not('example_sentence', 'is', null)
        .order('id', { ascending: true })
        .limit(120);

      if (wotdCards && wotdCards.length > 0) {
        const chosen =
          wotdCards[deterministicDateIndex(todayStr, wotdCards.length)];
        const dMeta = deckMap.get(chosen.deck_id);
        wordOfTheDay = {
          id: chosen.id,
          dateStr: todayStr,
          frontText: chosen.front_text,
          backText: chosen.back_text,
          partOfSpeech: chosen.part_of_speech,
          cefrLevel: dMeta?.cefrLevel ?? 'B1',
          ipa: chosen.ipa,
          exampleSentence: chosen.example_sentence,
          exampleTranslation: chosen.example_translation,
          deckTitle: dMeta?.title ?? 'Kho từ vựng chuẩn',
        };
      }
    }

    if (!params.userId) {
      return {
        todayStr,
        wordOfTheDay,
        dailySnapshot,
        questState,
        weaknessReport,
      };
    }

    const userId = params.userId;

    // 2. Real daily activity + Weakness signals + Quest State
    const [logRes, readingTodayRes, weakProgress, wrongAttempts] =
      await Promise.all([
        container.supabase
          .from('daily_study_logs')
          .select('cards_reviewed, quizzes_completed')
          .eq('user_id', userId)
          .eq('study_date', todayStr)
          .maybeSingle(),
        container.supabase
          .from('user_reading_progress')
          .select('id')
          .eq('user_id', userId)
          .eq('status', 'completed')
          .gte('completed_at', `${todayStr}T00:00:00Z`),
        container.repositories.progressRepository
          .findWeakOrStudiedProgress(userId, 60)
          .catch(() => []),
        container.useCases.getWrongAnswersReview
          .execute(userId, 15)
          .catch(() => []),
      ]);

    let journalTodayCount = 0;
    try {
      const { data: jRows } = await container.supabase
        .from('journal_entries')
        .select('id')
        .eq('user_id', userId)
        .eq('prompt_date', todayStr);
      journalTodayCount = jRows?.length ?? 0;
    } catch {
      journalTodayCount = 0;
    }

    try {
      const { data: qRow } = await container.supabase
        .from('user_quest_state')
        .select('chest_claimed_date, streak_freeze_tickets, unlocked_rewards')
        .eq('user_id', userId)
        .maybeSingle();
      if (qRow) {
        questState = {
          chestClaimedDate: qRow.chest_claimed_date,
          streakFreezeTickets: qRow.streak_freeze_tickets,
          unlockedRewards: Array.isArray(qRow.unlocked_rewards)
            ? qRow.unlocked_rewards
            : [],
        };
      }
    } catch {
      questState = null;
    }

    dailySnapshot = {
      dateStr: todayStr,
      cardsReviewedToday: logRes.data?.cards_reviewed ?? 0,
      readingCompletedToday: readingTodayRes.data?.length ?? 0,
      quizzesOrGamesToday: logRes.data?.quizzes_completed ?? 0,
      journalWrittenToday: journalTodayCount,
    };

    // Build weakness signals from weak SM-2 cards + wrong quiz attempts
    const posCounts: Record<string, number> = {};
    const levelCounts: Record<string, number> = {};
    const grammarCounts: Record<string, number> = {};

    const strugglingProgress = weakProgress.filter(
      (p) =>
        p.lapseCount > 0 ||
        (p.lastQuality !== null && p.lastQuality < 3) ||
        p.status === 'relearning'
    );

    if (strugglingProgress.length > 0) {
      const cardIds = strugglingProgress.map((p) => p.cardId).slice(0, 40);
      const deckIds = Array.from(
        new Set(strugglingProgress.map((p) => p.deckId))
      ).slice(0, 30);

      const [cardsData, decksData] = await Promise.all([
        container.repositories.cardRepository.findByIds(cardIds).catch(() => []),
        container.supabase
          .from('decks')
          .select('id, cefr_level')
          .in('id', deckIds),
      ]);

      const deckLvlMap = new Map(
        (decksData.data ?? []).map((d) => [d.id, d.cefr_level])
      );
      cardsData.forEach((c) => {
        if (c.partOfSpeech) {
          posCounts[c.partOfSpeech] = (posCounts[c.partOfSpeech] ?? 0) + 1;
        }
        const lvl = deckLvlMap.get(c.deckId);
        if (lvl) {
          levelCounts[lvl] = (levelCounts[lvl] ?? 0) + 1;
        }
      });
    }

    wrongAttempts.forEach((attempt) => {
      attempt.wrongAnswers.forEach((w) => {
        if (w.grammarTopic) {
          grammarCounts[w.grammarTopic] =
            (grammarCounts[w.grammarTopic] ?? 0) + 1;
        }
      });
    });

    weaknessReport = buildWeaknessDiagnosticReport({
      partOfSpeechCounts: posCounts,
      levelCounts,
      grammarTopicCounts: grammarCounts,
    });
  } catch {
    // Graceful fallback already populated
  }

  return {
    todayStr,
    wordOfTheDay,
    dailySnapshot,
    questState,
    weaknessReport,
  };
}
