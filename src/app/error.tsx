'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, Home, RefreshCw, WifiOff } from 'lucide-react';

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function AppErrorPage({ error, reset }: ErrorPageProps) {
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    const syncNetworkState = () => {
      setIsOffline(typeof navigator !== 'undefined' && !navigator.onLine);
    };
    syncNetworkState();

    window.addEventListener('online', syncNetworkState);
    window.addEventListener('offline', syncNetworkState);
    return () => {
      window.removeEventListener('online', syncNetworkState);
      window.removeEventListener('offline', syncNetworkState);
    };
  }, []);

  useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      console.error('[AppErrorBoundary]', error);
    }
  }, [error]);

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-xl items-center justify-center px-4 py-10">
      <div className="w-full rounded-3xl border border-slate-200/90 bg-white/95 p-7 text-center shadow-sm sm:p-10 dark:border-white/10 dark:bg-slate-900/80">
        <div
          className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border ${
            isOffline
              ? 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-400/35 dark:bg-amber-500/15 dark:text-amber-300'
              : 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-400/35 dark:bg-rose-500/15 dark:text-rose-300'
          }`}
        >
          {isOffline ? (
            <WifiOff className="h-7 w-7" strokeWidth={1.75} />
          ) : (
            <AlertTriangle className="h-7 w-7" strokeWidth={1.75} />
          )}
        </div>

        <h1 className="mt-5 font-heading text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl dark:text-slate-50">
          {isOffline
            ? 'Có vẻ kết nối mạng bị gián đoạn'
            : 'Đã có sự cố tạm thời khi tải trang này'}
        </h1>

        <p className="mx-auto mt-2.5 max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          {isOffline
            ? 'Vui lòng kiểm tra Wi-Fi hoặc mạng di động rồi bấm thử tải lại. Dữ liệu học tập đã đồng bộ của bạn vẫn an toàn.'
            : 'Đừng lo lắng — tiến độ học tập và chuỗi Streak của bạn không bị ảnh hưởng. Hãy thử tải lại trang hoặc quay về Trang chủ.'}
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
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-800 active:scale-[0.98] sm:w-auto dark:bg-emerald-500 dark:text-emerald-950 dark:hover:bg-emerald-400 [&_svg]:dark:text-emerald-950"
          >
            <RefreshCw className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            <span>Thử tải lại</span>
          </button>

          <Link
            href="/"
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-200/90 bg-slate-50 px-5 py-2.5 text-sm font-bold text-slate-800 transition hover:bg-slate-100 active:scale-[0.98] sm:w-auto dark:border-white/15 dark:bg-slate-800/75 dark:text-slate-100 dark:hover:bg-slate-800"
          >
            <Home className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            <span>Về trang chủ</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
