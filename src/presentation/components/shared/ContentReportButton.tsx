'use client';

import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Flag, Loader2, Send, X } from 'lucide-react';
import {
  ReportContentType,
  ReportIssueType,
  submitContentReportAction,
} from '@/presentation/actions/content-report.actions';

export interface ContentReportButtonProps {
  contentType: ReportContentType;
  contentId: string;
  contentLabel: string;
  align?: 'left' | 'right';
  size?: 'sm' | 'md';
  className?: string;
}

const ISSUE_OPTIONS: Array<{
  id: ReportIssueType;
  label: string;
  types?: ReportContentType[];
}> = [
  { id: 'wrong_translation', label: 'Dịch chưa tự nhiên' },
  { id: 'wrong_ipa', label: 'Sai IPA', types: ['card', 'reading'] },
  { id: 'wrong_pos', label: 'Sai từ loại', types: ['card', 'reading'] },
  { id: 'wrong_answer', label: 'Sai đáp án', types: ['reading', 'grammar', 'quiz'] },
  { id: 'typo', label: 'Lỗi chính tả' },
  { id: 'other', label: 'Khác' },
];

export function ContentReportButton({
  contentType,
  contentId,
  contentLabel,
  align = 'right',
  size = 'sm',
  className = '',
}: ContentReportButtonProps) {
  const [open, setOpen] = useState(false);
  const [issueType, setIssueType] = useState<ReportIssueType>('wrong_translation');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    kind: 'success' | 'error';
    text: string;
  } | null>(null);
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  const visibleOptions = ISSUE_OPTIONS.filter(
    (opt) => !opt.types || opt.types.includes(contentType)
  );

  useEffect(() => {
    if (!open) return;
    const onOutside = (event: MouseEvent) => {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const handleSubmit = async () => {
    if (submitting) return;
    setSubmitting(true);
    setFeedback(null);

    const res = await submitContentReportAction({
      contentType,
      contentId,
      contentLabel,
      issueType,
      note: note.trim() || null,
    });

    setSubmitting(false);

    if (!res.ok) {
      setFeedback({ kind: 'error', text: res.error });
      return;
    }

    setFeedback({
      kind: 'success',
      text: 'Đã gửi báo lỗi. Cảm ơn bạn đã góp phần hoàn thiện học liệu!',
    });
    setNote('');
    setTimeout(() => {
      setOpen(false);
      setFeedback(null);
    }, 1300);
  };

  return (
    <div
      ref={wrapperRef}
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
      className={`relative inline-flex shrink-0 ${className}`}
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((prev) => !prev);
          setFeedback(null);
        }}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label="Báo lỗi học liệu"
        title="Báo lỗi học liệu"
        className={`inline-flex items-center justify-center rounded-xl border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/40 ${
          size === 'sm' ? 'h-8 w-8' : 'h-9 w-9'
        } ${
          open
            ? 'border-amber-400 bg-amber-50 text-amber-700 dark:border-amber-400/50 dark:bg-amber-500/20 dark:text-amber-200'
            : 'border-slate-200/90 bg-white/90 text-slate-500 hover:border-amber-300 hover:bg-amber-50 hover:text-amber-700 dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:border-amber-400/40 dark:hover:bg-amber-500/15 dark:hover:text-amber-200'
        }`}
      >
        <Flag className="h-3.5 w-3.5" strokeWidth={1.75} />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Báo lỗi học liệu"
          onClick={(e) => e.stopPropagation()}
          className={`absolute top-full z-50 mt-2 w-[300px] max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-200 bg-white p-3.5 text-left shadow-xl dark:border-white/15 dark:bg-slate-900 ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          <div className="mb-2.5 flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900 dark:text-slate-100">
                <Flag
                  className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-300"
                  strokeWidth={1.75}
                />
                Báo lỗi học liệu
              </p>
              <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                {contentLabel}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Đóng"
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <X className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          </div>

          <div className="mb-2.5 flex flex-wrap gap-1.5">
            {visibleOptions.map((opt) => {
              const active = issueType === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setIssueType(opt.id)}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                    active
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-800 dark:border-emerald-400/60 dark:bg-emerald-500/20 dark:text-emerald-200'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:border-white/20'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="mb-2.5">
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value.slice(0, 500))}
              rows={2}
              placeholder="Ghi chú ngắn gọn (tùy chọn, tối đa 500 ký tự)..."
              className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50/80 px-2.5 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-100 dark:placeholder:text-slate-500"
            />
            <div className="mt-0.5 text-right text-[10px] text-slate-400">
              {note.length}/500
            </div>
          </div>

          {feedback && (
            <div
              className={`mb-2.5 flex items-start gap-1.5 rounded-xl border px-2.5 py-2 text-[11px] font-semibold ${
                feedback.kind === 'success'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-200'
                  : 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-400/35 dark:bg-rose-500/15 dark:text-rose-200'
              }`}
            >
              {feedback.kind === 'success' && (
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          <button
            type="button"
            disabled={submitting}
            onClick={() => void handleSubmit()}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-800 disabled:opacity-60 dark:bg-emerald-500 dark:text-emerald-950 dark:hover:bg-emerald-400 [&_svg]:dark:text-emerald-950"
          >
            {submitting ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.75} />
                Đang gửi...
              </>
            ) : (
              <>
                <Send className="h-3.5 w-3.5" strokeWidth={1.75} />
                Gửi báo lỗi
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
