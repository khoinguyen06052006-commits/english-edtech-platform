'use client';

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import Link from 'next/link';
import * as THREE from 'three';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  CloudOff,
  Compass,
  Cpu,
  Layers,
  Loader2,
  RotateCcw,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import type { GalaxyStarPayload } from '@/app/api/galaxy/stars/route';
import { StudyRating } from '@/core/entities/flashcard.entity';
import { calculateSM2 } from '@/core/services/sm2-algorithm.service';
import {
  buildPalaceFloorLayout,
  detectCurrentPalaceZone,
  PALACE_CEILING_HEIGHT,
  PALACE_CORRIDOR_HALF_WIDTH,
  PALACE_EYE_HEIGHT,
  PALACE_HUB_RADIUS,
  PALACE_ROOM_DISTANCE,
  PALACE_ROOM_RADIUS,
  PALACE_ROOMS,
  PalaceLocusSlot,
  PalaceRoomSpec,
  resolvePalaceMemoryTier,
  resolvePalaceMovement,
} from '@/domain/palace/palace-layout';
import {
  loadSrsPreferences,
  previewFsrsRatings,
  saveLocalFsrsShadowRecord,
} from '@/domain/srs/fsrs-engine';
import {
  enqueueOfflineCardReview,
  getAllFromVaultStore,
  OfflineCardRecord,
  OfflineDeckRecord,
} from '@/lib/offline/offline-vault';
import { submitCardReviewWithFsrsAction } from '@/presentation/actions/flashcard.actions';
import { useAccentPreference } from '@/presentation/components/providers/AccentPreferenceProvider';
import { useSpeech } from '@/presentation/hooks/useSpeech';
import { MindmapBranchId } from '@/shared/constants/vocabulary-tree-taxonomy';

interface BurstEffect {
  group: THREE.Group;
  ring: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
  points: THREE.Points;
  pointsMat: THREE.PointsMaterial;
  velocities: Float32Array;
  age: number;
  duration: number;
}

interface LocusRuntimeEntry {
  slot: PalaceLocusSlot;
  mesh: THREE.Mesh;
  material: THREE.MeshStandardMaterial;
  baseY: number;
  dustPoints?: THREE.Points;
}

function normalizeAngleDelta(from: number, to: number): number {
  let diff = to - from;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

function createRoomPlaqueTexture(
  room: PalaceRoomSpec,
  brightnessPct: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 148;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Deep Aurora glass plaque background
    const grad = ctx.createLinearGradient(0, 0, 512, 148);
    grad.addColorStop(0, '#0f172a');
    grad.addColorStop(0.5, '#1e293b');
    grad.addColorStop(1, '#0f172a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 148);

    // Glowing border
    ctx.strokeStyle = room.secondaryHex;
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 496, 132);

    // Accent bar
    ctx.fillStyle = room.accentHex;
    ctx.fillRect(16, 16, 10, 116);

    // Room title (crisp Vietnamese text)
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 32px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${room.emoji}  ${room.shortTitle}`, 44, 58);

    // Subtitle + illumination ratio
    ctx.fillStyle = room.secondaryHex;
    ctx.font = '600 22px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillText(`PHÒNG ${room.index + 1} · ĐỘ SÁNG ${brightnessPct}%`, 44, 106);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function disposeObjectTree(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry && typeof mesh.geometry.dispose === 'function') {
      mesh.geometry.dispose();
    }
    const mat = mesh.material;
    if (Array.isArray(mat)) {
      for (const m of mat) {
        disposeMaterialTextures(m);
        m.dispose();
      }
    } else if (mat) {
      disposeMaterialTextures(mat);
      mat.dispose();
    }
  });
}

function disposeMaterialTextures(mat: THREE.Material): void {
  const rec = mat as unknown as Record<string, unknown>;
  for (const key of ['map', 'emissiveMap', 'alphaMap', 'normalMap', 'roughnessMap']) {
    const val = rec[key];
    if (val && typeof (val as THREE.Texture).dispose === 'function') {
      (val as THREE.Texture).dispose();
    }
  }
}

function mapOfflineBranch(slug: string): MindmapBranchId {
  const s = slug.toLowerCase();
  if (/(fruit|food|animal|nature|weather|plant)/.test(s)) return 'nature-food';
  if (/(body|health|emotion|family|medical)/.test(s)) return 'human-health';
  if (/(home|house|cloth|routine|hobby)/.test(s)) return 'home-lifestyle';
  if (/(city|travel|airport|hotel|shop)/.test(s)) return 'city-travel';
  if (/(job|career|business|office|finance|toeic)/.test(s)) return 'career-business';
  if (/(tech|art|music|sport|media)/.test(s)) return 'tech-arts';
  if (/(science|law|history|education|ielts|academic)/.test(s)) return 'society-science';
  return 'grammar-idioms';
}

export function MemoryPalace3D({
  userDisplayName,
}: {
  userDisplayName: string;
}) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const { accent } = useAccentPreference();
  const { speak, isSupported: speechSupported } = useSpeech({
    lang: accent,
    rate: 0.9,
  });

  // Data & state
  const [rawCards, setRawCards] = useState<GalaxyStarPayload[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [offlineMode, setOfflineMode] = useState(false);

  const [floor, setFloor] = useState(1);
  const [gpuSaver, setGpuSaver] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [sceneKey, setSceneKey] = useState(0);

  // Selection & review state
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [hoveredCard, setHoveredCard] = useState<GalaxyStarPayload | null>(null);
  const [ratingBusy, setRatingBusy] = useState(false);
  const [ratingToast, setRatingToast] = useState<string | null>(null);
  const [srsPrefs, setSrsPrefs] = useState(() => loadSrsPreferences());

  // Live player telemetry for Mini-map & Zone indicator (throttled ~12fps updates)
  const [playerHud, setPlayerHud] = useState<{
    x: number;
    z: number;
    yaw: number;
    zoneLabel: string;
    activeBranchId: MindmapBranchId | null;
  }>({
    x: 0,
    z: 2.2,
    yaw: 0,
    zoneLabel: '🏛️ Sảnh Cực Quang Trung Tâm',
    activeBranchId: null,
  });

  // Refs shared with the Three.js loop
  const gpuSaverRef = useRef(gpuSaver);
  gpuSaverRef.current = gpuSaver;

  const cameraStateRef = useRef({
    x: 0,
    z: 2.2,
    yaw: 0,
    pitch: -0.04,
    flying: false,
    targetX: 0,
    targetZ: 2.2,
    targetYaw: 0,
    targetPitch: -0.04,
  });

  const keysRef = useRef({
    forward: false,
    backward: false,
    left: false,
    right: false,
  });

  const locusMapRef = useRef<Map<string, LocusRuntimeEntry>>(new Map());
  const locusMeshesRef = useRef<THREE.Mesh[]>([]);
  const burstsRef = useRef<BurstEffect[]>([]);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const lociGroupRef = useRef<THREE.Group | null>(null);
  const plaqueMaterialsRef = useRef<Map<MindmapBranchId, THREE.MeshBasicMaterial>>(
    new Map()
  );
  const roomRingMaterialsRef = useRef<Map<MindmapBranchId, THREE.MeshBasicMaterial>>(
    new Map()
  );

  // Load cards from /api/galaxy/stars (with IndexedDB Offline Vault fallback)
  useEffect(() => {
    setSrsPrefs(loadSrsPreferences());
    let active = true;

    async function loadCards() {
      setLoading(true);
      setLoadError(null);
      try {
        const res = await fetch('/api/galaxy/stars', { cache: 'no-store' });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const json = (await res.json()) as { stars?: GalaxyStarPayload[] };
        if (active) {
          setRawCards(json.stars ?? []);
          setOfflineMode(false);
          setLoading(false);
        }
      } catch {
        // Try Offline IndexedDB Vault fallback
        try {
          const [cards, decks] = await Promise.all([
            getAllFromVaultStore<OfflineCardRecord>('curriculum_cards'),
            getAllFromVaultStore<OfflineDeckRecord>('curriculum_decks'),
          ]);
          const deckMap = new Map(decks.map((d) => [d.id, d]));
          const mapped: GalaxyStarPayload[] = cards.map((c) => {
            const d = deckMap.get(c.deckId);
            return {
              id: c.id,
              deckId: c.deckId,
              deckTitle: d?.title ?? 'Offline Deck',
              branchId: mapOfflineBranch(d?.slug ?? c.deckId),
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
          if (active) {
            setRawCards(mapped);
            setOfflineMode(true);
            setLoading(false);
            if (mapped.length === 0) {
              setLoadError(
                'Không thể tải dữ liệu trực tuyến và Két sắt ngoại tuyến chưa có thẻ nào.'
              );
            }
          }
        } catch {
          if (active) {
            setLoadError('Không thể tải dữ liệu Lâu đài Trí nhớ.');
            setLoading(false);
          }
        }
      }
    }

    void loadCards();
    return () => {
      active = false;
    };
  }, []);

  // Deterministic floor layout
  const layout = useMemo(
    () => buildPalaceFloorLayout(rawCards, floor),
    [rawCards, floor]
  );

  const selectedCard = useMemo(
    () => rawCards.find((c) => c.id === selectedCardId) ?? null,
    [rawCards, selectedCardId]
  );

  const palaceTotals = useMemo(() => {
    let mastered = 0;
    let due = 0;
    let total = 0;
    for (const room of PALACE_ROOMS) {
      const m = layout.metricsByBranch[room.branchId];
      if (!m) continue;
      mastered += m.masteredCount;
      due += m.dueCount;
      total += m.totalInBranch;
    }
    const overallPct =
      total > 0 ? Math.round(((mastered + due * 0.35) / total) * 100) : 0;
    return { mastered, due, total, overallPct };
  }, [layout.metricsByBranch]);

  // Smooth camera glide to any room or central hub
  const flyToRoom = useCallback((room: PalaceRoomSpec | null) => {
    const cam = cameraStateRef.current;
    if (!room) {
      cam.targetX = 0;
      cam.targetZ = 2.2;
      cam.targetYaw = 0;
      cam.targetPitch = -0.04;
      cam.flying = true;
      return;
    }
    cam.targetX = room.spawnX;
    cam.targetZ = room.spawnZ;
    cam.targetYaw = room.spawnYaw;
    cam.targetPitch = -0.05;
    cam.flying = true;
  }, []);

  // Trigger particle burst + pulse ring in 3D space when user rates Good / Easy
  const spawnIlluminationBurst = useCallback((cardId: string) => {
    const scene = sceneRef.current;
    const entry = locusMapRef.current.get(cardId);
    if (!scene || !entry) return;

    const origin = entry.mesh.position.clone();
    const group = new THREE.Group();
    group.position.copy(origin);

    const ringGeo = new THREE.RingGeometry(0.18, 0.32, 28);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    group.add(ring);

    const particleCount = gpuSaverRef.current ? 14 : 34;
    const positions = new Float32Array(particleCount * 3);
    const velocities = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i += 1) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI;
      const speed = 1.4 + Math.random() * 2.1;
      velocities[i * 3] = Math.sin(phi) * Math.cos(theta) * speed;
      velocities[i * 3 + 1] = Math.abs(Math.cos(phi)) * speed + 0.6;
      velocities[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * speed;
    }
    const ptsGeo = new THREE.BufferGeometry();
    ptsGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const pointsMat = new THREE.PointsMaterial({
      color: 0xfde047,
      size: 0.14,
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const points = new THREE.Points(ptsGeo, pointsMat);
    group.add(points);

    scene.add(group);
    burstsRef.current.push({
      group,
      ring,
      ringMat,
      points,
      pointsMat,
      velocities,
      age: 0,
      duration: 1.35,
    });
  }, []);

  // =========================================================================
  // 1. THREE.JS STATIC ARCHITECTURE + MAIN ANIMATION LOOP
  // =========================================================================
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = Math.max(320, container.clientWidth);
    const height = Math.max(420, container.clientHeight);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1120);
    scene.fog = new THREE.FogExp2(0x0b1120, 0.017);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(62, width / height, 0.15, 130);
    camera.rotation.order = 'YXZ';
    camera.position.set(
      cameraStateRef.current.x,
      PALACE_EYE_HEIGHT,
      cameraStateRef.current.z
    );

    const renderer = new THREE.WebGLRenderer({
      antialias: !gpuSaverRef.current,
      powerPreference: gpuSaverRef.current ? 'low-power' : 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, gpuSaverRef.current ? 1 : 2)
    );
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Context loss / restore handlers
    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener(
      'webglcontextrestored',
      handleContextRestored
    );

    // Controlled Light Budget (Ambient + Hemisphere + 2 PointLights total -> high FPS)
    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.85);
    scene.add(hemiLight);

    const ambientLight = new THREE.AmbientLight(0x334155, 0.55);
    scene.add(ambientLight);

    const hubPointLight = new THREE.PointLight(0x38bdf8, 28, 34, 1.5);
    hubPointLight.position.set(0, 6.2, 0);
    scene.add(hubPointLight);

    const activeRoomLight = new THREE.PointLight(0x818cf8, 24, 24, 1.5);
    activeRoomLight.position.set(0, 5.2, -PALACE_ROOM_DISTANCE);
    scene.add(activeRoomLight);

    // ── Aurora Starfield Dome ──────────────────────────────────────────────
    const starCount = 520;
    const starPositions = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);
    const auroraPalette = [
      new THREE.Color(0x34d399),
      new THREE.Color(0x38bdf8),
      new THREE.Color(0xa78bfa),
      new THREE.Color(0xfde047),
      new THREE.Color(0xe2e8f0),
    ];
    for (let i = 0; i < starCount; i += 1) {
      const r = 46 + (i % 19) * 1.4;
      const theta = i * 2.3999632;
      const y = 10 + ((i * 37) % 34);
      starPositions[i * 3] = Math.cos(theta) * r;
      starPositions[i * 3 + 1] = y;
      starPositions[i * 3 + 2] = Math.sin(theta) * r;
      const col = auroraPalette[i % auroraPalette.length]!;
      starColors[i * 3] = col.r;
      starColors[i * 3 + 1] = col.g;
      starColors[i * 3 + 2] = col.b;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
    const starMat = new THREE.PointsMaterial({
      size: 0.42,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const starField = new THREE.Points(starGeo, starMat);
    scene.add(starField);

    // Overhead Aurora Ribbons
    const auroraRing1 = new THREE.Mesh(
      new THREE.TorusGeometry(19, 0.35, 10, 64),
      new THREE.MeshBasicMaterial({
        color: 0x34d399,
        transparent: true,
        opacity: 0.16,
        blending: THREE.AdditiveBlending,
      })
    );
    auroraRing1.rotation.x = Math.PI / 2.2;
    auroraRing1.position.y = 12.5;
    scene.add(auroraRing1);

    const auroraRing2 = new THREE.Mesh(
      new THREE.TorusGeometry(28, 0.45, 10, 64),
      new THREE.MeshBasicMaterial({
        color: 0x818cf8,
        transparent: true,
        opacity: 0.14,
        blending: THREE.AdditiveBlending,
      })
    );
    auroraRing2.rotation.x = Math.PI / 1.9;
    auroraRing2.rotation.y = 0.4;
    auroraRing2.position.y = 14.2;
    scene.add(auroraRing2);

    // ── Shared Architectural Materials ─────────────────────────────────────
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x111a2e,
      roughness: 0.55,
      metalness: 0.28,
    });
    const wallMat = new THREE.MeshStandardMaterial({
      color: 0x17223a,
      roughness: 0.72,
      metalness: 0.18,
    });
    const woodMat = new THREE.MeshStandardMaterial({
      color: 0x2a1f36,
      roughness: 0.78,
      metalness: 0.1,
    });
    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0x263450,
      roughness: 0.62,
      metalness: 0.25,
    });
    const bookColors = [0x10b981, 0x6366f1, 0xf59e0b, 0xec4899, 0x38bdf8];

    // ── Central Rotunda Hub ────────────────────────────────────────────────
    const hubFloor = new THREE.Mesh(
      new THREE.CylinderGeometry(PALACE_HUB_RADIUS, PALACE_HUB_RADIUS + 0.4, 0.4, 32),
      floorMat
    );
    hubFloor.position.y = -0.2;
    scene.add(hubFloor);

    const hubRing = new THREE.Mesh(
      new THREE.RingGeometry(4.2, 4.55, 48),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.42,
      })
    );
    hubRing.rotation.x = -Math.PI / 2;
    hubRing.position.y = 0.02;
    scene.add(hubRing);

    // Central Orrery Sculpture (at origin x=0, z=0)
    const orreryGroup = new THREE.Group();
    orreryGroup.position.set(0, 2.8, 0);
    const orreryCore = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.68, 1),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0ea5e9,
        emissiveIntensity: 0.9,
        roughness: 0.2,
        metalness: 0.4,
      })
    );
    orreryGroup.add(orreryCore);
    const orreryOrbit1 = new THREE.Mesh(
      new THREE.TorusGeometry(1.35, 0.04, 8, 48),
      new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.7 })
    );
    orreryOrbit1.rotation.x = Math.PI / 3;
    orreryGroup.add(orreryOrbit1);
    const orreryOrbit2 = new THREE.Mesh(
      new THREE.TorusGeometry(1.72, 0.035, 8, 48),
      new THREE.MeshBasicMaterial({ color: 0xc084fc, transparent: true, opacity: 0.65 })
    );
    orreryOrbit2.rotation.y = Math.PI / 4;
    orreryOrbit2.rotation.x = -Math.PI / 4;
    orreryGroup.add(orreryOrbit2);
    scene.add(orreryGroup);

    const orreryBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.9, 1.3, 1.0, 12),
      stoneMat
    );
    orreryBase.position.set(0, 0.5, 0);
    scene.add(orreryBase);

    // 8 Rotunda Pillars between corridors
    for (let i = 0; i < 8; i += 1) {
      const pillarAngle = (i + 0.5) * ((Math.PI * 2) / 8) - Math.PI / 2;
      const px = Math.cos(pillarAngle) * (PALACE_HUB_RADIUS - 0.5);
      const pz = Math.sin(pillarAngle) * (PALACE_HUB_RADIUS - 0.5);
      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.52, PALACE_CEILING_HEIGHT, 10),
        stoneMat
      );
      pillar.position.set(px, PALACE_CEILING_HEIGHT / 2, pz);
      scene.add(pillar);
    }

    // ── 8 Radial Corridors + 8 Themed Rooms + Procedural Furniture ─────────
    plaqueMaterialsRef.current.clear();
    roomRingMaterialsRef.current.clear();

    const corridorLen =
      PALACE_ROOM_DISTANCE - PALACE_HUB_RADIUS - PALACE_ROOM_RADIUS + 3.2;
    const corridorGeo = new THREE.BoxGeometry(
      corridorLen,
      0.32,
      PALACE_CORRIDOR_HALF_WIDTH * 2
    );
    const pedestalBaseGeo = new THREE.CylinderGeometry(0.46, 0.58, 1.15, 8);
    const pedestalRimGeo = new THREE.CylinderGeometry(0.48, 0.48, 0.08, 12);

    for (const room of PALACE_ROOMS) {
      const roomAccentColor = new THREE.Color(room.accentHex);
      const roomSecondaryColor = new THREE.Color(room.secondaryHex);

      // 1) Radial Corridor Floor + Glowing Guide Strip
      const corridorMidDist =
        (PALACE_HUB_RADIUS + (PALACE_ROOM_DISTANCE - PALACE_ROOM_RADIUS)) / 2;
      const corridorGroup = new THREE.Group();
      corridorGroup.position.set(
        Math.cos(room.angle) * corridorMidDist,
        0,
        Math.sin(room.angle) * corridorMidDist
      );
      corridorGroup.rotation.y = -room.angle;

      const corridorFloor = new THREE.Mesh(corridorGeo, floorMat);
      corridorFloor.position.y = -0.16;
      corridorGroup.add(corridorFloor);

      const guideStrip = new THREE.Mesh(
        new THREE.PlaneGeometry(corridorLen + 2.2, 0.24),
        new THREE.MeshBasicMaterial({
          color: roomSecondaryColor,
          transparent: true,
          opacity: 0.45,
          side: THREE.DoubleSide,
        })
      );
      guideStrip.rotation.x = -Math.PI / 2;
      guideStrip.position.y = 0.025;
      corridorGroup.add(guideStrip);
      scene.add(corridorGroup);

      // 2) Entrance Archway + Crisp Vietnamese CanvasTexture Plaque
      const archGroup = new THREE.Group();
      archGroup.position.set(room.archX, 0, room.archZ);
      archGroup.rotation.y = -room.angle;

      const archColGeo = new THREE.BoxGeometry(0.55, 4.9, 0.55);
      const leftCol = new THREE.Mesh(archColGeo, stoneMat);
      leftCol.position.set(0, 2.45, -PALACE_CORRIDOR_HALF_WIDTH);
      archGroup.add(leftCol);

      const rightCol = new THREE.Mesh(archColGeo, stoneMat);
      rightCol.position.set(0, 2.45, PALACE_CORRIDOR_HALF_WIDTH);
      archGroup.add(rightCol);

      const lintel = new THREE.Mesh(
        new THREE.BoxGeometry(0.68, 0.45, PALACE_CORRIDOR_HALF_WIDTH * 2 + 0.8),
        new THREE.MeshStandardMaterial({
          color: 0x1e293b,
          emissive: roomAccentColor,
          emissiveIntensity: 0.35,
          roughness: 0.4,
        })
      );
      lintel.position.set(0, 5.0, 0);
      archGroup.add(lintel);

      const plaqueTex = createRoomPlaqueTexture(room, 0);
      const plaqueMat = new THREE.MeshBasicMaterial({
        map: plaqueTex,
        side: THREE.DoubleSide,
      });
      plaqueMaterialsRef.current.set(room.branchId, plaqueMat);

      const plaqueMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(3.8, 1.1),
        plaqueMat
      );
      // Orient inward toward central Rotunda so it reads cleanly when approaching
      plaqueMesh.position.set(-0.42, 4.15, 0);
      plaqueMesh.rotation.y = -Math.PI / 2;
      archGroup.add(plaqueMesh);
      scene.add(archGroup);

      // 3) Themed Octagonal Room Structure
      const roomGroup = new THREE.Group();
      roomGroup.position.set(room.centerX, 0, room.centerZ);
      roomGroup.rotation.y = -room.angle;

      const chamberFloor = new THREE.Mesh(
        new THREE.CylinderGeometry(PALACE_ROOM_RADIUS, PALACE_ROOM_RADIUS + 0.3, 0.4, 16),
        floorMat
      );
      chamberFloor.position.y = -0.2;
      roomGroup.add(chamberFloor);

      // Floor illumination ring (opacity boosts as user masters more cards in room)
      const roomGlowRingMat = new THREE.MeshBasicMaterial({
        color: roomSecondaryColor,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.25,
      });
      roomRingMaterialsRef.current.set(room.branchId, roomGlowRingMat);
      const roomGlowRing = new THREE.Mesh(
        new THREE.RingGeometry(2.6, 2.95, 32),
        roomGlowRingMat
      );
      roomGlowRing.rotation.x = -Math.PI / 2;
      roomGlowRing.position.y = 0.03;
      roomGroup.add(roomGlowRing);

      // Curved perimeter wall panels (leave front entrance opening near localAngle = PI)
      const segments = 12;
      for (let s = 0; s < segments; s += 1) {
        const segAngle = (s / segments) * Math.PI * 2;
        // Skip entrance facing -localX (angle ~ PI)
        if (Math.abs(normalizeAngleDelta(segAngle, Math.PI)) < 0.45) {
          continue;
        }
        const wx = Math.cos(segAngle) * (PALACE_ROOM_RADIUS - 0.25);
        const wz = Math.sin(segAngle) * (PALACE_ROOM_RADIUS - 0.25);
        const panel = new THREE.Mesh(
          new THREE.BoxGeometry(0.45, 5.4, 4.35),
          wallMat
        );
        panel.position.set(wx, 2.7, wz);
        panel.rotation.y = -segAngle;
        roomGroup.add(panel);

        // Glowing vertical aurora accent pilaster
        const strip = new THREE.Mesh(
          new THREE.BoxGeometry(0.12, 4.6, 0.14),
          new THREE.MeshBasicMaterial({
            color: roomSecondaryColor,
            transparent: true,
            opacity: 0.45,
          })
        );
        strip.position.set(
          Math.cos(segAngle) * (PALACE_ROOM_RADIUS - 0.55),
          2.6,
          Math.sin(segAngle) * (PALACE_ROOM_RADIUS - 0.55)
        );
        roomGroup.add(strip);
      }

      // 4) Procedural Furniture inside each chamber:
      // 4a) 10 Perimeter Glowing Stone Pedestals (matching first 10 loci templates)
      const rimMat = new THREE.MeshBasicMaterial({
        color: roomSecondaryColor,
        transparent: true,
        opacity: 0.6,
      });
      for (let p = 0; p < 10; p += 1) {
        const t = p / 9;
        const a = -Math.PI * 0.68 + t * Math.PI * 1.36;
        const px = Math.cos(a) * 5.95;
        const pz = Math.sin(a) * 5.95;
        const ped = new THREE.Mesh(pedestalBaseGeo, stoneMat);
        ped.position.set(px, 0.575, pz);
        roomGroup.add(ped);

        const rim = new THREE.Mesh(pedestalRimGeo, rimMat);
        rim.position.set(px, 1.18, pz);
        roomGroup.add(rim);
      }

      // 4b) Twin Bookshelves (left & right walls) with colorful procedural book blocks
      for (const side of [-1, 1]) {
        const shelfGroup = new THREE.Group();
        shelfGroup.position.set(-1.2, 0, side * 6.95);
        const frame = new THREE.Mesh(
          new THREE.BoxGeometry(3.4, 3.2, 0.52),
          woodMat
        );
        frame.position.y = 1.6;
        shelfGroup.add(frame);

        for (let row = 0; row < 3; row += 1) {
          for (let b = 0; b < 5; b += 1) {
            const bookMesh = new THREE.Mesh(
              new THREE.BoxGeometry(0.45, 0.36, 0.36),
              new THREE.MeshStandardMaterial({
                color: bookColors[(room.index + row + b) % bookColors.length]!,
                roughness: 0.65,
              })
            );
            bookMesh.position.set(-1.1 + b * 0.55, 0.65 + row * 0.9, -side * 0.14);
            shelfGroup.add(bookMesh);
          }
        }
        roomGroup.add(shelfGroup);
      }

      // 4c) Twin Lamp Study Tables mid-room
      for (const side of [-1, 1]) {
        const tableGroup = new THREE.Group();
        tableGroup.position.set(2.45, 0, side * 3.05);
        tableGroup.rotation.y = side * -0.45;
        const top = new THREE.Mesh(
          new THREE.BoxGeometry(2.3, 0.12, 0.95),
          woodMat
        );
        top.position.y = 0.92;
        tableGroup.add(top);

        for (const lx of [-0.95, 0.95]) {
          for (const lz of [-0.35, 0.35]) {
            const leg = new THREE.Mesh(
              new THREE.BoxGeometry(0.1, 0.92, 0.1),
              stoneMat
            );
            leg.position.set(lx, 0.46, lz);
            tableGroup.add(leg);
          }
        }
        // Small warm lamp dome on corner of table
        const lamp = new THREE.Mesh(
          new THREE.ConeGeometry(0.2, 0.28, 8),
          new THREE.MeshBasicMaterial({
            color: 0xfde68a,
            transparent: true,
            opacity: 0.78,
          })
        );
        lamp.position.set(-0.85, 1.15, 0);
        tableGroup.add(lamp);
        roomGroup.add(tableGroup);
      }

      // 4d) Unique Procedural Room Centerpiece Dais
      const dais = new THREE.Mesh(
        new THREE.CylinderGeometry(1.15, 1.45, 0.35, 12),
        stoneMat
      );
      dais.position.set(0.4, 0.18, 0);
      roomGroup.add(dais);

      const centerpieceMat = new THREE.MeshStandardMaterial({
        color: roomSecondaryColor,
        emissive: roomAccentColor,
        emissiveIntensity: 0.55,
        roughness: 0.3,
        metalness: 0.35,
      });

      let centerpiece: THREE.Mesh;
      if (room.index % 4 === 0) {
        centerpiece = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.55, 0),
          centerpieceMat
        );
      } else if (room.index % 4 === 1) {
        centerpiece = new THREE.Mesh(
          new THREE.TorusKnotGeometry(0.42, 0.12, 48, 8),
          centerpieceMat
        );
      } else if (room.index % 4 === 2) {
        centerpiece = new THREE.Mesh(
          new THREE.ConeGeometry(0.5, 1.2, 6),
          centerpieceMat
        );
      } else {
        centerpiece = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.58, 0),
          centerpieceMat
        );
      }
      centerpiece.position.set(0.4, 1.25, 0);
      roomGroup.add(centerpiece);

      scene.add(roomGroup);
    }

    // Container group for dynamic Floor Loci meshes
    const lociGroup = new THREE.Group();
    scene.add(lociGroup);
    lociGroupRef.current = lociGroup;

    // ── Input Handlers (Drag Look + Click Raycast + Keyboard WASD) ─────────
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let pointerDown = false;
    let pointerMoved = false;
    let lastClientX = 0;
    let lastClientY = 0;
    let lastHoverId: string | null = null;

    const pickLocusAtClient = (clientX: number, clientY: number): PalaceLocusSlot | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(locusMeshesRef.current, false);
      if (hits.length > 0) {
        const slot = hits[0]!.object.userData.slot as PalaceLocusSlot | undefined;
        return slot ?? null;
      }
      return null;
    };

    const handlePointerDown = (e: PointerEvent) => {
      pointerDown = true;
      pointerMoved = false;
      lastClientX = e.clientX;
      lastClientY = e.clientY;
      cameraStateRef.current.flying = false;
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (pointerDown) {
        const dx = e.clientX - lastClientX;
        const dy = e.clientY - lastClientY;
        if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
          pointerMoved = true;
        }
        cameraStateRef.current.yaw -= dx * 0.0048;
        cameraStateRef.current.pitch = Math.max(
          -0.68,
          Math.min(0.62, cameraStateRef.current.pitch - dy * 0.0042)
        );
        lastClientX = e.clientX;
        lastClientY = e.clientY;
        renderer.domElement.style.cursor = 'grabbing';
        return;
      }

      // Hover highlight raycast on desktop
      if (e.pointerType === 'mouse') {
        const hit = pickLocusAtClient(e.clientX, e.clientY);
        const nextId = hit?.card.id ?? null;
        if (nextId !== lastHoverId) {
          lastHoverId = nextId;
          setHoveredCard(hit?.card ?? null);
          renderer.domElement.style.cursor = hit ? 'pointer' : 'grab';
        }
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (pointerDown && !pointerMoved) {
        const hit = pickLocusAtClient(e.clientX, e.clientY);
        if (hit) {
          setSelectedCardId(hit.card.id);
          setRatingToast(null);
        }
      }
      pointerDown = false;
      renderer.domElement.style.cursor = lastHoverId ? 'pointer' : 'grab';
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const code = e.code;
      if (code === 'KeyW' || code === 'ArrowUp') {
        keysRef.current.forward = true;
        cameraStateRef.current.flying = false;
      } else if (code === 'KeyS' || code === 'ArrowDown') {
        keysRef.current.backward = true;
        cameraStateRef.current.flying = false;
      } else if (code === 'KeyA' || code === 'ArrowLeft') {
        keysRef.current.left = true;
        cameraStateRef.current.flying = false;
      } else if (code === 'KeyD' || code === 'ArrowRight') {
        keysRef.current.right = true;
        cameraStateRef.current.flying = false;
      } else if (code === 'Escape') {
        setSelectedCardId(null);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const code = e.code;
      if (code === 'KeyW' || code === 'ArrowUp') keysRef.current.forward = false;
      else if (code === 'KeyS' || code === 'ArrowDown') keysRef.current.backward = false;
      else if (code === 'KeyA' || code === 'ArrowLeft') keysRef.current.left = false;
      else if (code === 'KeyD' || code === 'ArrowRight') keysRef.current.right = false;
    };

    const handleResize = () => {
      if (!mountRef.current) return;
      const w = Math.max(320, mountRef.current.clientWidth);
      const h = Math.max(420, mountRef.current.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    renderer.domElement.style.cursor = 'grab';
    renderer.domElement.style.touchAction = 'none';
    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('resize', handleResize);

    // ── Main Render Loop (~60fps) ──────────────────────────────────────────
    let rafId = 0;
    let prevTime = performance.now();
    let lastHudSync = 0;

    const animate = (now: number) => {
      rafId = window.requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - prevTime) / 1000);
      prevTime = now;
      const elapsed = now * 0.001;

      const camState = cameraStateRef.current;

      // 1. Camera glide lerp OR WASD manual movement
      if (camState.flying) {
        const lerpRate = Math.min(1, dt * 4.5);
        camState.x += (camState.targetX - camState.x) * lerpRate;
        camState.z += (camState.targetZ - camState.z) * lerpRate;
        camState.yaw += normalizeAngleDelta(camState.yaw, camState.targetYaw) * lerpRate;
        camState.pitch += (camState.targetPitch - camState.pitch) * lerpRate;

        if (
          Math.hypot(camState.targetX - camState.x, camState.targetZ - camState.z) < 0.08 &&
          Math.abs(normalizeAngleDelta(camState.yaw, camState.targetYaw)) < 0.02
        ) {
          camState.x = camState.targetX;
          camState.z = camState.targetZ;
          camState.yaw = camState.targetYaw;
          camState.flying = false;
        }
      } else {
        const moveForward =
          (keysRef.current.forward ? 1 : 0) - (keysRef.current.backward ? 1 : 0);
        const moveStrafe =
          (keysRef.current.right ? 1 : 0) - (keysRef.current.left ? 1 : 0);

        if (moveForward !== 0 || moveStrafe !== 0) {
          const speed = 7.4 * dt;
          const forwardX = -Math.sin(camState.yaw);
          const forwardZ = -Math.cos(camState.yaw);
          const rightX = Math.cos(camState.yaw);
          const rightZ = -Math.sin(camState.yaw);

          const len = Math.hypot(moveForward, moveStrafe) || 1;
          const vx = ((forwardX * moveForward + rightX * moveStrafe) / len) * speed;
          const vz = ((forwardZ * moveForward + rightZ * moveStrafe) / len) * speed;

          const resolved = resolvePalaceMovement(
            camState.x,
            camState.z,
            camState.x + vx,
            camState.z + vz
          );
          camState.x = resolved.x;
          camState.z = resolved.z;
        }
      }

      camera.position.set(camState.x, PALACE_EYE_HEIGHT, camState.z);
      camera.rotation.set(camState.pitch, camState.yaw, 0, 'YXZ');

      // 2. Move the single dynamic room PointLight to nearest room
      let nearestRoom = PALACE_ROOMS[0]!;
      let nearestDist = Number.POSITIVE_INFINITY;
      for (const room of PALACE_ROOMS) {
        const d = Math.hypot(camState.x - room.centerX, camState.z - room.centerZ);
        if (d < nearestDist) {
          nearestDist = d;
          nearestRoom = room;
        }
      }
      activeRoomLight.position.set(nearestRoom.centerX, 5.4, nearestRoom.centerZ);
      activeRoomLight.color.set(nearestRoom.secondaryHex);

      // 3. Subtle ambient rotation of Hub Orrery & Aurora Ribbons
      orreryCore.rotation.y = elapsed * 0.45;
      orreryOrbit1.rotation.z = elapsed * 0.55;
      orreryOrbit2.rotation.z = -elapsed * 0.4;
      if (!gpuSaverRef.current) {
        auroraRing1.rotation.z = elapsed * 0.06;
        auroraRing2.rotation.z = -elapsed * 0.04;
        starField.rotation.y = elapsed * 0.008;
      }

      // 4. Animate Locus Objects according to FSRS/SM-2 state
      locusMapRef.current.forEach((entry) => {
        const { slot, mesh, material, baseY, dustPoints } = entry;
        const isHovered = lastHoverId === slot.card.id;

        if (slot.memoryTier === 'mastered') {
          mesh.position.y = baseY + Math.sin(elapsed * 1.9 + slot.phase) * 0.09;
          mesh.rotation.y = elapsed * 0.65 + slot.phase;
          material.emissiveIntensity = isHovered ? 1.45 : 0.88;
        } else if (slot.memoryTier === 'due') {
          mesh.position.y = baseY + Math.sin(elapsed * 1.1 + slot.phase) * 0.05;
          mesh.rotation.y = elapsed * 0.28 + slot.phase;
          const flicker = 0.42 + 0.42 * Math.sin(elapsed * 5.2 + slot.phase * 3);
          material.emissiveIntensity = isHovered ? 1.35 : flicker;
          if (dustPoints) {
            dustPoints.visible = !gpuSaverRef.current;
            if (!gpuSaverRef.current) {
              dustPoints.rotation.y = -elapsed * 0.45 + slot.phase;
            }
          }
        } else {
          mesh.position.y = baseY + Math.sin(elapsed * 0.8 + slot.phase) * 0.03;
          mesh.rotation.y = elapsed * 0.18 + slot.phase;
          material.emissiveIntensity = isHovered ? 0.95 : 0.28;
        }
      });

      // 5. Update Illumination Particle Bursts (when rating Good/Easy)
      for (let i = burstsRef.current.length - 1; i >= 0; i -= 1) {
        const b = burstsRef.current[i]!;
        b.age += dt;
        const progress = b.age / b.duration;
        if (progress >= 1) {
          scene.remove(b.group);
          disposeObjectTree(b.group);
          burstsRef.current.splice(i, 1);
          continue;
        }
        const scale = 1 + progress * 7.5;
        b.ring.scale.set(scale, scale, 1);
        b.ringMat.opacity = Math.max(0, 1 - progress);

        const posAttr = b.points.geometry.getAttribute('position') as THREE.BufferAttribute;
        const arr = posAttr.array as Float32Array;
        for (let k = 0; k < arr.length; k += 3) {
          arr[k] = arr[k]! + b.velocities[k]! * dt;
          arr[k + 1] = arr[k + 1]! + b.velocities[k + 1]! * dt;
          arr[k + 2] = arr[k + 2]! + b.velocities[k + 2]! * dt;
          b.velocities[k + 1] = b.velocities[k + 1]! - 1.2 * dt;
        }
        posAttr.needsUpdate = true;
        b.pointsMat.opacity = Math.max(0, 1 - progress * 1.05);
      }

      // 6. Sync React Mini-map HUD ~10 times/sec (zero per-frame React overhead)
      if (now - lastHudSync > 100) {
        lastHudSync = now;
        const zone = detectCurrentPalaceZone(camState.x, camState.z);
        setPlayerHud({
          x: camState.x,
          z: camState.z,
          yaw: camState.yaw,
          zoneLabel:
            zone.type === 'hub'
              ? '🏛️ Sảnh Cực Quang Trung Tâm'
              : `${zone.room.emoji} Phòng ${zone.room.index + 1}: ${zone.room.shortTitle}`,
          activeBranchId: zone.type === 'room' ? zone.room.branchId : null,
        });
      }

      renderer.render(scene, camera);
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener(
        'webglcontextrestored',
        handleContextRestored
      );
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('resize', handleResize);

      // Dispose all active bursts & full scene resources
      for (const b of burstsRef.current) {
        scene.remove(b.group);
        disposeObjectTree(b.group);
      }
      burstsRef.current = [];
      locusMapRef.current.clear();
      locusMeshesRef.current = [];
      plaqueMaterialsRef.current.clear();
      roomRingMaterialsRef.current.clear();

      disposeObjectTree(scene);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      sceneRef.current = null;
      rendererRef.current = null;
      lociGroupRef.current = null;
    };
  }, [sceneKey]);

  // =========================================================================
  // 2. REACT TO GPU SAVER TOGGLE (adjust pixelRatio live)
  // =========================================================================
  useEffect(() => {
    const renderer = rendererRef.current;
    if (!renderer) return;
    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, gpuSaver ? 1 : 2)
    );
  }, [gpuSaver]);

  // =========================================================================
  // 3. SYNC LOCUS OBJECTS + ROOM PLAQUES + FLOOR LIGHTING WHEN LAYOUT CHANGES
  // =========================================================================
  useEffect(() => {
    const lociGroup = lociGroupRef.current;
    if (!lociGroup) return;

    // Dispose previous floor's locus meshes cleanly
    while (lociGroup.children.length > 0) {
      const child = lociGroup.children[0]!;
      lociGroup.remove(child);
      disposeObjectTree(child);
    }
    locusMapRef.current.clear();
    locusMeshesRef.current = [];

    // Shared geometries for this floor batch (each mesh uses its own clone or shared geo -> dispose via group)
    const createShapeGeo = (shape: PalaceLocusSlot['shape']): THREE.BufferGeometry => {
      switch (shape) {
        case 'orb':
          return new THREE.SphereGeometry(0.3, 16, 12);
        case 'lantern':
          return new THREE.CylinderGeometry(0.16, 0.22, 0.44, 8);
        case 'book':
          return new THREE.BoxGeometry(0.42, 0.11, 0.3);
        case 'prism':
        default:
          return new THREE.OctahedronGeometry(0.32, 0);
      }
    };

    for (const slot of layout.slots) {
      const geo = createShapeGeo(slot.shape);

      let colorHex = 0x38bdf8;
      let emissiveHex = 0x0284c7;
      let emissiveIntensity = 0.28;

      if (slot.memoryTier === 'mastered') {
        colorHex = 0xfef08a;
        emissiveHex = 0x10b981;
        emissiveIntensity = 0.88;
      } else if (slot.memoryTier === 'due') {
        colorHex = 0xfbbf24;
        emissiveHex = 0xd97706;
        emissiveIntensity = 0.65;
      }

      const mat = new THREE.MeshStandardMaterial({
        color: colorHex,
        emissive: emissiveHex,
        emissiveIntensity,
        roughness: 0.25,
        metalness: 0.32,
      });

      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(slot.x, slot.y, slot.z);
      if (slot.shape === 'book') {
        mesh.rotation.z = 0.22;
      }
      mesh.userData.slot = slot;
      mesh.userData.cardId = slot.card.id;
      lociGroup.add(mesh);
      locusMeshesRef.current.push(mesh);

      // Add subtle floating dust halo around due / fading cards
      let dustPoints: THREE.Points | undefined;
      if (slot.memoryTier === 'due') {
        const dustCount = 10;
        const dustPos = new Float32Array(dustCount * 3);
        for (let d = 0; d < dustCount; d += 1) {
          const a = (d / dustCount) * Math.PI * 2;
          const r = 0.52 + (d % 3) * 0.1;
          dustPos[d * 3] = Math.cos(a) * r;
          dustPos[d * 3 + 1] = ((d % 3) - 1) * 0.22;
          dustPos[d * 3 + 2] = Math.sin(a) * r;
        }
        const dustGeo = new THREE.BufferGeometry();
        dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
        const dustMat = new THREE.PointsMaterial({
          color: 0xfbbf24,
          size: 0.08,
          transparent: true,
          opacity: 0.65,
          depthWrite: false,
        });
        dustPoints = new THREE.Points(dustGeo, dustMat);
        dustPoints.position.set(slot.x, slot.y, slot.z);
        dustPoints.visible = !gpuSaverRef.current;
        lociGroup.add(dustPoints);
      }

      locusMapRef.current.set(slot.card.id, {
        slot,
        mesh,
        material: mat,
        baseY: slot.y,
        dustPoints,
      });
    }

    // Update each room's plaque brightness badge & floor ring luminosity
    for (const room of PALACE_ROOMS) {
      const m = layout.metricsByBranch[room.branchId];
      const pct = m ? Math.round(m.brightnessRatio * 100) : 0;

      const plaqueMat = plaqueMaterialsRef.current.get(room.branchId);
      if (plaqueMat) {
        const oldMap = plaqueMat.map;
        plaqueMat.map = createRoomPlaqueTexture(room, pct);
        plaqueMat.needsUpdate = true;
        if (oldMap) oldMap.dispose();
      }

      const ringMat = roomRingMaterialsRef.current.get(room.branchId);
      if (ringMat) {
        ringMat.opacity = 0.2 + (pct / 100) * 0.65;
      }
    }
  }, [layout, sceneKey]);

  // =========================================================================
  // 4. SM-2 / FSRS RATING PREVIEWS & SUBMISSION
  // =========================================================================
  const ratingPreviews = useMemo(() => {
    if (!selectedCard) return null;
    if (srsPrefs.schedulerMode === 'fsrs') {
      const p = previewFsrsRatings(
        {
          repetitions: selectedCard.repetitions,
          easeFactor: selectedCard.easeFactor,
          intervalDays: selectedCard.intervalDays,
          totalReviews: selectedCard.totalReviews,
          lapseCount: selectedCard.lapseCount,
          status:
            selectedCard.memoryState === 'mastered'
              ? 'mastered'
              : selectedCard.memoryState === 'due'
                ? 'review'
                : 'new',
          nextReviewAt: selectedCard.nextReviewAt,
          lastReviewedAt: selectedCard.lastReviewedAt,
          fsrsStability:
            selectedCard.stability > 0 ? selectedCard.stability : null,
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
      again: calculateSM2(
        1,
        selectedCard.repetitions,
        selectedCard.intervalDays,
        selectedCard.easeFactor
      ).intervalLabel,
      hard: calculateSM2(
        3,
        selectedCard.repetitions,
        selectedCard.intervalDays,
        selectedCard.easeFactor
      ).intervalLabel,
      good: calculateSM2(
        4,
        selectedCard.repetitions,
        selectedCard.intervalDays,
        selectedCard.easeFactor
      ).intervalLabel,
      easy: calculateSM2(
        5,
        selectedCard.repetitions,
        selectedCard.intervalDays,
        selectedCard.easeFactor
      ).intervalLabel,
    };
  }, [selectedCard, srsPrefs]);

  const handleRateLocus = async (rating: StudyRating) => {
    if (!selectedCard || ratingBusy) return;
    setRatingBusy(true);
    setRatingToast(null);

    const cardId = selectedCard.id;
    const deckId = selectedCard.deckId;
    const clientUpdatedAt = new Date().toISOString();
    const isBrighten = rating === 'good' || rating === 'easy';

    // Immediate visual particle burst & brightness boost in 3D space!
    if (isBrighten) {
      spawnIlluminationBurst(cardId);
    }

    setRawCards((prev) =>
      prev.map((c) =>
        c.id === cardId
          ? {
              ...c,
              memoryState: isBrighten ? 'mastered' : 'due',
              retrievability: rating === 'again' ? 0.5 : isBrighten ? 0.98 : 0.78,
              totalReviews: c.totalReviews + 1,
              repetitions: rating === 'again' ? 0 : c.repetitions + 1,
            }
          : c
      )
    );

    const isOfflineNow =
      typeof navigator !== 'undefined' && !navigator.onLine;

    if (isOfflineNow) {
      await enqueueOfflineCardReview({
        cardId,
        deckId,
        rating,
        schedulerMode: srsPrefs.schedulerMode,
        requestRetention: srsPrefs.requestRetention,
        clientUpdatedAt,
      });
      setRatingToast('Đã cất vào hàng đợi ngoại tuyến — sẽ đồng bộ khi có mạng!');
      setRatingBusy(false);
      return;
    }

    const res = await submitCardReviewWithFsrsAction({
      cardId,
      deckId,
      rating,
      schedulerMode: srsPrefs.schedulerMode,
      requestRetention: srsPrefs.requestRetention,
      clientUpdatedAt,
    });

    if (!res.ok) {
      await enqueueOfflineCardReview({
        cardId,
        deckId,
        rating,
        schedulerMode: srsPrefs.schedulerMode,
        requestRetention: srsPrefs.requestRetention,
        clientUpdatedAt,
      });
      setRatingToast('Mạng chập chờn — đã lưu vào hàng đợi IndexedDB.');
    } else {
      if (res.data.fsrsStability) {
        saveLocalFsrsShadowRecord({
          cardId,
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
        isBrighten
          ? `✨ Vật thể đã bừng sáng & cập nhật lịch ôn (${srsPrefs.schedulerMode.toUpperCase()})!`
          : `Đã ghi nhận đánh giá (${srsPrefs.schedulerMode.toUpperCase()}) — tiếp tục củng cố nhé!`
      );
    }

    setRatingBusy(false);
  };

  // Virtual D-pad press helper for Mobile/Touch users
  const bindMoveButton = (dir: keyof typeof keysRef.current) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      cameraStateRef.current.flying = false;
      keysRef.current[dir] = true;
    },
    onPointerUp: () => {
      keysRef.current[dir] = false;
    },
    onPointerLeave: () => {
      keysRef.current[dir] = false;
    },
    onPointerCancel: () => {
      keysRef.current[dir] = false;
    },
  });

  // Mini-map coordinate transform (world [-36..36] -> SVG [0..140])
  const mapToSvg = (wx: number, wz: number) => ({
    sx: 70 + (wx / 38) * 60,
    sy: 70 + (wz / 38) * 60,
  });

  const playerMapPos = mapToSvg(playerHud.x, playerHud.z);
  const facingDeg = ((-playerHud.yaw * 180) / Math.PI) - 90;

  return (
    <div className="space-y-4">
      {/* Top Control & Status Bar */}
      <section className="rounded-3xl border border-indigo-200/80 bg-white/90 p-4 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-900/55">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-3 py-0.5 text-[11px] font-extrabold text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200">
                <Sparkles className="h-3.5 w-3.5" />
                LinguaCore 3D Memory Palace · Method of Loci
              </span>
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                Độ sáng lâu đài: {palaceTotals.overallPct}% ({palaceTotals.mastered}/{palaceTotals.total} vững)
              </span>
              {offlineMode && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-500/20 dark:text-amber-200">
                  <CloudOff className="h-3 w-3" />
                  Két sắt ngoại tuyến
                </span>
              )}
            </div>
            <h1 className="text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl dark:text-white">
              🏛️ Lâu Đài Trí Nhớ 3D của {userDisplayName}
            </h1>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Dùng <kbd className="rounded bg-slate-200 px-1.5 py-0.5 font-mono text-[10px] font-bold dark:bg-slate-800">WASD</kbd> / mũi tên để bước đi, kéo chuột xoay góc nhìn, hoặc bấm tên phòng để bay tới &amp; click vật thể phát sáng để ôn FSRS/SM-2.
            </p>
          </div>

          {/* Floor Selector + GPU Saver + Galaxy cross-link */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1 rounded-2xl border border-slate-200/90 bg-slate-100/80 p-1 text-xs font-extrabold dark:border-white/10 dark:bg-slate-900/80">
              <Layers className="ml-1.5 h-3.5 w-3.5 text-indigo-500 dark:text-indigo-300" />
              {[1, 2, 3].map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFloor(f)}
                  className={`rounded-xl px-2.5 py-1 transition ${
                    floor === f
                      ? 'bg-indigo-600 text-white shadow-xs dark:border dark:border-indigo-400/50 dark:bg-indigo-500/30 dark:text-indigo-100'
                      : 'text-slate-600 hover:bg-white/70 dark:text-slate-300 dark:hover:bg-white/10'
                  }`}
                >
                  Tầng {f}
                </button>
              ))}
              {layout.maxFloors > 3 && (
                <div className="ml-1 flex items-center gap-0.5 border-l border-slate-300/80 pl-1.5 dark:border-white/10">
                  <button
                    type="button"
                    disabled={floor <= 1}
                    onClick={() => setFloor((f) => Math.max(1, f - 1))}
                    aria-label="Tầng trước"
                    className="rounded-lg p-1 text-slate-600 hover:bg-white/80 disabled:opacity-35 dark:text-slate-300 dark:hover:bg-white/10"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <span className="px-1 font-mono text-[11px] text-slate-700 dark:text-slate-200">
                    {floor}/{layout.maxFloors}
                  </span>
                  <button
                    type="button"
                    disabled={floor >= layout.maxFloors}
                    onClick={() => setFloor((f) => Math.min(layout.maxFloors, f + 1))}
                    aria-label="Tầng sau"
                    className="rounded-lg p-1 text-slate-600 hover:bg-white/80 disabled:opacity-35 dark:text-slate-300 dark:hover:bg-white/10"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setGpuSaver((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                gpuSaver
                  ? 'border-emerald-400 bg-emerald-50 text-emerald-800 dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200'
                  : 'border-slate-200 bg-white/85 text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-slate-800/75 dark:text-slate-200'
              }`}
            >
              <Cpu className="h-3.5 w-3.5" />
              {gpuSaver ? 'Tiết kiệm GPU: BẬT' : 'Chế độ tiết kiệm GPU'}
            </button>

            <Link
              href="/galaxy"
              className="inline-flex items-center gap-1 rounded-xl border border-purple-200 bg-purple-50 px-3 py-2 text-xs font-bold text-purple-800 transition hover:bg-purple-100 dark:border-purple-400/40 dark:bg-purple-500/20 dark:text-purple-200"
            >
              Vũ trụ 2D
            </Link>
          </div>
        </div>
      </section>

      {/* Main 3D WebGL Viewport */}
      <section className="relative h-[68vh] min-h-[500px] w-full overflow-hidden rounded-3xl border border-slate-700/70 bg-[#0B1120] shadow-2xl">
        {/* Three.js Canvas Mount */}
        <div ref={mountRef} className="h-full w-full" />

        {/* Loading Overlay */}
        {loading && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-[#0B1120]/85 text-slate-100 backdrop-blur-sm">
            <Loader2 className="h-8 w-8 animate-spin text-emerald-400" />
            <p className="text-sm font-bold">
              Đang dựng 8 căn phòng Lâu đài Trí nhớ 3D...
            </p>
          </div>
        )}

        {/* Load Error Notice */}
        {!loading && loadError && (
          <div className="absolute inset-x-4 top-16 z-20 mx-auto max-w-md rounded-2xl border border-rose-400/40 bg-slate-900/90 p-4 text-center text-xs text-rose-200 backdrop-blur-md">
            {loadError}
          </div>
        )}

        {/* WebGL Context Lost Recovery */}
        {contextLost && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 bg-slate-950/90 p-6 text-center text-slate-100 backdrop-blur-md">
            <p className="text-base font-extrabold text-amber-300">
              Ngữ cảnh đồ họa WebGL tạm thời bị gián đoạn
            </p>
            <p className="max-w-md text-xs text-slate-300">
              Trình duyệt vừa giải phóng bộ nhớ GPU. Bạn có thể bật Chế độ tiết kiệm GPU rồi tải lại cảnh 3D ngay.
            </p>
            <button
              type="button"
              onClick={() => {
                setGpuSaver(true);
                setContextLost(false);
                setSceneKey((k) => k + 1);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/50 bg-emerald-500/20 px-4 py-2 text-xs font-extrabold text-emerald-200 hover:bg-emerald-500/30"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Khôi phục cảnh 3D
            </button>
          </div>
        )}

        {/* Top-Left HUD: Current Zone + Legend */}
        <div className="pointer-events-none absolute left-3 top-3 z-10 flex flex-col gap-2">
          <div className="pointer-events-auto inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-slate-950/75 px-3.5 py-2 text-xs font-extrabold text-slate-100 backdrop-blur-md">
            <Compass className="h-4 w-4 text-emerald-400" />
            <span>{playerHud.zoneLabel}</span>
            <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold text-sky-200">
              Tầng {layout.floor} · {layout.slots.length} vật thể
            </span>
          </div>

          <div className="hidden flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-slate-950/65 px-3 py-1.5 text-[10px] font-bold text-slate-300 backdrop-blur-md sm:inline-flex">
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#fde047]" />
              Thuộc vững
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
              Sắp quên / Cần ôn
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-sky-400/75" />
              Chưa học
            </span>
          </div>
        </div>

        {/* Top-Right HUD: Interactive SVG Mini-map */}
        <div className="absolute right-3 top-3 z-10 rounded-2xl border border-white/15 bg-slate-950/80 p-2 shadow-xl backdrop-blur-md">
          <div className="mb-1 flex items-center justify-between px-1">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-300">
              Bản đồ 8 phòng
            </span>
            <button
              type="button"
              onClick={() => flyToRoom(null)}
              className="rounded-md bg-white/10 px-1.5 py-0.5 text-[9px] font-bold text-sky-200 hover:bg-white/20"
            >
              Về Sảnh
            </button>
          </div>
          <svg
            viewBox="0 0 140 140"
            className="h-[118px] w-[118px] sm:h-[134px] sm:w-[134px]"
            aria-label="Bản đồ nhỏ 8 phòng Lâu đài Trí nhớ"
          >
            {/* Corridors */}
            {PALACE_ROOMS.map((room) => {
              const p = mapToSvg(room.centerX, room.centerZ);
              return (
                <line
                  key={`line-${room.branchId}`}
                  x1={70}
                  y1={70}
                  x2={p.sx}
                  y2={p.sy}
                  stroke="rgba(148, 163, 184, 0.3)"
                  strokeWidth={3.5}
                />
              );
            })}

            {/* Central Rotunda Hub */}
            <circle
              cx={70}
              cy={70}
              r={15}
              fill="rgba(30, 41, 59, 0.9)"
              stroke="rgba(56, 189, 248, 0.65)"
              strokeWidth={1.5}
              className="cursor-pointer"
              onClick={() => flyToRoom(null)}
            />

            {/* 8 Room Nodes with live brightness fill */}
            {PALACE_ROOMS.map((room) => {
              const p = mapToSvg(room.centerX, room.centerZ);
              const m = layout.metricsByBranch[room.branchId];
              const bright = m?.brightnessRatio ?? 0;
              const isHere = playerHud.activeBranchId === room.branchId;
              return (
                <g
                  key={room.branchId}
                  className="cursor-pointer"
                  onClick={() => flyToRoom(room)}
                >
                  <circle
                    cx={p.sx}
                    cy={p.sy}
                    r={12.5}
                    fill={room.accentHex}
                    fillOpacity={0.18 + bright * 0.62}
                    stroke={isHere ? '#fde047' : room.secondaryHex}
                    strokeWidth={isHere ? 2.2 : 1.2}
                  />
                  <text
                    x={p.sx}
                    y={p.sy + 3.5}
                    textAnchor="middle"
                    fontSize="8.5"
                    fontWeight="800"
                    fill="#f8fafc"
                  >
                    {Math.round(bright * 100)}%
                  </text>
                </g>
              );
            })}

            {/* Live Player Dot & Facing Cone */}
            <g
              transform={`translate(${playerMapPos.sx.toFixed(1)}, ${playerMapPos.sy.toFixed(1)}) rotate(${facingDeg.toFixed(1)})`}
            >
              <polygon
                points="0,0 13,-5 13,5"
                fill="rgba(52, 211, 153, 0.38)"
              />
              <circle
                cx={0}
                cy={0}
                r={3.5}
                fill="#34d399"
                stroke="#ffffff"
                strokeWidth={1.2}
              />
            </g>
          </svg>
        </div>

        {/* Hover Preview Pill (Desktop) */}
        {hoveredCard && !selectedCard && (
          <div className="pointer-events-none absolute bottom-16 left-1/2 z-10 -translate-x-1/2 rounded-full border border-emerald-400/40 bg-slate-950/85 px-4 py-1.5 text-xs font-bold text-slate-100 shadow-lg backdrop-blur-md">
            <span className="text-emerald-300">{hoveredCard.frontText}</span>
            {hoveredCard.ipa && (
              <span className="ml-2 font-mono text-[11px] text-slate-400">
                {hoveredCard.ipa}
              </span>
            )}
            <span className="ml-2 text-[10px] text-amber-300">
              · Click để ôn tập
            </span>
          </div>
        )}

        {/* Mobile / Compact Virtual D-Pad (Bottom-Left) */}
        <div className="absolute bottom-16 left-3 z-10 grid grid-cols-3 gap-1 rounded-2xl border border-white/10 bg-slate-950/70 p-1.5 backdrop-blur-md">
          <div />
          <button
            type="button"
            aria-label="Đi tới"
            {...bindMoveButton('forward')}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-slate-200 active:bg-emerald-500/40"
          >
            <ArrowUp className="h-4 w-4" />
          </button>
          <div />
          <button
            type="button"
            aria-label="Đi trái"
            {...bindMoveButton('left')}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-slate-200 active:bg-emerald-500/40"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Đi lùi"
            {...bindMoveButton('backward')}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-slate-200 active:bg-emerald-500/40"
          >
            <ArrowDown className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Đi phải"
            {...bindMoveButton('right')}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-slate-200 active:bg-emerald-500/40"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        {/* Bottom 8-Room Quick Teleport Bar */}
        <div className="absolute inset-x-3 bottom-2.5 z-10 flex items-center gap-1.5 overflow-x-auto rounded-2xl border border-white/15 bg-slate-950/80 p-1.5 backdrop-blur-md">
          <button
            type="button"
            onClick={() => flyToRoom(null)}
            className={`shrink-0 whitespace-nowrap rounded-xl px-2.5 py-1.5 text-[11px] font-extrabold transition ${
              playerHud.activeBranchId === null
                ? 'border border-sky-400/50 bg-sky-500/25 text-sky-100'
                : 'text-slate-300 hover:bg-white/10'
            }`}
          >
            🏛️ Sảnh chính
          </button>
          {PALACE_ROOMS.map((room) => {
            const m = layout.metricsByBranch[room.branchId];
            const pct = m ? Math.round(m.brightnessRatio * 100) : 0;
            const active = playerHud.activeBranchId === room.branchId;
            return (
              <button
                key={room.branchId}
                type="button"
                onClick={() => flyToRoom(room)}
                className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition ${
                  active
                    ? 'border-emerald-400/60 bg-emerald-500/25 text-emerald-100'
                    : 'border-white/10 bg-slate-900/70 text-slate-200 hover:border-white/25 hover:bg-slate-800/80'
                }`}
              >
                <span>{room.emoji}</span>
                <span>{room.shortTitle}</span>
                <span className="rounded bg-white/10 px-1 py-0.5 font-mono text-[9px] text-amber-200">
                  {pct}%
                </span>
              </button>
            );
          })}
        </div>

        {/* Floating Dark Aurora Locus Review Modal */}
        {selectedCard && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs">
            <div className="w-full max-w-md space-y-4 rounded-3xl border border-white/15 bg-slate-900/92 p-5 text-slate-100 shadow-2xl backdrop-blur-xl">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full border border-indigo-400/40 bg-indigo-500/20 px-2.5 py-0.5 text-[10px] font-extrabold text-indigo-200">
                      {selectedCard.cefrLevel} · {selectedCard.deckTitle}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                        resolvePalaceMemoryTier(selectedCard) === 'mastered'
                          ? 'bg-emerald-500/20 text-emerald-200'
                          : resolvePalaceMemoryTier(selectedCard) === 'due'
                            ? 'bg-amber-500/20 text-amber-200'
                            : 'bg-sky-500/20 text-sky-200'
                      }`}
                    >
                      {resolvePalaceMemoryTier(selectedCard) === 'mastered'
                        ? '✨ Thuộc vững'
                        : resolvePalaceMemoryTier(selectedCard) === 'due'
                          ? '⏳ Cần thắp sáng'
                          : '💎 Tinh thể mới'}
                    </span>
                  </div>
                  <h2 className="text-2xl font-black tracking-tight text-white">
                    {selectedCard.frontText}
                  </h2>
                  <div className="flex items-center gap-2 text-xs text-slate-300">
                    {selectedCard.ipa && (
                      <span className="font-mono text-emerald-300">
                        {selectedCard.ipa}
                      </span>
                    )}
                    {selectedCard.partOfSpeech && (
                      <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] uppercase text-slate-300">
                        {selectedCard.partOfSpeech}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  {speechSupported && (
                    <button
                      type="button"
                      onClick={() =>
                        speak(selectedCard.frontText, { lang: accent, rate: 0.9 })
                      }
                      aria-label="Nghe phát âm"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-400/40 bg-emerald-500/20 text-emerald-200 transition hover:bg-emerald-500/30"
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setSelectedCardId(null)}
                    aria-label="Đóng thẻ"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-slate-800/80 text-slate-300 transition hover:bg-slate-700"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="space-y-2 rounded-2xl border border-white/10 bg-slate-800/75 p-3.5">
                <p className="text-sm font-bold text-emerald-200">
                  {selectedCard.backText}
                </p>
                {selectedCard.exampleSentence && (
                  <p className="text-xs italic leading-relaxed text-slate-300">
                    &ldquo;{selectedCard.exampleSentence}&rdquo;
                  </p>
                )}
              </div>

              {/* 4 SM-2 / FSRS Rating Buttons */}
              <div className="space-y-2">
                <p className="text-[11px] font-bold text-slate-400">
                  Đánh giá trí nhớ để thắp sáng vật thể ({srsPrefs.schedulerMode.toUpperCase()}):
                </p>
                <div className="grid grid-cols-4 gap-2">
                  {(
                    [
                      {
                        rating: 'again' as StudyRating,
                        label: 'Quên',
                        sub: ratingPreviews?.again ?? '<1p',
                        cls: 'border-rose-400/50 bg-rose-500/20 text-rose-200 hover:bg-rose-500/30',
                      },
                      {
                        rating: 'hard' as StudyRating,
                        label: 'Khó',
                        sub: ratingPreviews?.hard ?? '12g',
                        cls: 'border-amber-400/50 bg-amber-500/20 text-amber-200 hover:bg-amber-500/30',
                      },
                      {
                        rating: 'good' as StudyRating,
                        label: 'Tốt',
                        sub: ratingPreviews?.good ?? '1n',
                        cls: 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30',
                      },
                      {
                        rating: 'easy' as StudyRating,
                        label: 'Dễ',
                        sub: ratingPreviews?.easy ?? '4n',
                        cls: 'border-sky-400/50 bg-sky-500/20 text-sky-200 hover:bg-sky-500/30',
                      },
                    ] as const
                  ).map((btn) => (
                    <button
                      key={btn.rating}
                      type="button"
                      disabled={ratingBusy}
                      onClick={() => void handleRateLocus(btn.rating)}
                      className={`flex flex-col items-center rounded-xl border px-2 py-2.5 text-center transition disabled:opacity-50 ${btn.cls}`}
                    >
                      <span className="text-xs font-extrabold">{btn.label}</span>
                      <span className="mt-0.5 text-[10px] opacity-80">{btn.sub}</span>
                    </button>
                  ))}
                </div>
              </div>

              {ratingToast && (
                <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3 py-2 text-xs font-bold text-emerald-200">
                  {ratingToast}
                </div>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
