import Link from 'next/link';
import { BookOpen, Home, Search } from 'lucide-react';

function StudyCatMagnifierSvg() {
  return (
    <svg
      viewBox="0 0 180 150"
      className="mx-auto h-36 w-44 select-none"
      role="img"
      aria-label="Mèo Đồng Hành LinguaCore đang cầm kính lúp tìm trang"
    >
      {/* Soft ground shadow */}
      <ellipse
        cx="86"
        cy="136"
        rx="54"
        ry="9"
        className="fill-slate-200/80 dark:fill-slate-800/80"
      />

      {/* Cat tail */}
      <path
        d="M126 112 C146 110, 152 92, 142 82 C136 76, 128 82, 132 90"
        fill="none"
        strokeWidth="9"
        strokeLinecap="round"
        className="stroke-amber-400 dark:stroke-amber-500"
      />

      {/* Cat body */}
      <rect
        x="48"
        y="76"
        width="74"
        height="56"
        rx="28"
        className="fill-amber-200 stroke-slate-800 dark:fill-amber-300/90 dark:stroke-slate-950"
        strokeWidth="2.5"
      />
      {/* Belly patch */}
      <ellipse
        cx="85"
        cy="108"
        rx="20"
        ry="16"
        className="fill-amber-50 dark:fill-amber-100/90"
      />
      {/* Emerald scarf */}
      <path
        d="M57 82 Q85 93 113 82 L110 92 Q85 102 60 92 Z"
        className="fill-emerald-700 dark:fill-emerald-500"
      />

      {/* Cat ears */}
      <path
        d="M52 48 L45 20 L71 36 Z"
        className="fill-amber-300 stroke-slate-800 dark:fill-amber-400 dark:stroke-slate-950"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path d="M54 43 L50 28 L65 37 Z" className="fill-rose-200" />
      <path
        d="M118 48 L125 20 L99 36 Z"
        className="fill-amber-300 stroke-slate-800 dark:fill-amber-400 dark:stroke-slate-950"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path d="M116 43 L120 28 L105 37 Z" className="fill-rose-200" />

      {/* Cat head */}
      <ellipse
        cx="85"
        cy="56"
        rx="37"
        ry="31"
        className="fill-amber-200 stroke-slate-800 dark:fill-amber-300/95 dark:stroke-slate-950"
        strokeWidth="2.5"
      />

      {/* Forehead stripes */}
      <path
        d="M78 28 L78 36 M85 26 L85 37 M92 28 L92 36"
        className="stroke-amber-600/75"
        strokeWidth="2.5"
        strokeLinecap="round"
      />

      {/* Eyes */}
      <circle cx="71" cy="54" r="4.5" className="fill-slate-900" />
      <circle cx="69.5" cy="52.5" r="1.5" className="fill-white" />
      <circle cx="99" cy="54" r="4.5" className="fill-slate-900" />
      <circle cx="97.5" cy="52.5" r="1.5" className="fill-white" />

      {/* Curious raised eyebrow */}
      <path
        d="M65 45 Q71 42 77 45"
        fill="none"
        className="stroke-slate-800"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M93 43 Q99 39 105 43"
        fill="none"
        className="stroke-slate-800"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Nose & curious mouth */}
      <polygon points="85,60 81,64 89,64" className="fill-rose-400" />
      <path
        d="M85 64 Q81 69 77 67 M85 64 Q89 69 93 67"
        fill="none"
        className="stroke-slate-800"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Whiskers */}
      <path
        d="M44 56 L58 58 M43 64 L57 63 M112 58 L126 56 M113 63 L127 64"
        className="stroke-slate-700"
        strokeWidth="1.8"
        strokeLinecap="round"
      />

      {/* Magnifying glass held by right paw */}
      <g transform="translate(115, 76) rotate(28)">
        <line
          x1="15"
          y1="15"
          x2="33"
          y2="33"
          strokeWidth="6"
          strokeLinecap="round"
          className="stroke-slate-700 dark:stroke-slate-300"
        />
        <circle
          cx="0"
          cy="0"
          r="19"
          strokeWidth="4.5"
          className="fill-sky-100/75 stroke-emerald-700 dark:fill-sky-300/25 dark:stroke-emerald-400"
        />
        <path
          d="M-9 -7 A11 11 0 0 1 2 -11"
          fill="none"
          strokeWidth="2.5"
          strokeLinecap="round"
          className="stroke-white/90"
        />
        <text
          x="-6"
          y="6"
          className="fill-emerald-800 text-[16px] font-black dark:fill-emerald-200"
        >
          ?
        </text>
      </g>

      {/* Paws */}
      <ellipse
        cx="65"
        cy="126"
        rx="11"
        ry="7"
        className="fill-amber-100 stroke-slate-800 dark:stroke-slate-950"
        strokeWidth="2"
      />
      <ellipse
        cx="105"
        cy="126"
        rx="11"
        ry="7"
        className="fill-amber-100 stroke-slate-800 dark:stroke-slate-950"
        strokeWidth="2"
      />
    </svg>
  );
}

export default function NotFoundPage() {
  return (
    <div className="mx-auto flex min-h-[72vh] max-w-2xl items-center justify-center px-4 py-10">
      <div className="w-full rounded-3xl border border-slate-200/90 bg-white/95 p-7 text-center shadow-sm sm:p-10 dark:border-white/10 dark:bg-slate-900/80">
        <StudyCatMagnifierSvg />

        <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-200">
          <span>Lỗi 404</span>
          <span aria-hidden="true">·</span>
          <span>Không tìm thấy trang</span>
        </div>

        <h1 className="mt-4 font-heading text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-50">
          Ôi, trang bạn tìm vừa đi lạc mất rồi!
        </h1>

        <p className="mx-auto mt-2.5 max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          Mèo Đồng Hành đã soi khắp kho từ vựng nhưng không thấy đường dẫn này.
          Có thể liên kết đã được đổi tên hoặc không còn tồn tại.
        </p>

        <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="/"
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-800 active:scale-[0.98] sm:w-auto dark:bg-emerald-500 dark:text-emerald-950 dark:hover:bg-emerald-400 [&_svg]:dark:text-emerald-950"
          >
            <Home className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            <span>Về trang chủ</span>
          </Link>

          <Link
            href="/learn"
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-200/90 bg-slate-50 px-5 py-2.5 text-sm font-bold text-slate-800 transition hover:bg-slate-100 active:scale-[0.98] sm:w-auto dark:border-white/15 dark:bg-slate-800/75 dark:text-slate-100 dark:hover:bg-slate-800"
          >
            <BookOpen className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            <span>Mở lộ trình học</span>
          </Link>
        </div>

        <div className="mt-6 inline-flex items-center gap-2 rounded-2xl border border-slate-200/80 bg-slate-50/90 px-3.5 py-2 text-xs text-slate-600 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300">
          <Search className="h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-400" strokeWidth={1.75} />
          <span>
            Mẹo nhanh: Nhấn{' '}
            <kbd className="rounded-md border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[11px] font-bold text-slate-800 dark:border-white/20 dark:bg-slate-900 dark:text-slate-100">
              Ctrl + K
            </kbd>{' '}
            để tìm ngay bài học, bộ thẻ hoặc trò chơi.
          </span>
        </div>
      </div>
    </div>
  );
}
