'use client';

import React from 'react';
import { ModifierSceneKey } from '@/shared/constants/modifier-oops-data';

interface ModifierOopsArtworkProps {
  sceneKey: ModifierSceneKey;
  mode: 'wrong' | 'correct';
}

export function ModifierOopsArtwork({
  sceneKey,
  mode,
}: ModifierOopsArtworkProps) {
  const isWrong = mode === 'wrong';

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border-2 transition-all duration-500 ${
        isWrong
          ? 'border-rose-400/60 bg-gradient-to-br from-slate-950 via-rose-950/60 to-indigo-950 shadow-[0_0_24px_rgba(244,63,94,0.18)]'
          : 'border-emerald-400/60 bg-gradient-to-br from-slate-950 via-emerald-950/55 to-teal-950 shadow-[0_0_24px_rgba(16,185,129,0.2)]'
      }`}
    >
      <div className="flex items-center justify-between border-b border-white/10 bg-slate-950/45 px-3.5 py-2 text-[11px] font-extrabold">
        <span className={isWrong ? 'text-rose-300' : 'text-emerald-300'}>
          {isWrong
            ? '😂 CẢNH HIỂU NHẦM NGHĨA ĐEN (SAI VỊ TRÍ)'
            : '✅ CẢNH CHUẨN TỰ NHIÊN (ĐÃ CỨU CÂU)'}
        </span>
        <span className="rounded-full border border-white/15 bg-white/10 px-2 py-0.5 text-[10px] text-slate-200">
          SVG Scene
        </span>
      </div>

      <svg
        viewBox="0 0 380 205"
        className="h-52 w-full sm:h-56"
        role="img"
        aria-label={isWrong ? 'Minh họa cảnh hiểu nhầm' : 'Minh họa cảnh đúng nghĩa'}
      >
        <defs>
          <radialGradient id="moGlowWrong" cx="50%" cy="45%" r="55%">
            <stop offset="0%" stopColor="#fb7185" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#0f172a" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="moGlowRight" cx="50%" cy="45%" r="55%">
            <stop offset="0%" stopColor="#34d399" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#0f172a" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Background Aurora Layer + Stars + Ground */}
        <rect width="380" height="205" fill={isWrong ? 'url(#moGlowWrong)' : 'url(#moGlowRight)'} />
        <circle cx="38" cy="28" r="1.8" fill="#fde68a" opacity="0.8" />
        <circle cx="332" cy="30" r="2.1" fill="#a5f3fc" opacity="0.85" />
        <circle cx="290" cy="20" r="1.4" fill="#c4b5fd" opacity="0.7" />
        <rect x="0" y="166" width="380" height="39" fill="#0f172a" opacity="0.65" />
        <line x1="0" y1="166" x2="380" y2="166" stroke={isWrong ? '#fb7185' : '#34d399'} strokeWidth="1.2" opacity="0.45" />

        {/* SCENE 1: paper-plates */}
        {sceneKey === 'paper-plates' && (
          isWrong ? (
            <g>
              {/* Two kids sitting ON giant paper plates */}
              <ellipse cx="130" cy="156" rx="54" ry="15" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="3" />
              <ellipse cx="130" cy="156" rx="38" ry="9" fill="none" stroke="#94a3b8" strokeDasharray="3 3" />
              <circle cx="130" cy="108" r="16" fill="#fde68a" />
              <path d="M112 152 Q130 120 148 152 Z" fill="#38bdf8" />
              <circle cx="124" cy="106" r="2" fill="#0f172a" />
              <circle cx="136" cy="106" r="2" fill="#0f172a" />

              <ellipse cx="252" cy="156" rx="54" ry="15" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="3" />
              <ellipse cx="252" cy="156" rx="38" ry="9" fill="none" stroke="#94a3b8" strokeDasharray="3 3" />
              <circle cx="252" cy="108" r="16" fill="#fed7aa" />
              <path d="M234 152 Q252 120 270 152 Z" fill="#f472b6" />
              <circle cx="246" cy="106" r="2" fill="#0f172a" />
              <circle cx="258" cy="106" r="2" fill="#0f172a" />
              <text x="190" y="50" textAnchor="middle" fill="#fda4af" fontSize="12" fontWeight="bold">
                Kids sitting ON giant paper plates?!
              </text>
            </g>
          ) : (
            <g>
              {/* Table with sandwiches neatly ON paper plates */}
              <rect x="65" y="138" width="250" height="12" rx="4" fill="#92400e" />
              <rect x="85" y="150" width="12" height="35" fill="#78350f" />
              <rect x="283" y="150" width="12" height="35" fill="#78350f" />
              {/* Plate 1 + Sandwich */}
              <ellipse cx="140" cy="134" rx="38" ry="9" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />
              <polygon points="118,131 140,104 162,131" fill="#fbbf24" stroke="#b45309" strokeWidth="2" />
              <line x1="122" y1="124" x2="158" y2="124" stroke="#22c55e" strokeWidth="4" />
              <line x1="125" y1="119" x2="155" y2="119" stroke="#ef4444" strokeWidth="3" />
              {/* Plate 2 + Sandwich */}
              <ellipse cx="242" cy="134" rx="38" ry="9" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />
              <polygon points="220,131 242,104 264,131" fill="#fbbf24" stroke="#b45309" strokeWidth="2" />
              <line x1="224" y1="124" x2="260" y2="124" stroke="#22c55e" strokeWidth="4" />
              <line x1="227" y1="119" x2="257" y2="119" stroke="#ef4444" strokeWidth="3" />
              <text x="190" y="54" textAnchor="middle" fill="#6ee7b7" fontSize="12" fontWeight="bold">
                Sandwiches neatly served ON paper plates!
              </text>
            </g>
          )
        )}

        {/* SCENE 2: walking-rain */}
        {sceneKey === 'walking-rain' && (
          isWrong ? (
            <g>
              {/* Rain cloud with boots and briefcase walking to office */}
              <path d="M125 96 C110 96, 108 70, 128 66 C136 46, 174 44, 184 64 C205 64, 210 96, 188 96 Z" fill="#64748b" stroke="#cbd5e1" strokeWidth="2" />
              <circle cx="145" cy="78" r="3" fill="#0f172a" />
              <circle cx="168" cy="78" r="3" fill="#0f172a" />
              {/* Legs & boots */}
              <line x1="145" y1="96" x2="136" y2="156" stroke="#94a3b8" strokeWidth="4" />
              <line x1="168" y1="96" x2="178" y2="156" stroke="#94a3b8" strokeWidth="4" />
              <rect x="122" y="152" width="22" height="12" rx="4" fill="#f59e0b" />
              <rect x="172" y="152" width="22" height="12" rx="4" fill="#f59e0b" />
              {/* Briefcase */}
              <rect x="196" y="114" width="32" height="22" rx="4" fill="#b45309" stroke="#fde68a" strokeWidth="1.5" />
              <line x1="185" y1="92" x2="206" y2="114" stroke="#94a3b8" strokeWidth="3" />
              {/* Office tower */}
              <rect x="275" y="64" width="60" height="102" rx="4" fill="#1e293b" stroke="#475569" strokeWidth="2" />
              <rect x="288" y="80" width="12" height="12" fill="#38bdf8" />
              <rect x="310" y="80" width="12" height="12" fill="#fde047" />
              <text x="190" y="34" textAnchor="middle" fill="#fda4af" fontSize="12" fontWeight="bold">
                The rain cloud commuting with a briefcase?!
              </text>
            </g>
          ) : (
            <g>
              {/* Person walking with umbrella under falling rain */}
              <path d="M120 42 C108 42, 108 22, 126 20 C134 8, 174 8, 184 22 C202 22, 206 42, 188 42 Z" fill="#64748b" />
              <g stroke="#38bdf8" strokeWidth="2" strokeLinecap="round">
                <line x1="125" y1="52" x2="118" y2="70" />
                <line x1="155" y1="54" x2="148" y2="72" />
                <line x1="185" y1="52" x2="178" y2="70" />
                <line x1="215" y1="56" x2="208" y2="74" />
              </g>
              {/* Umbrella */}
              <path d="M142 108 A38 28 0 0 1 218 108 Z" fill="#10b981" stroke="#6ee7b7" strokeWidth="2" />
              <line x1="180" y1="108" x2="180" y2="144" stroke="#e2e8f0" strokeWidth="2.5" />
              {/* Person */}
              <circle cx="168" cy="118" r="10" fill="#fde68a" />
              <line x1="168" y1="128" x2="168" y2="152" stroke="#38bdf8" strokeWidth="5" strokeLinecap="round" />
              <line x1="168" y1="152" x2="158" y2="166" stroke="#e2e8f0" strokeWidth="3.5" />
              <line x1="168" y1="152" x2="178" y2="166" stroke="#e2e8f0" strokeWidth="3.5" />
              <text x="190" y="188" textAnchor="middle" fill="#6ee7b7" fontSize="11.5" fontWeight="bold">
                While I was walking to work, the rain started!
              </text>
            </g>
          )
        )}

        {/* SCENE 3: deer-antlers */}
        {sceneKey === 'deer-antlers' && (
          isWrong ? (
            <g>
              {/* Office building growing gigantic deer antlers */}
              <rect x="135" y="76" width="110" height="90" rx="6" fill="#334155" stroke="#94a3b8" strokeWidth="2" />
              <text x="190" y="128" textAnchor="middle" fill="#e2e8f0" fontSize="13" fontWeight="bold">
                OFFICE
              </text>
              {/* Giant Antlers on top of the office roof */}
              <path d="M160 76 L130 34 M142 52 L116 48 M148 60 L158 36" stroke="#f59e0b" strokeWidth="5" strokeLinecap="round" fill="none" />
              <path d="M220 76 L250 34 M238 52 L264 48 M232 60 L222 36" stroke="#f59e0b" strokeWidth="5" strokeLinecap="round" fill="none" />
              <text x="190" y="24" textAnchor="middle" fill="#fda4af" fontSize="12" fontWeight="bold">
                A workplace with huge deer antlers?!
              </text>
            </g>
          ) : (
            <g>
              {/* Deer by roadside with majestic antlers */}
              <ellipse cx="195" cy="134" rx="34" ry="18" fill="#b45309" />
              <circle cx="228" cy="104" r="14" fill="#d97706" />
              <line x1="172" y1="148" x2="170" y2="166" stroke="#92400e" strokeWidth="4.5" />
              <line x1="216" y1="148" x2="218" y2="166" stroke="#92400e" strokeWidth="4.5" />
              {/* Antlers on deer */}
              <path d="M224 91 L212 58 M218 74 L202 68" stroke="#fde68a" strokeWidth="3.5" strokeLinecap="round" />
              <path d="M234 91 L250 58 M242 74 L258 68" stroke="#fde68a" strokeWidth="3.5" strokeLinecap="round" />
              <circle cx="232" cy="102" r="2.2" fill="#0f172a" />
              <text x="190" y="34" textAnchor="middle" fill="#6ee7b7" fontSize="12" fontWeight="bold">
                On the way to work, we saw a deer with huge antlers!
              </text>
            </g>
          )
        )}

        {/* SCENE 4: almost-drove */}
        {sceneKey === 'almost-drove' && (
          isWrong ? (
            <g>
              {/* Car parked with big X — man waving keys, never actually drove */}
              <rect x="115" y="116" width="140" height="40" rx="12" fill="#475569" stroke="#cbd5e1" strokeWidth="2" />
              <path d="M135 116 L154 90 L220 90 L238 116 Z" fill="#64748b" />
              <circle cx="145" cy="158" r="13" fill="#0f172a" stroke="#94a3b8" strokeWidth="3" />
              <circle cx="225" cy="158" r="13" fill="#0f172a" stroke="#94a3b8" strokeWidth="3" />
              <line x1="115" y1="86" x2="265" y2="162" stroke="#f43f5e" strokeWidth="5" strokeLinecap="round" />
              <line x1="265" y1="86" x2="115" y2="162" stroke="#f43f5e" strokeWidth="5" strokeLinecap="round" />
              <text x="190" y="46" textAnchor="middle" fill="#fda4af" fontSize="12" fontWeight="bold">
                He ALMOST drove... 0 actual drives!
              </text>
            </g>
          ) : (
            <g>
              {/* Calendar Mon-Fri checkmarks + happy moving car */}
              {['M', 'T', 'W', 'T', 'F'].map((day, idx) => (
                <g key={idx} transform={`translate(${90 + idx * 42}, 36)`}>
                  <rect width="32" height="32" rx="8" fill={idx < 4 ? '#059669' : '#334155'} stroke="#6ee7b7" strokeWidth="1.5" />
                  <text x="16" y="21" textAnchor="middle" fill="#fff" fontSize="12" fontWeight="bold">
                    {day}
                  </text>
                </g>
              ))}
              <rect x="125" y="118" width="130" height="36" rx="12" fill="#10b981" />
              <path d="M145 118 L162 94 L218 94 L235 118 Z" fill="#34d399" />
              <circle cx="152" cy="156" r="12" fill="#0f172a" stroke="#a7f3d0" strokeWidth="3" />
              <circle cx="228" cy="156" r="12" fill="#0f172a" stroke="#a7f3d0" strokeWidth="3" />
              <text x="190" y="190" textAnchor="middle" fill="#6ee7b7" fontSize="11.5" fontWeight="bold">
                Drove his kids ALMOST EVERY DAY (4/5 days)!
              </text>
            </g>
          )
        )}

        {/* SCENE 5: highway-billboard */}
        {sceneKey === 'highway-billboard' && (
          isWrong ? (
            <g>
              {/* Giant billboard with wheels steering on a highway */}
              <rect x="115" y="54" width="150" height="72" rx="8" fill="#f59e0b" stroke="#fef3c7" strokeWidth="3" />
              <text x="190" y="96" textAnchor="middle" fill="#1e293b" fontSize="16" fontWeight="900">
                BUY NOW!
              </text>
              <line x1="150" y1="126" x2="150" y2="152" stroke="#cbd5e1" strokeWidth="6" />
              <line x1="230" y1="126" x2="230" y2="152" stroke="#cbd5e1" strokeWidth="6" />
              <circle cx="150" cy="158" r="12" fill="#0f172a" stroke="#fb7185" strokeWidth="3" />
              <circle cx="230" cy="158" r="12" fill="#0f172a" stroke="#fb7185" strokeWidth="3" />
              <text x="190" y="34" textAnchor="middle" fill="#fda4af" fontSize="12" fontWeight="bold">
                A billboard driving down the highway?!
              </text>
            </g>
          ) : (
            <g>
              {/* Driver in car spotting roadside billboard */}
              <rect x="240" y="48" width="102" height="54" rx="6" fill="#38bdf8" stroke="#bae6fd" strokeWidth="2" />
              <text x="291" y="80" textAnchor="middle" fill="#0f172a" fontSize="12" fontWeight="900">
                EXIT 2 KM
              </text>
              <line x1="291" y1="102" x2="291" y2="166" stroke="#94a3b8" strokeWidth="5" />
              <rect x="52" y="122" width="126" height="34" rx="10" fill="#10b981" />
              <circle cx="80" cy="158" r="11" fill="#0f172a" stroke="#6ee7b7" strokeWidth="3" />
              <circle cx="152" cy="158" r="11" fill="#0f172a" stroke="#6ee7b7" strokeWidth="3" />
              <line x1="172" y1="124" x2="236" y2="82" stroke="#fde047" strokeDasharray="5 4" strokeWidth="2" />
              <text x="190" y="190" textAnchor="middle" fill="#6ee7b7" fontSize="11.5" fontWeight="bold">
                Driving down the highway, I noticed the billboard!
              </text>
            </g>
          )
        )}

        {/* SCENE 6: syrup-pancakes */}
        {sceneKey === 'syrup-pancakes' && (
          isWrong ? (
            <g>
              {/* Emma literally drenched head-to-toe in amber maple syrup */}
              <circle cx="190" cy="86" r="24" fill="#fde68a" />
              <path d="M164 80 C166 56, 214 56, 216 80 L214 106 Q204 94 198 112 Q188 96 180 114 Q170 96 164 106 Z" fill="#d97706" opacity="0.92" />
              <rect x="164" y="114" width="52" height="52" rx="16" fill="#f59e0b" />
              <circle cx="182" cy="86" r="2.5" fill="#0f172a" />
              <circle cx="198" cy="86" r="2.5" fill="#0f172a" />
              <text x="190" y="34" textAnchor="middle" fill="#fda4af" fontSize="12" fontWeight="bold">
                Emma covered head-to-toe in hot syrup?!
              </text>
            </g>
          ) : (
            <g>
              {/* Delicious pancake stack with golden dripping syrup */}
              <ellipse cx="190" cy="154" rx="76" ry="14" fill="#f8fafc" />
              <ellipse cx="190" cy="142" rx="58" ry="12" fill="#d97706" />
              <ellipse cx="190" cy="128" rx="56" ry="12" fill="#f59e0b" />
              <ellipse cx="190" cy="114" rx="54" ry="12" fill="#fbbf24" />
              <path d="M150 112 Q165 138 175 118 Q190 144 205 118 Q218 136 232 112 Z" fill="#92400e" opacity="0.9" />
              <rect x="178" y="98" width="24" height="10" rx="3" fill="#fef08a" />
              <text x="190" y="42" textAnchor="middle" fill="#6ee7b7" fontSize="12" fontWeight="bold">
                The pancakes covered in hot golden syrup!
              </text>
            </g>
          )
        )}

        {/* SCENE 7: mechanic-sunroof */}
        {sceneKey === 'mechanic-sunroof' && (
          isWrong ? (
            <g>
              {/* Mechanic wearing a cracked glass sunroof on top of his head */}
              <circle cx="190" cy="108" r="22" fill="#fed7aa" />
              <rect x="166" y="132" width="48" height="36" rx="10" fill="#2563eb" />
              {/* Cracked sunroof mounted on mechanic's head */}
              <rect x="152" y="56" width="76" height="28" rx="6" fill="#38bdf8" fillOpacity="0.45" stroke="#e2e8f0" strokeWidth="3" />
              <path d="M170 58 L190 74 L208 60 M190 74 L198 83" stroke="#f43f5e" strokeWidth="2.5" fill="none" />
              <text x="190" y="34" textAnchor="middle" fill="#fda4af" fontSize="12" fontWeight="bold">
                A mechanic with a broken sunroof on his head?!
              </text>
            </g>
          ) : (
            <g>
              {/* Used car with cracked sunroof clearly on the car roof */}
              <rect x="105" y="114" width="170" height="42" rx="12" fill="#0ea5e9" />
              <path d="M132 114 L154 82 L228 82 L248 114 Z" fill="#38bdf8" />
              <rect x="164" y="76" width="54" height="10" rx="3" fill="#0f172a" stroke="#fde047" strokeWidth="2" />
              <path d="M176 76 L190 86 L205 77" stroke="#fb7185" strokeWidth="2.5" fill="none" />
              <circle cx="142" cy="158" r="13" fill="#0f172a" stroke="#cbd5e1" strokeWidth="3" />
              <circle cx="238" cy="158" r="13" fill="#0f172a" stroke="#cbd5e1" strokeWidth="3" />
              <text x="190" y="42" textAnchor="middle" fill="#6ee7b7" fontSize="12" fontWeight="bold">
                A used car with a broken sunroof (from a mechanic)!
              </text>
            </g>
          )
        )}

        {/* SCENE 8: flying-lights */}
        {sceneKey === 'flying-lights' && (
          isWrong ? (
            <g>
              {/* Streetlamps with bird wings flying through night sky */}
              {[120, 190, 260].map((cx, i) => (
                <g key={i} transform={`translate(${cx}, ${92 + (i % 2) * 18})`}>
                  <path d="M-28 -8 Q-12 -24 0 -4 Q12 -24 28 -8" fill="none" stroke="#e2e8f0" strokeWidth="3" />
                  <circle cx="0" cy="0" r="10" fill="#fde047" />
                  <rect x="-2" y="10" width="4" height="22" fill="#94a3b8" />
                </g>
              ))}
              <text x="190" y="34" textAnchor="middle" fill="#fda4af" fontSize="12" fontWeight="bold">
                Streetlights flapping wings in the sky?!
              </text>
            </g>
          ) : (
            <g>
              {/* Airplane window looking down at starry city grid */}
              <ellipse cx="190" cy="96" rx="52" ry="62" fill="#0f172a" stroke="#6ee7b7" strokeWidth="5" />
              <g fill="#fde047">
                <circle cx="168" cy="108" r="2.2" />
                <circle cx="185" cy="116" r="2.5" />
                <circle cx="204" cy="106" r="2.2" />
                <circle cx="176" cy="128" r="1.8" />
                <circle cx="212" cy="126" r="2.4" />
                <circle cx="194" cy="138" r="2" />
              </g>
              <path d="M148 90 L232 90" stroke="#38bdf8" strokeDasharray="4 4" opacity="0.5" />
              <text x="190" y="188" textAnchor="middle" fill="#6ee7b7" fontSize="11.5" fontWeight="bold">
                Flying over the city, WE saw lights like stars!
              </text>
            </g>
          )
        )}

        {/* GENERIC LAYERED COMIC VISUAL FOR REMAINING 10 SCENES */}
        {![
          'paper-plates',
          'walking-rain',
          'deer-antlers',
          'almost-drove',
          'highway-billboard',
          'syrup-pancakes',
          'mechanic-sunroof',
          'flying-lights',
        ].includes(sceneKey) && (
          <g>
            {/* Dynamic layered stage comparing misplaced link vs aligned link */}
            <rect
              x="38"
              y="48"
              width="120"
              height="74"
              rx="14"
              fill={isWrong ? '#4c0519' : '#064e3b'}
              stroke={isWrong ? '#fb7185' : '#34d399'}
              strokeWidth="2.5"
            />
            <rect
              x="222"
              y="48"
              width="120"
              height="74"
              rx="14"
              fill="#1e293b"
              stroke={isWrong ? '#f59e0b' : '#38bdf8'}
              strokeWidth="2.5"
            />
            {/* Connection Arc */}
            <path
              d={
                isWrong
                  ? 'M158 84 Q190 22 222 84'
                  : 'M158 84 L222 84'
              }
              fill="none"
              stroke={isWrong ? '#fb7185' : '#34d399'}
              strokeWidth="3.5"
              strokeDasharray={isWrong ? '6 5' : undefined}
            />
            <circle cx="190" cy={isWrong ? 54 : 84} r="14" fill={isWrong ? '#e11d48' : '#10b981'} />
            <text x="190" y={isWrong ? 59 : 89} textAnchor="middle" fill="#fff" fontSize="14" fontWeight="900">
              {isWrong ? '!' : '✓'}
            </text>
            <text x="98" y="82" textAnchor="middle" fill="#f8fafc" fontSize="11.5" fontWeight="bold">
              Cụm bổ nghĩa
            </text>
            <text x="98" y="100" textAnchor="middle" fill={isWrong ? '#fda4af' : '#6ee7b7'} fontSize="10">
              {isWrong ? 'Gắn nhầm vật!' : 'Khớp chủ thể!'}
            </text>
            <text x="282" y="82" textAnchor="middle" fill="#f8fafc" fontSize="11.5" fontWeight="bold">
              {isWrong ? 'Vật vô tri / Nhầm' : 'Chủ ngữ thật'}
            </text>
            <text x="282" y="100" textAnchor="middle" fill="#cbd5e1" fontSize="10">
              {isWrong ? 'Nghĩa đen hài hước' : 'Rõ ràng 100%'}
            </text>
            <text x="190" y="152" textAnchor="middle" fill={isWrong ? '#fda4af' : '#6ee7b7'} fontSize="11.5" fontWeight="bold">
              {isWrong
                ? 'Chủ ngữ bị lệch khiến đồ vật làm hành động của người!'
                : 'Cụm bổ nghĩa đã đặt sát đúng chủ thể tự nhiên!'}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}
