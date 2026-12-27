'use client';

import dynamic from 'next/dynamic';
import { Loader2 } from 'lucide-react';
import { ChartSkeleton } from '@/presentation/components/shared/StudySkeleton';

const MemoryPalace3DDynamic = dynamic(
  () =>
    import('@/components/palace/MemoryPalace3D').then(
      (mod) => mod.MemoryPalace3D
    ),
  {
    ssr: false,
    loading: () => (
      <div className="space-y-4">
        <div className="flex h-[56vh] min-h-[380px] flex-col items-center justify-center gap-3 rounded-3xl border border-slate-200/90 bg-white/90 p-6 text-slate-700 shadow-sm dark:border-white/10 dark:bg-slate-900/80 dark:text-slate-200">
          <Loader2
            className="h-7 w-7 animate-spin text-emerald-700 dark:text-emerald-400"
            strokeWidth={1.75}
          />
          <p className="text-sm font-bold">
            Đang khởi tạo WebGL Lâu Đài Trí Nhớ 3D...
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Three.js chỉ được nạp khi bạn mở không gian 3D này.
          </p>
        </div>
        <ChartSkeleton className="min-h-[160px]" />
      </div>
    ),
  }
);

export function MemoryPalaceLoader({
  userDisplayName,
}: {
  userDisplayName: string;
}) {
  return <MemoryPalace3DDynamic userDisplayName={userDisplayName} />;
}
