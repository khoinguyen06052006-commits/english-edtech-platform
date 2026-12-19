'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  FolderPlus,
  Gamepad2,
  Globe,
  Headphones,
  Loader2,
  Lock,
  Search,
  Sparkles,
  Target,
  Zap,
} from 'lucide-react';
import { Card as FlashcardEntity, Deck } from '@/core/entities/flashcard.entity';
import { fetchTargetRangeCardsAction } from '@/presentation/actions/game.actions';
import { AudioCommutePlayer } from '@/presentation/components/features/audio/AudioCommutePlayer';
import { MindmapBranchId } from '@/shared/constants/vocabulary-tree-taxonomy';
import { CreateDeckModal } from '@/presentation/components/features/flashcards/CreateDeckModal';
import {
  DeckProgressSummary,
  VocabularyMindmapTree,
} from '@/presentation/components/features/flashcards/VocabularyMindmapTree';
import { DeckQuickQuizTrigger } from '@/presentation/components/features/quizzes/DeckQuickQuizTrigger';
import { StudyEmptyState } from '@/presentation/components/shared/StudyEmptyState';
import { Badge } from '@/presentation/components/ui/badge';
import { Button } from '@/presentation/components/ui/button';
import { Card } from '@/presentation/components/ui/card';
import { Input } from '@/presentation/components/ui/input';

interface DeckCatalogClientProps {
  decks: Deck[];
  currentUserId?: string | null;
  basePath?: '/flashcards' | '/decks';
  isDemo?: boolean;
  deckProgressMap?: Record<string, DeckProgressSummary>;
  initialBranchId?: MindmapBranchId | null;
  initialLeafSlug?: string | null;
}

const CATEGORY_FILTERS = ['Tất cả', 'IELTS', 'TOEIC', 'Giao tiếp', 'Cá nhân'];
const LEVEL_FILTERS = ['Tất cả', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

export function DeckCatalogClient({
  decks,
  currentUserId = null,
  basePath = '/flashcards',
  isDemo = false,
  deckProgressMap = {},
  initialBranchId = null,
  initialLeafSlug = null,
}: DeckCatalogClientProps) {
  const [activeView, setActiveView] = useState<'mindmap' | 'list'>('mindmap');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('Tất cả');
  const [levelFilter, setLevelFilter] = useState('Tất cả');
  const [audioCommuteOpen, setAudioCommuteOpen] = useState(false);
  const [audioLoadingDeckId, setAudioLoadingDeckId] = useState<string | null>(
    null
  );
  const [audioDeckTitle, setAudioDeckTitle] = useState('');
  const [audioCards, setAudioCards] = useState<FlashcardEntity[]>([]);

  const handleOpenCommuteAudio = async (deckToPlay?: Deck) => {
    const candidate =
      deckToPlay ??
      decks.find((d) => d.cardsCount > 0) ??
      decks[0];
    if (!candidate || candidate.cardsCount === 0) return;
    setAudioLoadingDeckId(candidate.id);
    const res = await fetchTargetRangeCardsAction({
      source: 'deck',
      deckId: candidate.id,
    });
    setAudioLoadingDeckId(null);
    if (res.ok && res.cards.length > 0) {
      setAudioDeckTitle(candidate.title);
      setAudioCards(res.cards);
      setAudioModalOpenSafely(true);
    }
  };

  const setAudioModalOpenSafely = (open: boolean) => {
    setAudioCommuteOpen(open);
  };

  const filteredDecks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return decks.filter((deck) => {
      const matchesSearch =
        !q ||
        deck.title.toLowerCase().includes(q) ||
        deck.topic.toLowerCase().includes(q) ||
        (deck.description ?? '').toLowerCase().includes(q);

      const matchesLevel =
        levelFilter === 'Tất cả' || deck.cefrLevel === levelFilter;

      let matchesCategory = true;
      if (categoryFilter === 'IELTS') {
        matchesCategory =
          deck.examTag === 'IELTS' ||
          deck.topic.toLowerCase().includes('ielts');
      } else if (categoryFilter === 'TOEIC') {
        matchesCategory =
          deck.examTag === 'TOEIC' ||
          deck.topic.toLowerCase().includes('toeic');
      } else if (categoryFilter === 'Giao tiếp') {
        matchesCategory =
          deck.topic.toLowerCase().includes('giao tiếp') ||
          deck.topic.toLowerCase().includes('conversation') ||
          deck.topic.toLowerCase().includes('phrasal') ||
          deck.topic.toLowerCase().includes('travel') ||
          deck.topic.toLowerCase().includes('business english');
      } else if (categoryFilter === 'Cá nhân') {
        matchesCategory =
          Boolean(currentUserId && deck.createdBy === currentUserId) ||
          deck.topic.toLowerCase().includes('cá nhân');
      }

      return matchesSearch && matchesLevel && matchesCategory;
    });
  }, [categoryFilter, currentUserId, decks, levelFilter, search]);

  return (
    <div className="space-y-6">
      {/* Header + Create Deck Button */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Kho Flashcard Tiếng Anh (SRS SM-2)
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Khám phá bộ từ vựng chuẩn, tự tạo bộ thẻ cá nhân hoặc nhập nhanh từ danh sách &amp; file CSV.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            disabled={Boolean(audioLoadingDeckId) || decks.length === 0}
            onClick={() => void handleOpenCommuteAudio()}
            className="border-indigo-200 bg-indigo-50 font-bold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-400/40 dark:bg-indigo-500/20 dark:text-indigo-200 dark:hover:bg-indigo-500/30"
          >
            {audioLoadingDeckId ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Headphones className="h-4 w-4" />
            )}
            🎧 Nghe Thụ Động
          </Button>
          <Button
            variant="outline"
            asChild
            className="border-orange-200 bg-orange-50 font-bold text-orange-700 hover:bg-orange-100 dark:border-orange-400/40 dark:bg-orange-500/20 dark:text-orange-200 dark:hover:bg-orange-500/30"
          >
            <Link href="/games">
              <Gamepad2 className="h-4 w-4" />
              Mini-Games
            </Link>
          </Button>
          <Button
            variant="outline"
            asChild
            className="border-orange-200 bg-orange-50 font-bold text-orange-700 hover:bg-orange-100 dark:border-orange-400/40 dark:bg-orange-500/20 dark:text-orange-200 dark:hover:bg-orange-500/30"
          >
            <Link href="/games/target-range">
              <Target className="h-4 w-4" />
              🎯 Bắn Mục Tiêu
            </Link>
          </Button>
          <Button
            variant="outline"
            asChild
            className="border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-400/40 dark:bg-rose-500/20 dark:text-rose-200 dark:hover:bg-rose-500/30"
          >
            <Link href="/decks/demo-deck-mistakes/study">
              <Sparkles className="h-4 w-4" />
              Bộ thẻ lỗi sai
            </Link>
          </Button>
          <CreateDeckModal />
        </div>
      </div>

      {isDemo && (
        <div className="rounded-2xl border border-indigo-100 bg-indigo-50/70 px-4 py-3 text-xs font-medium text-indigo-800 dark:border-indigo-400/30 dark:bg-indigo-500/15 dark:text-indigo-200">
          Đang hiển thị bộ thẻ mẫu. Khi cấu hình Supabase &amp; chạy migration SQL, các bộ thẻ bạn tạo sẽ lưu trực tiếp vào cơ sở dữ liệu.
        </div>
      )}

      {/* View Switcher Tabs: Mindmap Tree (default) vs Deck List */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-xs backdrop-blur-md sm:inline-flex dark:border-white/10 dark:bg-slate-900/80">
        <button
          type="button"
          onClick={() => setActiveView('mindmap')}
          className={`rounded-xl border px-4 py-2 text-xs font-extrabold transition sm:text-sm ${
            activeView === 'mindmap'
              ? 'border-emerald-500 bg-emerald-500 text-white shadow-sm dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200'
              : 'border-transparent text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/75 dark:hover:text-slate-100'
          }`}
        >
          🌳 Sơ đồ Cây Mindmap
        </button>
        <button
          type="button"
          onClick={() => setActiveView('list')}
          className={`rounded-xl border px-4 py-2 text-xs font-extrabold transition sm:text-sm ${
            activeView === 'list'
              ? 'border-slate-900 bg-slate-900 text-white shadow-sm dark:border-indigo-400/50 dark:bg-indigo-500/20 dark:text-indigo-200'
              : 'border-transparent text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/75 dark:hover:text-slate-100'
          }`}
        >
          📋 Danh sách bộ thẻ ({decks.length})
        </button>
      </div>

      {activeView === 'mindmap' ? (
        <VocabularyMindmapTree
          decks={decks}
          deckProgressMap={deckProgressMap}
          basePath={basePath}
          initialBranchId={initialBranchId}
          initialLeafSlug={initialLeafSlug}
        />
      ) : (
        <>
      {/* Search & Filters */}
      <Card className="space-y-4 p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm bộ thẻ theo tên, chủ đề..."
              className="pl-10"
            />
          </div>

          <select
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value)}
            className="flex h-11 rounded-xl border border-input bg-background px-3.5 text-sm font-semibold text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:border-white/15 dark:bg-slate-800/80 dark:text-slate-100"
          >
            {LEVEL_FILTERS.map((lvl) => (
              <option key={lvl} value={lvl} className="dark:bg-slate-900 dark:text-slate-100">
                {lvl === 'Tất cả' ? 'Mọi trình độ' : `Trình độ ${lvl}`}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap gap-2">
          {CATEGORY_FILTERS.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${
                categoryFilter === cat
                  ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-400/50 dark:bg-indigo-500/20 dark:text-indigo-200'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300 dark:hover:border-white/20 dark:hover:bg-slate-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </Card>

      {/* Deck Grid */}
      {filteredDecks.length === 0 ? (
        <StudyEmptyState
          icon={FolderPlus}
          tone="indigo"
          title="Không tìm thấy bộ thẻ phù hợp"
          description="Thử xóa bộ lọc hiện tại hoặc tìm với từ khóa khác để xem toàn bộ kho Flashcard."
          action={{
            label: 'Xóa bộ lọc',
            onClick: () => {
              setSearch('');
              setCategoryFilter('Tất cả');
              setLevelFilter('Tất cả');
            },
          }}
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredDecks.map((deck) => {
            const isOwner = Boolean(
              currentUserId && deck.createdBy === currentUserId
            );
            return (
              <Card
                key={deck.id}
                className="flex flex-col justify-between p-6 transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge className="bg-indigo-50 text-indigo-700 hover:bg-indigo-50 dark:border dark:border-indigo-400/30 dark:bg-indigo-500/20 dark:text-indigo-200">
                        {deck.cefrLevel}
                      </Badge>
                      <Badge variant="secondary">{deck.topic}</Badge>
                      {deck.examTag && (
                        <Badge
                          variant="outline"
                          className="border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-400/40 dark:bg-amber-500/20 dark:text-amber-200"
                        >
                          {deck.examTag}
                        </Badge>
                      )}
                    </div>

                    <span
                      title={deck.isPublic ? 'Công khai' : 'Riêng tư'}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400"
                    >
                      {deck.isPublic ? (
                        <>
                          <Globe className="h-3.5 w-3.5" />
                          Công khai
                        </>
                      ) : (
                        <>
                          <Lock className="h-3.5 w-3.5" />
                          Riêng tư
                        </>
                      )}
                    </span>
                  </div>

                  <h2 className="mt-3 text-lg font-bold text-slate-900">
                    {deck.title}
                  </h2>
                  {deck.description && (
                    <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-slate-600">
                      {deck.description}
                    </p>
                  )}
                </div>

                <div className="mt-6 space-y-3 border-t border-slate-100 pt-4">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                      <BookOpen className="h-3.5 w-3.5" />
                      {deck.cardsCount} thẻ từ vựng
                    </span>
                    {isOwner && (
                      <span className="text-emerald-600">Bộ thẻ của bạn</span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1"
                      asChild
                    >
                      <Link href={`${basePath}/${deck.id}`}>
                        {isOwner ? 'Thêm từ / Chi tiết' : 'Chi tiết'}
                      </Link>
                    </Button>
                    <DeckQuickQuizTrigger
                      deckId={deck.id}
                      deckTitle={deck.title}
                      cardsCount={deck.cardsCount}
                      compact
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={
                        deck.cardsCount === 0 || audioLoadingDeckId === deck.id
                      }
                      onClick={() => void handleOpenCommuteAudio(deck)}
                      title="Nghe thụ động bộ thẻ này"
                      className="border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 dark:border-indigo-400/40 dark:bg-indigo-500/20 dark:text-indigo-200"
                    >
                      {audioLoadingDeckId === deck.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Headphones className="h-3.5 w-3.5" />
                      )}
                      Nghe
                    </Button>
                    <Button
                      size="sm"
                      className="flex-1 border-b-2 border-emerald-700 bg-emerald-500 font-bold text-white hover:bg-emerald-600"
                      asChild
                    >
                      <Link href={`${basePath}/${deck.id}/study`}>
                        <Zap className="h-3.5 w-3.5 fill-current" />
                        Học SRS
                      </Link>
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
        </>
      )}

      <AudioCommutePlayer
        isOpen={audioCommuteOpen}
        onClose={() => setAudioCommuteOpen(false)}
        source={{
          kind: 'flashcards',
          title: audioDeckTitle || 'Bộ thẻ từ vựng',
          cards: audioCards,
        }}
      />
    </div>
  );
}
