'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  BookOpen,
  ChevronDown,
  Download,
  FileSpreadsheet,
  Globe,
  Headphones,
  Lock,
  Network,
  Printer,
  Search,
  Trash2,
  Volume2,
  Zap,
} from 'lucide-react';
import { WordWebSvg } from '@/components/vocabulary/WordWebSvg';
import {
  Card as FlashcardEntity,
  Deck,
  formatPartOfSpeechLabel,
} from '@/core/entities/flashcard.entity';
import { deleteCardFromDeckAction } from '@/presentation/actions/flashcard.actions';
import { AudioCommutePlayer } from '@/presentation/components/features/audio/AudioCommutePlayer';
import { AddCardForm } from '@/presentation/components/features/flashcards/AddCardForm';
import { BulkImportModal } from '@/presentation/components/features/flashcards/BulkImportModal';
import { CreateDeckModal } from '@/presentation/components/features/flashcards/CreateDeckModal';
import { DeckQuickTargetRangeTrigger } from '@/presentation/components/features/games/DeckQuickTargetRangeTrigger';
import { DeckQuickQuizTrigger } from '@/presentation/components/features/quizzes/DeckQuickQuizTrigger';
import { Badge } from '@/presentation/components/ui/badge';
import { Button } from '@/presentation/components/ui/button';
import { Card } from '@/presentation/components/ui/card';
import { Input } from '@/presentation/components/ui/input';
import { Modal } from '@/presentation/components/ui/modal';
import { useSpeech } from '@/presentation/hooks/useSpeech';
import { triggerAnkiCsvDownload } from '@/shared/utils/deck-export';

interface DeckDetailClientProps {
  deck: Deck;
  initialCards: FlashcardEntity[];
  canEdit: boolean;
  backHref?: string;
  studyHref?: string;
}

export function DeckDetailClient({
  deck,
  initialCards,
  canEdit,
  backHref = '/flashcards',
  studyHref,
}: DeckDetailClientProps) {
  const router = useRouter();
  const { speak } = useSpeech({ rate: 0.92 });
  const [cards, setCards] = useState<FlashcardEntity[]>(initialCards);
  const [searchTerm, setSearchTerm] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [bulkSuccessMsg, setBulkSuccessMsg] = useState<string | null>(null);
  const [audioCommuteOpen, setAudioCommuteOpen] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [printMode, setPrintMode] = useState<'study' | 'quiz'>('study');
  const [wordWebCard, setWordWebCard] = useState<FlashcardEntity | null>(null);
  const exportMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!exportMenuOpen) return;
    const onDown = (event: MouseEvent) => {
      if (
        exportMenuRef.current &&
        !exportMenuRef.current.contains(event.target as Node)
      ) {
        setExportMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [exportMenuOpen]);

  const handleTriggerPrint = (mode: 'study' | 'quiz') => {
    setPrintMode(mode);
    setExportMenuOpen(false);
    window.setTimeout(() => {
      window.print();
    }, 80);
  };

  const resolvedStudyHref = studyHref ?? `/flashcards/${deck.id}/study`;

  const filteredCards = cards.filter((c) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      c.frontText.toLowerCase().includes(q) ||
      c.backText.toLowerCase().includes(q)
    );
  });

  const handleCardAdded = (newCard: FlashcardEntity) => {
    setCards((prev) => {
      if (prev.some((c) => c.id === newCard.id)) return prev;
      return [...prev, newCard];
    });
  };

  const handleBulkCardsAdded = (
    newCards: FlashcardEntity[],
    skippedCount: number
  ) => {
    setCards((prev) => {
      const existingIds = new Set(prev.map((c) => c.id));
      const uniqueNew = newCards.filter((c) => !existingIds.has(c.id));
      return [...prev, ...uniqueNew];
    });
    setBulkSuccessMsg(
      skippedCount > 0
        ? `Đã thêm ${newCards.length} thẻ mới vào bộ thẻ (bỏ qua ${skippedCount} từ trùng lặp).`
        : `Đã thêm thành công ${newCards.length} thẻ mới vào bộ thẻ!`
    );
  };

  const handleDeleteCard = async (cardId: string) => {
    setDeletingId(cardId);
    const res = await deleteCardFromDeckAction({
      cardId,
      deckId: deck.id,
    });
    setDeletingId(null);

    if (res.ok) {
      setCards((prev) => prev.filter((c) => c.id !== cardId));
      router.refresh();
    }
  };

  return (
    <div className="space-y-7">
      {/* Deck Header */}
      <Card className="no-print p-6 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2.5">
            <Link
              href={backHref}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-900"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Quay lại danh sách bộ thẻ
            </Link>

            <div className="flex flex-wrap items-center gap-2">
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
              <Badge variant="outline" className="gap-1">
                {deck.isPublic ? (
                  <>
                    <Globe className="h-3 w-3" />
                    Công khai
                  </>
                ) : (
                  <>
                    <Lock className="h-3 w-3" />
                    Riêng tư
                  </>
                )}
              </Badge>
            </div>

            <h1 className="text-2xl font-extrabold text-slate-900">
              {deck.title}
            </h1>
            {deck.description && (
              <p className="max-w-2xl text-sm text-slate-600">
                {deck.description}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {canEdit && (
              <BulkImportModal
                deckId={deck.id}
                deckTopic={deck.topic}
                deckLevel={deck.cefrLevel}
                existingWords={cards.map((c) => c.frontText)}
                onCardsAdded={handleBulkCardsAdded}
              />
            )}
            <DeckQuickQuizTrigger
              deckId={deck.id}
              deckTitle={deck.title}
              cardsCount={cards.length}
            />
            <DeckQuickTargetRangeTrigger
              deckId={deck.id}
              deckTitle={deck.title}
              cardsCount={cards.length}
            />
            <Button
              type="button"
              variant="outline"
              disabled={cards.length === 0}
              onClick={() => setAudioCommuteOpen(true)}
              className="border-indigo-200 bg-indigo-50 font-bold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-400/40 dark:bg-indigo-500/20 dark:text-indigo-200"
            >
              <Headphones className="h-4 w-4" />
              🎧 Nghe Thụ Động
            </Button>

            {/* Export Deck Dropdown (Anki UTF-8 BOM CSV & A4 Print) */}
            <div ref={exportMenuRef} className="relative">
              <Button
                type="button"
                variant="outline"
                disabled={cards.length === 0}
                onClick={() => setExportMenuOpen((v) => !v)}
                className="border-slate-200 bg-white/90 font-bold text-slate-700 hover:bg-slate-50 dark:border-white/15 dark:bg-slate-800/80 dark:text-slate-200"
              >
                <Download className="h-4 w-4" />
                Xuất bộ thẻ
                <ChevronDown className="h-3.5 w-3.5" />
              </Button>

              {exportMenuOpen && (
                <div className="absolute right-0 top-full z-40 mt-2 w-64 overflow-hidden rounded-2xl border border-slate-200/90 bg-white/95 p-1.5 shadow-2xl backdrop-blur-xl dark:border-white/15 dark:bg-slate-900/95">
                  <button
                    type="button"
                    onClick={() => {
                      triggerAnkiCsvDownload(deck.slug || deck.title, cards);
                      setExportMenuOpen(false);
                    }}
                    className="flex w-full items-start gap-2.5 rounded-xl px-3 py-2.5 text-left transition hover:bg-emerald-50 dark:hover:bg-emerald-500/15"
                  >
                    <FileSpreadsheet className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-300" />
                    <div>
                      <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                        Tải file .csv chuẩn Anki / Excel
                      </p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400">
                        Có UTF-8 BOM chống lỗi font tiếng Việt
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleTriggerPrint('study')}
                    className="flex w-full items-start gap-2.5 rounded-xl px-3 py-2.5 text-left transition hover:bg-indigo-50 dark:hover:bg-indigo-500/15"
                  >
                    <Printer className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-300" />
                    <div>
                      <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                        In danh sách học A4
                      </p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400">
                        Nền trắng chữ đen sắc nét để học giấy
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleTriggerPrint('quiz')}
                    className="flex w-full items-start gap-2.5 rounded-xl px-3 py-2.5 text-left transition hover:bg-purple-50 dark:hover:bg-purple-500/15"
                  >
                    <Printer className="mt-0.5 h-4 w-4 shrink-0 text-purple-600 dark:text-purple-300" />
                    <div>
                      <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                        In phiếu tự kiểm tra A4
                      </p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400">
                        Ẩn nghĩa tiếng Việt để tự điền kiểm tra
                      </p>
                    </div>
                  </button>
                </div>
              )}
            </div>
            <Button
              size="lg"
              className="border-b-4 border-emerald-700 bg-emerald-500 font-extrabold text-white hover:bg-emerald-600"
              asChild
            >
              <Link href={resolvedStudyHref}>
                <Zap className="h-4 w-4 fill-current" />
                Bắt đầu học ({cards.length} thẻ)
              </Link>
            </Button>
          </div>
        </div>
      </Card>

      {/* Add Card Form (for Owner/Admin) */}
      {bulkSuccessMsg && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-200">
          {bulkSuccessMsg}
        </div>
      )}

      <div className="no-print">
      {canEdit ? (
        <AddCardForm
          deckId={deck.id}
          deckTopic={deck.topic}
          deckLevel={deck.cefrLevel}
          onCardAdded={handleCardAdded}
        />
      ) : (
        <Card className="flex flex-wrap items-center justify-between gap-4 border-indigo-100 bg-indigo-50/50 p-5 dark:border-indigo-400/30 dark:bg-indigo-500/15">
          <div>
            <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Bộ thẻ công khai của hệ thống
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Bạn có thể học ngay hoặc tự tạo bộ thẻ cá nhân để thêm từ vựng mới, tra nhanh từ điển &amp; nhập từ danh sách/CSV.
            </p>
          </div>
          <CreateDeckModal />
        </Card>
      )}
      </div>

      {/* Existing Cards List */}
      <section className="no-print space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-slate-700" />
            <h2 className="text-lg font-extrabold text-slate-900">
              Danh sách từ vựng ({cards.length})
            </h2>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Lọc từ trong bộ thẻ..."
              className="h-10 pl-9 text-xs"
            />
          </div>
        </div>

        {filteredCards.length === 0 ? (
          <Card className="border-dashed p-8 text-center text-sm text-slate-500">
            {cards.length === 0
              ? 'Bộ thẻ chưa có từ vựng nào. Hãy thêm từ đầu tiên ở khung phía trên!'
              : 'Không có từ nào khớp từ khóa tìm kiếm.'}
          </Card>
        ) : (
          <div className="grid gap-3">
            {filteredCards.map((card, idx) => (
              <Card
                key={card.id}
                className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-start"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-slate-400">
                      #{idx + 1}
                    </span>
                    <h3 className="text-lg font-extrabold text-slate-900">
                      {card.frontText}
                    </h3>
                    {card.ipa && (
                      <span className="font-mono text-xs font-semibold text-indigo-600">
                        {card.ipa}
                      </span>
                    )}
                    {card.partOfSpeech && (
                      <Badge variant="outline" className="text-[11px]">
                        {formatPartOfSpeechLabel(card.partOfSpeech)}
                      </Badge>
                    )}
                  </div>

                  <p className="text-sm font-semibold text-emerald-700">
                    {card.backText}
                  </p>

                  {card.exampleSentence && (
                    <div className="rounded-xl bg-[#FAF9F7] px-3.5 py-2.5 text-xs dark:border dark:border-white/10 dark:bg-slate-800/75">
                      <p className="font-semibold text-slate-800 dark:text-slate-200">
                        &ldquo;{card.exampleSentence}&rdquo;
                      </p>
                      {card.exampleTranslation && (
                        <p className="mt-0.5 text-slate-600 dark:text-slate-300">
                          {card.exampleTranslation}
                        </p>
                      )}
                    </div>
                  )}

                  {card.synonyms.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-bold text-slate-400">
                        Đồng nghĩa:
                      </span>
                      {card.synonyms.map((syn) => (
                        <Badge
                          key={syn}
                          variant="secondary"
                          className="text-[11px]"
                        >
                          {syn}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setWordWebCard(card)}
                    title="Mở Sơ Đồ Mạng Nhện Từ Vựng"
                    className="gap-1 border-purple-200 bg-purple-50/80 text-xs font-bold text-purple-700 hover:bg-purple-100 dark:border-purple-400/40 dark:bg-purple-500/15 dark:text-purple-200 dark:hover:bg-purple-500/25"
                  >
                    <Network className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Sơ Đồ Từ</span>
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => speak(card.frontText)}
                    title="Nghe phát âm"
                  >
                    <Volume2 className="h-4 w-4" />
                  </Button>

                  {canEdit && (
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      disabled={deletingId === card.id}
                      onClick={() => void handleDeleteCard(card.id)}
                      title="Xóa thẻ"
                      className="text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:text-rose-400 dark:hover:bg-rose-500/20 dark:hover:text-rose-200"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      <AudioCommutePlayer
        isOpen={audioCommuteOpen}
        onClose={() => setAudioCommuteOpen(false)}
        source={{
          kind: 'flashcards',
          title: deck.title,
          cards,
        }}
      />

      {/* Interactive Vocabulary Spider Web Modal */}
      <Modal
        open={Boolean(wordWebCard)}
        onOpenChange={(isOpen) => {
          if (!isOpen) setWordWebCard(null);
        }}
        title={
          wordWebCard
            ? `🕸️ Sơ Đồ Mạng Nhện Từ Vựng — ${wordWebCard.frontText}`
            : 'Sơ Đồ Từ'
        }
        description="Khám phá từ đồng nghĩa, họ từ, trái nghĩa và cụm đi kèm (Collocations) — chạm nút bất kỳ để nghe phát âm."
        className="max-w-3xl"
      >
        {wordWebCard && <WordWebSvg card={wordWebCard} deckCards={cards} />}
      </Modal>

      {/* Printable A4 Paper Sheet (Strictly hidden on screen, pure white + black ink in @media print) */}
      <section className="print-only-sheet">
        <div className="mb-4 border-b-2 border-slate-900 pb-3">
          <div className="flex items-baseline justify-between">
            <h1 className="text-xl font-black text-slate-900">
              LinguaCore · {deck.title}
            </h1>
            <span className="text-xs font-bold text-slate-700">
              {deck.cefrLevel} · {cards.length} từ ·{' '}
              {printMode === 'quiz'
                ? 'Phiếu Tự Kiểm Tra A4'
                : 'Danh Sách Học A4'}
            </span>
          </div>
          {printMode === 'quiz' && (
            <p className="mt-1 text-xs text-slate-700">
              Họ tên: ____________________________ &nbsp;&nbsp; Ngày: ____/____/______ &nbsp;&nbsp; Điểm: ____ / {cards.length}
            </p>
          )}
        </div>

        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b-2 border-slate-900 bg-slate-100">
              <th className="w-8 border border-slate-400 px-2 py-1.5 font-bold">#</th>
              <th className="w-40 border border-slate-400 px-2 py-1.5 font-bold">
                Từ vựng &amp; IPA
              </th>
              <th className="w-20 border border-slate-400 px-2 py-1.5 font-bold">
                Loại từ
              </th>
              <th className="border border-slate-400 px-2 py-1.5 font-bold">
                {printMode === 'quiz'
                  ? 'Tự điền nghĩa tiếng Việt'
                  : 'Nghĩa tiếng Việt & Câu ví dụ'}
              </th>
            </tr>
          </thead>
          <tbody>
            {cards.map((card, i) => (
              <tr key={`print-${card.id}`} className="print-break-inside-avoid">
                <td className="border border-slate-300 px-2 py-2 font-mono">
                  {i + 1}
                </td>
                <td className="border border-slate-300 px-2 py-2">
                  <div className="font-bold text-slate-900">{card.frontText}</div>
                  {card.ipa && (
                    <div className="font-mono text-[10px] text-slate-600">
                      {card.ipa}
                    </div>
                  )}
                </td>
                <td className="border border-slate-300 px-2 py-2 text-[11px] text-slate-700">
                  {card.partOfSpeech
                    ? formatPartOfSpeechLabel(card.partOfSpeech)
                    : '—'}
                </td>
                <td className="border border-slate-300 px-2 py-2">
                  {printMode === 'quiz' ? (
                    <div className="h-6 border-b border-dotted border-slate-400" />
                  ) : (
                    <div>
                      <div className="font-semibold text-slate-900">
                        {card.backText}
                      </div>
                      {card.exampleSentence && (
                        <div className="mt-0.5 italic text-[11px] text-slate-700">
                          &ldquo;{card.exampleSentence}&rdquo;
                        </div>
                      )}
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
