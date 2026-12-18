'use client';

import React, { useState } from 'react';
import {
  AlertCircle,
  Brain,
  CheckCircle2,
  Cpu,
  Download,
  HardDrive,
  Info,
  Loader2,
  Mic,
  PowerOff,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  LOCAL_AI_MINILM_MODEL_ID,
  LOCAL_AI_WHISPER_MODEL_ID,
} from '@/lib/local-ai/local-ai-client';
import { useLocalAi } from '@/presentation/components/providers/LocalAiProvider';

export function TurboOfflineBrainPanel() {
  const {
    detectedDevice,
    minilm,
    whisper,
    cachedVectorCount,
    loadMiniLm,
    loadWhisper,
    unloadModule,
    purgeAllModels,
  } = useLocalAi();

  const [purging, setPurging] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const handlePurge = async () => {
    setPurging(true);
    setNotice(null);
    await purgeAllModels();
    setPurging(false);
    setNotice(
      'Đã xóa sạch bộ nhớ model & vector cache trên trình duyệt. Toàn bộ tính năng truyền thống vẫn hoạt động bình thường.'
    );
  };

  return (
    <section className="space-y-5 rounded-3xl border border-indigo-200/80 bg-white/95 p-5 shadow-sm backdrop-blur-md sm:p-6 dark:border-white/10 dark:bg-slate-900/55">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-3 py-1 text-[11px] font-extrabold text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200">
              <Brain className="h-3.5 w-3.5" />
              Turbo Offline Brain · Web Worker ML
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
              <ShieldCheck className="h-3.5 w-3.5" />
              0 API Key · 100% Chạy Trên Máy Bạn
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-[11px] font-bold text-slate-700 dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-200">
              <Cpu className="h-3 w-3 text-cyan-500" />
              Backend: {detectedDevice === 'webgpu' ? 'WebGPU ⚡' : 'WASM (CPU)'}
            </span>
          </div>

          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
            ⚡ Bộ Não AI Cục Bộ Trong Trình Duyệt (Tùy chọn Opt-in)
          </h2>
          <p className="max-w-3xl text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            Mặc định <strong>TẮT hoàn toàn</strong> để tiết kiệm mạng và RAM. Khi bạn chủ động tải từng mô-đun bên dưới, model ONNX lượng tử hóa sẽ lưu trong bộ nhớ đệm trình duyệt và chạy riêng trên Web Worker (không đơ giao diện, dữ liệu không rời máy).
          </p>
        </div>

        <button
          type="button"
          disabled={purging}
          onClick={() => void handlePurge()}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-extrabold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50 dark:border-rose-400/40 dark:bg-rose-500/15 dark:text-rose-200"
        >
          {purging ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Trash2 className="h-3.5 w-3.5" />
          )}
          Xóa bộ nhớ model
        </button>
      </div>

      {/* Two Opt-In Module Cards */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* MODULE 1: MiniLM Semantic Embeddings */}
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/80 bg-slate-50/75 p-4 dark:border-white/10 dark:bg-slate-800/75">
          <div className="space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500 to-indigo-600 text-white">
                  <Sparkles className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    Mô-đun 1: Ngữ nghĩa MiniLM
                  </h3>
                  <p className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                    {LOCAL_AI_MINILM_MODEL_ID} · ~23–35 MB (q8)
                  </p>
                </div>
              </div>

              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-black ${
                  minilm.status === 'ready'
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200'
                    : minilm.status === 'loading'
                      ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200'
                      : 'bg-slate-200 text-slate-700 dark:bg-slate-900/75 dark:text-slate-300'
                }`}
              >
                {minilm.status === 'ready'
                  ? `Sẵn sàng (${minilm.deviceUsed?.toUpperCase() ?? 'WASM'})`
                  : minilm.status === 'loading'
                    ? `Đang tải ${minilm.progressPercent}%`
                    : 'Chưa bật'}
              </span>
            </div>

            <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
              <li>
                • <strong>Tìm theo ý nghĩa (`Ctrl+K`):</strong> Gõ mô tả ý định (VD: <em>&ldquo;nỗi buồn trang trọng&rdquo;</em>) tìm ra đúng từ đồng nghĩa.
              </li>
              <li>
                • <strong>Quiz thông minh (`/quiz`):</strong> Chọn đáp án nhiễu cùng loại từ ở vùng khó vừa (Cosine `0.45–0.82`).
              </li>
              <li>
                • <strong>Chấm Paraphrase (`/journal`):</strong> Đo `%` sát nghĩa gốc + chặn chép y nguyên `&gt;75%`.
              </li>
            </ul>

            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
              <HardDrive className="h-3.5 w-3.5" />
              Vector cache trong IndexedDB: {cachedVectorCount.toLocaleString('vi-VN')} thẻ
            </p>

            {minilm.status === 'loading' && (
              <div className="space-y-1 pt-1">
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-900">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-indigo-500 transition-all"
                    style={{ width: `${minilm.progressPercent}%` }}
                  />
                </div>
                <p className="truncate font-mono text-[10px] text-slate-500 dark:text-slate-400">
                  {minilm.progressFile || 'Đang tải trọng số q8...'} ({minilm.progressPercent}%)
                </p>
              </div>
            )}

            {minilm.error && (
              <p className="flex items-start gap-1.5 rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-[11px] font-semibold text-rose-700 dark:border-rose-400/40 dark:bg-rose-500/15 dark:text-rose-200">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{minilm.error}</span>
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {minilm.status !== 'ready' ? (
              <button
                type="button"
                disabled={minilm.status === 'loading'}
                onClick={() => void loadMiniLm()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-extrabold text-white transition hover:bg-indigo-700 disabled:opacity-50"
              >
                {minilm.status === 'loading' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Download className="h-3.5 w-3.5" />
                )}
                ⚡ Tải Bộ Não Cục Bộ (MiniLM)
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void unloadModule('minilm')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-900/80 dark:text-slate-200"
              >
                <PowerOff className="h-3.5 w-3.5" />
                Tạm giải phóng RAM
              </button>
            )}
          </div>
        </div>

        {/* MODULE 2: Whisper Speech-to-Text */}
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/80 bg-slate-50/75 p-4 dark:border-white/10 dark:bg-slate-800/75">
          <div className="space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-purple-500 to-rose-600 text-white">
                  <Mic className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    Mô-đun 2: Chuyển Giọng Nói Whisper
                  </h3>
                  <p className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                    {LOCAL_AI_WHISPER_MODEL_ID} · ~40–75 MB (q8)
                  </p>
                </div>
              </div>

              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-black ${
                  whisper.status === 'ready'
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200'
                    : whisper.status === 'loading'
                      ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200'
                      : 'bg-slate-200 text-slate-700 dark:bg-slate-900/75 dark:text-slate-300'
                }`}
              >
                {whisper.status === 'ready'
                  ? `Sẵn sàng (${whisper.deviceUsed?.toUpperCase() ?? 'WASM'})`
                  : whisper.status === 'loading'
                    ? `Đang tải ${whisper.progressPercent}%`
                    : 'Chưa bật'}
              </span>
            </div>

            <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
              <li>
                • <strong>Tự tách phụ đề `.srt` (`/shadow-cinema`):</strong> Kéo file `.mp3`/`.mp4` chưa có phụ đề → tự resample `16kHz` mono và tạo phụ đề khớp giây + tải `.srt`.
              </li>
              <li>
                • <strong>Chấm phát âm cục bộ (`/speaking`):</strong> Chạy được cả trên Firefox và khi ngoại tuyến không cần Google Speech API.
              </li>
            </ul>

            <p className="flex items-start gap-1.5 rounded-xl border border-amber-200/80 bg-amber-50/70 p-2 text-[11px] text-amber-900 dark:border-amber-400/35 dark:bg-amber-500/15 dark:text-amber-200">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>
                Lần tải đầu mất khoảng 15–45 giây tùy mạng (lần sau nạp từ cache). Khuyến nghị dùng Chrome/Edge trên laptop có WebGPU để tách phụ đề nhanh nhất.
              </span>
            </p>

            {whisper.status === 'loading' && (
              <div className="space-y-1 pt-1">
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-900">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-purple-500 to-rose-500 transition-all"
                    style={{ width: `${whisper.progressPercent}%` }}
                  />
                </div>
                <p className="truncate font-mono text-[10px] text-slate-500 dark:text-slate-400">
                  {whisper.progressFile || 'Đang tải Whisper ONNX q8...'} ({whisper.progressPercent}%)
                </p>
              </div>
            )}

            {whisper.error && (
              <p className="flex items-start gap-1.5 rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-[11px] font-semibold text-rose-700 dark:border-rose-400/40 dark:bg-rose-500/15 dark:text-rose-200">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{whisper.error}</span>
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {whisper.status !== 'ready' ? (
              <button
                type="button"
                disabled={whisper.status === 'loading'}
                onClick={() => void loadWhisper()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-purple-600 px-4 py-2 text-xs font-extrabold text-white transition hover:bg-purple-700 disabled:opacity-50"
              >
                {whisper.status === 'loading' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Download className="h-3.5 w-3.5" />
                )}
                🎙 Tải Bộ Não Whisper (~50 MB)
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void unloadModule('whisper')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-900/80 dark:text-slate-200"
              >
                <PowerOff className="h-3.5 w-3.5" />
                Tạm giải phóng RAM
              </button>
            )}
          </div>
        </div>
      </div>

      {notice && (
        <p className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-800 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </p>
      )}
    </section>
  );
}
