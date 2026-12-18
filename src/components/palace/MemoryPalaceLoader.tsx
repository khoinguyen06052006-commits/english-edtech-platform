'use client';

import dynamic from 'next/dynamic';
import { Loader2 } from 'lucide-react';

const MemoryPalace3DDynamic = dynamic(
  () =>
    import('@/components/palace/MemoryPalace3D').then(
      (mod) => mod.MemoryPalace3D
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[70vh] min-h-[500px] flex-col items-center justify-center gap-3 rounded-3xl border border-slate-700/60 bg-[#0B1120] text-slate-200">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-400" />
        <p className="text-sm font-bold">
          Đang khởi tạo WebGL Lâu Đài Trí Nhớ 3D...
        </p>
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
