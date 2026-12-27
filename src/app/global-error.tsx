'use client';

import { useEffect } from 'react';
import { AlertTriangle, Home, RefreshCw } from 'lucide-react';

interface GlobalErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ error, reset }: GlobalErrorProps) {
  useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      console.error('[GlobalErrorBoundary]', error);
    }
  }, [error]);

  return (
    <html lang="vi">
      <body className="min-h-screen bg-slate-50 font-sans text-slate-900 antialiased dark:bg-slate-950 dark:text-slate-100">
        <main className="mx-auto flex min-h-screen max-w-lg items-center justify-center px-4 py-12">
          <div className="w-full rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-white/10 dark:bg-slate-900">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-400/35 dark:bg-rose-500/15 dark:text-rose-300">
              <AlertTriangle className="h-7 w-7" strokeWidth={1.75} />
            </div>

            <h1 className="mt-5 text-xl font-extrabold tracking-tight text-slate-900 dark:text-slate-50">
              LinguaCore vừa gặp lỗi ngoài ý muốn
            </h1>

            <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Giao diện gốc đang được khởi động lại để đảm bảo an toàn. Dữ liệu
              học tập của bạn trên máy chủ vẫn được bảo toàn nguyên vẹn.
            </p>

            {error?.digest && (
              <p className="mt-3 font-mono text-[11px] text-slate-400 dark:text-slate-500">
                Mã tham chiếu: {error.digest}
              </p>
            )}

            <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => reset()}
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-800 sm:w-auto dark:bg-emerald-500 dark:text-emerald-950 dark:hover:bg-emerald-400"
              >
                <RefreshCw className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                <span>Thử tải lại</span>
              </button>

              <a
                href="/"
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-5 py-2.5 text-sm font-bold text-slate-800 transition hover:bg-slate-100 sm:w-auto dark:border-white/15 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
              >
                <Home className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                <span>Về trang chủ</span>
              </a>
            </div>
          </div>
        </main>
      </body>
    </html>
  );
}
