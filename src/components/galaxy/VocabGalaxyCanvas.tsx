'use client';

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import Link from 'next/link';
import {
  CloudOff,
  Compass,
  Loader2,
  Maximize2,
  Search,
  Sparkles,
  Volume2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { GalaxyStarPayload } from '@/app/api/galaxy/stars/route';
import { StudyRating } from '@/core/entities/flashcard.entity';
import { calculateSM2 } from '@/core/services/sm2-algorithm.service';
import {
  loadSrsPreferences,
  previewFsrsRatings,
  saveLocalFsrsShadowRecord,
  SchedulerMode,
} from '@/domain/srs/fsrs-engine';
import {
  enqueueOfflineCardReview,
  getAllFromVaultStore,
  OfflineCardRecord,
  OfflineDeckRecord,
} from '@/lib/offline/offline-vault';
import { submitCardReviewWithFsrsAction } from '@/presentation/actions/flashcard.actions';
import { useSpeech } from '@/presentation/hooks/useSpeech';
import {
  MindmapBranchId,
  VOCABULARY_MINDMAP_BRANCHES,
} from '@/shared/constants/vocabulary-tree-taxonomy';
import { findWordFamilyForWord } from '@/shared/constants/word-families';

interface PositionedStar extends GalaxyStarPayload {
  wx: number;
  wy: number;
  twinklePhase: number;
  baseRadius: number;
}

interface ConstellationAnchor {
  branchId: MindmapBranchId;
  title: string;
  emoji: string;
  cx: number;
  cy: number;
  nebulaColor: string;
  count: number;
}

interface BackgroundDustStar {
  x: number;
  y: number;
  r: number;
  alpha: number;
  speed: number;
}

const CONSTELLATION_COLORS: Record<MindmapBranchId, string> = {
  'nature-food': 'rgba(16, 185, 129, 0.16)',
  'human-health': 'rgba(244, 63, 94, 0.15)',
  'home-lifestyle': 'rgba(245, 158, 11, 0.15)',
  'city-travel': 'rgba(56, 189, 248, 0.16)',
  'career-business': 'rgba(99, 102, 241, 0.17)',
  'tech-arts': 'rgba(168, 85, 247, 0.17)',
  'society-science': 'rgba(20, 184, 166, 0.16)',
  'grammar-idioms': 'rgba(217, 70, 239, 0.16)',
};

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function buildConstellationAnchors(): ConstellationAnchor[] {
  const ringRadiusX = 1120;
  const ringRadiusY = 780;
  return VOCABULARY_MINDMAP_BRANCHES.map((branch, idx) => {
    const angle = (idx / VOCABULARY_MINDMAP_BRANCHES.length) * Math.PI * 2 - Math.PI / 2;
    return {
      branchId: branch.id,
      title: branch.shortTitle,
      emoji: branch.emoji,
      cx: Math.cos(angle) * ringRadiusX,
      cy: Math.sin(angle) * ringRadiusY,
      nebulaColor: CONSTELLATION_COLORS[branch.id],
      count: 0,
    };
  });
}

function layoutStarsIntoGalaxy(rawStars: GalaxyStarPayload[]): {
  stars: PositionedStar[];
  anchors: ConstellationAnchor[];
} {
  const anchors = buildConstellationAnchors();
  const anchorByBranch = new Map(anchors.map((a) => [a.branchId, a]));

  // Group stars by branch -> deck so cards in the same deck orbit in recognizable sub-clusters
  const branchCounters = new Map<MindmapBranchId, number>();

  const positioned: PositionedStar[] = rawStars.map((star) => {
    const anchor = anchorByBranch.get(star.branchId) ?? anchors[0]!;
    anchor.count += 1;

    const seq = branchCounters.get(star.branchId) ?? 0;
    branchCounters.set(star.branchId, seq + 1);

    const deckHash = hashString(star.deckId);
    const cardHash = hashString(star.id);

    // Golden-angle spiral arm distribution around constellation center + deck cluster offset
    const deckAngle = ((deckHash % 360) * Math.PI) / 180;
    const deckDist = 40 + (deckHash % 230);
    const localAngle = seq * 2.3999632 + ((cardHash % 100) / 100) * 0.6;
    const localDist = 18 + Math.sqrt((cardHash % 1000) / 1000) * 145;

    const wx = anchor.cx + Math.cos(deckAngle) * deckDist + Math.cos(localAngle) * localDist;
    const wy = anchor.cy + Math.sin(deckAngle) * deckDist + Math.sin(localAngle) * localDist;

    const baseRadius =
      star.memoryState === 'mastered'
        ? 5.0
        : star.memoryState === 'due'
          ? 3.8
          : 2.4;

    return {
      ...star,
      wx,
      wy,
      twinklePhase: (cardHash % 628) / 100,
      baseRadius,
    };
  });

  return { stars: positioned, anchors };
}

function createBackgroundDust(): BackgroundDustStar[] {
  const dust: BackgroundDustStar[] = [];
  for (let i = 0; i < 260; i += 1) {
    dust.push({
      x: ((i * 733 + 191) % 2400) - 1200,
      y: ((i * 521 + 317) % 1600) - 800,
      r: (i % 4 === 0 ? 1.7 : 0.9),
      alpha: 0.15 + ((i * 37) % 50) / 100,
      speed: 0.08 + (i % 5) * 0.03,
    });
  }
  return dust;
}

const CEFR_FILTERS = ['ALL', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const;
const MEMORY_FILTERS = [
  { id: 'all', label: 'Tất cả sao' },
  { id: 'new', label: '🔵 Chưa học' },
  { id: 'due', label: '🟠 Đang ôn / Sắp quên' },
  { id: 'mastered', label: '⭐ Thuộc vững' },
] as const;

export function VocabGalaxyCanvas({
  userDisplayName,
}: {
  userDisplayName: string;
}) {
  const { speak, isSupported: speechSupported } = useSpeech({ rate: 0.92 });

  const [rawStars, setRawStars] = useState<GalaxyStarPayload[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadedFromOffline, setLoadedFromOffline] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [cefrFilter, setCefrFilter] =
    useState<(typeof CEFR_FILTERS)[number]>('ALL');
  const [memoryFilter, setMemoryFilter] =
    useState<(typeof MEMORY_FILTERS)[number]['id']>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedStarId, setSelectedStarId] = useState<string | null>(null);
  const [hoveredStarId, setHoveredStarId] = useState<string | null>(null);
  const [ratingBusy, setRatingBusy] = useState(false);
  const [ratingToast, setRatingToast] = useState<string | null>(null);
  const [srsPrefs, setSrsPrefs] = useState<{
    schedulerMode: SchedulerMode;
    requestRetention: number;
  }>({ schedulerMode: 'sm2', requestRetention: 0.9 });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Camera state kept in ref for pure 60fps Canvas loop without React re-renders
  const camRef = useRef({
    x: 0,
    y: 0,
    zoom: 0.42,
    targetX: 0,
    targetY: 0,
    targetZoom: 0.42,
    isAnimating: false,
  });

  const dragRef = useRef<{
    active: boolean;
    moved: boolean;
    lastX: number;
    lastY: number;
    pinchDist: number | null;
  }>({
    active: false,
    moved: false,
    lastX: 0,
    lastY: 0,
    pinchDist: null,
  });

  const dustRef = useRef<BackgroundDustStar[]>(createBackgroundDust());

  // Load stars from Supabase API with automatic IndexedDB Offline Vault fallback
  useEffect(() => {
    setSrsPrefs(loadSrsPreferences());
    let cancelled = false;

    const loadStars = async () => {
      setLoading(true);
      setErrorMsg(null);
      try {
        const res = await fetch('/api/galaxy/stars', {
          credentials: 'same-origin',
        });
        if (!res.ok) throw new Error('Network error');
        const payload = (await res.json()) as { stars?: GalaxyStarPayload[] };
        if (!cancelled) {
          setRawStars(payload.stars ?? []);
          setLoadedFromOffline(false);
          setLoading(false);
        }
      } catch {
        // Offline Fallback: hydrate straight from IndexedDB Offline Vault!
        try {
          const [decks, cards] = await Promise.all([
            getAllFromVaultStore<OfflineDeckRecord>('curriculum_decks'),
            getAllFromVaultStore<OfflineCardRecord>('curriculum_cards'),
          ]);
          if (!cancelled && cards.length > 0) {
            const deckMap = new Map(decks.map((d) => [d.id, d]));
            const branches = VOCABULARY_MINDMAP_BRANCHES;
            const offlineStars: GalaxyStarPayload[] = cards.map((c) => {
              const d = deckMap.get(c.deckId);
              const idx = hashString(c.deckId) % branches.length;
              return {
                id: c.id,
                deckId: c.deckId,
                deckTitle: d?.title ?? 'Offline Vault',
                branchId: branches[idx]!.id,
                cefrLevel: d?.cefrLevel ?? 'B1',
                frontText: c.frontText,
                backText: c.backText,
                ipa: c.ipa,
                partOfSpeech: c.partOfSpeech,
                exampleSentence: c.exampleSentence,
                synonyms: c.synonyms ?? [],
                memoryState: 'new',
                retrievability: 0,
                stability: 0,
                repetitions: 0,
                easeFactor: 2.5,
                intervalDays: 0,
                totalReviews: 0,
                lapseCount: 0,
                nextReviewAt: null,
                lastReviewedAt: null,
              };
            });
            setRawStars(offlineStars);
            setLoadedFromOffline(true);
            setLoading(false);
            return;
          }
        } catch {
          // ignore
        }

        if (!cancelled) {
          setErrorMsg(
            'Không thể tải dữ liệu Vũ Trụ Từ Vựng. Nếu đang ngoại tuyến, hãy tải gói Két Sắt Ngoại Tuyến trong trang Hồ sơ trước nhé.'
          );
          setLoading(false);
        }
      }
    };

    void loadStars();
    return () => {
      cancelled = true;
    };
  }, []);

  const { stars: allPositionedStars, anchors } = useMemo(
    () => layoutStarsIntoGalaxy(rawStars),
    [rawStars]
  );

  const visibleStars = useMemo(() => {
    return allPositionedStars.filter((star) => {
      if (cefrFilter !== 'ALL' && star.cefrLevel.toUpperCase() !== cefrFilter) {
        return false;
      }
      if (memoryFilter !== 'all' && star.memoryState !== memoryFilter) {
        return false;
      }
      return true;
    });
  }, [allPositionedStars, cefrFilter, memoryFilter]);

  const starById = useMemo(
    () => new Map(allPositionedStars.map((s) => [s.id, s])),
    [allPositionedStars]
  );

  const selectedStar = selectedStarId
    ? starById.get(selectedStarId) ?? null
    : null;

  // Compute constellation edges for the focused/hovered star (same deck, synonyms, or word family)
  const activeStarForEdges = hoveredStarId ?? selectedStarId;
  const connectedStarIds = useMemo<Set<string>>(() => {
    const connected = new Set<string>();
    if (!activeStarForEdges) return connected;
    const focus = starById.get(activeStarForEdges);
    if (!focus) return connected;

    const synSet = new Set(focus.synonyms.map((s) => s.trim().toLowerCase()));
    const family = findWordFamilyForWord(focus.frontText);
    const familyWords = new Set(
      (family?.forms ?? []).map((f) => f.word.toLowerCase())
    );

    let sameDeckCount = 0;
    for (let i = 0; i < visibleStars.length; i += 1) {
      const other = visibleStars[i];
      if (other.id === focus.id) continue;
      const norm = other.frontText.trim().toLowerCase();
      if (synSet.has(norm) || familyWords.has(norm)) {
        connected.add(other.id);
      } else if (other.deckId === focus.deckId && sameDeckCount < 6) {
        connected.add(other.id);
        sameDeckCount += 1;
      }
      if (connected.size >= 12) break;
    }
    return connected;
  }, [activeStarForEdges, starById, visibleStars]);

  // Search matches dropdown for smooth fly-to camera focus
  const searchMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q.length < 2) return [];
    return visibleStars
      .filter(
        (s) =>
          s.frontText.toLowerCase().includes(q) ||
          s.backText.toLowerCase().includes(q)
      )
      .slice(0, 7);
  }, [searchQuery, visibleStars]);

  const flyToWorldPoint = useCallback((wx: number, wy: number, zoom = 1.65) => {
    camRef.current.targetX = wx;
    camRef.current.targetY = wy;
    camRef.current.targetZoom = Math.max(0.25, Math.min(3.5, zoom));
    camRef.current.isAnimating = true;
  }, []);

  const handleSelectSearchStar = (star: PositionedStar) => {
    setSelectedStarId(star.id);
    setSearchQuery('');
    setRatingToast(null);
    flyToWorldPoint(star.wx, star.wy, 1.85);
  };

  // Screen <-> World transforms
  const screenToWorld = useCallback((sx: number, sy: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { wx: 0, wy: 0 };
    const rect = canvas.getBoundingClientRect();
    const cam = camRef.current;
    return {
      wx: (sx - rect.width / 2) / cam.zoom + cam.x,
      wy: (sy - rect.height / 2) / cam.zoom + cam.y,
    };
  }, []);

  const hitTestStar = useCallback(
    (sx: number, sy: number): PositionedStar | null => {
      const { wx, wy } = screenToWorld(sx, sy);
      const hitRadiusWorld = 16 / camRef.current.zoom;
      const hitSq = hitRadiusWorld * hitRadiusWorld;

      let closest: PositionedStar | null = null;
      let closestDistSq = hitSq;

      for (let i = 0; i < visibleStars.length; i += 1) {
        const s = visibleStars[i];
        const dx = s.wx - wx;
        const dy = s.wy - wy;
        const dSq = dx * dx + dy * dy;
        if (dSq < closestDistSq) {
          closestDistSq = dSq;
          closest = s;
        }
      }
      return closest;
    },
    [screenToWorld, visibleStars]
  );

  // Refs synced for rAF loop
  const visibleStarsRef = useRef(visibleStars);
  visibleStarsRef.current = visibleStars;
  const anchorsRef = useRef(anchors);
  anchorsRef.current = anchors;
  const selectedIdRef = useRef(selectedStarId);
  selectedIdRef.current = selectedStarId;
  const hoveredIdRef = useRef(hoveredStarId);
  hoveredIdRef.current = hoveredStarId;
  const connectedIdsRef = useRef(connectedStarIds);
  connectedIdsRef.current = connectedStarIds;
  const starByIdRef = useRef(starById);
  starByIdRef.current = starById;

  // 60fps HTML5 Canvas 2D Render Loop (with devicePixelRatio & viewport culling)
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let cssW = container.clientWidth || 900;
    let cssH = container.clientHeight || 580;

    const syncSize = () => {
      cssW = container.clientWidth || 900;
      cssH = container.clientHeight || 580;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(cssW * dpr);
      canvas.height = Math.floor(cssH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    syncSize();
    const observer = new ResizeObserver(syncSize);
    observer.observe(container);

    const draw = (time: number) => {
      const cam = camRef.current;
      if (cam.isAnimating) {
        cam.x += (cam.targetX - cam.x) * 0.12;
        cam.y += (cam.targetY - cam.y) * 0.12;
        cam.zoom += (cam.targetZoom - cam.zoom) * 0.12;
        if (
          Math.abs(cam.targetX - cam.x) < 0.8 &&
          Math.abs(cam.targetY - cam.y) < 0.8 &&
          Math.abs(cam.targetZoom - cam.zoom) < 0.005
        ) {
          cam.x = cam.targetX;
          cam.y = cam.targetY;
          cam.zoom = cam.targetZoom;
          cam.isAnimating = false;
        }
      }

      // 1. Deep Space Aurora Sky
      const bg = ctx.createRadialGradient(
        cssW * 0.5,
        cssH * 0.45,
        40,
        cssW * 0.5,
        cssH * 0.5,
        Math.max(cssW, cssH) * 0.85
      );
      bg.addColorStop(0, '#0f172a');
      bg.addColorStop(0.55, '#090f24');
      bg.addColorStop(1, '#040714');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, cssW, cssH);

      // 2. Parallax Dust Layer (slow cosmic drift)
      const dust = dustRef.current;
      const halfW = cssW / 2;
      const halfH = cssH / 2;
      for (let i = 0; i < dust.length; i += 1) {
        const d = dust[i];
        const px =
          ((((d.x - cam.x * 0.18 + time * 0.004 * d.speed) % cssW) + cssW) %
            cssW);
        const py = ((((d.y - cam.y * 0.18) % cssH) + cssH) % cssH);
        ctx.fillStyle = `rgba(186, 230, 253, ${d.alpha})`;
        ctx.beginPath();
        ctx.arc(px, py, d.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // World viewport bounds for strict culling
      const viewPad = 120 / cam.zoom;
      const minWx = cam.x - halfW / cam.zoom - viewPad;
      const maxWx = cam.x + halfW / cam.zoom + viewPad;
      const minWy = cam.y - halfH / cam.zoom - viewPad;
      const maxWy = cam.y + halfH / cam.zoom + viewPad;

      // 3. Constellation Nebulas & Titles
      const currentAnchors = anchorsRef.current;
      for (let i = 0; i < currentAnchors.length; i += 1) {
        const a = currentAnchors[i];
        const sx = (a.cx - cam.x) * cam.zoom + halfW;
        const sy = (a.cy - cam.y) * cam.zoom + halfH;
        const nebR = 310 * cam.zoom;

        if (sx + nebR < 0 || sx - nebR > cssW || sy + nebR < 0 || sy - nebR > cssH) {
          continue;
        }

        const neb = ctx.createRadialGradient(sx, sy, 10, sx, sy, nebR);
        neb.addColorStop(0, a.nebulaColor);
        neb.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = neb;
        ctx.beginPath();
        ctx.arc(sx, sy, nebR, 0, Math.PI * 2);
        ctx.fill();

        // Constellation name label
        ctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
        ctx.font = `700 ${Math.max(10, Math.min(15, 13 * cam.zoom + 6))}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(`${a.emoji} ${a.title}`, sx, sy - 210 * cam.zoom);
      }

      // 4. Constellation Beams for Hovered / Selected Star
      const focusId = hoveredIdRef.current ?? selectedIdRef.current;
      const connectedSet = connectedIdsRef.current;
      if (focusId && connectedSet.size > 0) {
        const focusStar = starByIdRef.current.get(focusId);
        if (focusStar) {
          const fx = (focusStar.wx - cam.x) * cam.zoom + halfW;
          const fy = (focusStar.wy - cam.y) * cam.zoom + halfH;

          ctx.lineWidth = 1.3;
          ctx.strokeStyle = 'rgba(129, 140, 248, 0.55)';
          connectedSet.forEach((otherId) => {
            const other = starByIdRef.current.get(otherId);
            if (!other) return;
            const ox = (other.wx - cam.x) * cam.zoom + halfW;
            const oy = (other.wy - cam.y) * cam.zoom + halfH;
            ctx.beginPath();
            ctx.moveTo(fx, fy);
            ctx.lineTo(ox, oy);
            ctx.stroke();
          });
        }
      }

      // 5. Viewport-culled Vocabulary Stars
      const stars = visibleStarsRef.current;
      const selId = selectedIdRef.current;
      const hovId = hoveredIdRef.current;
      const showLabels = cam.zoom >= 1.35;

      ctx.textAlign = 'center';

      for (let i = 0; i < stars.length; i += 1) {
        const s = stars[i];
        if (s.wx < minWx || s.wx > maxWx || s.wy < minWy || s.wy > maxWy) {
          continue;
        }

        const sx = (s.wx - cam.x) * cam.zoom + halfW;
        const sy = (s.wy - cam.y) * cam.zoom + halfH;
        const isSelected = s.id === selId;
        const isHovered = s.id === hovId;
        const isConnected = connectedSet.has(s.id);

        const zoomScale = Math.max(0.75, Math.min(2.1, cam.zoom * 1.15));
        let r = s.baseRadius * zoomScale;

        if (s.memoryState === 'mastered') {
          // Golden Aurora Mastered Star with luminous halo
          const pulse = 0.88 + 0.12 * Math.sin(time * 0.0025 + s.twinklePhase);
          ctx.fillStyle = 'rgba(52, 211, 153, 0.24)';
          ctx.beginPath();
          ctx.arc(sx, sy, r * 2.4 * pulse, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#fde047';
          ctx.beginPath();
          ctx.arc(sx, sy, r, 0, Math.PI * 2);
          ctx.fill();
        } else if (s.memoryState === 'due') {
          // Warm pulsing Amber star (due / retrievability < 80%)
          const blink = 0.55 + 0.45 * Math.sin(time * 0.0055 + s.twinklePhase);
          ctx.fillStyle = `rgba(251, 191, 36, ${0.28 * blink})`;
          ctx.beginPath();
          ctx.arc(sx, sy, r * 2.2, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = `rgba(251, 191, 36, ${0.7 + 0.3 * blink})`;
          ctx.beginPath();
          ctx.arc(sx, sy, r, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Soft Sky-Blue unstudied star dust
          ctx.fillStyle =
            isHovered || isSelected || isConnected
              ? '#bae6fd'
              : 'rgba(147, 197, 253, 0.72)';
          ctx.beginPath();
          ctx.arc(sx, sy, r, 0, Math.PI * 2);
          ctx.fill();
        }

        // Focus ring on hovered / selected star
        if (isSelected || isHovered) {
          ctx.strokeStyle = isSelected ? '#34d399' : '#ffffff';
          ctx.lineWidth = isSelected ? 2.2 : 1.5;
          ctx.beginPath();
          ctx.arc(sx, sy, r + 5, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Crisp word label when zoomed in, hovered, selected, or connected
        if (showLabels || isSelected || isHovered || isConnected) {
          ctx.fillStyle =
            isSelected || isHovered
              ? '#ffffff'
              : isConnected
                ? '#c7d2fe'
                : 'rgba(226, 232, 240, 0.85)';
          ctx.font =
            isSelected || isHovered
              ? '800 12px system-ui, sans-serif'
              : '600 10.5px system-ui, sans-serif';
          ctx.fillText(s.frontText, sx, sy - r - 7);
        }
      }

      animId = window.requestAnimationFrame(draw);
    };

    animId = window.requestAnimationFrame(draw);
    return () => {
      window.cancelAnimationFrame(animId);
      observer.disconnect();
    };
  }, []);

  // Mouse & Touch Handlers (Pan, Wheel Zoom, Pinch-to-Zoom, Star Click)
  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const cam = camRef.current;
    cam.isAnimating = false;
    const factor = e.deltaY < 0 ? 1.16 : 0.86;
    const nextZoom = Math.max(0.22, Math.min(3.8, cam.zoom * factor));

    // Zoom smoothly toward mouse pointer
    const rect = e.currentTarget.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const wxBefore = (mx - rect.width / 2) / cam.zoom + cam.x;
    const wyBefore = (my - rect.height / 2) / cam.zoom + cam.y;

    cam.zoom = nextZoom;
    cam.x = wxBefore - (mx - rect.width / 2) / nextZoom;
    cam.y = wyBefore - (my - rect.height / 2) / nextZoom;
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    camRef.current.isAnimating = false;
    dragRef.current = {
      active: true,
      moved: false,
      lastX: e.clientX,
      lastY: e.clientY,
      pinchDist: null,
    };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;

    if (dragRef.current.active) {
      const dx = e.clientX - dragRef.current.lastX;
      const dy = e.clientY - dragRef.current.lastY;
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
        dragRef.current.moved = true;
      }
      camRef.current.x -= dx / camRef.current.zoom;
      camRef.current.y -= dy / camRef.current.zoom;
      dragRef.current.lastX = e.clientX;
      dragRef.current.lastY = e.clientY;
      return;
    }

    const hit = hitTestStar(sx, sy);
    setHoveredStarId(hit?.id ?? null);
  };

  const handleMouseUp = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const wasMoved = dragRef.current.moved;
    dragRef.current.active = false;
    if (!wasMoved) {
      const rect = e.currentTarget.getBoundingClientRect();
      const hit = hitTestStar(e.clientX - rect.left, e.clientY - rect.top);
      setSelectedStarId(hit?.id ?? null);
      setRatingToast(null);
    }
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLCanvasElement>) => {
    camRef.current.isAnimating = false;
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      dragRef.current.pinchDist = Math.hypot(dx, dy);
      dragRef.current.active = false;
      return;
    }
    if (e.touches.length === 1) {
      dragRef.current = {
        active: true,
        moved: false,
        lastX: e.touches[0].clientX,
        lastY: e.touches[0].clientY,
        pinchDist: null,
      };
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (e.touches.length === 2 && dragRef.current.pinchDist) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      const scale = dist / dragRef.current.pinchDist;
      camRef.current.zoom = Math.max(
        0.22,
        Math.min(3.8, camRef.current.zoom * scale)
      );
      dragRef.current.pinchDist = dist;
      return;
    }
    if (e.touches.length === 1 && dragRef.current.active) {
      const dx = e.touches[0].clientX - dragRef.current.lastX;
      const dy = e.touches[0].clientY - dragRef.current.lastY;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
        dragRef.current.moved = true;
      }
      camRef.current.x -= dx / camRef.current.zoom;
      camRef.current.y -= dy / camRef.current.zoom;
      dragRef.current.lastX = e.touches[0].clientX;
      dragRef.current.lastY = e.touches[0].clientY;
    }
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (!dragRef.current.moved && e.changedTouches.length === 1) {
      const t = e.changedTouches[0];
      const rect = e.currentTarget.getBoundingClientRect();
      const hit = hitTestStar(t.clientX - rect.left, t.clientY - rect.top);
      setSelectedStarId(hit?.id ?? null);
      setRatingToast(null);
    }
    dragRef.current.active = false;
    dragRef.current.pinchDist = null;
  };

  // Preview 4 ratings (SM-2 or FSRS) for the selected Floating Star Card
  const ratingPreviews = useMemo(() => {
    if (!selectedStar) return null;
    if (srsPrefs.schedulerMode === 'fsrs') {
      const p = previewFsrsRatings(
        {
          repetitions: selectedStar.repetitions,
          easeFactor: selectedStar.easeFactor,
          intervalDays: selectedStar.intervalDays,
          totalReviews: selectedStar.totalReviews,
          lapseCount: selectedStar.lapseCount,
          status:
            selectedStar.memoryState === 'mastered'
              ? 'mastered'
              : selectedStar.memoryState === 'due'
                ? 'review'
                : 'new',
          nextReviewAt: selectedStar.nextReviewAt,
          lastReviewedAt: selectedStar.lastReviewedAt,
          fsrsStability: selectedStar.stability > 0 ? selectedStar.stability : null,
        },
        srsPrefs.requestRetention
      );
      return {
        again: p.again.intervalLabel,
        hard: p.hard.intervalLabel,
        good: p.good.intervalLabel,
        easy: p.easy.intervalLabel,
      };
    }

    return {
      again: calculateSM2(1, selectedStar.repetitions, selectedStar.intervalDays, selectedStar.easeFactor).intervalLabel,
      hard: calculateSM2(3, selectedStar.repetitions, selectedStar.intervalDays, selectedStar.easeFactor).intervalLabel,
      good: calculateSM2(4, selectedStar.repetitions, selectedStar.intervalDays, selectedStar.easeFactor).intervalLabel,
      easy: calculateSM2(5, selectedStar.repetitions, selectedStar.intervalDays, selectedStar.easeFactor).intervalLabel,
    };
  }, [selectedStar, srsPrefs]);

  const handleRateStar = async (rating: StudyRating) => {
    if (!selectedStar || ratingBusy) return;
    setRatingBusy(true);
    setRatingToast(null);

    const clientUpdatedAt = new Date().toISOString();
    const nextMemoryState: 'due' | 'mastered' =
      rating === 'again' || rating === 'hard' ? 'due' : 'mastered';

    // Optimistic glow update on the canvas star
    setRawStars((prev) =>
      prev.map((s) =>
        s.id === selectedStar.id
          ? {
              ...s,
              memoryState: nextMemoryState,
              retrievability: rating === 'again' ? 0.5 : 0.98,
              totalReviews: s.totalReviews + 1,
              repetitions: rating === 'again' ? 0 : s.repetitions + 1,
            }
          : s
      )
    );

    const isOfflineNow =
      typeof navigator !== 'undefined' && !navigator.onLine;

    if (isOfflineNow) {
      await enqueueOfflineCardReview({
        cardId: selectedStar.id,
        deckId: selectedStar.deckId,
        rating,
        schedulerMode: srsPrefs.schedulerMode,
        requestRetention: srsPrefs.requestRetention,
        clientUpdatedAt,
      });
      setRatingToast('Đã lưu vào hàng đợi ngoại tuyến — sẽ tự đồng bộ khi có mạng!');
      setRatingBusy(false);
      return;
    }

    const res = await submitCardReviewWithFsrsAction({
      cardId: selectedStar.id,
      deckId: selectedStar.deckId,
      rating,
      schedulerMode: srsPrefs.schedulerMode,
      requestRetention: srsPrefs.requestRetention,
      clientUpdatedAt,
    });

    if (!res.ok) {
      await enqueueOfflineCardReview({
        cardId: selectedStar.id,
        deckId: selectedStar.deckId,
        rating,
        schedulerMode: srsPrefs.schedulerMode,
        requestRetention: srsPrefs.requestRetention,
        clientUpdatedAt,
      });
      setRatingToast('Mạng chập chờn — đã cất vào hàng đợi đồng bộ IndexedDB.');
    } else {
      if (res.data.fsrsStability) {
        saveLocalFsrsShadowRecord({
          cardId: selectedStar.id,
          stability: res.data.fsrsStability,
          difficulty: res.data.fsrsDifficulty ?? 5,
          elapsedDays: 0,
          scheduledDays: res.data.fsrsScheduledDays ?? 1,
          lapses: res.data.progress.lapseCount,
          state: 2,
          reps: res.data.progress.repetitions,
          lastReviewIso: clientUpdatedAt,
          nextReviewIso: res.data.progress.nextReviewAt.toISOString(),
          updatedAtIso: clientUpdatedAt,
        });
      }
      setRatingToast(
        res.data.fsrsColumnsPendingMigration
          ? `Đã cập nhật lịch ôn (${srsPrefs.schedulerMode.toUpperCase()}) · Gợi ý: chạy migration 0007 để lưu đầy đủ cột FSRS.`
          : `✨ Ngôi sao đã cập nhật lịch ôn (${srsPrefs.schedulerMode.toUpperCase()})!`
      );
    }

    setRatingBusy(false);
  };

  const statsCounts = useMemo(() => {
    let mastered = 0;
    let due = 0;
    let unstudied = 0;
    for (const s of allPositionedStars) {
      if (s.memoryState === 'mastered') mastered += 1;
      else if (s.memoryState === 'due') due += 1;
      else unstudied += 1;
    }
    return { total: allPositionedStars.length, mastered, due, unstudied };
  }, [allPositionedStars]);

  return (
    <div className="space-y-4">
      {/* Compact Header & Filters */}
      <section className="rounded-3xl border border-indigo-200/80 bg-white/90 p-4 shadow-sm backdrop-blur-md sm:p-5 dark:border-white/10 dark:bg-slate-900/55">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-3 py-0.5 text-[11px] font-extrabold text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200">
                <Sparkles className="h-3.5 w-3.5" />
                Vũ Trụ Từ Vựng 2D Canvas · 8 Chòm Sao
              </span>
              {loadedFromOffline && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-500/20 dark:text-amber-200">
                  <CloudOff className="h-3 w-3" /> Đang đọc từ Két Sắt IndexedDB
                </span>
              )}
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                {statsCounts.total.toLocaleString('vi-VN')} ngôi sao · ⭐{' '}
                {statsCounts.mastered} vững · 🟠 {statsCounts.due} đang ôn
              </span>
            </div>
            <h1 className="mt-1 text-lg font-extrabold text-slate-900 sm:text-xl dark:text-white">
              Bầu Trời Trí Nhớ của {userDisplayName}
            </h1>
          </div>

          {/* Search Star Fly-to Box */}
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm từ để bay thẳng tới ngôi sao..."
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs font-semibold text-slate-900 focus:border-indigo-400 focus:outline-none dark:border-white/15 dark:bg-slate-800/80 dark:text-white"
            />
            {searchMatches.length > 0 && (
              <div className="absolute left-0 right-0 top-full z-40 mt-1.5 overflow-hidden rounded-2xl border border-slate-200 bg-white/95 p-1 shadow-2xl backdrop-blur-xl dark:border-white/15 dark:bg-slate-900/95">
                {searchMatches.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleSelectSearchStar(m)}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs hover:bg-indigo-50 dark:hover:bg-indigo-500/20"
                  >
                    <span className="font-extrabold text-slate-900 dark:text-white">
                      {m.frontText}
                    </span>
                    <span className="truncate pl-2 text-[11px] text-slate-500 dark:text-slate-400">
                      {m.backText}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Filter Row: CEFR + Memory Status + 8 Constellation Jump Pills */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-3 dark:border-white/10">
          <div className="flex flex-wrap items-center gap-1.5">
            {CEFR_FILTERS.map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setCefrFilter(lvl)}
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold transition ${
                  cefrFilter === lvl
                    ? 'border-indigo-400 bg-indigo-50 text-indigo-800 dark:border-indigo-400/50 dark:bg-indigo-500/20 dark:text-indigo-200'
                    : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
                }`}
              >
                {lvl === 'ALL' ? 'Mọi cấp' : lvl}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {MEMORY_FILTERS.map((mf) => (
              <button
                key={mf.id}
                type="button"
                onClick={() => setMemoryFilter(mf.id)}
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold transition ${
                  memoryFilter === mf.id
                    ? 'border-emerald-400 bg-emerald-50 text-emerald-800 dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200'
                    : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-300'
                }`}
              >
                {mf.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Main Interactive Galaxy Viewport */}
      <div
        ref={containerRef}
        className="relative h-[68vh] min-h-[500px] w-full overflow-hidden rounded-3xl border border-indigo-400/25 bg-[#040714] shadow-2xl select-none"
      >
        <canvas
          ref={canvasRef}
          onWheel={handleWheel}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={() => {
            dragRef.current.active = false;
            setHoveredStarId(null);
          }}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          className="h-full w-full cursor-grab touch-none active:cursor-grabbing"
        />

        {/* Loading Overlay */}
        {loading && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-950/80 text-white backdrop-blur-sm">
            <Loader2 className="h-8 w-8 animate-spin text-emerald-400" />
            <p className="mt-3 text-sm font-bold">
              Đang thắp sáng 3.400+ ngôi sao từ vựng...
            </p>
          </div>
        )}

        {errorMsg && !loading && (
          <div className="absolute inset-x-4 top-4 z-20 rounded-2xl border border-rose-400/40 bg-slate-900/90 p-4 text-xs font-semibold text-rose-200 backdrop-blur-md">
            {errorMsg}
          </div>
        )}

        {/* Top-Left Constellation Quick Jump Pills */}
        <div className="pointer-events-auto absolute left-3 top-3 z-10 flex max-w-[75%] flex-wrap gap-1.5">
          {anchors.map((a) => (
            <button
              key={a.branchId}
              type="button"
              onClick={() => flyToWorldPoint(a.cx, a.cy, 0.95)}
              className="rounded-full border border-white/15 bg-slate-900/75 px-2.5 py-1 text-[10px] font-bold text-slate-200 backdrop-blur-md transition hover:border-emerald-400/60 hover:bg-emerald-500/20"
            >
              {a.emoji} {a.title} ({a.count})
            </button>
          ))}
        </div>

        {/* Bottom-Left Legend + Zoom Floating Toolbar */}
        <div className="pointer-events-auto absolute bottom-3 left-3 z-10 flex items-center gap-1.5 rounded-2xl border border-white/15 bg-slate-900/80 p-1.5 text-slate-200 backdrop-blur-md">
          <button
            type="button"
            title="Phóng to"
            onClick={() =>
              flyToWorldPoint(
                camRef.current.x,
                camRef.current.y,
                camRef.current.zoom * 1.4
              )
            }
            className="rounded-xl p-1.5 hover:bg-white/10"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <button
            type="button"
            title="Thu nhỏ"
            onClick={() =>
              flyToWorldPoint(
                camRef.current.x,
                camRef.current.y,
                camRef.current.zoom * 0.72
              )
            }
            className="rounded-xl p-1.5 hover:bg-white/10"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <button
            type="button"
            title="Toàn cảnh Vũ trụ"
            onClick={() => flyToWorldPoint(0, 0, 0.42)}
            className="inline-flex items-center gap-1 rounded-xl px-2 py-1 text-[11px] font-bold hover:bg-white/10"
          >
            <Maximize2 className="h-3.5 w-3.5" />
            Toàn cảnh
          </button>
        </div>

        {/* Floating Star Card (when a star is clicked) */}
        {selectedStar && (
          <div className="pointer-events-auto absolute bottom-3 right-3 z-20 w-[calc(100%-1.5rem)] max-w-sm rounded-3xl border border-white/15 bg-slate-900/92 p-4 text-slate-100 shadow-2xl backdrop-blur-xl">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-full border border-indigo-400/40 bg-indigo-500/20 px-2 py-0.5 text-[10px] font-extrabold text-indigo-200">
                    {selectedStar.cefrLevel}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                      selectedStar.memoryState === 'mastered'
                        ? 'bg-emerald-500/25 text-emerald-200'
                        : selectedStar.memoryState === 'due'
                          ? 'bg-amber-500/25 text-amber-200'
                          : 'bg-sky-500/25 text-sky-200'
                    }`}
                  >
                    {selectedStar.memoryState === 'mastered'
                      ? `⭐ Thuộc vững (${Math.round(selectedStar.retrievability * 100)}%)`
                      : selectedStar.memoryState === 'due'
                        ? `🟠 Cần ôn (${Math.round(selectedStar.retrievability * 100)}%)`
                        : '🔵 Chưa học'}
                  </span>
                </div>

                <h2 className="mt-1.5 text-xl font-black text-white">
                  {selectedStar.frontText}
                </h2>
                <p className="font-mono text-xs text-indigo-300">
                  {selectedStar.ipa ?? ''}{' '}
                  {selectedStar.partOfSpeech ? `· ${selectedStar.partOfSpeech}` : ''}
                </p>
              </div>

              <div className="flex items-center gap-1">
                {speechSupported && (
                  <button
                    type="button"
                    onClick={() => speak(selectedStar.frontText)}
                    aria-label="Nghe phát âm ngôi sao"
                    className="rounded-xl border border-indigo-400/40 bg-indigo-500/20 p-2 text-indigo-200 hover:bg-indigo-500/35"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedStarId(null)}
                  aria-label="Đóng thẻ sao"
                  className="rounded-xl p-2 text-slate-400 hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <p className="mt-2 text-sm font-bold text-emerald-300">
              → {selectedStar.backText}
            </p>

            {selectedStar.exampleSentence && (
              <p className="mt-1.5 line-clamp-2 rounded-xl border border-white/10 bg-slate-800/75 px-3 py-2 text-xs italic text-slate-300">
                &ldquo;{selectedStar.exampleSentence}&rdquo;
              </p>
            )}

            <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
              <span className="truncate">Bộ thẻ: {selectedStar.deckTitle}</span>
              <Link
                href={`/flashcards/${selectedStar.deckId}`}
                className="shrink-0 font-bold text-sky-300 hover:underline"
              >
                Mở bộ thẻ →
              </Link>
            </div>

            {/* Instant 4-button SRS Rating right inside Space */}
            <div className="mt-3 border-t border-white/10 pt-3">
              <p className="mb-2 flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                <span>Đánh giá nhớ ngay ({srsPrefs.schedulerMode.toUpperCase()})</span>
                <Compass className="h-3 w-3 text-emerald-400" />
              </p>
              <div className="grid grid-cols-4 gap-1.5">
                {(
                  [
                    { r: 'again', label: 'Quên', cls: 'border-rose-400/40 bg-rose-500/20 text-rose-200 hover:bg-rose-500/35' },
                    { r: 'hard', label: 'Khó', cls: 'border-amber-400/40 bg-amber-500/20 text-amber-200 hover:bg-amber-500/35' },
                    { r: 'good', label: 'Tốt', cls: 'border-emerald-400/40 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/35' },
                    { r: 'easy', label: 'Dễ', cls: 'border-sky-400/40 bg-sky-500/20 text-sky-200 hover:bg-sky-500/35' },
                  ] as const
                ).map((btn) => (
                  <button
                    key={btn.r}
                    type="button"
                    disabled={ratingBusy}
                    onClick={() => void handleRateStar(btn.r)}
                    className={`rounded-xl border px-1.5 py-1.5 text-center transition disabled:opacity-50 ${btn.cls}`}
                  >
                    <span className="block text-[11px] font-extrabold">
                      {btn.label}
                    </span>
                    <span className="block text-[9.5px] opacity-85">
                      {ratingPreviews?.[btn.r] ?? ''}
                    </span>
                  </button>
                ))}
              </div>
              {ratingToast && (
                <p className="mt-2 text-[11px] font-semibold text-emerald-300">
                  {ratingToast}
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
