'use client';

import React, { useMemo, useState } from 'react';
import { Volume2 } from 'lucide-react';
import { Card as FlashcardEntity } from '@/core/entities/flashcard.entity';
import { useSpeech } from '@/presentation/hooks/useSpeech';
import { findWordFamilyForWord } from '@/shared/constants/word-families';

type WebBranchType = 'synonym' | 'family' | 'antonym' | 'collocation';

interface WebSatelliteNode {
  id: string;
  label: string;
  sublabel?: string;
  branch: WebBranchType;
  speakText: string;
}

const BRANCH_META: Record<
  WebBranchType,
  {
    titleVi: string;
    stroke: string;
    nodeFillClass: string;
    badgeClass: string;
  }
> = {
  synonym: {
    titleVi: 'Đồng nghĩa',
    stroke: '#10b981',
    nodeFillClass:
      'fill-emerald-50 stroke-emerald-400 dark:fill-emerald-950/90 dark:stroke-emerald-400',
    badgeClass:
      'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-200',
  },
  family: {
    titleVi: 'Họ từ / Liên quan',
    stroke: '#a855f7',
    nodeFillClass:
      'fill-purple-50 stroke-purple-400 dark:fill-purple-950/90 dark:stroke-purple-400',
    badgeClass:
      'border-purple-300 bg-purple-50 text-purple-800 dark:border-purple-400/40 dark:bg-purple-500/20 dark:text-purple-200',
  },
  antonym: {
    titleVi: 'Trái nghĩa',
    stroke: '#f43f5e',
    nodeFillClass:
      'fill-rose-50 stroke-rose-400 dark:fill-rose-950/90 dark:stroke-rose-400',
    badgeClass:
      'border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-400/40 dark:bg-rose-500/20 dark:text-rose-200',
  },
  collocation: {
    titleVi: 'Cụm đi kèm (Collocations)',
    stroke: '#0ea5e9',
    nodeFillClass:
      'fill-sky-50 stroke-sky-400 dark:fill-sky-950/90 dark:stroke-sky-400',
    badgeClass:
      'border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-400/40 dark:bg-sky-500/20 dark:text-sky-200',
  },
};

const CURATED_ANTONYMS: Record<string, string[]> = {
  increase: ['decrease', 'decline'],
  decrease: ['increase', 'expand'],
  accept: ['reject', 'decline'],
  reject: ['accept', 'approve'],
  allow: ['forbid', 'prohibit'],
  ancient: ['modern', 'contemporary'],
  modern: ['ancient', 'outdated'],
  benefit: ['drawback', 'disadvantage'],
  complex: ['simple', 'straightforward'],
  simple: ['complex', 'intricate'],
  temporary: ['permanent'],
  permanent: ['temporary'],
  abundant: ['scarce', 'limited'],
  scarce: ['abundant', 'plentiful'],
  optimistic: ['pessimistic'],
  expand: ['shrink', 'contract'],
  flexible: ['rigid', 'inflexible'],
  efficient: ['inefficient', 'wasteful'],
  mandatory: ['optional', 'voluntary'],
  optional: ['mandatory', 'compulsory'],
  frequent: ['rare', 'infrequent'],
  rare: ['common', 'frequent'],
  confident: ['hesitant', 'insecure'],
  accurate: ['inaccurate', 'imprecise'],
  success: ['failure'],
  succeed: ['fail'],
  fail: ['succeed'],
  polite: ['impolite', 'rude'],
  honest: ['dishonest'],
  legal: ['illegal'],
  possible: ['impossible'],
  responsible: ['irresponsible'],
  visible: ['invisible'],
  public: ['private'],
  private: ['public'],
  formal: ['casual', 'informal'],
  casual: ['formal'],
  fast: ['slow'],
  strong: ['weak'],
  bright: ['dim', 'dark'],
  safe: ['dangerous', 'risky'],
  cheap: ['expensive', 'costly'],
  expensive: ['affordable', 'inexpensive'],
  generous: ['stingy', 'selfish'],
  calm: ['anxious', 'agitated'],
};

function classifyRegisterTag(word: string): string {
  const lower = word.toLowerCase();
  if (
    lower.length >= 9 ||
    /(tion|sion|ment|ance|ence|tial|eous|ious|ate|ize|ise)$/.test(lower)
  ) {
    return 'Học thuật';
  }
  return 'Thông dụng';
}

function extractCollocations(
  word: string,
  exampleSentence?: string | null,
  usageNote?: string | null
): string[] {
  const results = new Set<string>();
  const cleanWord = word.trim();
  if (!cleanWord) return [];

  const escaped = cleanWord.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const sources = [exampleSentence, usageNote].filter(
    (s): s is string => Boolean(s && s.trim())
  );

  for (const text of sources) {
    // Capture 1 word before + target word, or target word + 1 word after
    const beforeRe = new RegExp(`\\b([A-Za-z]{2,14}\\s+${escaped})\\b`, 'i');
    const afterRe = new RegExp(`\\b(${escaped}\\s+[A-Za-z]{2,14})\\b`, 'i');

    const mBefore = text.match(beforeRe);
    if (mBefore?.[1]) {
      const phrase = mBefore[1].trim();
      if (!/^(the|a|an|is|are|was|were|to|i|he|she|it|we|they)\s/i.test(phrase)) {
        results.add(phrase);
      }
    }

    const mAfter = text.match(afterRe);
    if (mAfter?.[1]) {
      const phrase = mAfter[1].trim();
      if (!/\s(the|a|an|and|or|but|is|are|was|were)$/i.test(phrase)) {
        results.add(phrase);
      }
    }
  }

  return Array.from(results).slice(0, 3);
}

export function WordWebSvg({
  card,
  deckCards = [],
}: {
  card: FlashcardEntity;
  deckCards?: FlashcardEntity[];
}) {
  const { speak, isSupported } = useSpeech({ rate: 0.9 });
  const [activeNodeId, setActiveNodeId] = useState<string | null>(null);

  const nodes = useMemo<WebSatelliteNode[]>(() => {
    const collected: WebSatelliteNode[] = [];
    const seen = new Set<string>([card.frontText.trim().toLowerCase()]);

    // 1. Synonyms (up to 3)
    for (const syn of (card.synonyms ?? []).slice(0, 3)) {
      const norm = syn.trim().toLowerCase();
      if (!norm || seen.has(norm)) continue;
      seen.add(norm);
      collected.push({
        id: `syn-${norm}`,
        label: syn.trim(),
        sublabel: classifyRegisterTag(syn.trim()),
        branch: 'synonym',
        speakText: syn.trim(),
      });
    }

    // 2. Word Family (from static bank + fallback deck related words)
    const family = findWordFamilyForWord(card.frontText);
    if (family) {
      for (const form of family.forms) {
        const norm = form.word.toLowerCase();
        if (seen.has(norm)) continue;
        seen.add(norm);
        collected.push({
          id: `fam-${norm}`,
          label: form.word,
          sublabel: form.pos,
          branch: 'family',
          speakText: form.word,
        });
        if (collected.filter((n) => n.branch === 'family').length >= 3) break;
      }
    } else if (deckCards.length > 1) {
      const prefix = card.frontText.trim().toLowerCase().slice(0, 4);
      const related = deckCards
        .filter((other) => {
          const norm = other.frontText.trim().toLowerCase();
          if (seen.has(norm)) return false;
          return (
            (prefix.length >= 3 && norm.startsWith(prefix)) ||
            (card.partOfSpeech && other.partOfSpeech === card.partOfSpeech)
          );
        })
        .slice(0, 2);
      for (const rel of related) {
        const norm = rel.frontText.trim().toLowerCase();
        seen.add(norm);
        collected.push({
          id: `fam-${rel.id}`,
          label: rel.frontText,
          sublabel: rel.partOfSpeech ?? 'Cùng bộ thẻ',
          branch: 'family',
          speakText: rel.frontText,
        });
      }
    }

    // 3. Antonyms (from Word Family or curated map)
    const antList =
      family?.antonyms ??
      CURATED_ANTONYMS[card.frontText.trim().toLowerCase()] ??
      [];
    for (const ant of antList.slice(0, 2)) {
      const norm = ant.toLowerCase();
      if (seen.has(norm)) continue;
      seen.add(norm);
      collected.push({
        id: `ant-${norm}`,
        label: ant,
        sublabel: 'Trái nghĩa',
        branch: 'antonym',
        speakText: ant,
      });
    }

    // 4. Collocations extracted from exampleSentence / usageNote
    const colls = extractCollocations(
      card.frontText,
      card.exampleSentence,
      card.usageNote
    );
    for (const col of colls.slice(0, 2)) {
      const norm = col.toLowerCase();
      if (seen.has(norm)) continue;
      seen.add(norm);
      collected.push({
        id: `col-${norm}`,
        label: col,
        sublabel: 'Cụm đi kèm',
        branch: 'collocation',
        speakText: col,
      });
    }

    return collected.slice(0, 10);
  }, [card, deckCards]);

  // Compute radial coordinates cleanly on a 720x440 SVG canvas
  const centerX = 360;
  const centerY = 220;
  const radiusX = 240;
  const radiusY = 152;

  const positionedNodes = useMemo(() => {
    const count = Math.max(1, nodes.length);
    return nodes.map((node, index) => {
      const angle = (index / count) * Math.PI * 2 - Math.PI / 2;
      const x = centerX + Math.cos(angle) * radiusX;
      const y = centerY + Math.sin(angle) * radiusY;
      return { ...node, x, y };
    });
  }, [nodes]);

  const handleNodeSpeak = (id: string, text: string) => {
    setActiveNodeId(id);
    if (isSupported) {
      speak(text);
    }
  };

  return (
    <div className="space-y-4">
      {/* Branch Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(BRANCH_META) as WebBranchType[]).map((key) => (
            <span
              key={key}
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${BRANCH_META[key].badgeClass}`}
            >
              ● {BRANCH_META[key].titleVi}
            </span>
          ))}
        </div>
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
          <Volume2 className="h-3.5 w-3.5" />
          Bấm vào bất kỳ nút nào để nghe phát âm
        </span>
      </div>

      {/* Interactive SVG Spider Map */}
      <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-slate-50/75 p-2 dark:border-white/10 dark:bg-slate-900/80">
        {positionedNodes.length === 0 ? (
          <div className="flex h-56 flex-col items-center justify-center p-6 text-center">
            <button
              type="button"
              onClick={() => handleNodeSpeak('center', card.frontText)}
              className="rounded-2xl border-2 border-indigo-400 bg-indigo-50 px-6 py-3 text-lg font-black text-indigo-900 dark:bg-indigo-500/20 dark:text-white"
            >
              {card.frontText}
            </button>
            <p className="mt-3 max-w-sm text-xs text-slate-500 dark:text-slate-400">
              Thẻ này chưa có từ đồng nghĩa hay họ từ bổ sung. Bạn có thể thêm <code>synonyms</code> hoặc <code>example_sentence</code> để mở rộng sơ đồ mạng nhện!
            </p>
          </div>
        ) : (
          <svg
            viewBox="0 0 720 440"
            className="h-auto w-full select-none"
            role="img"
            aria-label={`Sơ đồ mạng nhện từ vựng cho ${card.frontText}`}
          >
            {/* Subtle concentric web rings */}
            <ellipse
              cx={centerX}
              cy={centerY}
              rx={radiusX}
              ry={radiusY}
              fill="none"
              stroke="currentColor"
              strokeDasharray="4 6"
              className="text-slate-300/70 dark:text-slate-700/80"
            />
            <ellipse
              cx={centerX}
              cy={centerY}
              rx={radiusX * 0.55}
              ry={radiusY * 0.55}
              fill="none"
              stroke="currentColor"
              strokeDasharray="3 5"
              className="text-slate-200/80 dark:text-slate-800/80"
            />

            {/* Curved Bezier Spokes */}
            {positionedNodes.map((node) => {
              const midX = (centerX + node.x) / 2;
              const midY = (centerY + node.y) / 2 - 12;
              const isSelected = activeNodeId === node.id;
              return (
                <path
                  key={`edge-${node.id}`}
                  d={`M ${centerX} ${centerY} Q ${midX} ${midY} ${node.x} ${node.y}`}
                  fill="none"
                  stroke={BRANCH_META[node.branch].stroke}
                  strokeWidth={isSelected ? 3 : 2}
                  strokeOpacity={isSelected ? 0.95 : 0.55}
                />
              );
            })}

            {/* Satellite Nodes */}
            {positionedNodes.map((node) => {
              const isSelected = activeNodeId === node.id;
              const truncated =
                node.label.length > 18
                  ? `${node.label.slice(0, 16)}…`
                  : node.label;
              const boxWidth = Math.max(106, Math.min(168, truncated.length * 8.4 + 28));
              const boxHeight = node.sublabel ? 44 : 34;

              return (
                <g
                  key={node.id}
                  onClick={() => handleNodeSpeak(node.id, node.speakText)}
                  className="cursor-pointer transition-transform"
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleNodeSpeak(node.id, node.speakText);
                    }
                  }}
                >
                  <rect
                    x={node.x - boxWidth / 2}
                    y={node.y - boxHeight / 2}
                    width={boxWidth}
                    height={boxHeight}
                    rx={14}
                    strokeWidth={isSelected ? 2.8 : 1.8}
                    className={BRANCH_META[node.branch].nodeFillClass}
                  />
                  <text
                    x={node.x}
                    y={node.sublabel ? node.y - 3 : node.y + 4}
                    textAnchor="middle"
                    className="fill-slate-900 text-[12px] font-extrabold dark:fill-slate-100"
                  >
                    {truncated}
                  </text>
                  {node.sublabel && (
                    <text
                      x={node.x}
                      y={node.y + 13}
                      textAnchor="middle"
                      className="fill-slate-500 text-[9.5px] font-semibold dark:fill-slate-400"
                    >
                      {node.sublabel}
                    </text>
                  )}
                </g>
              );
            })}

            {/* Central Anchor Word Node */}
            <g
              onClick={() => handleNodeSpeak('center', card.frontText)}
              className="cursor-pointer"
              role="button"
              tabIndex={0}
            >
              <rect
                x={centerX - 88}
                y={centerY - 34}
                width={176}
                height={68}
                rx={22}
                strokeWidth={3}
                className="fill-indigo-600 stroke-indigo-300 shadow-lg dark:fill-indigo-500 dark:stroke-indigo-300"
              />
              <text
                x={centerX}
                y={centerY - 3}
                textAnchor="middle"
                className="fill-white text-[16px] font-black"
              >
                {card.frontText.length > 18
                  ? `${card.frontText.slice(0, 16)}…`
                  : card.frontText}
              </text>
              <text
                x={centerX}
                y={centerY + 17}
                textAnchor="middle"
                className="fill-indigo-100 text-[11px] font-semibold"
              >
                {card.ipa ?? card.backText.slice(0, 22)}
              </text>
            </g>
          </svg>
        )}
      </div>

      {/* Meaning footer */}
      <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 px-4 py-3 text-xs dark:border-white/10 dark:bg-slate-800/75">
        <p className="font-bold text-slate-900 dark:text-white">
          {card.frontText}{' '}
          {card.ipa && (
            <span className="font-mono font-semibold text-indigo-600 dark:text-indigo-300">
              {card.ipa}
            </span>
          )}{' '}
          → <span className="text-emerald-700 dark:text-emerald-300">{card.backText}</span>
        </p>
        {card.exampleSentence && (
          <p className="mt-1 italic text-slate-600 dark:text-slate-300">
            &ldquo;{card.exampleSentence}&rdquo;
          </p>
        )}
      </div>
    </div>
  );
}
