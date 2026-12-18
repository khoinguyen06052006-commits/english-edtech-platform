'use client';

const VECTOR_DB_NAME = 'linguacore_local_ai_vectors_v1';
const VECTOR_DB_VERSION = 1;
const STORE_CARD_VECTORS = 'card_embeddings';

export interface StoredCardVector {
  cardId: string;
  frontText: string;
  backText: string;
  exampleSentence?: string | null;
  partOfSpeech?: string | null;
  deckId?: string | null;
  modelId: string;
  /** Raw ArrayBuffer of Float32Array for compact zero-overhead IndexedDB persistence */
  vectorBuffer: ArrayBuffer;
  updatedAt: number;
}

export interface HydratedCardVector {
  cardId: string;
  frontText: string;
  backText: string;
  exampleSentence?: string | null;
  partOfSpeech?: string | null;
  deckId?: string | null;
  modelId: string;
  vector: Float32Array;
}

function isIdbAvailable(): boolean {
  return typeof window !== 'undefined' && 'indexedDB' in window;
}

function openVectorDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = window.indexedDB.open(VECTOR_DB_NAME, VECTOR_DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_CARD_VECTORS)) {
        db.createObjectStore(STORE_CARD_VECTORS, { keyPath: 'cardId' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () =>
      reject(req.error ?? new Error('Không thể mở kho vector IndexedDB.'));
  });
}

export async function getAllCachedCardVectors(
  expectedModelId?: string
): Promise<HydratedCardVector[]> {
  if (!isIdbAvailable()) return [];
  try {
    const db = await openVectorDb();
    const rawRows = await new Promise<StoredCardVector[]>((resolve, reject) => {
      const tx = db.transaction(STORE_CARD_VECTORS, 'readonly');
      const req = tx.objectStore(STORE_CARD_VECTORS).getAll();
      req.onsuccess = () => {
        db.close();
        resolve((req.result as StoredCardVector[]) ?? []);
      };
      req.onerror = () => {
        db.close();
        reject(req.error);
      };
    });

    return rawRows
      .filter((r) => !expectedModelId || r.modelId === expectedModelId)
      .map((r) => ({
        cardId: r.cardId,
        frontText: r.frontText,
        backText: r.backText,
        exampleSentence: r.exampleSentence ?? null,
        partOfSpeech: r.partOfSpeech ?? null,
        deckId: r.deckId ?? null,
        modelId: r.modelId,
        vector: new Float32Array(r.vectorBuffer),
      }));
  } catch {
    return [];
  }
}

export async function putCardVectorsBatch(
  items: HydratedCardVector[]
): Promise<void> {
  if (!isIdbAvailable() || items.length === 0) return;
  const db = await openVectorDb();
  const now = Date.now();

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_CARD_VECTORS, 'readwrite');
    const store = tx.objectStore(STORE_CARD_VECTORS);

    for (const item of items) {
      const copy = new Float32Array(item.vector);
      const record: StoredCardVector = {
        cardId: item.cardId,
        frontText: item.frontText,
        backText: item.backText,
        exampleSentence: item.exampleSentence ?? null,
        partOfSpeech: item.partOfSpeech ?? null,
        deckId: item.deckId ?? null,
        modelId: item.modelId,
        vectorBuffer: copy.buffer,
        updatedAt: now,
      };
      store.put(record);
    }

    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Không thể lưu cache vector.'));
    };
  });
}

export async function getVectorCacheCount(): Promise<number> {
  if (!isIdbAvailable()) return 0;
  try {
    const db = await openVectorDb();
    return await new Promise<number>((resolve) => {
      const tx = db.transaction(STORE_CARD_VECTORS, 'readonly');
      const req = tx.objectStore(STORE_CARD_VECTORS).count();
      req.onsuccess = () => {
        db.close();
        resolve(req.result ?? 0);
      };
      req.onerror = () => {
        db.close();
        resolve(0);
      };
    });
  } catch {
    return 0;
  }
}

export async function clearVectorCache(): Promise<void> {
  if (!isIdbAvailable()) return;
  try {
    const db = await openVectorDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_CARD_VECTORS, 'readwrite');
      tx.objectStore(STORE_CARD_VECTORS).clear();
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    });
  } catch {
    // Ignore
  }
}

/**
 * Deletes both browser Cache Storage entries created by Transformers.js (`transformers-cache`)
 * and local IndexedDB embeddings so users can reclaim disk space in 1 click.
 */
export async function purgeLocalAiModelCaches(): Promise<void> {
  await clearVectorCache();
  if (typeof window !== 'undefined' && 'caches' in window) {
    try {
      const keys = await window.caches.keys();
      await Promise.all(
        keys
          .filter(
            (k) =>
              k.toLowerCase().includes('transformers') ||
              k.toLowerCase().includes('huggingface') ||
              k.toLowerCase().includes('onnx')
          )
          .map((k) => window.caches.delete(k))
      );
    } catch {
      // Ignore cache API restrictions
    }
  }
}
