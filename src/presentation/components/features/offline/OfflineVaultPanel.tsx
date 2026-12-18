'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  CloudOff,
  Database,
  Download,
  HardDrive,
  Loader2,
  RefreshCw,
  Trash2,
  Wifi,
} from 'lucide-react';
import {
  clearOfflineVaultCurriculum,
  downloadFullOfflineVault,
  flushOfflineSyncQueue,
  formatVaultSizeMb,
  getVaultSummary,
  OFFLINE_VAULT_EVENT,
  OfflineVaultSummary,
  VaultDownloadProgress,
} from '@/lib/offline/offline-vault';

export function OfflineVaultPanel() {
  const [summary, setSummary] = useState<OfflineVaultSummary | null>(null);
  const [isOnline, setIsOnline] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [progress, setProgress] = useState<VaultDownloadProgress | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const refreshSummary = useCallback(async () => {
    const s = await getVaultSummary();
    setSummary(s);
  }, []);

  useEffect(() => {
    setIsOnline(typeof navigator !== 'undefined' ? navigator.onLine : true);
    void refreshSummary();

    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    const onVaultUpdate = () => void refreshSummary();

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener(OFFLINE_VAULT_EVENT, onVaultUpdate);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener(OFFLINE_VAULT_EVENT, onVaultUpdate);
    };
  }, [refreshSummary]);

  const handleDownload = async () => {
    setDownloading(true);
    setFeedback(null);
    setProgress({ phaseLabel: 'Đang khởi tạo Két Sắt IndexedDB...', percent: 3, loadedCards: 0 });
    try {
      const next = await downloadFullOfflineVault((p) => setProgress(p));
      setSummary(next);
      setFeedback({
        type: 'success',
        text: `Đã lưu thành công ${next.cardsCount.toLocaleString('vi-VN')} từ vựng, ${next.decksCount} bộ thẻ, ${next.passagesCount} bài đọc và ${next.grammarCount} chủ điểm ngữ pháp (${formatVaultSizeMb(next.estimatedBytes)}) vào IndexedDB!`,
      });
    } catch (error) {
      setFeedback({
        type: 'error',
        text:
          error instanceof Error
            ? error.message
            : 'Không thể tải học liệu ngoại tuyến lúc này.',
      });
    } finally {
      setDownloading(false);
    }
  };

  const handleSyncNow = async () => {
    setSyncing(true);
    setFeedback(null);
    const res = await flushOfflineSyncQueue();
    await refreshSummary();
    setSyncing(false);

    if (res.error) {
      setFeedback({ type: 'error', text: res.error });
    } else if (res.syncedCount > 0) {
      setFeedback({
        type: 'success',
        text: `Đã đồng bộ thành công ${res.syncedCount} bản ghi ôn tập lên Supabase!`,
      });
    } else {
      setFeedback({
        type: 'success',
        text: 'Mọi dữ liệu đã được đồng bộ mới nhất.',
      });
    }
  };

  const handleClear = async () => {
    setClearing(true);
    setFeedback(null);
    try {
      await clearOfflineVaultCurriculum();
      await refreshSummary();
      setProgress(null);
      setFeedback({
        type: 'success',
        text: 'Đã xóa sạch dữ liệu học liệu ngoại tuyến khỏi trình duyệt.',
      });
    } finally {
      setClearing(false);
    }
  };

  return (
    <section className="space-y-4 rounded-3xl border border-teal-200/80 bg-white/95 p-5 shadow-sm backdrop-blur-md sm:p-6 dark:border-white/10 dark:bg-slate-900/55">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-100 px-3 py-0.5 text-[11px] font-extrabold text-teal-800 dark:bg-teal-500/20 dark:text-teal-200">
              <Database className="h-3.5 w-3.5" />
              Két Sắt Ngoại Tuyến (IndexedDB True Offline Vault)
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                isOnline
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200'
                  : 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200'
              }`}
            >
              {isOnline ? (
                <>
                  <Wifi className="h-3 w-3" /> Đang trực tuyến
                </>
              ) : (
                <>
                  <CloudOff className="h-3 w-3" /> Chế độ Ngoại tuyến
                </>
              )}
            </span>
          </div>

          <h2 className="text-base font-extrabold text-slate-900 sm:text-lg dark:text-white">
            Tải toàn bộ Học liệu &amp; Hàng đợi Đồng bộ Ngoại tuyến
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Lưu bộ thẻ, 3.400+ từ vựng, bài đọc và ngữ pháp vào IndexedDB trên máy (~6–10 MB, không lưu mật khẩu). Khi mất mạng, lượt ôn thẻ vẫn được xếp hàng tự đồng bộ lại khi có mạng.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={downloading || !isOnline}
            onClick={() => void handleDownload()}
            className="inline-flex items-center gap-1.5 rounded-2xl border-b-4 border-emerald-700 bg-emerald-500 px-4 py-2 text-xs font-extrabold text-white transition hover:bg-emerald-600 active:translate-y-0.5 disabled:opacity-55"
          >
            {downloading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            {summary?.hasCurriculum ? 'Cập nhật gói ngoại tuyến' : 'Tải học liệu ngoại tuyến'}
          </button>

          {(summary?.pendingMutationsCount ?? 0) > 0 && (
            <button
              type="button"
              disabled={syncing || !isOnline}
              onClick={() => void handleSyncNow()}
              className="inline-flex items-center gap-1.5 rounded-2xl border border-indigo-300 bg-indigo-50 px-3.5 py-2 text-xs font-extrabold text-indigo-700 transition hover:bg-indigo-100 disabled:opacity-55 dark:border-indigo-400/40 dark:bg-indigo-500/20 dark:text-indigo-200"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
              Đồng bộ ngay ({summary?.pendingMutationsCount})
            </button>
          )}

          {summary?.hasCurriculum && (
            <button
              type="button"
              disabled={clearing || downloading}
              onClick={() => void handleClear()}
              className="inline-flex items-center gap-1 rounded-2xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-100 dark:border-rose-400/40 dark:bg-rose-500/15 dark:text-rose-200"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Xóa dữ liệu ngoại tuyến
            </button>
          )}
        </div>
      </div>

      {/* Live Download Progress */}
      {downloading && progress && (
        <div className="space-y-1.5 rounded-2xl border border-emerald-200/80 bg-emerald-50/70 p-3.5 dark:border-emerald-400/35 dark:bg-emerald-500/15">
          <div className="flex items-center justify-between text-xs font-bold text-emerald-800 dark:text-emerald-200">
            <span>{progress.phaseLabel}</span>
            <span className="font-mono">{progress.percent}%</span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-emerald-200/70 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${progress.percent}%` }}
            />
          </div>
        </div>
      )}

      {/* Vault Stats Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3 dark:border-white/10 dark:bg-slate-800/75">
          <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            Từ vựng &amp; Bộ thẻ
          </p>
          <p className="mt-0.5 text-sm font-black text-slate-900 dark:text-white">
            {(summary?.cardsCount ?? 0).toLocaleString('vi-VN')} từ ·{' '}
            {summary?.decksCount ?? 0} bộ
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3 dark:border-white/10 dark:bg-slate-800/75">
          <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            Đọc &amp; Ngữ pháp
          </p>
          <p className="mt-0.5 text-sm font-black text-indigo-700 dark:text-indigo-300">
            {summary?.passagesCount ?? 0} bài đọc · {summary?.grammarCount ?? 0} NP
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3 dark:border-white/10 dark:bg-slate-800/75">
          <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            Dung lượng ước tính
          </p>
          <p className="mt-0.5 inline-flex items-center gap-1 text-sm font-black text-emerald-700 dark:text-emerald-300">
            <HardDrive className="h-3.5 w-3.5" />
            {formatVaultSizeMb(summary?.estimatedBytes ?? 0)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3 dark:border-white/10 dark:bg-slate-800/75">
          <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            Hàng đợi đồng bộ
          </p>
          <p className="mt-0.5 text-sm font-black text-amber-700 dark:text-amber-300">
            {summary?.pendingMutationsCount ?? 0} thao tác chờ
          </p>
        </div>
      </div>

      {summary?.updatedAtIso && (
        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          Cập nhật gần nhất:{' '}
          <strong>
            {new Date(summary.updatedAtIso).toLocaleString('vi-VN')}
          </strong>
        </p>
      )}

      {feedback && (
        <div
          className={`flex items-center gap-2 rounded-2xl border px-3.5 py-2.5 text-xs font-semibold ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-200'
              : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-400/35 dark:bg-rose-500/15 dark:text-rose-200'
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{feedback.text}</span>
        </div>
      )}
    </section>
  );
}

/**
 * Ultra-compact vault status pill for `/study-room` & `CommandPalette`.
 */
export function OfflineVaultStatusPill() {
  const [summary, setSummary] = useState<OfflineVaultSummary | null>(null);

  useEffect(() => {
    const sync = () => void getVaultSummary().then(setSummary);
    sync();
    window.addEventListener(OFFLINE_VAULT_EVENT, sync);
    return () => window.removeEventListener(OFFLINE_VAULT_EVENT, sync);
  }, []);

  if (!summary || !summary.supported) return null;

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-200/80 bg-teal-50/85 px-2.5 py-1 text-[11px] font-bold text-teal-800 dark:border-teal-400/35 dark:bg-teal-500/15 dark:text-teal-200">
      <Database className="h-3 w-3 shrink-0" />
      {summary.hasCurriculum
        ? `Offline: ${summary.cardsCount.toLocaleString('vi-VN')} từ (${formatVaultSizeMb(summary.estimatedBytes)})`
        : 'Két ngoại tuyến: Chưa tải'}
      {summary.pendingMutationsCount > 0 && (
        <span className="rounded-full bg-amber-200 px-1.5 py-0.2 text-[10px] font-black text-amber-900 dark:bg-amber-500/30 dark:text-amber-100">
          {summary.pendingMutationsCount} chờ sync
        </span>
      )}
    </span>
  );
}
