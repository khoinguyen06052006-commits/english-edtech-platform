'use client';

import { Download, Flag } from 'lucide-react';
import {
  ContentReportRecord,
  ReportContentType,
  ReportIssueType,
  ReportStatus,
} from '@/presentation/actions/content-report.actions';

interface MyContentReportsPanelProps {
  reports: ContentReportRecord[];
  tableReady: boolean;
}

const CONTENT_TYPE_LABELS: Record<ReportContentType, string> = {
  card: 'Flashcard',
  reading: 'Bài đọc',
  grammar: 'Ngữ pháp',
  quiz: 'Bài test',
};

const ISSUE_TYPE_LABELS: Record<ReportIssueType, string> = {
  wrong_translation: 'Dịch chưa tự nhiên',
  wrong_ipa: 'Sai IPA',
  wrong_pos: 'Sai từ loại',
  wrong_answer: 'Sai đáp án',
  typo: 'Lỗi chính tả',
  other: 'Khác',
};

const STATUS_META: Record<ReportStatus, { label: string; className: string }> = {
  open: {
    label: 'Đang chờ xử lý',
    className:
      'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200',
  },
  resolved: {
    label: 'Đã sửa',
    className:
      'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200',
  },
  dismissed: {
    label: 'Đã đóng',
    className:
      'bg-slate-200 text-slate-700 dark:bg-slate-700/70 dark:text-slate-300',
  },
};

export function MyContentReportsPanel({
  reports,
  tableReady,
}: MyContentReportsPanelProps) {
  const handleExportJson = () => {
    const payload = {
      exported_at: new Date().toISOString(),
      total: reports.length,
      reports,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `linguacore-content-reports-${dateStamp}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm sm:p-6 dark:border-white/10 dark:bg-slate-900/75">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-base font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
            <Flag
              className="h-4 w-4 text-amber-600 dark:text-amber-300"
              strokeWidth={1.75}
            />
            Báo lỗi học liệu đã gửi
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Theo dõi các thẻ từ, bài đọc hoặc chủ điểm ngữ pháp bạn đã đánh dấu để tiện tổng hợp chỉnh sửa.
          </p>
        </div>

        <button
          type="button"
          disabled={reports.length === 0}
          onClick={handleExportJson}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
          Xuất JSON ({reports.length})
        </button>
      </div>

      {!tableReady ? (
        <div className="mt-4 rounded-2xl border border-amber-200/80 bg-amber-50/70 px-4 py-3 text-xs text-amber-900 dark:border-amber-400/30 dark:bg-amber-500/10 dark:text-amber-200">
          Bảng <code className="font-mono font-semibold">public.content_reports</code> chưa được khởi tạo trên Supabase. Chạy migration{' '}
          <code className="font-mono font-semibold">0009_content_reports.sql</code> để kích hoạt lưu trữ báo lỗi 1 chạm.
        </div>
      ) : reports.length === 0 ? (
        <div className="mt-4 rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-5 text-center text-xs text-slate-500 dark:border-white/10 dark:bg-slate-800/50 dark:text-slate-400">
          Bạn chưa gửi báo lỗi học liệu nào. Khi gặp từ dịch chưa tự nhiên, sai IPA hoặc sai đáp án, bấm biểu tượng cờ nhỏ ở thẻ Flashcard, Bài đọc hoặc Ngữ pháp để đánh dấu nhanh.
        </div>
      ) : (
        <div className="mt-4 space-y-2.5">
          {reports.slice(0, 20).map((item) => {
            const statusMeta = STATUS_META[item.status] ?? STATUS_META.open;
            const dateLabel = new Date(item.created_at).toLocaleDateString('vi-VN', {
              day: '2-digit',
              month: '2-digit',
              year: 'numeric',
            });
            return (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-2 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 sm:flex-row sm:items-center dark:border-white/10 dark:bg-slate-800/75"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-md bg-slate-200/80 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                      {CONTENT_TYPE_LABELS[item.content_type] ?? item.content_type}
                    </span>
                    <span className="rounded-md bg-amber-100/90 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-500/20 dark:text-amber-200">
                      {ISSUE_TYPE_LABELS[item.issue_type] ?? item.issue_type}
                    </span>
                    <span className="truncate text-xs font-bold text-slate-900 dark:text-slate-100">
                      {item.content_label}
                    </span>
                  </div>
                  {item.note && (
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      {item.note}
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${statusMeta.className}`}
                  >
                    {statusMeta.label}
                  </span>
                  <span className="text-[11px] font-mono text-slate-400">
                    {dateLabel}
                  </span>
                </div>
              </div>
            );
          })}
          {reports.length > 20 && (
            <p className="text-center text-[11px] text-slate-400">
              Đang hiển thị 20/{reports.length} báo lỗi gần nhất — bấm &ldquo;Xuất JSON&rdquo; để xem toàn bộ.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
