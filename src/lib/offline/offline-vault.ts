'use client';

import { StudyRating } from '@/core/entities/flashcard.entity';
import { SchedulerMode } from '@/domain/srs/fsrs-engine';
import { submitCardReviewWithFsrsAction } from '@/presentation/actions/flashcard.actions';
import { recordPomodoroFocusSessionAction } from '@/presentation/actions/study-room.actions';

const DB_NAME = 'linguacore_offline_vault_v1';
const DB_VERSION = 1;

export const OFFLINE_VAULT_EVENT = 'linguacore:offline-vault-updated';

export type VaultStoreName =
  | 'curriculum_decks'
  | 'curriculum_cards'
  | 'curriculum_passages'
  | 'curriculum_grammar'
  | 'vault_meta'
  | 'offline_mutations';

export interface OfflineDeckRecord {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  goal: string;
  topic: string;
  cefrLevel: string;
  cardsCount: number;
  isPublic: boolean;
}

export interface OfflineCardRecord {
  id: string;
  deckId: string;
  frontText: string;
  backText: string;
  partOfSpeech: string | null;
  ipa: string | null;
  exampleSentence: string | null;
  exampleTranslation: string | null;
  synonyms: string[];
}

export interface OfflinePassageRecord {
  slug: string;
  title: string;
  titleVi: string;
  cefrLevel: string;
  category: string;
  summaryVi?: string;
  wordCount?: number;
  paragraphs?: unknown;
}

export interface OfflineGrammarRecord {
  code: string;
  slug: string;
  cefrLevel: string;
  category: string;
  titleEn: string;
  titleVi: string;
  formula: string;
  explanationVi: string;
  commonMistakes?: string;
}

export interface OfflineVaultMeta {
  key: 'summary';
  updatedAtIso: string;
  decksCount: number;
  cardsCount: number;
  passagesCount: number;
  grammarCount: number;
  estimatedBytes: number;
}

export type OfflineMutationRecord =
  | {
      id: string;
      type: 'card_review';
      clientUpdatedAt: string;
      createdAt: string;
      payload: {
        cardId: string;
        deckId: string;
        rating: StudyRating;
        schedulerMode: SchedulerMode;
        requestRetention: number;
      };
    }
  | {
      id: string;
      type: 'study_log';
      clientUpdatedAt: string;
      createdAt: string;
      payload: {
        focusMinutes: number;
      };
    };

export interface OfflineVaultSummary {
  supported: boolean;
  hasCurriculum: boolean;
  updatedAtIso: string | null;
  decksCount: number;
  cardsCount: number;
  passagesCount: number;
  grammarCount: number;
  estimatedBytes: number;
  pendingMutationsCount: number;
}

export interface VaultDownloadProgress {
  phaseLabel: string;
  percent: number;
  loadedCards: number;
}

export interface SyncFlushResult {
  syncedCount: number;
  remainingCount: number;
  error?: string;
}

export function isIndexedDbSupported(): boolean {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
}

function notifyVaultUpdated(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(OFFLINE_VAULT_EVENT));
  }
}

function openVaultDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!isIndexedDbSupported()) {
      reject(new Error('Trình duyệt không hỗ trợ IndexedDB.'));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('curriculum_decks')) {
        db.createObjectStore('curriculum_decks', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('curriculum_cards')) {
        const cardStore = db.createObjectStore('curriculum_cards', {
          keyPath: 'id',
        });
        cardStore.createIndex('by_deck_id', 'deckId', { unique: false });
      }
      if (!db.objectStoreNames.contains('curriculum_passages')) {
        db.createObjectStore('curriculum_passages', { keyPath: 'slug' });
      }
      if (!db.objectStoreNames.contains('curriculum_grammar')) {
        db.createObjectStore('curriculum_grammar', { keyPath: 'slug' });
      }
      if (!db.objectStoreNames.contains('vault_meta')) {
        db.createObjectStore('vault_meta', { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains('offline_mutations')) {
        db.createObjectStore('offline_mutations', { keyPath: 'id' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error('Không thể mở IndexedDB.'));
  });
}

async function putItemsBatch<T>(
  storeName: VaultStoreName,
  items: readonly T[]
): Promise<void> {
  if (items.length === 0) return;
  const db = await openVaultDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    for (let i = 0; i < items.length; i += 1) {
      store.put(items[i]);
    }
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error(`Lỗi ghi ${storeName}`));
    };
  });
}

export async function getAllFromVaultStore<T>(
  storeName: VaultStoreName
): Promise<T[]> {
  if (!isIndexedDbSupported()) return [];
  const db = await openVaultDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const req = tx.objectStore(storeName).getAll();
    req.onsuccess = () => {
      db.close();
      resolve((req.result as T[]) ?? []);
    };
    req.onerror = () => {
      db.close();
      reject(req.error ?? new Error(`Lỗi đọc ${storeName}`));
    };
  });
}

export async function getVaultSummary(): Promise<OfflineVaultSummary> {
  if (!isIndexedDbSupported()) {
    return {
      supported: false,
      hasCurriculum: false,
      updatedAtIso: null,
      decksCount: 0,
      cardsCount: 0,
      passagesCount: 0,
      grammarCount: 0,
      estimatedBytes: 0,
      pendingMutationsCount: 0,
    };
  }

  try {
    const [metas, mutations] = await Promise.all([
      getAllFromVaultStore<OfflineVaultMeta>('vault_meta'),
      getAllFromVaultStore<OfflineMutationRecord>('offline_mutations'),
    ]);
    const summary = metas.find((m) => m.key === 'summary');
    return {
      supported: true,
      hasCurriculum: Boolean(summary && summary.cardsCount > 0),
      updatedAtIso: summary?.updatedAtIso ?? null,
      decksCount: summary?.decksCount ?? 0,
      cardsCount: summary?.cardsCount ?? 0,
      passagesCount: summary?.passagesCount ?? 0,
      grammarCount: summary?.grammarCount ?? 0,
      estimatedBytes: summary?.estimatedBytes ?? 0,
      pendingMutationsCount: mutations.length,
    };
  } catch {
    return {
      supported: false,
      hasCurriculum: false,
      updatedAtIso: null,
      decksCount: 0,
      cardsCount: 0,
      passagesCount: 0,
      grammarCount: 0,
      estimatedBytes: 0,
      pendingMutationsCount: 0,
    };
  }
}

export async function clearOfflineVaultCurriculum(): Promise<void> {
  if (!isIndexedDbSupported()) return;
  const db = await openVaultDb();
  const stores: VaultStoreName[] = [
    'curriculum_decks',
    'curriculum_cards',
    'curriculum_passages',
    'curriculum_grammar',
    'vault_meta',
  ];
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(stores, 'readwrite');
    for (const s of stores) {
      tx.objectStore(s).clear();
    }
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Không thể xóa dữ liệu ngoại tuyến.'));
    };
  });
  notifyVaultUpdated();
}

/**
 * Paginated download of Decks, Cards, Reading Passages, and Grammar Topics into IndexedDB.
 * Strictly stores public/accessible curriculum content — zero passwords or auth secrets.
 */
export async function downloadFullOfflineVault(
  onProgress?: (progress: VaultDownloadProgress) => void
): Promise<OfflineVaultSummary> {
  if (!isIndexedDbSupported()) {
    throw new Error('Trình duyệt không hỗ trợ IndexedDB.');
  }

  let estimatedBytes = 0;

  // 1. Decks
  onProgress?.({ phaseLabel: 'Đang tải danh sách bộ thẻ...', percent: 8, loadedCards: 0 });
  const decksRes = await fetch('/api/offline/vault?resource=decks&limit=400', {
    credentials: 'same-origin',
  });
  if (!decksRes.ok) {
    throw new Error('Không thể tải danh sách bộ thẻ (kiểm tra kết nối hoặc đăng nhập).');
  }
  const decksJson = (await decksRes.json()) as { items: OfflineDeckRecord[] };
  const decks = decksJson.items ?? [];
  estimatedBytes += JSON.stringify(decks).length;
  await putItemsBatch('curriculum_decks', decks);

  // 2. Cards (paginated batches of 600)
  let offset = 0;
  let hasMore = true;
  let totalCardsLoaded = 0;
  let totalCardsExpected = Math.max(1, decks.reduce((s, d) => s + (d.cardsCount || 0), 0));

  while (hasMore) {
    const cardsRes = await fetch(
      `/api/offline/vault?resource=cards&offset=${offset}&limit=600`,
      { credentials: 'same-origin' }
    );
    if (!cardsRes.ok) {
      throw new Error('Mất kết nối trong lúc tải lô từ vựng.');
    }
    const cardsJson = (await cardsRes.json()) as {
      items: OfflineCardRecord[];
      hasMore: boolean;
      nextOffset: number;
      total?: number;
    };
    const batch = cardsJson.items ?? [];
    if (cardsJson.total && cardsJson.total > 0) {
      totalCardsExpected = cardsJson.total;
    }

    if (batch.length > 0) {
      estimatedBytes += JSON.stringify(batch).length;
      await putItemsBatch('curriculum_cards', batch);
      totalCardsLoaded += batch.length;
    }

    const cardPct = Math.min(78, 12 + Math.round((totalCardsLoaded / Math.max(1, totalCardsExpected)) * 66));
    onProgress?.({
      phaseLabel: `Đang tải từ vựng (${totalCardsLoaded.toLocaleString('vi-VN')}/${totalCardsExpected.toLocaleString('vi-VN')})...`,
      percent: cardPct,
      loadedCards: totalCardsLoaded,
    });

    hasMore = Boolean(cardsJson.hasMore) && batch.length > 0;
    offset = cardsJson.nextOffset ?? offset + batch.length;
    if (offset > 12000) break; // safety guard
  }

  // 3. Reading Passages
  onProgress?.({
    phaseLabel: 'Đang tải kho Bài Đọc A1–C2...',
    percent: 85,
    loadedCards: totalCardsLoaded,
  });
  const passagesRes = await fetch('/api/offline/vault?resource=passages&limit=300', {
    credentials: 'same-origin',
  });
  const passagesJson = passagesRes.ok
    ? ((await passagesRes.json()) as { items: OfflinePassageRecord[] })
    : { items: [] };
  const passages = passagesJson.items ?? [];
  estimatedBytes += JSON.stringify(passages).length;
  await putItemsBatch('curriculum_passages', passages);

  // 4. Grammar Topics
  onProgress?.({
    phaseLabel: 'Đang tải kho Ngữ Pháp 140 chủ điểm...',
    percent: 94,
    loadedCards: totalCardsLoaded,
  });
  const grammarRes = await fetch('/api/offline/vault?resource=grammar&limit=250', {
    credentials: 'same-origin',
  });
  const grammarJson = grammarRes.ok
    ? ((await grammarRes.json()) as { items: OfflineGrammarRecord[] })
    : { items: [] };
  const grammar = grammarJson.items ?? [];
  estimatedBytes += JSON.stringify(grammar).length;
  await putItemsBatch('curriculum_grammar', grammar);

  // 5. Write summary metadata
  const meta: OfflineVaultMeta = {
    key: 'summary',
    updatedAtIso: new Date().toISOString(),
    decksCount: decks.length,
    cardsCount: totalCardsLoaded,
    passagesCount: passages.length,
    grammarCount: grammar.length,
    estimatedBytes,
  };
  await putItemsBatch('vault_meta', [meta]);

  onProgress?.({
    phaseLabel: 'Hoàn tất lưu vào Két Sắt Ngoại Tuyến!',
    percent: 100,
    loadedCards: totalCardsLoaded,
  });
  notifyVaultUpdated();

  return getVaultSummary();
}

// ─────────────────────────────────────────────────────────────────────────────
// Offline Sync Queue (Last-Write-Wins via clientUpdatedAt)
// ─────────────────────────────────────────────────────────────────────────────

export async function enqueueOfflineCardReview(input: {
  cardId: string;
  deckId: string;
  rating: StudyRating;
  schedulerMode: SchedulerMode;
  requestRetention: number;
  clientUpdatedAt?: string;
}): Promise<void> {
  if (!isIndexedDbSupported()) return;
  const nowIso = input.clientUpdatedAt ?? new Date().toISOString();
  const record: OfflineMutationRecord = {
    id: `mut-card-${input.cardId}-${Date.now()}`,
    type: 'card_review',
    clientUpdatedAt: nowIso,
    createdAt: nowIso,
    payload: {
      cardId: input.cardId,
      deckId: input.deckId,
      rating: input.rating,
      schedulerMode: input.schedulerMode,
      requestRetention: input.requestRetention,
    },
  };
  await putItemsBatch('offline_mutations', [record]);
  notifyVaultUpdated();
}

export async function enqueueOfflineStudyLog(focusMinutes: number): Promise<void> {
  if (!isIndexedDbSupported()) return;
  const nowIso = new Date().toISOString();
  const record: OfflineMutationRecord = {
    id: `mut-log-${Date.now()}`,
    type: 'study_log',
    clientUpdatedAt: nowIso,
    createdAt: nowIso,
    payload: { focusMinutes },
  };
  await putItemsBatch('offline_mutations', [record]);
  notifyVaultUpdated();
}

async function deleteOfflineMutationById(id: string): Promise<void> {
  const db = await openVaultDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction('offline_mutations', 'readwrite');
    tx.objectStore('offline_mutations').delete(id);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Không thể xóa bản ghi đã đồng bộ.'));
    };
  });
}

let isFlushingQueue = false;

export async function flushOfflineSyncQueue(): Promise<SyncFlushResult> {
  if (!isIndexedDbSupported()) {
    return { syncedCount: 0, remainingCount: 0 };
  }
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    const pending = await getAllFromVaultStore<OfflineMutationRecord>(
      'offline_mutations'
    );
    return {
      syncedCount: 0,
      remainingCount: pending.length,
      error: 'Thiết bị đang ngoại tuyến.',
    };
  }
  if (isFlushingQueue) {
    const pending = await getAllFromVaultStore<OfflineMutationRecord>(
      'offline_mutations'
    );
    return { syncedCount: 0, remainingCount: pending.length };
  }

  isFlushingQueue = true;
  let syncedCount = 0;

  try {
    const allMutations = await getAllFromVaultStore<OfflineMutationRecord>(
      'offline_mutations'
    );
    // Replay oldest -> newest so server last-write-wins settles on the latest user state
    allMutations.sort((a, b) =>
      a.clientUpdatedAt.localeCompare(b.clientUpdatedAt)
    );

    for (const mut of allMutations) {
      if (mut.type === 'card_review') {
        const res = await submitCardReviewWithFsrsAction({
          cardId: mut.payload.cardId,
          deckId: mut.payload.deckId,
          rating: mut.payload.rating,
          schedulerMode: mut.payload.schedulerMode,
          requestRetention: mut.payload.requestRetention,
          clientUpdatedAt: mut.clientUpdatedAt,
        });
        if (!res.ok) {
          throw new Error(res.error);
        }
        await deleteOfflineMutationById(mut.id);
        syncedCount += 1;
      } else if (mut.type === 'study_log') {
        const res = await recordPomodoroFocusSessionAction({
          focusMinutes: mut.payload.focusMinutes,
        });
        if (!res.ok) {
          throw new Error(res.error);
        }
        await deleteOfflineMutationById(mut.id);
        syncedCount += 1;
      }
    }

    const remaining = await getAllFromVaultStore<OfflineMutationRecord>(
      'offline_mutations'
    );
    notifyVaultUpdated();
    return { syncedCount, remainingCount: remaining.length };
  } catch (error) {
    const remaining = await getAllFromVaultStore<OfflineMutationRecord>(
      'offline_mutations'
    );
    notifyVaultUpdated();
    return {
      syncedCount,
      remainingCount: remaining.length,
      error:
        error instanceof Error
          ? error.message
          : 'Không thể đồng bộ toàn bộ hàng đợi lúc này.',
    };
  } finally {
    isFlushingQueue = false;
  }
}

export function formatVaultSizeMb(bytes: number): string {
  if (bytes <= 0) return '0 MB';
  const mb = bytes / (1024 * 1024);
  if (mb < 0.1) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${mb.toFixed(2)} MB`;
}
