'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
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
  Lock,
  Minimize2,
  RotateCcw,
  Search,
  Sparkles,
  Terminal,
  Unlock,
  X,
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
import {
  computeMindmapWordSummary,
  findMatchedDeckForLeaf,
} from '@/shared/utils/pillar-progress';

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

const BEGINNER_STARTER_SLUGS = new Set([
  'mm-fruits',
  'mm-family-relatives',
]);

const DEFAULT_COLLAPSED_ZOOM = 0.92;
const DEFAULT_EXPANDED_ZOOM = 0.88;
const EXPAND_ALL_ZOOM = 0.64;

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
  const [zoom, setZoom] = useState(() =>
    initialBranchId ? DEFAULT_EXPANDED_ZOOM : DEFAULT_EXPANDED_ZOOM
  );
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [isAnimatingPan, setIsAnimatingPan] = useState(false);
  const [keepMultipleOpen, setKeepMultipleOpen] = useState(false);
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

  const viewportRef = useRef<HTMLDivElement>(null);
  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    hasMoved: boolean;
  }>({
    active: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    originX: 0,
    originY: 0,
    hasMoved: false,
  });
  const suppressClickRef = useRef(false);
  const pendingFocusBranchRef = useRef<MindmapBranchId | null>(initialBranchId);

  const deckBySlug = useMemo(
    () => new Map(decks.map((d) => [d.slug, d])),
    [decks]
  );

  const mindmapWordSummary = useMemo(
    () => computeMindmapWordSummary(decks),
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
          setExpandedBranches(new Set([branch.id]));
          pendingFocusBranchRef.current = branch.id;
          setSelectedLeaf({
            leaf: foundLeaf,
            branch,
            subBranch,
            deck: findMatchedDeckForLeaf(foundLeaf, deckBySlug, decks),
          });
          return;
        }
      }
    }
  }, [initialLeafSlug, deckBySlug, decks]);

  const queryLower = search.trim().toLowerCase();
  const isFiltering = Boolean(queryLower) || levelFilter !== 'ALL';

  const matchesLeaf = useCallback(
    (leaf: MindmapLeafTopic): boolean => {
      const levelOk = levelFilter === 'ALL' || leaf.cefrLevel === levelFilter;
      if (!levelOk) return false;
      if (!queryLower) return true;
      return (
        leaf.title.toLowerCase().includes(queryLower) ||
        leaf.keywords.some((kw) => kw.toLowerCase().includes(queryLower))
      );
    },
    [levelFilter, queryLower]
  );

  // Aggregate overall & CEFR/search-filtered coverage stats across Leaves -> SubBranches -> Branches -> Root
  const mindmapStats = useMemo(() => {
    let seededTopics = 0;
    let totalCardsAvailable = 0;
    let totalLearned = 0;
    let totalMastered = 0;
    let filteredTopics = 0;
    let filteredWords = 0;
    let filteredMastered = 0;

    const branchTotals: Record<
      string,
      {
        totalLeaves: number;
        words: number;
        masteredWords: number;
        hasActualCards: boolean;
      }
    > = {};
    const subBranchTotals: Record<
      string,
      {
        totalLeaves: number;
        words: number;
        masteredWords: number;
        hasActualCards: boolean;
      }
    > = {};

    for (const branch of VOCABULARY_MINDMAP_BRANCHES) {
      let bLeaves = 0;
      let bWords = 0;
      let bMastered = 0;
      let bHasActual = false;

      for (const sb of branch.subBranches) {
        let sbLeaves = 0;
        let sbWords = 0;
        let sbMastered = 0;
        let sbHasActual = false;

        for (const leaf of sb.leaves) {
          const matched = findMatchedDeckForLeaf(leaf, deckBySlug, decks);
          const leafWordCount = matched
            ? matched.cardsCount
            : leaf.targetWordCount;
          const leafMasteredCount = matched
            ? (deckProgressMap[matched.id]?.masteredCount ?? 0)
            : 0;
          const leafLearnedCount = matched
            ? (deckProgressMap[matched.id]?.learnedCount ?? 0)
            : 0;

          if (matched) {
            seededTopics++;
            totalCardsAvailable += matched.cardsCount;
            totalLearned += leafLearnedCount;
            totalMastered += leafMasteredCount;
          }

          if (matchesLeaf(leaf)) {
            sbLeaves += 1;
            sbWords += leafWordCount;
            sbMastered += leafMasteredCount;
            if (matched) sbHasActual = true;

            filteredTopics += 1;
            filteredWords += leafWordCount;
            filteredMastered += leafMasteredCount;
          }
        }

        subBranchTotals[sb.id] = {
          totalLeaves: sbLeaves,
          words: sbWords,
          masteredWords: sbMastered,
          hasActualCards: sbHasActual,
        };
        bLeaves += sbLeaves;
        bWords += sbWords;
        bMastered += sbMastered;
        if (sbHasActual) bHasActual = true;
      }

      branchTotals[branch.id] = {
        totalLeaves: bLeaves,
        words: bWords,
        masteredWords: bMastered,
        hasActualCards: bHasActual,
      };
    }

    const displayTotalWords =
      totalCardsAvailable > 0
        ? totalCardsAvailable
        : MINDMAP_TOTAL_COUNTS.standardWordsBaseline;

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
      filteredRoot: {
        topics: filteredTopics,
        words: filteredWords,
        mastered: filteredMastered,
      },
      branchTotals,
      subBranchTotals,
    };
  }, [deckBySlug, decks, deckProgressMap, matchesLeaf]);

  const isBeginnerUser =
    mindmapStats.totalLearned === 0 && mindmapStats.totalMastered === 0;

  const isHeavyExpandedMode = expandedBranches.size >= 3;

  const toggleBranch = (branchId: MindmapBranchId) => {
    const branchCount = mindmapStats.branchTotals[branchId]?.totalLeaves ?? 0;
    if (branchCount === 0) return;

    setExpandedBranches((prev) => {
      const isOpen = prev.has(branchId);
      if (keepMultipleOpen) {
        const next = new Set(prev);
        if (isOpen) {
          next.delete(branchId);
        } else {
          next.add(branchId);
        }
        return next;
      }
      return isOpen ? new Set<string>() : new Set<string>([branchId]);
    });
  };

  const handleSelectBranchPill = (branch: MindmapMainBranch) => {
    const branchCount = mindmapStats.branchTotals[branch.id]?.totalLeaves ?? 0;

    if (branchCount > 0) {
      setExpandedBranches((prev) => {
        if (keepMultipleOpen) {
          const next = new Set(prev);
          next.add(branch.id);
          return next;
        }
        return new Set<string>([branch.id]);
      });

      setCollapsedSubBranches((prev) => {
        const next = new Set(prev);
        for (const sb of branch.subBranches) {
          next.delete(sb.id);
        }
        return next;
      });
    }

    if (zoom < 0.78) {
      setZoom(DEFAULT_EXPANDED_ZOOM);
    }

    if (viewMode === 'canvas') {
      pendingFocusBranchRef.current = branch.id;
    }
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
    setKeepMultipleOpen(true);
    setExpandedBranches(
      new Set(VOCABULARY_MINDMAP_BRANCHES.map((b) => b.id))
    );
    setCollapsedSubBranches(new Set());
    if (viewMode === 'canvas') {
      setZoom(EXPAND_ALL_ZOOM);
      setIsAnimatingPan(true);
      setPan({ x: 0, y: 0 });
    }
  };

  const handleCollapseAll = () => {
    setExpandedBranches(new Set());
    setCollapsedSubBranches(new Set());
    if (viewMode === 'canvas') {
      setZoom(DEFAULT_COLLAPSED_ZOOM);
      setIsAnimatingPan(true);
      setPan({ x: 0, y: 0 });
    }
  };

  const handleResetViewport = () => {
    const nextZoom =
      expandedBranches.size >= 3
        ? EXPAND_ALL_ZOOM
        : expandedBranches.size > 0
          ? DEFAULT_EXPANDED_ZOOM
          : DEFAULT_COLLAPSED_ZOOM;
    setZoom(nextZoom);
    setIsAnimatingPan(true);
    setPan({ x: 0, y: 0 });
  };

  // Compute deterministic dual-sided organic mindmap layout (4 Left / 4 Right)
  const layout = useMemo(() => {
    const leftBranchesRaw = VOCABULARY_MINDMAP_BRANCHES.slice(0, 4);
    const rightBranchesRaw = VOCABULARY_MINDMAP_BRANCHES.slice(4, 8);

    const LEAF_ROW_H = 48;
    const SUB_COLLAPSED_H = 54;
    const SUB_GAP = 14;
    const MAIN_COLLAPSED_H = 74;
    const MAIN_GAP = 24;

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
          const isBranchExpanded = queryLower
            ? hasMatches
            : expandedBranches.has(branch.id) &&
              (levelFilter === 'ALL' || hasMatches);
          const isSubExpanded =
            isBranchExpanded &&
            (queryLower ? hasMatches : !collapsedSubBranches.has(sb.id));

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
        const isBranchExpanded = queryLower
          ? branchMatches
          : expandedBranches.has(branch.id) && branchMatches;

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

      const filteredBlocks = queryLower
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

    const hasExpandedRight = rightMeasure.blocks.some((b) => b.isBranchExpanded);
    const hasExpandedLeft = leftMeasure.blocks.some((b) => b.isBranchExpanded);
    const hasAnyExpanded = hasExpandedLeft || hasExpandedRight;

    const canvasHeight = hasAnyExpanded
      ? Math.max(
          600,
          Math.max(leftMeasure.totalHeight, rightMeasure.totalHeight) + 120
        )
      : Math.max(
          430,
          Math.max(leftMeasure.totalHeight, rightMeasure.totalHeight) + 84
        );

    const canvasWidth = 2120;
    const cx = canvasWidth / 2;
    const cy = canvasHeight / 2;

    const MAIN_OFFSET_X = 300;
    const SUB_OFFSET_X = 595;
    const LEAF_OFFSET_X = 875;

    const positionedBranches: PositionedMainBranch[] = [];
    const edges: SvgBezierEdge[] = [];

    const placeSide = (measured: ReturnType<typeof measureBranchSide>) => {
      const dir = measured.side === 'left' ? -1 : 1;
      let cursorY = (canvasHeight - measured.totalHeight) / 2;

      for (const block of measured.blocks) {
        const branchY = cursorY + block.height / 2;
        const branchX = cx + dir * MAIN_OFFSET_X;

        // Edge Root -> MainBranch (anchored cleanly to w-[236px] nodes)
        const rStartX = cx + dir * 92;
        const rEndX = branchX - dir * 116;
        const rMidX = (rStartX + rEndX) / 2;
        edges.push({
          id: `edge-root-${block.branch.id}`,
          d: `M ${rStartX} ${cy} C ${rMidX} ${cy}, ${rMidX} ${branchY}, ${rEndX} ${branchY}`,
          stroke: block.branch.color.stroke,
          strokeWidth: block.isBranchExpanded ? 6 : 4,
          opacity: !block.branchMatches
            ? 0.25
            : block.isBranchExpanded
              ? 0.9
              : 0.65,
        });

        const positionedSubs: PositionedSubBranch[] = [];
        let subCursorY = cursorY;

        for (const subBlock of block.visibleSubBlocks) {
          const subY = subCursorY + subBlock.height / 2;
          const subX = cx + dir * SUB_OFFSET_X;

          // Edge MainBranch -> SubBranch
          const mStartX = branchX + dir * 116;
          const mEndX = subX - dir * 96;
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
              const sStartX = subX + dir * 96;
              const sEndX = leafX - dir * 119;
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
                matchedDeck: findMatchedDeckForLeaf(leafItem, deckBySlug, decks),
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
      hasAnyExpanded,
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
    matchesLeaf,
    queryLower,
  ]);

  // Smooth pan to requested branch when triggered from top branch pill or URL
  useEffect(() => {
    const branchId = pendingFocusBranchRef.current;
    if (!branchId || viewMode !== 'canvas') return;
    const mb = layout.positionedBranches.find(
      (item) => item.branch.id === branchId
    );
    pendingFocusBranchRef.current = null;
    if (!mb) return;

    const hasSubNodes = mb.isExpanded && mb.subBranches.length > 0;
    const targetX = hasSubNodes
      ? mb.x + (mb.side === 'right' ? 235 : -235)
      : mb.x;
    const targetY = mb.y;

    setIsAnimatingPan(true);
    setPan({
      x: Math.round(-(targetX - layout.cx) * zoom),
      y: Math.round(-(targetY - layout.cy) * zoom),
    });
  }, [layout, viewMode, zoom]);

  // Native non-passive wheel zoom inside Mindmap canvas viewport
  useEffect(() => {
    const el = viewportRef.current;
    if (!el || viewMode !== 'canvas') return;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      setIsAnimatingPan(false);
      const delta = e.deltaY < 0 ? 0.07 : -0.07;
      setZoom((prev) =>
        Math.min(1.3, Math.max(0.55, Number((prev + delta).toFixed(2))))
      );
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      el.removeEventListener('wheel', onWheel);
    };
  }, [viewMode]);

  const handleViewportPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    setIsAnimatingPan(false);
    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: pan.x,
      originY: pan.y,
      hasMoved: false,
    };
  };

  const handleViewportPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const st = dragStateRef.current;
    if (!st.active || st.pointerId !== e.pointerId) return;

    const dx = e.clientX - st.startX;
    const dy = e.clientY - st.startY;
    if (!st.hasMoved && Math.hypot(dx, dy) > 4) {
      st.hasMoved = true;
      setIsDragging(true);
    }

    if (st.hasMoved) {
      setPan({
        x: Math.max(-1400, Math.min(1400, st.originX + dx)),
        y: Math.max(-1800, Math.min(1800, st.originY + dy)),
      });
    }
  };

  const handleViewportPointerEnd = (e: ReactPointerEvent<HTMLDivElement>) => {
    const st = dragStateRef.current;
    if (!st.active || st.pointerId !== e.pointerId) return;
    if (st.hasMoved) {
      suppressClickRef.current = true;
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 0);
    }
    st.active = false;
    setIsDragging(false);
  };

  const handleViewportClickCapture = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (suppressClickRef.current) {
      e.stopPropagation();
      e.preventDefault();
      suppressClickRef.current = false;
    }
  };

  const handleOpenLeaf = (
    leaf: MindmapLeafTopic,
    branch: MindmapMainBranch,
    subBranch: MindmapSubBranch
  ) => {
    const matched = findMatchedDeckForLeaf(leaf, deckBySlug, decks);
    setSelectedLeaf({ leaf, branch, subBranch, deck: matched });
  };

  const progressDashArray = 2 * Math.PI * 30;
  const progressDashOffset =
    progressDashArray * (1 - mindmapStats.overallPercent / 100);

  const visibleMainBranchCount = layout.positionedBranches.length;

  return (
    <div className="space-y-5">
      {/* Header Control Bar */}
      <Card className="p-4 sm:p-5 dark:border-white/10 dark:bg-slate-900/80">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="bg-emerald-50 text-emerald-700 hover:bg-emerald-50 dark:bg-emerald-500/20 dark:text-emerald-200">
                🌳 {MINDMAP_TOTAL_COUNTS.branches} Nhánh ·{' '}
                {MINDMAP_TOTAL_COUNTS.subBranches} Nhánh phụ ·{' '}
                {MINDMAP_TOTAL_COUNTS.leaves} Chủ đề
              </Badge>
              <Badge variant="outline" className="text-slate-600 dark:border-white/15 dark:bg-slate-800/75 dark:text-slate-200">
                Kho chuẩn:{' '}
                {mindmapStats.seededTopics > 0
                  ? mindmapStats.seededTopics
                  : MINDMAP_TOTAL_COUNTS.leaves}{' '}
                chủ đề ({mindmapStats.displayTotalWords.toLocaleString()} từ)
              </Badge>
              {mindmapWordSummary.extraDecksCount > 0 && (
                <Badge
                  variant="outline"
                  className="border-indigo-200/80 text-indigo-700 dark:border-indigo-400/40 dark:bg-indigo-500/15 dark:text-indigo-200"
                >
                  + {mindmapWordSummary.extraDecksCount} bộ mở rộng (
                  {mindmapWordSummary.extraWordsCount.toLocaleString()} từ)
                </Badge>
              )}
            </div>
            <h2 className="text-lg font-extrabold text-slate-900 sm:text-xl">
              Cây Tri Thức Từ Vựng
            </h2>
            <p className="text-xs text-slate-500">
              Bấm vào từng cành màu sắc hoặc chọn nhanh bên dưới để mở rộng {MINDMAP_TOTAL_COUNTS.subBranches} nhánh phụ và {MINDMAP_TOTAL_COUNTS.leaves} chủ đề theo độ phủ thực tế.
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
                className="h-9 pl-9 pr-8 text-xs"
              />
              {search.trim().length > 0 && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Xóa từ khóa"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-200"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <select
              value={levelFilter}
              onChange={(e) =>
                setLevelFilter(e.target.value as 'ALL' | CEFRLevel)
              }
              className="h-9 rounded-xl border border-input bg-white px-3 text-xs font-semibold text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:border-white/15 dark:bg-slate-800/85 dark:text-slate-100"
            >
              {LEVEL_OPTIONS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl === 'ALL' ? 'Mọi CEFR' : `Cấp ${lvl}`}
                </option>
              ))}
            </select>

            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5 dark:border-white/10 dark:bg-slate-800/75">
              <button
                type="button"
                onClick={() => setViewMode('canvas')}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition ${
                  viewMode === 'canvas'
                    ? 'border-slate-200/80 bg-white text-slate-900 shadow-sm dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200'
                    : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                <GitBranch className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sơ đồ cây</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('outline')}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition ${
                  viewMode === 'outline'
                    ? 'border-slate-200/80 bg-white text-slate-900 shadow-sm dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200'
                    : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                <ListTree className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Cây phân cấp</span>
              </button>
            </div>
          </div>
        </div>

        {/* Quick Branch Jump Pills (Auto-expand & smooth pan in Canvas; Compact Expand/Collapse for Mobile & Outline only) */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-1.5">
            {VOCABULARY_MINDMAP_BRANCHES.map((branch) => {
              const bStat = mindmapStats.branchTotals[branch.id];
              const matchingCount = bStat?.totalLeaves ?? 0;
              const isEmptyBranch = matchingCount === 0;
              const active = !isEmptyBranch && expandedBranches.has(branch.id);

              return (
                <button
                  key={branch.id}
                  type="button"
                  onClick={() => handleSelectBranchPill(branch)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${
                    isEmptyBranch ? 'opacity-50' : ''
                  } ${
                    active
                      ? `${branch.color.nodeBg} ${branch.color.nodeBorder} ${branch.color.badgeText} shadow-sm`
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300 dark:hover:border-white/20 dark:hover:bg-slate-800'
                  }`}
                >
                  <span>{branch.emoji}</span>
                  <span>{branch.shortTitle}</span>
                  {isFiltering && (
                    <span className="rounded-full bg-black/5 px-1.5 py-0.2 text-[10px] font-extrabold dark:bg-white/10">
                      {matchingCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div
            className={
              viewMode === 'outline'
                ? 'flex items-center gap-1.5'
                : 'flex items-center gap-1.5 md:hidden'
            }
          >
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
          </div>
        </div>
      </Card>

      {/* INTERACTIVE ORGANIC SVG MINDMAP CANVAS (Desktop/Tablet) */}
      {viewMode === 'canvas' && (
        <div className="hidden md:block">
          <div
            ref={viewportRef}
            onPointerDown={handleViewportPointerDown}
            onPointerMove={handleViewportPointerMove}
            onPointerUp={handleViewportPointerEnd}
            onPointerCancel={handleViewportPointerEnd}
            onClickCapture={handleViewportClickCapture}
            className={`relative touch-none overflow-hidden select-none rounded-3xl border border-slate-200/90 bg-gradient-to-br from-[#FAF9F7] via-white to-slate-50/80 shadow-sm backdrop-blur-md transition-[height] duration-300 dark:border-white/10 dark:bg-slate-950/60 dark:from-slate-950/65 dark:via-slate-900/55 dark:to-slate-950/65 ${
              layout.hasAnyExpanded
                ? 'h-[640px] max-h-[76vh]'
                : 'h-[470px]'
            } ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
          >
            {visibleMainBranchCount === 0 ? (
              <div className="flex h-full flex-col items-center justify-center px-6 text-center">
                <Compass className="mb-3 h-10 w-10 text-slate-400" />
                <p className="text-sm font-bold text-slate-700">
                  Không tìm thấy chủ đề nào khớp với từ khóa &ldquo;{search}&rdquo;.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSearch('');
                    setLevelFilter('ALL');
                  }}
                  className="mt-3 gap-1.5"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Đặt lại tìm kiếm
                </Button>
              </div>
            ) : (
              <>
                <div
                  style={{
                    width: layout.canvasWidth,
                    height: layout.canvasHeight,
                    left: '50%',
                    top: '50%',
                    transform: `translate3d(calc(-50% + ${pan.x}px), calc(-50% + ${pan.y}px), 0) scale(${zoom})`,
                    transformOrigin: 'center center',
                  }}
                  className={`absolute will-change-transform ${
                    isAnimatingPan
                      ? 'transition-transform duration-500 ease-out'
                      : ''
                  }`}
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
                        className={
                          isHeavyExpandedMode
                            ? undefined
                            : 'transition-all duration-300'
                        }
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
                    className="absolute z-20 flex w-[184px] flex-col items-center rounded-3xl border-2 border-emerald-400 bg-white p-4 text-center shadow-lg dark:border-emerald-400/55 dark:bg-slate-900/90"
                  >
                    <div className="relative flex h-[74px] w-[74px] items-center justify-center">
                      <svg className="h-full w-full -rotate-90" viewBox="0 0 72 72">
                        <circle
                          cx="36"
                          cy="36"
                          r="30"
                          fill="none"
                          className="stroke-slate-200 dark:stroke-slate-700"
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
                      <span className="absolute select-none text-2xl">🌳</span>
                    </div>
                    <p className="mt-2 text-xs font-extrabold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
                      LinguaCore Tree
                    </p>
                    <p className="mt-0.5 text-[11px] font-bold text-slate-800">
                      {levelFilter === 'ALL' && !queryLower
                        ? `${MINDMAP_TOTAL_COUNTS.leaves} Chủ đề · ${mindmapStats.displayTotalWords.toLocaleString()} từ`
                        : `${mindmapStats.filteredRoot.topics} Chủ đề${
                            levelFilter !== 'ALL' ? ` (${levelFilter})` : ''
                          } · ${mindmapStats.filteredRoot.words.toLocaleString()} từ`}
                    </p>
                    <p className="mt-0.5 text-[10px] font-medium text-slate-500">
                      Đã thuộc: {mindmapStats.totalMastered} /{' '}
                      {mindmapStats.displayTotalWords.toLocaleString()} ({mindmapStats.overallPercent}%)
                    </p>
                  </div>

                  {/* 8 MAIN BRANCH NODES + SUB-BRANCHES + LEAF NODES */}
                  {layout.positionedBranches.map((mb) => {
                    const bStat = mindmapStats.branchTotals[mb.branch.id] ?? {
                      totalLeaves: 0,
                      words: 0,
                      masteredWords: 0,
                      hasActualCards: false,
                    };
                    const isEmptyBranch = bStat.totalLeaves === 0;

                    return (
                      <div key={mb.branch.id}>
                        {/* Main Branch Node (widened min-w-[236px] so "Công nghệ & Nghệ thuật" never truncates) */}
                        <button
                          type="button"
                          onClick={() => toggleBranch(mb.branch.id)}
                          disabled={isEmptyBranch}
                          style={{
                            left: mb.x,
                            top: mb.y,
                            transform: 'translate(-50%, -50%)',
                          }}
                          className={`absolute z-10 flex w-[236px] min-w-[236px] items-center justify-between gap-2 rounded-2xl border-2 px-3.5 py-2.5 text-left transition ${
                            isEmptyBranch
                              ? 'cursor-not-allowed opacity-50 shadow-none'
                              : 'shadow-sm hover:scale-[1.02] hover:shadow-md'
                          } ${mb.branch.color.nodeBg} ${mb.branch.color.nodeBorder}`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="shrink-0 text-base">
                                {mb.branch.emoji}
                              </span>
                              <span className="whitespace-nowrap text-xs font-extrabold text-slate-900">
                                {mb.branch.shortTitle}
                              </span>
                            </div>
                            <p className="mt-0.5 text-[10px] font-semibold text-slate-600">
                              {bStat.totalLeaves} chủ đề ·{' '}
                              {bStat.hasActualCards && bStat.masteredWords > 0
                                ? `${bStat.masteredWords}/${bStat.words} từ`
                                : `${bStat.words} từ`}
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
                          const sbStat = mindmapStats.subBranchTotals[
                            sb.subBranch.id
                          ] ?? {
                            totalLeaves: 0,
                            words: 0,
                            masteredWords: 0,
                            hasActualCards: false,
                          };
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
                                className={`absolute z-10 flex w-[196px] items-center justify-between gap-2 rounded-xl border bg-white px-3 py-2 text-left transition dark:bg-slate-800/85 ${
                                  isHeavyExpandedMode
                                    ? 'shadow-none'
                                    : 'shadow-sm hover:shadow'
                                } ${mb.branch.color.nodeBorder}`}
                              >
                                <div className="min-w-0">
                                  <p className="truncate text-[11px] font-bold text-slate-900">
                                    {sb.subBranch.emoji} {sb.subBranch.title}
                                  </p>
                                  <p className="text-[10px] text-slate-500">
                                    {sbStat.totalLeaves} chủ đề ·{' '}
                                    {sbStat.hasActualCards &&
                                    sbStat.masteredWords > 0
                                      ? `${sbStat.masteredWords}/${sbStat.words} từ`
                                      : `${sbStat.words} từ`}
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
                                const prog = deck
                                  ? deckProgressMap[deck.id]
                                  : undefined;
                                const effectiveWords = deck
                                  ? deck.cardsCount
                                  : lf.leaf.targetWordCount;
                                const isHeavyLeaf =
                                  effectiveWords >= HEAVY_TOPIC_WORD_THRESHOLD;
                                const isBeginnerStarter =
                                  isBeginnerUser &&
                                  BEGINNER_STARTER_SLUGS.has(lf.leaf.slug);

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
                                    className={`group absolute z-10 flex w-[238px] items-center justify-between gap-2 rounded-xl bg-white px-2.5 py-1.5 text-left dark:bg-slate-800/80 ${
                                      isHeavyExpandedMode
                                        ? 'transition-colors'
                                        : 'shadow-xs transition hover:-translate-y-0.5 hover:shadow-md'
                                    } ${
                                      isBeginnerStarter
                                        ? 'border-2 border-amber-400 ring-2 ring-amber-200/80 dark:border-amber-400/80 dark:ring-amber-500/25'
                                        : isHeavyLeaf
                                          ? `border-2 ${mb.branch.color.nodeBorder}`
                                          : 'border border-slate-200/90 dark:border-white/10 dark:hover:border-white/25'
                                    } ${mb.branch.color.pillHover}`}
                                  >
                                    {isBeginnerStarter && (
                                      <span className="pointer-events-none absolute -top-2.5 right-2 rounded-full bg-gradient-to-r from-amber-500 to-emerald-500 px-2 py-0.5 text-[9px] font-extrabold text-white shadow-sm">
                                        ✨ Bắt đầu tại đây
                                      </span>
                                    )}
                                    <div className="min-w-0 flex-1">
                                      <p className="truncate text-[11px] font-bold text-slate-800 group-hover:text-slate-950 dark:text-slate-100">
                                        {lf.leaf.title.replace(/\s*\([^)]*\)$/, '')}
                                      </p>
                                      <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
                                        <span
                                          className={`rounded px-1 font-bold ${mb.branch.color.badgeBg} ${mb.branch.color.badgeText}`}
                                        >
                                          {lf.leaf.cefrLevel}
                                        </span>
                                        {deck ? (
                                          <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                                            {prog?.masteredCount ?? 0} /{' '}
                                            {deck.cardsCount} từ
                                          </span>
                                        ) : (
                                          <span>
                                            Mục tiêu {lf.leaf.targetWordCount} từ
                                          </span>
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
                                          : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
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

                {/* Subtle Bottom-Left Interaction Hint */}
                <div className="pointer-events-none absolute bottom-4 left-4 z-20 hidden rounded-full border border-slate-200/70 bg-white/75 px-3 py-1 text-[11px] font-medium text-slate-500 backdrop-blur-sm lg:flex dark:border-slate-700/60 dark:bg-slate-900/70 dark:text-slate-400">
                  Kéo nền để di chuyển · Cuộn để thu phóng
                </div>

                {/* Bottom-Right Floating Toolbar */}
                <div
                  onPointerDown={(e) => e.stopPropagation()}
                  className="absolute bottom-4 right-4 z-30 flex items-center gap-1 rounded-full border border-slate-200/90 bg-white/85 px-2.5 py-1.5 shadow-lg backdrop-blur-md dark:border-white/15 dark:bg-slate-900/90"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setIsAnimatingPan(false);
                      setZoom((z) =>
                        Math.max(0.55, Number((z - 0.1).toFixed(2)))
                      );
                    }}
                    title="Thu nhỏ"
                    aria-label="Thu nhỏ sơ đồ"
                    className="rounded-full p-1.5 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <ZoomOut className="h-3.5 w-3.5" />
                  </button>
                  <span className="min-w-[38px] text-center font-mono text-[11px] font-bold text-slate-700 dark:text-slate-200">
                    {Math.round(zoom * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setIsAnimatingPan(false);
                      setZoom((z) =>
                        Math.min(1.3, Number((z + 0.1).toFixed(2)))
                      );
                    }}
                    title="Phóng to"
                    aria-label="Phóng to sơ đồ"
                    className="rounded-full p-1.5 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <ZoomIn className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleResetViewport}
                    title="Căn giữa & đặt lại khung nhìn"
                    aria-label="Đặt lại khung nhìn"
                    className="rounded-full p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>

                  <span className="mx-1 h-4 w-px bg-slate-200 dark:bg-slate-700" />

                  <button
                    type="button"
                    onClick={handleExpandAll}
                    title="Mở toàn bộ 8 nhánh"
                    className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <Expand className="h-3 w-3" />
                    Mở hết
                  </button>
                  <button
                    type="button"
                    onClick={handleCollapseAll}
                    title="Thu gọn toàn bộ"
                    className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <Minimize2 className="h-3 w-3" />
                    Thu gọn
                  </button>

                  <span className="mx-1 h-4 w-px bg-slate-200 dark:bg-slate-700" />

                  <button
                    type="button"
                    onClick={() => setKeepMultipleOpen((v) => !v)}
                    title={
                      keepMultipleOpen
                        ? 'Đang giữ mở nhiều nhánh cùng lúc (bấm để bật tự thu gọn nhánh cũ)'
                        : 'Đang tự động thu gọn nhánh cũ khi mở nhánh mới (bấm để giữ mở nhiều nhánh)'
                    }
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                      keepMultipleOpen
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {keepMultipleOpen ? (
                      <>
                        <Unlock className="h-3 w-3" />
                        Mở nhiều
                      </>
                    ) : (
                      <>
                        <Lock className="h-3 w-3" />
                        Tự thu gọn
                      </>
                    )}
                  </button>
                </div>
              </>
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
            if (queryLower && branchLeaves.length === 0) return null;

            const bStat = mindmapStats.branchTotals[branch.id] ?? {
              totalLeaves: 0,
              words: 0,
              masteredWords: 0,
              hasActualCards: false,
            };
            const isEmptyBranch = bStat.totalLeaves === 0;
            const isBranchOpen =
              !isEmptyBranch &&
              (Boolean(queryLower) || expandedBranches.has(branch.id));

            return (
              <Card
                key={branch.id}
                className={`overflow-hidden border-2 transition ${
                  isEmptyBranch ? 'opacity-50' : ''
                } ${branch.color.nodeBorder}`}
              >
                <button
                  type="button"
                  disabled={isEmptyBranch}
                  onClick={() => toggleBranch(branch.id)}
                  className={`flex w-full items-center justify-between gap-3 p-4 text-left ${
                    isEmptyBranch ? 'cursor-not-allowed' : ''
                  } ${branch.color.nodeBg}`}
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
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${branch.color.badgeBg} ${branch.color.badgeText}`}
                    >
                      {bStat.totalLeaves} chủ đề · {bStat.words} từ
                    </span>
                    {isBranchOpen ? (
                      <ChevronDown className="h-4 w-4 text-slate-600" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-slate-600" />
                    )}
                  </div>
                </button>

                {isBranchOpen && (
                  <div className="space-y-4 bg-white p-4 dark:bg-slate-900/80">
                    {branch.subBranches.map((sb) => {
                      const visibleLeaves = sb.leaves.filter(matchesLeaf);
                      if (visibleLeaves.length === 0) return null;
                      const sbStat = mindmapStats.subBranchTotals[sb.id];

                      return (
                        <div key={sb.id} className="space-y-2">
                          <div className="flex items-center justify-between">
                            <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
                              {sb.emoji} {sb.title}
                            </h4>
                            <span className="text-[11px] text-slate-400">
                              {visibleLeaves.length} chủ đề ·{' '}
                              {sbStat?.words ?? 0} từ
                            </span>
                          </div>

                          <div className="grid gap-2 sm:grid-cols-2">
                            {visibleLeaves.map((leaf) => {
                              const deck = findMatchedDeckForLeaf(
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
                              const isBeginnerStarter =
                                isBeginnerUser &&
                                BEGINNER_STARTER_SLUGS.has(leaf.slug);

                              return (
                                <button
                                  key={leaf.slug}
                                  type="button"
                                  onClick={() =>
                                    handleOpenLeaf(leaf, branch, sb)
                                  }
                                  className={`relative flex items-center justify-between gap-2 rounded-2xl bg-slate-50/70 px-3 py-2 text-left transition dark:bg-slate-800/60 ${
                                    isBeginnerStarter
                                      ? 'border-2 border-amber-400 ring-2 ring-amber-200/80 dark:border-amber-400/80 dark:ring-amber-500/20'
                                      : isHeavyLeaf
                                        ? `border-2 ${branch.color.nodeBorder}`
                                        : 'border border-slate-200/90 dark:border-slate-700'
                                  } ${branch.color.pillHover}`}
                                >
                                  <div className="min-w-0">
                                    {isBeginnerStarter && (
                                      <span className="mb-1 inline-flex items-center rounded-full bg-gradient-to-r from-amber-500 to-emerald-500 px-2 py-0.5 text-[9px] font-extrabold text-white">
                                        ✨ Bắt đầu tại đây
                                      </span>
                                    )}
                                    <p className="truncate text-xs font-bold text-slate-900">
                                      {leaf.title}
                                    </p>
                                    <div className="mt-1 flex items-center gap-1.5 text-[10px]">
                                      <span
                                        className={`rounded px-1.5 py-0.5 font-bold ${branch.color.badgeBg} ${branch.color.badgeText}`}
                                      >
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
                                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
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
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs text-emerald-900 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-200">
                  <p className="font-bold">
                    ✅ Tiến độ: {deckProgressMap[selectedLeaf.deck.id]?.masteredCount ?? 0} /{' '}
                    {selectedLeaf.deck.cardsCount} từ đã thuộc (mục tiêu chủ đề:{' '}
                    {selectedLeaf.leaf.targetWordCount} từ).
                  </p>
                  <p className="mt-1 text-emerald-800 dark:text-emerald-300">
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
              <div className="space-y-3 rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-950 dark:border-amber-400/35 dark:bg-amber-500/15 dark:text-amber-200">
                <p className="flex items-center gap-1.5 font-bold">
                  <Layers className="h-4 w-4 text-amber-700 dark:text-amber-300" />
                  Chủ đề này chưa được nạp thẻ lên Supabase.
                </p>
                <p className="leading-relaxed text-amber-900 dark:text-amber-100">
                  Chạy lệnh sau trong Terminal để nạp nhanh chủ đề{' '}
                  <strong>{selectedLeaf.leaf.title}</strong> ({selectedLeaf.leaf.targetWordCount} từ, hỗ trợ cả khi không có Gemini API Key):
                </p>
                <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-slate-900 px-3 py-2 font-mono text-[11px] text-emerald-300">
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
