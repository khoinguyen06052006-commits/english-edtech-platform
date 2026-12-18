'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Award,
  Coins,
  Crosshair,
  Gamepad2,
  Gavel,
  Grid3X3,
  Lightbulb,
  Palette,
  Printer,
  Puzzle,
  Skull,
  Sparkles,
  Swords,
  Trophy,
  Users,
  Volume2,
  Wifi,
  Zap,
} from 'lucide-react';
import { CONFUSABLE_WORD_SETS } from '@/shared/constants/confusable-words';

interface GamesHubClientProps {
  userId: string;
  userDisplayName: string;
  sentenceCount: number;
}

interface HubHighScores {
  targetRangeStandard: number;
  targetRangeSuddenDeath: number;
  sentenceBuilder: number;
  confusableWords: number;
  wordRain: number;
  trivia: number;
  grammarAuction: number;
}

export function GamesHubClient({
  userId,
  userDisplayName,
  sentenceCount,
}: GamesHubClientProps) {
  const [scores, setScores] = useState<HubHighScores>({
    targetRangeStandard: 0,
    targetRangeSuddenDeath: 0,
    sentenceBuilder: 0,
    confusableWords: 0,
    wordRain: 0,
    trivia: 0,
    grammarAuction: 0,
  });

  useEffect(() => {
    try {
      const readInt = (key: string) => {
        const raw = window.localStorage.getItem(key);
        const val = raw ? Number.parseInt(raw, 10) : 0;
        return Number.isFinite(val) && val > 0 ? val : 0;
      };
      setScores({
        targetRangeStandard: readInt(`linguacore_target_range_best_${userId}`),
        targetRangeSuddenDeath: readInt(
          `linguacore_target_range_sudden_death_best_${userId}`
        ),
        sentenceBuilder: readInt(`linguacore_sentence_builder_best_${userId}`),
        confusableWords: readInt(`linguacore_confusable_best_${userId}`),
        wordRain: readInt(`linguacore_word_rain_best_${userId}`),
        trivia: readInt(`linguacore_trivia_best_${userId}`),
        grammarAuction: readInt(`linguacore_grammar_auction_best_${userId}`),
      });
    } catch {
      // Ignore storage read errors safely
    }
  }, [userId]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Arcade Hub Hero */}
      <div className="relative overflow-hidden rounded-3xl border border-indigo-200/80 bg-gradient-to-br from-indigo-600 via-violet-600 to-rose-600 p-6 text-white shadow-xl sm:p-8">
        <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-sm">
              <Gamepad2 className="h-3.5 w-3.5 text-amber-300" />
              LINGUACORE ARCADE HUB • HỌC QUA TRÒ CHƠI
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              🎮 Trung Tâm Mini-Game Ngôn Ngữ
            </h1>
            <p className="max-w-2xl text-sm text-indigo-100 sm:text-base">
              Chào {userDisplayName} — Phản xạ từ vựng tốc độ cao, luyện ghép câu
              chuẩn ngữ pháp và chinh phục các cặp từ dễ nhầm lẫn hoàn toàn miễn
              phí.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap gap-2">
            <div className="rounded-2xl border border-white/20 bg-slate-950/25 px-4 py-2.5 text-right backdrop-blur-sm">
              <span className="block text-[11px] text-indigo-100">
                Tổng kỷ lục cao nhất
              </span>
              <span className="inline-flex items-center gap-1.5 text-xl font-black text-amber-300">
                <Trophy className="h-5 w-5" />
                {Math.max(
                  scores.targetRangeStandard,
                  scores.targetRangeSuddenDeath,
                  scores.sentenceBuilder,
                  scores.confusableWords,
                  scores.wordRain,
                  scores.trivia
                ).toLocaleString('vi-VN')}{' '}
                đ
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 3 Arcade Game Cards */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Featured Game: Grammar Auction ($10,000 Virtual Bankroll) */}
        <Link
          href="/games/grammar-auction"
          className="group flex flex-col justify-between rounded-3xl border border-amber-300/80 bg-white/90 p-6 shadow-md backdrop-blur-md transition-all hover:-translate-y-1 hover:border-amber-500 hover:shadow-xl dark:border-amber-400/40 dark:bg-slate-900/55 dark:hover:border-amber-400/70"
        >
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-500 via-orange-500 to-rose-600 text-white shadow-md">
                <Gavel className="h-6 w-6" />
              </div>
              <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-extrabold text-amber-800 dark:border-amber-400/50 dark:bg-amber-500/20 dark:text-amber-200">
                Mới · $10,000 Đấu Giá
              </span>
            </div>

            <div>
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                🔨 Sàn Đấu Giá Ngữ Pháp
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                Cầm $10,000 đặt cược phân biệt 58 câu Hàng Thật C1/C2 &amp; Hàng Giả dính bẫy kinh điển cùng 2 NPC hài hước và tiếng búa gỗ Web Audio!
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2 py-1 text-[11px] font-bold text-amber-800 dark:bg-amber-500/20 dark:text-amber-200">
                <Coins className="h-3 w-3" />
                All-in &amp; Endless
              </span>
              <span className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2 py-1 text-[11px] font-bold text-rose-700 dark:bg-rose-500/20 dark:text-rose-200">
                Sổ bóc phốt bẫy sai
              </span>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-white/10">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {scores.grammarAuction > 0
                ? `Kỷ lục: $${scores.grammarAuction.toLocaleString('en-US')}`
                : '58 câu lên sàn · 2 NPC'}
            </span>
            <span className="inline-flex items-center gap-1 text-sm font-extrabold text-amber-600 transition-transform group-hover:translate-x-0.5 dark:text-amber-300">
              Lên sàn ngay
              <ArrowRight className="h-4 w-4" />
            </span>
          </div>
        </Link>

        {/* Featured Game: English Trivia 40 Quirky Facts */}
        <Link
          href="/games/trivia"
          className="group flex flex-col justify-between rounded-3xl border border-purple-300/80 bg-white/90 p-6 shadow-md backdrop-blur-md transition-all hover:-translate-y-1 hover:border-purple-400 hover:shadow-xl dark:border-purple-400/40 dark:bg-slate-900/55 dark:hover:border-purple-400/70"
        >
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 via-purple-500 to-fuchsia-600 text-white shadow-md">
                <Lightbulb className="h-6 w-6" />
              </div>
              <span className="rounded-full border border-purple-200 bg-purple-50 px-2.5 py-1 text-[11px] font-extrabold text-purple-800 dark:border-purple-400/50 dark:bg-purple-500/20 dark:text-purple-200">
                Mới · 40 Sự Thật
              </span>
            </div>

            <div>
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                🧠 Đố Vui “Hôm Nay Mới Biết”
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                40 sự thật kỳ quặc của tiếng Anh (ghoti = fish, nguồn gốc OK/sandwich/robot, contronyms...) với chế độ Nhịp nhanh 15s &amp; Lướt tự do.
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-lg bg-purple-50 px-2 py-1 text-[11px] font-bold text-purple-800 dark:bg-purple-500/20 dark:text-purple-200">
                <Sparkles className="h-3 w-3" />
                Nhịp nhanh 15s
              </span>
              <span className="inline-flex items-center gap-1 rounded-lg bg-sky-50 px-2 py-1 text-[11px] font-bold text-sky-700 dark:bg-sky-500/20 dark:text-sky-200">
                <Volume2 className="h-3 w-3" />
                Bộ sưu tập X/40
              </span>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-white/10">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {scores.trivia > 0
                ? `Kỷ lục: ${scores.trivia.toLocaleString('vi-VN')} đ`
                : '40 sự thật "À há!"'}
            </span>
            <span className="inline-flex items-center gap-1 text-sm font-extrabold text-purple-600 transition-transform group-hover:translate-x-0.5 dark:text-purple-300">
              Khám phá ngay
              <ArrowRight className="h-4 w-4" />
            </span>
          </div>
        </Link>

        {/* Featured Game: Idiom Puns & 35-Sticker Book */}
        <Link
          href="/games/idiom-puns"
          className="group flex flex-col justify-between rounded-3xl border border-amber-300/80 bg-white/90 p-6 shadow-md backdrop-blur-md transition-all hover:-translate-y-1 hover:border-amber-400 hover:shadow-xl dark:border-amber-400/40 dark:bg-slate-900/55 dark:hover:border-amber-400/70"
        >
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-500 via-orange-500 to-rose-500 text-white shadow-md">
                <Palette className="h-6 w-6" />
              </div>
              <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-extrabold text-amber-800 dark:border-amber-400/50 dark:bg-amber-500/20 dark:text-amber-200">
                Mới · 35 Sticker SVG
              </span>
            </div>

            <div>
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                🎨 Đuổi Hình Bắt Thành Ngữ
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                Nhìn tranh vẽ nghĩa đen hài hước đoán 35 thành ngữ kinh điển (Elephant in the room, Bite the bullet...) và sưu tầm đủ 35 Sticker phát sáng!
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2 py-1 text-[11px] font-bold text-amber-800 dark:bg-amber-500/20 dark:text-amber-200">
                <Award className="h-3 w-3" />
                Sổ Sticker 35 ảnh
              </span>
              <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-1 text-[11px] font-bold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-200">
                Nguồn gốc &amp; Ví dụ
              </span>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-white/10">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              35 tranh SVG hài hước
            </span>
            <span className="inline-flex items-center gap-1 text-sm font-extrabold text-amber-600 transition-transform group-hover:translate-x-0.5 dark:text-amber-300">
              Đoán tranh ngay
              <ArrowRight className="h-4 w-4" />
            </span>
          </div>
        </Link>

        {/* Featured Game: 1v1 P2P WebRTC Duel Arena */}
        <Link
          href="/duel"
          className="group flex flex-col justify-between rounded-3xl border border-rose-300/80 bg-white/90 p-6 shadow-md backdrop-blur-md transition-all hover:-translate-y-1 hover:border-rose-400 hover:shadow-xl dark:border-rose-400/40 dark:bg-slate-900/55 dark:hover:border-rose-400/70"
        >
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-500 via-pink-500 to-indigo-600 text-white shadow-md">
                <Swords className="h-6 w-6" />
              </div>
              <span className="rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-extrabold text-rose-700 dark:border-rose-400/50 dark:bg-rose-500/20 dark:text-rose-200">
                Mới · 1v1 WebRTC P2P
              </span>
            </div>

            <div>
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                ⚔️ Đối Kháng 1v1 (Mã Phòng 4 Ký Tự)
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                Đấu trực tiếp trình duyệt–trình duyệt qua WebRTC: Word Bomb kéo co tung bom tốc độ khi Combo x3, hoặc đua Target Range 10 câu (có sẵn Bot cục bộ).
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2 py-1 text-[11px] font-bold text-rose-700 dark:bg-rose-500/20 dark:text-rose-200">
                <Wifi className="h-3 w-3" />
                P2P DataChannel
              </span>
              <span className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2 py-1 text-[11px] font-bold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200">
                <Users className="h-3 w-3" />
                Word Bomb &amp; 10-Câu
              </span>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-white/10">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              P2P 4 ký tự · Bot AI
            </span>
            <span className="inline-flex items-center gap-1 text-sm font-extrabold text-rose-600 transition-transform group-hover:translate-x-0.5 dark:text-rose-300">
              Vào đấu trường
              <ArrowRight className="h-4 w-4" />
            </span>
          </div>
        </Link>

        {/* Game 1: Vocab Target Range Arcade Pro */}
        <Link
          href="/games/target-range"
          className="group flex flex-col justify-between rounded-3xl border border-slate-200/80 bg-white/90 p-6 shadow-md backdrop-blur-md transition-all hover:-translate-y-1 hover:border-orange-300 hover:shadow-xl dark:border-white/10 dark:bg-slate-900/55 dark:hover:border-orange-400/50"
        >
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-500 to-amber-500 text-white shadow-md">
                <Crosshair className="h-6 w-6" />
              </div>
              <span className="rounded-full border border-orange-200 bg-orange-50 px-2.5 py-1 text-[11px] font-extrabold text-orange-700 dark:border-orange-500/40 dark:bg-orange-500/20 dark:text-orange-200">
                Arcade Pro
              </span>
            </div>

            <div>
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                🎯 Bắn Mục Tiêu Từ Vựng
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                Ngắm bắn chuẩn nghĩa từ vựng qua 192+ bộ thẻ, dùng vật phẩm Đóng
                băng / 50-50 / 2X, đấu Boss câu #5 và thử thách Tử Thần 15s.
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2 py-1 text-[11px] font-bold text-rose-700 dark:bg-rose-500/20 dark:text-rose-200">
                <Skull className="h-3 w-3" />
                Tử Thần 15s
              </span>
              <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2 py-1 text-[11px] font-bold text-amber-700 dark:bg-amber-500/20 dark:text-amber-200">
                <Sparkles className="h-3 w-3" />3 Power-ups &amp; Boss
              </span>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-white/10">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Kỷ lục:{' '}
              <span className="font-black text-amber-600 dark:text-amber-300">
                {scores.targetRangeStandard.toLocaleString('vi-VN')}đ
              </span>
              {scores.targetRangeSuddenDeath > 0 && (
                <span className="ml-1.5 text-[11px] text-rose-500 dark:text-rose-300">
                  (💀 {scores.targetRangeSuddenDeath.toLocaleString('vi-VN')})
                </span>
              )}
            </div>
            <span className="inline-flex items-center gap-1 text-sm font-extrabold text-orange-600 group-hover:translate-x-0.5 transition-transform dark:text-orange-300">
              Chơi ngay
              <ArrowRight className="h-4 w-4" />
            </span>
          </div>
        </Link>

        {/* Game 2: Sentence Builder */}
        <Link
          href="/games/sentence-builder"
          className="group flex flex-col justify-between rounded-3xl border border-slate-200/80 bg-white/90 p-6 shadow-md backdrop-blur-md transition-all hover:-translate-y-1 hover:border-emerald-300 hover:shadow-xl dark:border-white/10 dark:bg-slate-900/55 dark:hover:border-emerald-400/50"
        >
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-cyan-500 text-white shadow-md">
                <Puzzle className="h-6 w-6" />
              </div>
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-extrabold text-emerald-700 dark:border-emerald-500/40 dark:bg-emerald-500/20 dark:text-emerald-200">
                Ngữ pháp &amp; Tư duy
              </span>
            </div>

            <div>
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                🧩 Ghép Câu Tốc Độ
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                Kéo thả hoặc chạm sắp xếp các cụm từ từ kho Flashcards &amp; Bài
                Đọc ({sentenceCount + 15}+ câu) thành câu tiếng Anh chuẩn xác.
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-1 text-[11px] font-bold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-200">
                Drag &amp; Drop + Click
              </span>
              <span className="inline-flex items-center gap-1 rounded-lg bg-sky-50 px-2 py-1 text-[11px] font-bold text-sky-700 dark:bg-sky-500/20 dark:text-sky-200">
                <Volume2 className="h-3 w-3" />
                Nghe câu mẫu
              </span>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-white/10">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Kỷ lục:{' '}
              <span className="font-black text-emerald-600 dark:text-emerald-300">
                {scores.sentenceBuilder.toLocaleString('vi-VN')}đ
              </span>
            </div>
            <span className="inline-flex items-center gap-1 text-sm font-extrabold text-emerald-600 group-hover:translate-x-0.5 transition-transform dark:text-emerald-300">
              Ghép câu
              <ArrowRight className="h-4 w-4" />
            </span>
          </div>
        </Link>

        {/* Game 3: Confusable Words Arena */}
        <Link
          href="/games/confusable-words"
          className="group flex flex-col justify-between rounded-3xl border border-slate-200/80 bg-white/90 p-6 shadow-md backdrop-blur-md transition-all hover:-translate-y-1 hover:border-indigo-300 hover:shadow-xl dark:border-white/10 dark:bg-slate-900/55 dark:hover:border-indigo-400/50"
        >
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-sky-500 text-white shadow-md">
                <Swords className="h-6 w-6" />
              </div>
              <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-extrabold text-indigo-700 dark:border-indigo-500/40 dark:bg-indigo-500/20 dark:text-indigo-200">
                IELTS &amp; TOEIC
              </span>
            </div>

            <div>
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                ⚔️ Đấu Trường Từ Dễ Nhầm
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                Phân biệt {CONFUSABLE_WORD_SETS.length} cặp/nhóm từ kinh điển như
                affect/effect, imply/infer, stationary/stationery kèm thống kê lỗi
                nhầm.
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-lg bg-violet-50 px-2 py-1 text-[11px] font-bold text-violet-700 dark:bg-violet-500/20 dark:text-violet-200">
                {CONFUSABLE_WORD_SETS.length} bộ dễ nhầm
              </span>
              <span className="inline-flex items-center gap-1 rounded-lg bg-sky-50 px-2 py-1 text-[11px] font-bold text-sky-700 dark:bg-sky-500/20 dark:text-sky-200">
                Mẹo nhớ nhanh VI
              </span>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-white/10">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Kỷ lục:{' '}
              <span className="font-black text-indigo-600 dark:text-indigo-300">
                {scores.confusableWords.toLocaleString('vi-VN')}đ
              </span>
            </div>
            <span className="inline-flex items-center gap-1 text-sm font-extrabold text-indigo-600 group-hover:translate-x-0.5 transition-transform dark:text-indigo-300">
              Đấu ngay
              <ArrowRight className="h-4 w-4" />
            </span>
          </div>
        </Link>

        {/* Game 4: Word Rain Space Laser */}
        <Link
          href="/games/word-rain"
          className="group flex flex-col justify-between rounded-3xl border border-slate-200/80 bg-white/90 p-6 shadow-md backdrop-blur-md transition-all hover:-translate-y-1 hover:border-cyan-300 hover:shadow-xl dark:border-white/10 dark:bg-slate-900/55 dark:hover:border-cyan-400/50"
        >
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-500 to-fuchsia-600 text-white shadow-md">
                <Zap className="h-6 w-6" />
              </div>
              <span className="rounded-full border border-cyan-200 bg-cyan-50 px-2.5 py-1 text-[11px] font-extrabold text-cyan-700 dark:border-cyan-500/40 dark:bg-cyan-500/20 dark:text-cyan-200">
                Mới · Gõ tốc độ
              </span>
            </div>

            <div>
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                ☄️ Mưa Từ Vũ Trụ (Word Rain)
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                Gõ nhanh từ tiếng Anh để bắn tia laser phá các quả cầu rơi từ bộ thẻ hoặc kho lỗi sai qua các đợt sóng tăng tốc!
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-lg bg-cyan-50 px-2 py-1 text-[11px] font-bold text-cyan-700 dark:bg-cyan-500/20 dark:text-cyan-200">
                3 Mạng · Wave &amp; Combo
              </span>
              <span className="inline-flex items-center gap-1 rounded-lg bg-fuchsia-50 px-2 py-1 text-[11px] font-bold text-fuchsia-700 dark:bg-fuchsia-500/20 dark:text-fuchsia-200">
                Ôn lại từ trượt
              </span>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-white/10">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Kỷ lục:{' '}
              <span className="font-black text-cyan-600 dark:text-cyan-300">
                {scores.wordRain.toLocaleString('vi-VN')}đ
              </span>
            </div>
            <span className="inline-flex items-center gap-1 text-sm font-extrabold text-cyan-600 transition-transform group-hover:translate-x-0.5 dark:text-cyan-300">
              Bắn laser
              <ArrowRight className="h-4 w-4" />
            </span>
          </div>
        </Link>

        {/* Game 5: Automatic Crossword Generator */}
        <Link
          href="/games/crossword"
          className="group flex flex-col justify-between rounded-3xl border border-slate-200/80 bg-white/90 p-6 shadow-md backdrop-blur-md transition-all hover:-translate-y-1 hover:border-teal-300 hover:shadow-xl dark:border-white/10 dark:bg-slate-900/55 dark:hover:border-teal-400/50"
        >
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-500 to-emerald-600 text-white shadow-md">
                <Grid3X3 className="h-6 w-6" />
              </div>
              <span className="rounded-full border border-teal-200 bg-teal-50 px-2.5 py-1 text-[11px] font-extrabold text-teal-700 dark:border-teal-500/40 dark:bg-teal-500/20 dark:text-teal-200">
                Mới · In phiếu A4
              </span>
            </div>

            <div>
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                🧩 Trình Sinh Ô Chữ Tự Động
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                Tự động tìm chữ cái giao nhau dựng bảng ô chữ Across/Down từ bộ thẻ bất kỳ, giải ngay trên web hoặc in giấy A4 kèm đáp án!
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-lg bg-teal-50 px-2 py-1 text-[11px] font-bold text-teal-700 dark:bg-teal-500/20 dark:text-teal-200">
                8–14 từ giao nhau
              </span>
              <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-1 text-[11px] font-bold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-200">
                <Printer className="h-3 w-3" />
                In phiếu A4
              </span>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-white/10">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Across &amp; Down
            </span>
            <span className="inline-flex items-center gap-1 text-sm font-extrabold text-teal-600 transition-transform group-hover:translate-x-0.5 dark:text-teal-300">
              Giải ô chữ
              <ArrowRight className="h-4 w-4" />
            </span>
          </div>
        </Link>
      </div>
    </div>
  );
}
