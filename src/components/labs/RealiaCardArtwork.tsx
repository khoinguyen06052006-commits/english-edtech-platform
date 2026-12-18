'use client';

import React from 'react';
import { RealiaDocumentItem } from '@/shared/constants/realia-items';

interface RealiaCardArtworkProps {
  doc: RealiaDocumentItem;
  activeHotspotId: string;
  onSelectHotspot: (hotspotId: string) => void;
}

export function RealiaCardArtwork({
  doc,
  activeHotspotId,
  onSelectHotspot,
}: RealiaCardArtworkProps) {
  return (
    <div className="relative overflow-hidden rounded-3xl border-2 border-indigo-400/35 bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 p-5 text-white shadow-2xl">
      {/* Authentic Header Visual by Category */}
      <div className="mb-4 flex items-center justify-between gap-2 border-b border-white/15 pb-3">
        <div>
          <span className="font-mono text-[10px] font-black tracking-[0.2em] text-amber-300 uppercase">
            {doc.category === 'menus'
              ? 'THE AURORA BISTRO · REAL MENU'
              : doc.category === 'medicine_care'
                ? 'PHARMACY & GARMENT TAG · REAL LABEL'
                : doc.category === 'signs'
                  ? 'MUNICIPAL SIGNAGE · REAL STREET / TUBE'
                  : 'LONDON & NYC CLASSIFIEDS · REAL LISTING'}
          </span>
          <h3 className="mt-0.5 text-base font-black text-white">{doc.title}</h3>
        </div>
        <span className="shrink-0 rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-[10px] font-extrabold text-sky-200">
          {doc.regionTag}
        </span>
      </div>

      {/* Category-specific Authentic SVG Emblem Strip */}
      <div className="mb-4 flex items-center justify-center rounded-2xl border border-white/10 bg-slate-950/60 p-3">
        {doc.category === 'menus' && (
          <svg viewBox="0 0 320 68" className="h-16 w-full max-w-sm" aria-hidden="true">
            <rect x="8" y="6" width="304" height="56" rx="10" fill="#1e293b" stroke="#f59e0b" strokeWidth="1.5" strokeDasharray="4 3" />
            <text x="160" y="29" textAnchor="middle" fill="#fde68a" fontSize="13" fontFamily="serif" fontWeight="bold">
              ✦ CHEF’S TASTING FOLIO ✦
            </text>
            <g fontSize="9.5" fontWeight="bold">
              <rect x="34" y="38" width="42" height="16" rx="8" fill="#065f46" />
              <text x="55" y="49" textAnchor="middle" fill="#a7f3d0">GF</text>
              <rect x="88" y="38" width="42" height="16" rx="8" fill="#15803d" />
              <text x="109" y="49" textAnchor="middle" fill="#dcfce7">V</text>
              <rect x="142" y="38" width="42" height="16" rx="8" fill="#047857" />
              <text x="163" y="49" textAnchor="middle" fill="#6ee7b7">VG</text>
              <rect x="196" y="38" width="42" height="16" rx="8" fill="#0369a1" />
              <text x="217" y="49" textAnchor="middle" fill="#bae6fd">DF</text>
              <rect x="248" y="38" width="46" height="16" rx="8" fill="#9f1239" />
              <text x="271" y="49" textAnchor="middle" fill="#fecdd3">NUTS</text>
            </g>
          </svg>
        )}

        {doc.category === 'medicine_care' && (
          <svg viewBox="0 0 340 72" className="h-16 w-full max-w-md" aria-hidden="true">
            {/* ISO Laundry & Rx Symbols */}
            {/* 1. Wash Cold 30°C tub */}
            <g transform="translate(22, 12)">
              <path d="M4 18 L10 42 L46 42 L52 18" fill="none" stroke="#38bdf8" strokeWidth="2.5" />
              <path d="M8 24 Q20 18 28 24 Q36 30 48 24" fill="none" stroke="#7dd3fc" strokeWidth="2" />
              <text x="28" y="38" textAnchor="middle" fill="#e0f2fe" fontSize="11" fontWeight="bold">30°</text>
            </g>
            {/* 2. Do Not Bleach triangle */}
            <g transform="translate(96, 12)">
              <polygon points="26,8 48,44 4,44" fill="none" stroke="#fde047" strokeWidth="2.4" />
              <line x1="8" y1="14" x2="44" y2="44" stroke="#f43f5e" strokeWidth="2.6" />
              <line x1="44" y1="14" x2="8" y2="44" stroke="#f43f5e" strokeWidth="2.6" />
            </g>
            {/* 3. Tumble Dry Low square + circle + dot */}
            <g transform="translate(168, 12)">
              <rect x="6" y="8" width="38" height="36" rx="3" fill="none" stroke="#34d399" strokeWidth="2.4" />
              <circle cx="25" cy="26" r="13" fill="none" stroke="#6ee7b7" strokeWidth="2" />
              <circle cx="25" cy="26" r="3" fill="#6ee7b7" />
            </g>
            {/* 4. Dry Clean Only circle P */}
            <g transform="translate(234, 12)">
              <circle cx="24" cy="26" r="17" fill="none" stroke="#c084fc" strokeWidth="2.4" />
              <text x="24" y="31" textAnchor="middle" fill="#f3e8ff" fontSize="14" fontWeight="900">P</text>
            </g>
            {/* 5. Rx Bottle Badge */}
            <g transform="translate(290, 12)">
              <rect x="2" y="12" width="30" height="32" rx="6" fill="#b45309" stroke="#fde68a" strokeWidth="2" />
              <rect x="6" y="5" width="22" height="7" rx="2" fill="#e2e8f0" />
              <text x="17" y="32" textAnchor="middle" fill="#fff" fontSize="12" fontWeight="900">Rx</text>
            </g>
          </svg>
        )}

        {doc.category === 'signs' && (
          <svg viewBox="0 0 340 72" className="h-16 w-full max-w-md" aria-hidden="true">
            {/* Inverted Red Give Way Triangle */}
            <g transform="translate(24, 10)">
              <polygon points="4,8 62,8 33,54" fill="#f8fafc" stroke="#e11d48" strokeWidth="5" strokeLinejoin="round" />
              <text x="33" y="26" textAnchor="middle" fill="#0f172a" fontSize="7.5" fontWeight="900">GIVE</text>
              <text x="33" y="35" textAnchor="middle" fill="#0f172a" fontSize="7.5" fontWeight="900">WAY</text>
            </g>
            {/* London Underground Roundel */}
            <g transform="translate(136, 10)">
              <circle cx="32" cy="26" r="21" fill="none" stroke="#e11d48" strokeWidth="7" />
              <rect x="2" y="19" width="60" height="14" rx="2" fill="#1d4ed8" />
              <text x="32" y="29" textAnchor="middle" fill="#ffffff" fontSize="7" fontWeight="900">MIND THE GAP</text>
            </g>
            {/* Amber Diversion Arrow Sign */}
            <g transform="translate(224, 14)">
              <rect x="0" y="6" width="96" height="34" rx="5" fill="#facc15" stroke="#0f172a" strokeWidth="2.5" />
              <text x="48" y="27" textAnchor="middle" fill="#0f172a" fontSize="11" fontWeight="900">
                DIVERSION →
              </text>
            </g>
          </svg>
        )}

        {doc.category === 'housing_jobs' && (
          <svg viewBox="0 0 340 72" className="h-16 w-full max-w-md" aria-hidden="true">
            {/* Property EPC Energy Bar + Rental Tag */}
            <g transform="translate(14, 10)">
              <rect x="0" y="4" width="136" height="44" rx="8" fill="#1e293b" stroke="#818cf8" strokeWidth="1.6" />
              <text x="12" y="22" fill="#a5b4fc" fontSize="9.5" fontWeight="bold">STUDIO · EN-SUITE</text>
              <text x="12" y="39" fill="#34d399" fontSize="13" fontWeight="900">£1,150 PCM</text>
            </g>
            {/* Mini EPC Bars */}
            <g transform="translate(168, 12)">
              <text x="0" y="9" fill="#cbd5e1" fontSize="8.5" fontWeight="bold">EPC EFFICIENCY</text>
              <rect x="0" y="14" width="38" height="8" rx="2" fill="#059669" />
              <text x="44" y="21" fill="#6ee7b7" fontSize="8.5" fontWeight="bold">A</text>
              <rect x="0" y="25" width="56" height="8" rx="2" fill="#22c55e" />
              <text x="62" y="32" fill="#86efac" fontSize="8.5" fontWeight="bold">B ✓</text>
              <rect x="0" y="36" width="74" height="8" rx="2" fill="#f59e0b" />
              <text x="80" y="43" fill="#fde68a" fontSize="8.5" fontWeight="bold">C</text>
            </g>
            {/* OTE Badge */}
            <g transform="translate(264, 14)">
              <rect x="0" y="4" width="66" height="38" rx="8" fill="#4c1d95" stroke="#c4b5fd" strokeWidth="1.5" />
              <text x="33" y="20" textAnchor="middle" fill="#e9d5ff" fontSize="8.5" fontWeight="bold">HYBRID</text>
              <text x="33" y="34" textAnchor="middle" fill="#fde047" fontSize="10" fontWeight="900">£45K OTE</text>
            </g>
          </svg>
        )}
      </div>

      {/* Clickable Document Hotspots */}
      <p className="mb-2.5 text-[11px] font-bold text-slate-300">
        👆 Chạm vào từng nhãn/ký hiệu phát sáng trên tài liệu để giải mã:
      </p>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {doc.hotspots.map((hs, idx) => {
          const isActive = hs.id === activeHotspotId;
          return (
            <button
              key={hs.id}
              type="button"
              onClick={() => onSelectHotspot(hs.id)}
              className={`group flex items-center justify-between gap-2 rounded-2xl border-2 px-3.5 py-2.5 text-left transition ${
                isActive
                  ? 'border-emerald-400 bg-emerald-500/20 text-white shadow-[0_0_18px_rgba(16,185,129,0.28)]'
                  : 'border-white/15 bg-white/5 text-slate-200 hover:border-amber-300/70 hover:bg-white/10'
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-black ${
                    isActive
                      ? 'bg-emerald-400 text-slate-950'
                      : 'bg-amber-400/25 text-amber-200'
                  }`}
                >
                  {idx + 1}
                </span>
                <span className="truncate text-xs font-extrabold">{hs.label}</span>
              </span>
              <span className="shrink-0 text-[10px] font-bold text-emerald-300">
                {isActive ? 'Đang xem' : 'Soi →'}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
