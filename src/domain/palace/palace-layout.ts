import type { GalaxyStarPayload } from '@/app/api/galaxy/stars/route';
import {
  MindmapBranchId,
  VOCABULARY_MINDMAP_BRANCHES,
} from '@/shared/constants/vocabulary-tree-taxonomy';

export type PalaceLocusShape = 'orb' | 'lantern' | 'book' | 'prism';

export type PalaceFurnitureStyle =
  | 'botanical-conservatory'
  | 'apothecary-sanctum'
  | 'hearth-atelier'
  | 'transit-gallery'
  | 'executive-library'
  | 'cyber-studio'
  | 'star-observatory'
  | 'scroll-scriptorium';

export interface PalaceRoomSpec {
  index: number;
  branchId: MindmapBranchId;
  title: string;
  shortTitle: string;
  emoji: string;
  accentHex: string;
  secondaryHex: string;
  furnitureStyle: PalaceFurnitureStyle;
  angle: number;
  centerX: number;
  centerZ: number;
  archX: number;
  archZ: number;
  spawnX: number;
  spawnZ: number;
  spawnYaw: number;
}

export interface PalaceLocusSlot {
  card: GalaxyStarPayload;
  roomIndex: number;
  branchId: MindmapBranchId;
  slotIndex: number;
  floor: number;
  shape: PalaceLocusShape;
  anchorType: 'pedestal' | 'bookshelf' | 'table' | 'floating';
  x: number;
  y: number;
  z: number;
  phase: number;
  memoryTier: 'mastered' | 'due' | 'new';
}

export interface PalaceRoomMetrics {
  branchId: MindmapBranchId;
  totalInBranch: number;
  visibleOnFloor: number;
  masteredCount: number;
  dueCount: number;
  newCount: number;
  brightnessRatio: number; // 0..1
}

export interface PalaceFloorLayoutResult {
  floor: number;
  maxFloors: number;
  rooms: PalaceRoomSpec[];
  slots: PalaceLocusSlot[];
  metricsByBranch: Record<MindmapBranchId, PalaceRoomMetrics>;
}

// Radial Rotunda Architectural Constants (meters)
export const PALACE_HUB_RADIUS = 10.4;
export const PALACE_ROOM_DISTANCE = 25.0;
export const PALACE_ROOM_RADIUS = 8.4;
export const PALACE_CORRIDOR_HALF_WIDTH = 2.55;
export const PALACE_SLOTS_PER_ROOM = 28;
export const PALACE_EYE_HEIGHT = 1.72;
export const PALACE_CEILING_HEIGHT = 8.2;

const ROOM_STYLE_MAP: Record<
  MindmapBranchId,
  { style: PalaceFurnitureStyle; secondaryHex: string }
> = {
  'nature-food': { style: 'botanical-conservatory', secondaryHex: '#34d399' },
  'human-health': { style: 'apothecary-sanctum', secondaryHex: '#fb7185' },
  'home-lifestyle': { style: 'hearth-atelier', secondaryHex: '#fbbf24' },
  'city-travel': { style: 'transit-gallery', secondaryHex: '#38bdf8' },
  'career-business': { style: 'executive-library', secondaryHex: '#818cf8' },
  'tech-arts': { style: 'cyber-studio', secondaryHex: '#c084fc' },
  'society-science': { style: 'star-observatory', secondaryHex: '#2dd4bf' },
  'grammar-idioms': { style: 'scroll-scriptorium', secondaryHex: '#e879f9' },
};

const LOCUS_SHAPES: PalaceLocusShape[] = ['orb', 'lantern', 'book', 'prism'];

/**
 * Deterministic 32-bit FNV-1a hash so every card maps to a consistent Locus slot.
 */
export function fnv1a32(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Build the 8 Radial Rotunda rooms matching the 8 Vocabulary Tree branches.
 */
export function buildPalaceRoomSpecs(): PalaceRoomSpec[] {
  const count = VOCABULARY_MINDMAP_BRANCHES.length;
  return VOCABULARY_MINDMAP_BRANCHES.map((branch, index) => {
    const angle = (index / count) * Math.PI * 2 - Math.PI / 2;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const centerX = cos * PALACE_ROOM_DISTANCE;
    const centerZ = sin * PALACE_ROOM_DISTANCE;

    // Archway sits at the entrance between the corridor and the room
    const archDist = PALACE_HUB_RADIUS + 3.2;
    const archX = cos * archDist;
    const archZ = sin * archDist;

    // Spawn just inside the chamber facing the room center
    const spawnDist = PALACE_ROOM_DISTANCE - 5.4;
    const spawnX = cos * spawnDist;
    const spawnZ = sin * spawnDist;
    // Camera looks toward (centerX, centerZ) from (spawnX, spawnZ):
    // In Three.js default camera looks along -Z, rotated by yaw around Y:
    // forward vector = (-sin(yaw), 0, -cos(yaw)) => yaw = atan2(-dx, -dz)
    const dx = centerX - spawnX;
    const dz = centerZ - spawnZ;
    const spawnYaw = Math.atan2(-dx, -dz);

    const styleCfg = ROOM_STYLE_MAP[branch.id];
    return {
      index,
      branchId: branch.id,
      title: branch.title,
      shortTitle: branch.shortTitle,
      emoji: branch.emoji,
      accentHex: branch.color.accentHex,
      secondaryHex: styleCfg.secondaryHex,
      furnitureStyle: styleCfg.style,
      angle,
      centerX,
      centerZ,
      archX,
      archZ,
      spawnX,
      spawnZ,
      spawnYaw,
    };
  });
}

export const PALACE_ROOMS: PalaceRoomSpec[] = buildPalaceRoomSpecs();

interface LocalSlotOffset {
  localX: number; // radial axis (+ = deeper into room, - = toward entrance)
  localZ: number; // lateral axis across room width
  y: number;
  anchorType: 'pedestal' | 'bookshelf' | 'table' | 'floating';
}

/**
 * 28 carefully spaced architectural loci inside each room:
 * - 10 glowing stone pedestals along the rear/side perimeter
 * - 6 bookshelf alcoves (3 left wall, 3 right wall, 2 tiers)
 * - 6 lamp/display table stations (left & right tables)
 * - 6 floating aurora loci orbiting the central chandelier dais
 * All coordinates are expressed in room-local space (localX along outward room axis).
 */
function buildLocalRoomLociTemplates(): LocalSlotOffset[] {
  const templates: LocalSlotOffset[] = [];

  // 1) 10 Perimeter stone pedestals in an arc from -120deg to +120deg (avoiding entrance at 180deg)
  const pedestalCount = 10;
  for (let i = 0; i < pedestalCount; i += 1) {
    const t = i / (pedestalCount - 1);
    const localAngle = -Math.PI * 0.68 + t * Math.PI * 1.36;
    const radius = 5.95;
    templates.push({
      localX: Math.cos(localAngle) * radius,
      localZ: Math.sin(localAngle) * radius,
      y: 1.72,
      anchorType: 'pedestal',
    });
  }

  // 2) 6 Bookshelf loci (left shelf & right shelf, two vertical rows)
  const shelfSpecs: Array<[number, number, number]> = [
    [-2.4, -6.3, 1.35],
    [-1.2, -6.5, 2.35],
    [0.1, -6.5, 1.55],
    [-2.4, 6.3, 1.35],
    [-1.2, 6.5, 2.35],
    [0.1, 6.5, 1.55],
  ];
  for (const [lx, lz, y] of shelfSpecs) {
    templates.push({ localX: lx, localZ: lz, y, anchorType: 'bookshelf' });
  }

  // 3) 6 Lamp-table display loci (left & right study tables mid-room)
  const tableSpecs: Array<[number, number, number]> = [
    [1.6, -3.55, 1.48],
    [2.5, -3.1, 1.52],
    [3.3, -2.4, 1.48],
    [1.6, 3.55, 1.48],
    [2.5, 3.1, 1.52],
    [3.3, 2.4, 1.48],
  ];
  for (const [lx, lz, y] of tableSpecs) {
    templates.push({ localX: lx, localZ: lz, y, anchorType: 'table' });
  }

  // 4) 6 Floating aurora loci circling the central dais
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const r = 1.95;
    templates.push({
      localX: Math.cos(a) * r + 0.4,
      localZ: Math.sin(a) * r,
      y: 2.35 + (i % 2) * 0.55,
      anchorType: 'floating',
    });
  }

  return templates;
}

const LOCAL_ROOM_LOCI_TEMPLATES = buildLocalRoomLociTemplates();

/**
 * Classifies a card into visual memory tier matching FSRS / SM-2 state:
 * - mastered: mastered OR retrievability >= 0.85 (steady aurora gold-emerald)
 * - due: due OR retrievability < 0.80 after review (flickering amber + dust)
 * - new: unstudied sapphire crystal
 */
export function resolvePalaceMemoryTier(
  card: GalaxyStarPayload
): 'mastered' | 'due' | 'new' {
  if (card.memoryState === 'new' && card.totalReviews === 0) {
    return 'new';
  }
  if (card.memoryState === 'due' || card.retrievability < 0.8) {
    return 'due';
  }
  if (card.memoryState === 'mastered' || card.retrievability >= 0.85) {
    return 'mastered';
  }
  return 'due';
}

/**
 * Deterministically assigns cards to 3D Locus slots for a given floor (1-based).
 * Keeps <= 28 luminous objects per room for rock-solid 60fps performance while letting
 * learners flip through Floor 1 / 2 / 3 (or higher) to visit every card in every branch.
 */
export function buildPalaceFloorLayout(
  cards: GalaxyStarPayload[],
  requestedFloor = 1
): PalaceFloorLayoutResult {
  const grouped = new Map<MindmapBranchId, GalaxyStarPayload[]>();
  for (const room of PALACE_ROOMS) {
    grouped.set(room.branchId, []);
  }

  for (const card of cards) {
    const bucket = grouped.get(card.branchId);
    if (bucket) {
      bucket.push(card);
    } else {
      grouped.get('society-science')!.push(card);
    }
  }

  let maxBranchSize = 0;
  for (const room of PALACE_ROOMS) {
    const list = grouped.get(room.branchId)!;
    // Deterministic stable ordering using FNV-1a(card.id + ':' + room.index)
    list.sort((a, b) => {
      const ha = fnv1a32(`${a.id}:${room.index}`);
      const hb = fnv1a32(`${b.id}:${room.index}`);
      if (ha !== hb) return ha - hb;
      return a.id.localeCompare(b.id);
    });
    if (list.length > maxBranchSize) {
      maxBranchSize = list.length;
    }
  }

  const maxFloors = Math.max(
    3,
    Math.ceil(maxBranchSize / PALACE_SLOTS_PER_ROOM)
  );
  const floor = Math.max(1, Math.min(maxFloors, Math.floor(requestedFloor)));
  const startIdx = (floor - 1) * PALACE_SLOTS_PER_ROOM;

  const slots: PalaceLocusSlot[] = [];
  const metricsByBranch = {} as Record<MindmapBranchId, PalaceRoomMetrics>;

  for (const room of PALACE_ROOMS) {
    const branchCards = grouped.get(room.branchId)!;
    let masteredCount = 0;
    let dueCount = 0;
    let newCount = 0;

    for (const c of branchCards) {
      const tier = resolvePalaceMemoryTier(c);
      if (tier === 'mastered') masteredCount += 1;
      else if (tier === 'due') dueCount += 1;
      else newCount += 1;
    }

    const totalInBranch = branchCards.length;
    // Brightness reflects mastery + partial warm credit for active review cards
    const brightnessRatio =
      totalInBranch > 0
        ? Math.min(
            1,
            (masteredCount + dueCount * 0.35) / totalInBranch
          )
        : 0;

    const slice = branchCards.slice(
      startIdx,
      startIdx + PALACE_SLOTS_PER_ROOM
    );

    const cos = Math.cos(room.angle);
    const sin = Math.sin(room.angle);
    // Lateral perpendicular unit vector (-sin, cos)
    const perpX = -sin;
    const perpZ = cos;

    for (let slotIndex = 0; slotIndex < slice.length; slotIndex += 1) {
      const card = slice[slotIndex]!;
      const tpl = LOCAL_ROOM_LOCI_TEMPLATES[slotIndex % LOCAL_ROOM_LOCI_TEMPLATES.length]!;
      const hash = fnv1a32(`${card.id}:${room.index}:shape`);

      const x = room.centerX + cos * tpl.localX + perpX * tpl.localZ;
      const z = room.centerZ + sin * tpl.localX + perpZ * tpl.localZ;

      slots.push({
        card,
        roomIndex: room.index,
        branchId: room.branchId,
        slotIndex,
        floor,
        shape: LOCUS_SHAPES[hash % LOCUS_SHAPES.length]!,
        anchorType: tpl.anchorType,
        x: Number(x.toFixed(3)),
        y: Number(tpl.y.toFixed(3)),
        z: Number(z.toFixed(3)),
        phase: (hash % 628) / 100,
        memoryTier: resolvePalaceMemoryTier(card),
      });
    }

    metricsByBranch[room.branchId] = {
      branchId: room.branchId,
      totalInBranch,
      visibleOnFloor: slice.length,
      masteredCount,
      dueCount,
      newCount,
      brightnessRatio: Number(brightnessRatio.toFixed(3)),
    };
  }

  return {
    floor,
    maxFloors,
    rooms: PALACE_ROOMS,
    slots,
    metricsByBranch,
  };
}

/**
 * Checks whether (x, z) is inside the walkable hub, corridors, or 8 chambers.
 */
export function isInsidePalaceWalkable(x: number, z: number): boolean {
  const distOrigin = Math.hypot(x, z);
  if (distOrigin <= PALACE_HUB_RADIUS - 0.85) {
    return true;
  }

  for (const room of PALACE_ROOMS) {
    // Check chamber disk
    const distRoom = Math.hypot(x - room.centerX, z - room.centerZ);
    if (distRoom <= PALACE_ROOM_RADIUS - 0.9) {
      return true;
    }

    // Check radial corridor connecting hub to chamber
    const cos = Math.cos(room.angle);
    const sin = Math.sin(room.angle);
    const along = x * cos + z * sin;
    const lateral = Math.abs(-x * sin + z * cos);
    if (
      along >= PALACE_HUB_RADIUS - 1.5 &&
      along <= PALACE_ROOM_DISTANCE - PALACE_ROOM_RADIUS + 1.6 &&
      lateral <= PALACE_CORRIDOR_HALF_WIDTH - 0.55
    ) {
      return true;
    }
  }

  return false;
}

/**
 * Clamps candidate movement against palace walls (allows smooth sliding along X or Z).
 */
export function resolvePalaceMovement(
  currentX: number,
  currentZ: number,
  nextX: number,
  nextZ: number
): { x: number; z: number } {
  if (isInsidePalaceWalkable(nextX, nextZ)) {
    return { x: nextX, z: nextZ };
  }
  if (isInsidePalaceWalkable(nextX, currentZ)) {
    return { x: nextX, z: currentZ };
  }
  if (isInsidePalaceWalkable(currentX, nextZ)) {
    return { x: currentX, z: nextZ };
  }
  return { x: currentX, z: currentZ };
}

/**
 * Identifies which room (or central hub) the player is currently standing in.
 */
export function detectCurrentPalaceZone(
  x: number,
  z: number
): { type: 'hub' } | { type: 'room'; room: PalaceRoomSpec } {
  for (const room of PALACE_ROOMS) {
    const dist = Math.hypot(x - room.centerX, z - room.centerZ);
    if (dist <= PALACE_ROOM_RADIUS + 2.2) {
      return { type: 'room', room };
    }
  }
  return { type: 'hub' };
}
