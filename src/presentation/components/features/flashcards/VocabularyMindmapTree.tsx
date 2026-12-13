'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  ChevronDown,
  ChevronRight,
  Compass,
  Expand,
  GitBranch,
  Layers,
  ListTree,
  Minimize2,
  RotateCcw,
  Search,
  Sparkles,
  Terminal,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { CEFRLevel, Deck } from '@/core/entities/flashcard.entity';
import { Badge } from '@/presentation/components/ui/badge';
import { Button } from '@/presentation/components/ui/button';
import { Card } from '@/presentation/components/ui/card';
import { Input } from '@/presentation/components/ui/input';
import { Modal } from '@/presentation/components/ui/modal';
import {
  HEAVY_TOPIC_WORD_THRESHOLD,
  MINDMAP_TOTAL_COUNTS,
  MindmapBranchId,
  MindmapLeafTopic,
  MindmapMainBranch,
  MindmapSubBranch,
  VOCABULARY_MINDMAP_BRANCHES,
} from '@/shared/constants/vocabulary-tree-taxonomy';
import { DeckQuickQuizTrigger } from '@/presentation/components/features/quizzes/DeckQuickQuizTrigger';

export interface DeckProgressSummary {
  learnedCount: number;
  masteredCount: number;
}

interface VocabularyMindmapTreeProps {
  decks: Deck[];
  deckProgressMap?: Record<string, DeckProgressSummary>;
  basePath?: '/flashcards' | '/decks';
  initialBranchId?: MindmapBranchId | null;
  initialLeafSlug?: string | null;
}

interface PositionedLeaf {
  leaf: MindmapLeafTopic;
  x: number;
  y: number;
  side: 'left' | 'right';
  matchedDeck: Deck | null;
}

interface PositionedSubBranch {
  subBranch: MindmapSubBranch;
  x: number;
  y: number;
  side: 'left' | 'right';
  isExpanded: boolean;
  leaves: PositionedLeaf[];
}

interface PositionedMainBranch {
  branch: MindmapMainBranch;
  x: number;
  y: number;
  side: 'left' | 'right';
  isExpanded: boolean;
  subBranches: PositionedSubBranch[];
}

interface SvgBezierEdge {
  id: string;
  d: string;
  stroke: string;
  strokeWidth: number;
  opacity: number;
}

const LEVEL_OPTIONS: Array<'ALL' | CEFRLevel> = [
  'ALL',
  'A1',
  'A2',
  'B1',
  'B2',
  'C1',
  'C2',
];

function findMatchedDeck(
  leaf: MindmapLeafTopic,
  deckBySlug: Map<string, Deck>,
  allDecks: Deck[]
): Deck | null {
  const byExactSlug = deckBySlug.get(leaf.slug);
  if (byExactSlug) return byExactSlug;

  const cleanLeafTitle = leaf.title.toLowerCase();
  const parenMatch = leaf.title.match(/\(([^)]+)\)/);
  const enTitle = parenMatch?.[1]?.toLowerCase() ?? '';

  for (const d of allDecks) {
    const titleLower = d.title.toLowerCase();
    const topicLower = d.topic.toLowerCase();
    if (
      titleLower === cleanLeafTitle ||
      (enTitle && (titleLower.includes(enTitle) || topicLower.includes(enTitle)))
    ) {
      return d;
    }
  }
  return null;
}

export function VocabularyMindmapTree({
  decks,
  deckProgressMap = {},
  basePath = '/flashcards',
  initialBranchId = null,
  initialLeafSlug = null,
}: VocabularyMindmapTreeProps) {
  const [search, setSearch] = useState('');
  const [levelFilter, setLevelFilter] = useState<'ALL' | CEFRLevel>('ALL');
  const [viewMode, setViewMode] = useState<'canvas' | 'outline'>('canvas');
  const [zoom, setZoom] = useState(0.88);
  const [expandedBranches, setExpandedBranches] = useState<Set<string>>(() => {
    const initial = new Set<string>();
    initial.add(initialBranchId ?? 'nature-food');
    return initial;
  });
  const [collapsedSubBranches, setCollapsedSubBranches] = useState<Set<string>>(
    () => new Set<string>()
  );
  const [selectedLeaf, setSelectedLeaf] = useState<{
    leaf: MindmapLeafTopic;
    branch: MindmapMainBranch;
    subBranch: MindmapSubBranch;
    deck: Deck | null;
  } | null>(null);

  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const deckBySlug = useMemo(
    () => new Map(decks.map((d) => [d.slug, d])),
    [decks]
  );

  useEffect(() => {
    if (!initialLeafSlug) return;
    for (const branch of VOCABULARY_MINDMAP_BRANCHES) {
      for (const subBranch of branch.subBranches) {
        const foundLeaf = subBranch.leaves.find(
          (l) => l.slug === initialLeafSlug
        );
        if (foundLeaf) {
          setExpandedBranches((prev) => {
            const next = new Set(prev);
            next.add(branch.id);
            return next;
          });
          setSelectedLeaf({
            leaf: foundLeaf,
            branch,
            subBranch,
            deck: findMatchedDeck(foundLeaf, deckBySlug, decks),
          });
          return;
        }
      }
    }
  }, [initialLeafSlug, deckBySlug, decks]);

  // Aggregate dynamic coverage & mastery stats across Leaves -> SubBranches -> Branches -> Root
  const mindmapStats = useMemo(() => {
    let seededTopics = 0;
    let totalCardsAvailable = 0;
    let totalLearned = 0;
    let totalMastered = 0;

    const branchTotals: Record<
      string,
      { actualWords: number; targetWords: number; masteredWords: number }
    > = {};
    const subBranchTotals: Record<
      string,
      { actualWords: number; targetWords: number; masteredWords: number }
    > = {};

    for (const branch of VOCABULARY_MINDMAP_BRANCHES) {
      let bActual = 0;
      let bTarget = 0;
      let bMastered = 0;

      for (const sb of branch.subBranches) {
        let sbActual = 0;
        let sbTarget = 0;
        let sbMastered = 0;

        for (const leaf of sb.leaves) {
          sbTarget += leaf.targetWordCount;
          const matched = findMatchedDeck(leaf, deckBySlug, decks);
          if (matched) {
            seededTopics++;
            sbActual += matched.cardsCount;
            totalCardsAvailable += matched.cardsCount;
            const prog = deckProgressMap[matched.id];
            if (prog) {
              sbMastered += prog.masteredCount;
              totalLearned += prog.learnedCount;
              totalMastered += prog.masteredCount;
            }
          }
        }

        subBranchTotals[sb.id] = {
          actualWords: sbActual,
          targetWords: sbTarget,
          masteredWords: sbMastered,
        };
        bActual += sbActual;
        bTarget += sbTarget;
        bMastered += sbMastered;
      }

      branchTotals[branch.id] = {
        actualWords: bActual,
        targetWords: bTarget,
        masteredWords: bMastered,
      };
    }

    const displayTotalWords =
      totalCardsAvailable > 0
        ? totalCardsAvailable
        : MINDMAP_TOTAL_COUNTS.targetTotalWords;

    const overallPercent =
      displayTotalWords > 0
        ? Math.min(100, Math.round((totalMastered / displayTotalWords) * 100))
        : 0;

    return {
      seededTopics,
      totalCardsAvailable,
      displayTotalWords,
      totalLearned,
      totalMastered,
      overallPercent,
      branchTotals,
      subBranchTotals,
    };
  }, [deckBySlug, decks, deckProgressMap]);

  const queryLower = search.trim().toLowerCase();
  const isFiltering = Boolean(queryLower) || levelFilter !== 'ALL';

  const matchesLeaf = (leaf: MindmapLeafTopic): boolean => {
    const levelOk = levelFilter === 'ALL' || leaf.cefrLevel === levelFilter;
    if (!levelOk) return false;
    if (!queryLower) return true;
    return (
      leaf.title.toLowerCase().includes(queryLower) ||
      leaf.keywords.some((kw) => kw.toLowerCase().includes(queryLower))
    );
  };

  const toggleBranch = (branchId: string) => {
    setExpandedBranches((prev) => {
      const next = new Set(prev);
      if (next.has(branchId)) {
        next.delete(branchId);
      } else {
        next.add(branchId);
      }
      return next;
    });
  };

  const toggleSubBranch = (subBranchId: string) => {
    setCollapsedSubBranches((prev) => {
      const next = new Set(prev);
      if (next.has(subBranchId)) {
        next.delete(subBranchId);
      } else {
        next.add(subBranchId);
      }
      return next;
    });
  };

  const handleExpandAll = () => {
    setExpandedBranches(
      new Set(VOCABULARY_MINDMAP_BRANCHES.map((b) => b.id))
    );
    setCollapsedSubBranches(new Set());
  };

  const handleCollapseAll = () => {
    setExpandedBranches(new Set());
    setCollapsedSubBranches(new Set());
  };

  // Compute deterministic dual-sided organic mindmap layout (4 Left / 4 Right)
  const layout = useMemo(() => {
    const leftBranchesRaw = VOCABULARY_MINDMAP_BRANCHES.slice(0, 4);
    const rightBranchesRaw = VOCABULARY_MINDMAP_BRANCHES.slice(4, 8);

    const LEAF_ROW_H = 44;
    const SUB_COLLAPSED_H = 54;
    const SUB_GAP = 14;
    const MAIN_COLLAPSED_H = 76;
    const MAIN_GAP = 26;

    const measureBranchSide = (
      branches: MindmapMainBranch[],
      side: 'left' | 'right'
    ) => {
      const blocks = branches.map((branch) => {
        const subBlocks = branch.subBranches.map((sb) => {
          const matchingLeaves = isFiltering
            ? sb.leaves.filter(matchesLeaf)
            : sb.leaves;
          const hasMatches = matchingLeaves.length > 0;
          const isBranchExpanded = isFiltering
            ? hasMatches
            : expandedBranches.has(branch.id);
          const isSubExpanded =
            isBranchExpanded &&
            (isFiltering ? hasMatches : !collapsedSubBranches.has(sb.id));

          const visibleLeaves = isSubExpanded ? matchingLeaves : [];
          const height = isSubExpanded
            ? Math.max(SUB_COLLAPSED_H, visibleLeaves.length * LEAF_ROW_H + 10)
            : SUB_COLLAPSED_H;

          return {
            sb,
            visibleLeaves,
            isSubExpanded,
            hasMatches,
            height,
          };
        });

        const branchMatches = subBlocks.some((s) => s.hasMatches);
        const isBranchExpanded = isFiltering
          ? branchMatches
          : expandedBranches.has(branch.id);

        const visibleSubBlocks = isBranchExpanded
          ? isFiltering
            ? subBlocks.filter((s) => s.hasMatches)
            : subBlocks
          : [];

        const height =
          visibleSubBlocks.length > 0
            ? visibleSubBlocks.reduce((acc, s) => acc + s.height, 0) +
              (visibleSubBlocks.length - 1) * SUB_GAP
            : MAIN_COLLAPSED_H;

        return {
          branch,
          isBranchExpanded,
          branchMatches,
          visibleSubBlocks,
          height,
        };
      });

      const filteredBlocks = isFiltering
        ? blocks.filter((b) => b.branchMatches)
        : blocks;

      const totalHeight =
        filteredBlocks.length > 0
          ? filteredBlocks.reduce((acc, b) => acc + b.height, 0) +
            (filteredBlocks.length - 1) * MAIN_GAP
          : 420;

      return { side, blocks: filteredBlocks, totalHeight };
    };

    const leftMeasure = measureBranchSide(leftBranchesRaw, 'left');
    const rightMeasure = measureBranchSide(rightBranchesRaw, 'right');

    const canvasHeight = Math.max(
      700,
      Math.max(leftMeasure.totalHeight, rightMeasure.totalHeight) + 120
    );
    const hasExpandedRight = rightMeasure.blocks.some((b) => b.isBranchExpanded);
    const hasExpandedLeft = leftMeasure.blocks.some((b) => b.isBranchExpanded);

    const canvasWidth = 2040;
    const cx = canvasWidth / 2;
    const cy = canvasHeight / 2;

    const MAIN_OFFSET_X = 290;
    const SUB_OFFSET_X = 565;
    const LEAF_OFFSET_X = 835;

    const positionedBranches: PositionedMainBranch[] = [];
    const edges: SvgBezierEdge[] = [];

    const placeSide = (measured: ReturnType<typeof measureBranchSide>) => {
      const dir = measured.side === 'left' ? -1 : 1;
      let cursorY = (canvasHeight - measured.totalHeight) / 2;

      for (const block of measured.blocks) {
        const branchY = cursorY + block.height / 2;
        const branchX = cx + dir * MAIN_OFFSET_X;

        // Edge Root -> MainBranch (thick organic taper)
        const rStartX = cx + dir * 82;
        const rEndX = branchX - dir * 102;
        const rMidX = (rStartX + rEndX) / 2;
        edges.push({
          id: `edge-root-${block.branch.id}`,
          d: `M ${rStartX} ${cy} C ${rMidX} ${cy}, ${rMidX} ${branchY}, ${rEndX} ${branchY}`,
          stroke: block.branch.color.stroke,
          strokeWidth: block.isBranchExpanded ? 6 : 4,
          opacity: block.isBranchExpanded ? 0.9 : 0.65,
        });

        const positionedSubs: PositionedSubBranch[] = [];
        let subCursorY = cursorY;

        for (const subBlock of block.visibleSubBlocks) {
          const subY = subCursorY + subBlock.height / 2;
          const subX = cx + dir * SUB_OFFSET_X;

          // Edge MainBranch -> SubBranch
          const mStartX = branchX + dir * 102;
          const mEndX = subX - dir * 94;
          const mMidX = (mStartX + mEndX) / 2;
          edges.push({
            id: `edge-${block.branch.id}-${subBlock.sb.id}`,
            d: `M ${mStartX} ${branchY} C ${mMidX} ${branchY}, ${mMidX} ${subY}, ${mEndX} ${subY}`,
            stroke: block.branch.color.stroke,
            strokeWidth: subBlock.isSubExpanded ? 3.5 : 2.5,
            opacity: 0.78,
          });

          const positionedLeaves: PositionedLeaf[] = [];
          if (subBlock.visibleLeaves.length > 0) {
            const leavesTotalH = subBlock.visibleLeaves.length * LEAF_ROW_H;
            let leafCursorY =
              subCursorY + (subBlock.height - leavesTotalH) / 2 + LEAF_ROW_H / 2;

            for (const leafItem of subBlock.visibleLeaves) {
              const leafX = cx + dir * LEAF_OFFSET_X;
              const leafY = leafCursorY;

              // Edge SubBranch -> Leaf
              const sStartX = subX + dir * 94;
              const sEndX = leafX - dir * 114;
              const sMidX = (sStartX + sEndX) / 2;
              edges.push({
                id: `edge-${subBlock.sb.id}-${leafItem.slug}`,
                d: `M ${sStartX} ${subY} C ${sMidX} ${subY}, ${sMidX} ${leafY}, ${sEndX} ${leafY}`,
                stroke: block.branch.color.stroke,
                strokeWidth: 1.8,
                opacity: 0.6,
              });

              positionedLeaves.push({
                leaf: leafItem,
                x: leafX,
                y: leafY,
                side: measured.side,
                matchedDeck: findMatchedDeck(leafItem, deckBySlug, decks),
              });
              leafCursorY += LEAF_ROW_H;
            }
          }

          positionedSubs.push({
            subBranch: subBlock.sb,
            x: subX,
            y: subY,
            side: measured.side,
            isExpanded: subBlock.isSubExpanded,
            leaves: positionedLeaves,
          });
          subCursorY += subBlock.height + SUB_GAP;
        }

        positionedBranches.push({
          branch: block.branch,
          x: branchX,
          y: branchY,
          side: measured.side,
          isExpanded: block.isBranchExpanded,
          subBranches: positionedSubs,
        });

        cursorY += block.height + MAIN_GAP;
      }
    };

    placeSide(leftMeasure);
    placeSide(rightMeasure);

    return {
      canvasWidth,
      canvasHeight,
      cx,
      cy,
      hasExpandedLeft,
      hasExpandedRight,
      positionedBranches,
      edges,
    };
  }, [
    collapsedSubBranches,
    deckBySlug,
    decks,
    expandedBranches,
    isFiltering,
    levelFilter,
    queryLower,
  ]);

  const handleOpenLeaf = (
    leaf: MindmapLeafTopic,
    branch: MindmapMainBranch,
    subBranch: MindmapSubBranch
  ) => {
    const matched = findMatchedDeck(leaf, deckBySlug, decks);
    setSelectedLeaf({ leaf, branch, subBranch, deck: matched });
  };

  const progressDashArray = 2 * Math.PI * 30;
  const progressDashOffset =
    progressDashArray * (1 - mindmapStats.overallPercent / 100);

  return (
    <div className="space-y-5">
      {/* Header Control Bar */}
      <Card className="p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="bg-emerald-50 text-emerald-700 hover:bg-emerald-50">
                🌳 {MINDMAP_TOTAL_COUNTS.branches} Nhánh ·{' '}
                {MINDMAP_TOTAL_COUNTS.subBranches} Nhánh phụ ·{' '}
                {MINDMAP_TOTAL_COUNTS.leaves} Chủ đề
              </Badge>
              <Badge variant="outline" className="text-slate-600">
                Đã nạp: {mindmapStats.seededTopics}/{MINDMAP_TOTAL_COUNTS.leaves} bộ (
                {mindmapStats.totalCardsAvailable.toLocaleString()} thẻ)
              </Badge>
            </div>
            <h2 className="text-lg font-extrabold text-slate-900 sm:text-xl">
              Cây Tri Thức Từ Vựng (Vocabulary Mindmap Tree)
            </h2>
            <p className="text-xs text-slate-500">
              Bấm vào từng cành màu sắc để mở rộng {MINDMAP_TOTAL_COUNTS.subBranches} nhánh phụ và {MINDMAP_TOTAL_COUNTS.leaves} chủ đề theo độ phủ thực tế.
            </p>
          </div>

          {/* Search & CEFR Filter */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative min-w-[210px] flex-1 sm:w-56">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm chủ đề, từ khóa..."
                className="h-9 pl-9 text-xs"
              />
            </div>

            <select
              value={levelFilter}
              onChange={(e) =>
                setLevelFilter(e.target.value as 'ALL' | CEFRLevel)
              }
              className="h-9 rounded-xl border border-input bg-white px-3 text-xs font-semibold text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {LEVEL_OPTIONS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl === 'ALL' ? 'Mọi CEFR' : `Cấp ${lvl}`}
                </option>
              ))}
            </select>

            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('canvas')}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
                  viewMode === 'canvas'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <GitBranch className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sơ đồ cây</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('outline')}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
                  viewMode === 'outline'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <ListTree className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Cây phân cấp</span>
              </button>
            </div>
          </div>
        </div>

        {/* Quick Branch Jump Pills & Canvas Controls */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {VOCABULARY_MINDMAP_BRANCHES.map((branch) => {
              const active = expandedBranches.has(branch.id);
              return (
                <button
                  key={branch.id}
                  type="button"
                  onClick={() => toggleBranch(branch.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${
                    active
                      ? `${branch.color.nodeBg} ${branch.color.nodeBorder} ${branch.color.badgeText} shadow-sm`
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span>{branch.emoji}</span>
                  <span>{branch.shortTitle}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleExpandAll}
              className="h-7 px-2.5 text-[11px] font-bold"
            >
              <Expand className="h-3 w-3" />
              Mở hết
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleCollapseAll}
              className="h-7 px-2.5 text-[11px] font-bold"
            >
              <Minimize2 className="h-3 w-3" />
              Thu gọn
            </Button>
            {viewMode === 'canvas' && (
              <div className="hidden items-center gap-1 rounded-xl border border-slate-200 bg-white px-1.5 py-0.5 md:inline-flex">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.55, Number((z - 0.1).toFixed(2))))}
                  title="Thu nhỏ"
                  className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
                <span className="min-w-[38px] text-center font-mono text-[11px] font-bold text-slate-700">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(1.25, Number((z + 0.1).toFixed(2))))}
                  title="Phóng to"
                  className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setZoom(0.88)}
                  title="Đặt lại thu phóng"
                  className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <RotateCcw className="h-3 w-3" />
                </button>
              </div>
            )}
          </div>
        </div>
      </Card>

      {/* INTERACTIVE ORGANIC SVG MINDMAP CANVAS (Desktop/Tablet) */}
      {viewMode === 'canvas' && (
        <div className="hidden md:block">
          <div
            ref={scrollContainerRef}
            className="relative max-h-[78vh] overflow-auto rounded-3xl border border-slate-200/90 bg-gradient-to-br from-[#FAF9F7] via-white to-slate-50/80 p-4 shadow-sm"
          >
            {layout.positionedBranches.length === 0 ? (
              <div className="flex h-72 flex-col items-center justify-center text-center">
                <Compass className="mb-3 h-10 w-10 text-slate-400" />
                <p className="text-sm font-bold text-slate-700">
                  Không tìm thấy chủ đề nào khớp với từ khóa &ldquo;{search}&rdquo;.
                </p>
              </div>
            ) : (
              <div
                style={{
                  width: layout.canvasWidth * zoom,
                  height: layout.canvasHeight * zoom,
                }}
                className="relative mx-auto"
              >
                <div
                  style={{
                    width: layout.canvasWidth,
                    height: layout.canvasHeight,
                    transform: `scale(${zoom})`,
                    transformOrigin: 'top left',
                  }}
                  className="relative"
                >
                  {/* Curved Organic Bezier Branches SVG Layer */}
                  <svg
                    width={layout.canvasWidth}
                    height={layout.canvasHeight}
                    className="pointer-events-none absolute inset-0"
                  >
                    {layout.edges.map((edge) => (
                      <path
                        key={edge.id}
                        d={edge.d}
                        fill="none"
                        stroke={edge.stroke}
                        strokeWidth={edge.strokeWidth}
                        strokeLinecap="round"
                        opacity={edge.opacity}
                        className="transition-all duration-300"
                      />
                    ))}
                  </svg>

                  {/* CENTRAL ROOT NODE */}
                  <div
                    style={{
                      left: layout.cx,
                      top: layout.cy,
                      transform: 'translate(-50%, -50%)',
                    }}
                    className="absolute z-20 flex w-[184px] flex-col items-center rounded-3xl border-2 border-emerald-400 bg-white p-4 text-center shadow-lg"
                  >
                    <div className="relative flex h-[74px] w-[74px] items-center justify-center">
                      <svg className="h-full w-full -rotate-90" viewBox="0 0 72 72">
                        <circle
                          cx="36"
                          cy="36"
                          r="30"
                          fill="none"
                          stroke="#e2e8f0"
                          strokeWidth="6"
                        />
                        <circle
                          cx="36"
                          cy="36"
                          r="30"
                          fill="none"
                          stroke="#10b981"
                          strokeWidth="6"
                          strokeLinecap="round"
                          strokeDasharray={progressDashArray}
                          strokeDashoffset={progressDashOffset}
                        />
                      </svg>
                      <span className="absolute text-2xl select-none">🌳</span>
                    </div>
                    <p className="mt-2 text-xs font-extrabold uppercase tracking-wide text-emerald-700">
                      LinguaCore Tree
                    </p>
                    <p className="mt-0.5 text-[11px] font-bold text-slate-800">
                      {MINDMAP_TOTAL_COUNTS.leaves} Chủ đề ·{' '}
                      {mindmapStats.displayTotalWords.toLocaleString()} từ
                    </p>
                    <p className="mt-0.5 text-[10px] font-medium text-slate-500">
                      Đã thuộc: {mindmapStats.totalMastered} /{' '}
                      {mindmapStats.displayTotalWords.toLocaleString()} ({mindmapStats.overallPercent}%)
                    </p>
                  </div>

                  {/* 8 MAIN BRANCH NODES + SUB-BRANCHES + LEAF NODES */}
                  {layout.positionedBranches.map((mb) => {
                    const totalBranchLeaves = mb.branch.subBranches.reduce(
                      (s, sb) => s + sb.leaves.length,
                      0
                    );
                    const bStat = mindmapStats.branchTotals[mb.branch.id];
                    const branchWordTotal =
                      bStat && bStat.actualWords > 0
                        ? bStat.actualWords
                        : bStat?.targetWords ?? 0;

                    return (
                      <div key={mb.branch.id}>
                        {/* Main Branch Node */}
                        <button
                          type="button"
                          onClick={() => toggleBranch(mb.branch.id)}
                          style={{
                            left: mb.x,
                            top: mb.y,
                            transform: 'translate(-50%, -50%)',
                          }}
                          className={`absolute z-10 flex w-[212px] items-center justify-between gap-2 rounded-2xl border-2 px-3.5 py-2.5 text-left shadow-sm transition hover:scale-[1.02] hover:shadow-md ${mb.branch.color.nodeBg} ${mb.branch.color.nodeBorder}`}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-base">{mb.branch.emoji}</span>
                              <span className="truncate text-xs font-extrabold text-slate-900">
                                {mb.branch.shortTitle}
                              </span>
                            </div>
                            <p className="mt-0.5 text-[10px] font-semibold text-slate-600">
                              {totalBranchLeaves} lá ·{' '}
                              {bStat && bStat.actualWords > 0
                                ? `${bStat.masteredWords}/${branchWordTotal} từ`
                                : `${branchWordTotal} từ`}
                            </p>
                          </div>
                          {mb.isExpanded ? (
                            <ChevronDown className="h-4 w-4 shrink-0 text-slate-500" />
                          ) : (
                            <ChevronRight className="h-4 w-4 shrink-0 text-slate-500" />
                          )}
                        </button>

                        {/* Sub-Branches */}
                        {mb.subBranches.map((sb) => {
                          const sbStat = mindmapStats.subBranchTotals[sb.subBranch.id];
                          const sbWords =
                            sbStat && sbStat.actualWords > 0
                              ? sbStat.actualWords
                              : sbStat?.targetWords ?? 0;
                          return (
                          <div key={sb.subBranch.id}>
                            <button
                              type="button"
                              onClick={() => toggleSubBranch(sb.subBranch.id)}
                              style={{
                                left: sb.x,
                                top: sb.y,
                                transform: 'translate(-50%, -50%)',
                              }}
                              className={`absolute z-10 flex w-[188px] items-center justify-between gap-2 rounded-xl border bg-white px-3 py-2 text-left shadow-sm transition hover:shadow ${mb.branch.color.nodeBorder}`}
                            >
                              <div className="min-w-0">
                                <p className="truncate text-[11px] font-bold text-slate-900">
                                  {sb.subBranch.emoji} {sb.subBranch.title}
                                </p>
                                <p className="text-[10px] text-slate-500">
                                  {sb.subBranch.leaves.length} lá ·{' '}
                                  {sbStat && sbStat.actualWords > 0
                                    ? `${sbStat.masteredWords}/${sbWords} từ`
                                    : `${sbWords} từ`}
                                </p>
                              </div>
                              {sb.isExpanded ? (
                                <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                              ) : (
                                <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                              )}
                            </button>

                            {/* Leaf Topics */}
                            {sb.leaves.map((lf) => {
                              const deck = lf.matchedDeck;
                              const prog = deck ? deckProgressMap[deck.id] : undefined;
                              const effectiveWords = deck
                                ? deck.cardsCount
                                : lf.leaf.targetWordCount;
                              const isHeavyLeaf =
                                effectiveWords >= HEAVY_TOPIC_WORD_THRESHOLD;

                              return (
                                <button
                                  key={lf.leaf.slug}
                                  type="button"
                                  onClick={() =>
                                    handleOpenLeaf(
                                      lf.leaf,
                                      mb.branch,
                                      sb.subBranch
                                    )
                                  }
                                  style={{
                                    left: lf.x,
                                    top: lf.y,
                                    transform: 'translate(-50%, -50%)',
                                  }}
                                  className={`group absolute z-10 flex w-[236px] items-center justify-between gap-2 rounded-xl bg-white px-2.5 py-1.5 text-left shadow-xs transition hover:-translate-y-0.5 hover:shadow-md ${
                                    isHeavyLeaf
                                      ? `border-2 ${mb.branch.color.nodeBorder}`
                                      : 'border border-slate-200/90'
                                  } ${mb.branch.color.pillHover}`}
                                >
                                  <div className="min-w-0 flex-1">
                                    <p className="truncate text-[11px] font-bold text-slate-800 group-hover:text-slate-950">
                                      {lf.leaf.title.replace(/\s*\([^)]*\)$/, '')}
                                    </p>
                                    <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
                                      <span className={`rounded px-1 font-bold ${mb.branch.color.badgeBg} ${mb.branch.color.badgeText}`}>
                                        {lf.leaf.cefrLevel}
                                      </span>
                                      {deck ? (
                                        <span className="font-semibold text-emerald-700">
                                          {prog?.masteredCount ?? 0} / {deck.cardsCount} từ
                                        </span>
                                      ) : (
                                        <span>Mục tiêu {lf.leaf.targetWordCount} từ</span>
                                      )}
                                    </div>
                                  </div>
                                  <span
                                    title={
                                      isHeavyLeaf
                                        ? `Chủ đề trọng tâm (${effectiveWords} từ)`
                                        : `${effectiveWords} từ`
                                    }
                                    className={`inline-flex shrink-0 items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                                      isHeavyLeaf
                                        ? `${mb.branch.color.badgeBg} ${mb.branch.color.badgeText}`
                                        : 'bg-slate-100 text-slate-600'
                                    }`}
                                  >
                                    {isHeavyLeaf ? '🌿' : ''}
                                    {effectiveWords} từ
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* RESPONSIVE HIERARCHICAL TREE VIEW (Mobile fallback OR when 'Cây phân cấp' selected) */}
      <div className={viewMode === 'outline' ? 'block' : 'block md:hidden'}>
        <div className="grid gap-4 lg:grid-cols-2">
          {VOCABULARY_MINDMAP_BRANCHES.map((branch) => {
            const branchLeaves = branch.subBranches.flatMap((sb) =>
              sb.leaves.filter(matchesLeaf)
            );
            if (isFiltering && branchLeaves.length === 0) return null;

            const isBranchOpen = isFiltering || expandedBranches.has(branch.id);

            return (
              <Card
                key={branch.id}
                className={`overflow-hidden border-2 ${branch.color.nodeBorder}`}
              >
                <button
                  type="button"
                  onClick={() => toggleBranch(branch.id)}
                  className={`flex w-full items-center justify-between gap-3 p-4 text-left ${branch.color.nodeBg}`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xl">{branch.emoji}</span>
                      <h3 className="text-sm font-extrabold text-slate-900 sm:text-base">
                        {branch.title}
                      </h3>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">
                      {branch.description}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${branch.color.badgeBg} ${branch.color.badgeText}`}>
                      {branchLeaves.length} chủ đề
                    </span>
                    {isBranchOpen ? (
                      <ChevronDown className="h-4 w-4 text-slate-600" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-slate-600" />
                    )}
                  </div>
                </button>

                {isBranchOpen && (
                  <div className="space-y-4 bg-white p-4">
                    {branch.subBranches.map((sb) => {
                      const visibleLeaves = sb.leaves.filter(matchesLeaf);
                      if (isFiltering && visibleLeaves.length === 0) return null;

                      return (
                        <div key={sb.id} className="space-y-2">
                          <div className="flex items-center justify-between">
                            <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
                              {sb.emoji} {sb.title}
                            </h4>
                            <span className="text-[11px] text-slate-400">
                              {visibleLeaves.length} chủ đề
                            </span>
                          </div>

                          <div className="grid gap-2 sm:grid-cols-2">
                            {visibleLeaves.map((leaf) => {
                              const deck = findMatchedDeck(
                                leaf,
                                deckBySlug,
                                decks
                              );
                              const prog = deck
                                ? deckProgressMap[deck.id]
                                : undefined;
                              const effectiveWords = deck
                                ? deck.cardsCount
                                : leaf.targetWordCount;
                              const isHeavyLeaf =
                                effectiveWords >= HEAVY_TOPIC_WORD_THRESHOLD;

                              return (
                                <button
                                  key={leaf.slug}
                                  type="button"
                                  onClick={() =>
                                    handleOpenLeaf(leaf, branch, sb)
                                  }
                                  className={`flex items-center justify-between gap-2 rounded-2xl bg-slate-50/70 px-3 py-2 text-left transition ${
                                    isHeavyLeaf
                                      ? `border-2 ${branch.color.nodeBorder}`
                                      : 'border border-slate-200/90'
                                  } ${branch.color.pillHover}`}
                                >
                                  <div className="min-w-0">
                                    <p className="truncate text-xs font-bold text-slate-900">
                                      {leaf.title}
                                    </p>
                                    <div className="mt-1 flex items-center gap-1.5 text-[10px]">
                                      <span className={`rounded px-1.5 py-0.5 font-bold ${branch.color.badgeBg} ${branch.color.badgeText}`}>
                                        {leaf.cefrLevel}
                                      </span>
                                      <span className="text-slate-500">
                                        {deck
                                          ? `${prog?.masteredCount ?? 0} / ${deck.cardsCount} từ`
                                          : `Mục tiêu ${leaf.targetWordCount} từ`}
                                      </span>
                                    </div>
                                  </div>
                                  <span
                                    className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                                      isHeavyLeaf
                                        ? `${branch.color.badgeBg} ${branch.color.badgeText}`
                                        : 'bg-slate-100 text-slate-600'
                                    }`}
                                  >
                                    {isHeavyLeaf ? '🌿 ' : ''}
                                    {effectiveWords} từ
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      </div>

      {/* LEAF TOPIC DETAIL / STUDY MODAL */}
      <Modal
        open={Boolean(selectedLeaf)}
        onOpenChange={(open) => {
          if (!open) setSelectedLeaf(null);
        }}
        title={selectedLeaf?.leaf.title ?? 'Chi tiết chủ đề'}
        description={
          selectedLeaf
            ? `${selectedLeaf.branch.emoji} ${selectedLeaf.branch.title} → ${selectedLeaf.subBranch.emoji} ${selectedLeaf.subBranch.title}`
            : undefined
        }
      >
        {selectedLeaf && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                className={`${selectedLeaf.branch.color.badgeBg} ${selectedLeaf.branch.color.badgeText}`}
              >
                CEFR {selectedLeaf.leaf.cefrLevel}
              </Badge>
              <Badge variant="outline">
                Slug: {selectedLeaf.leaf.slug}
              </Badge>
              <Badge variant="outline">
                {selectedLeaf.deck
                  ? `Thực tế: ${
                      deckProgressMap[selectedLeaf.deck.id]?.masteredCount ?? 0
                    } / ${selectedLeaf.deck.cardsCount} từ`
                  : `Mục tiêu: ${selectedLeaf.leaf.targetWordCount} từ`}
              </Badge>
            </div>

            {selectedLeaf.deck ? (
              <div className="space-y-4">
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs text-emerald-900">
                  <p className="font-bold">
                    ✅ Tiến độ: {deckProgressMap[selectedLeaf.deck.id]?.masteredCount ?? 0} /{' '}
                    {selectedLeaf.deck.cardsCount} từ đã thuộc (mục tiêu chủ đề:{' '}
                    {selectedLeaf.leaf.targetWordCount} từ).
                  </p>
                  <p className="mt-1 text-emerald-800">
                    {selectedLeaf.deck.description}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <Button
                    asChild
                    className="flex-1 border-b-4 border-emerald-700 bg-emerald-500 font-bold text-white hover:bg-emerald-600"
                  >
                    <Link href={`${basePath}/${selectedLeaf.deck.id}/study`}>
                      <Zap className="h-4 w-4 fill-current" />
                      Học Flashcard ngay
                    </Link>
                  </Button>
                  <Button variant="outline" asChild className="flex-1">
                    <Link href={`${basePath}/${selectedLeaf.deck.id}`}>
                      <BookOpen className="h-4 w-4" />
                      Xem danh sách từ
                    </Link>
                  </Button>
                </div>

                <div className="flex justify-end">
                  <DeckQuickQuizTrigger
                    deckId={selectedLeaf.deck.id}
                    deckTitle={selectedLeaf.deck.title}
                    cardsCount={selectedLeaf.deck.cardsCount}
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-3 rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-950">
                <p className="flex items-center gap-1.5 font-bold">
                  <Layers className="h-4 w-4 text-amber-700" />
                  Chủ đề này chưa được nạp thẻ lên Supabase.
                </p>
                <p className="leading-relaxed text-amber-900">
                  Chạy lệnh sau trong Terminal để nạp nhanh chủ đề{' '}
                  <strong>{selectedLeaf.leaf.title}</strong> ({selectedLeaf.leaf.targetWordCount} từ, hỗ trợ cả khi không có Gemini API Key):
                </p>
                <div className="flex items-center gap-2 rounded-xl bg-slate-900 px-3 py-2 font-mono text-[11px] text-emerald-300">
                  <Terminal className="h-3.5 w-3.5 shrink-0" />
                  <code>
                    npx tsx scripts/seed-mindmap-110-topics.ts --topic=
                    {selectedLeaf.leaf.slug} --expand-existing --offline-fallback
                  </code>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
