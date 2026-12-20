'use client';

const DB_NAME = 'linguacore_custom_bg_v1';
const DB_VERSION = 1;
const STORE_NAME = 'backgrounds';
const ACTIVE_KEY = 'active';

export const MAX_CUSTOM_BG_BYTES = 12 * 1024 * 1024; // 12 MB
export const ACCEPTED_CUSTOM_BG_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

interface StoredCustomBackgroundRecord {
  id: string;
  name: string;
  width: number;
  height: number;
  fullBlob: Blob;
  thumbBlob: Blob;
  updatedAt: number;
}

export interface LoadedCustomBackground {
  name: string;
  width: number;
  height: number;
  fullUrl: string;
  thumbUrl: string;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('Trình duyệt không hỗ trợ IndexedDB.'));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () =>
      reject(req.error ?? new Error('Không thể mở bộ nhớ ảnh nền cục bộ.'));
  });
}

function decodeImageFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Không thể đọc tệp hình ảnh này.'));
    };
    img.src = objectUrl;
  });
}

function renderResizedBlob(
  img: HTMLImageElement,
  maxWidth: number,
  quality: number
): Promise<{ blob: Blob; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const natW = img.naturalWidth || img.width;
    const natH = img.naturalHeight || img.height;
    const scale = natW > maxWidth ? maxWidth / natW : 1;
    const targetW = Math.max(1, Math.round(natW * scale));
    const targetH = Math.max(1, Math.round(natH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      reject(new Error('Trình duyệt không hỗ trợ xử lý ảnh Canvas 2D.'));
      return;
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const tryExport = (mime: string, fallbackMime?: string) => {
      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve({ blob, width: targetW, height: targetH });
          } else if (fallbackMime) {
            tryExport(fallbackMime);
          } else {
            reject(new Error('Không thể nén ảnh nền.'));
          }
        },
        mime,
        quality
      );
    };

    tryExport('image/webp', 'image/jpeg');
  });
}

/**
 * Validates, resizes to max 1920px (WebP/JPEG 0.84) + generates ~420px preview thumb,
 * stores in IndexedDB (`linguacore_custom_bg_v1`), and returns Object URLs.
 */
export async function saveCustomBackgroundFile(
  file: File
): Promise<LoadedCustomBackground> {
  if (
    !ACCEPTED_CUSTOM_BG_TYPES.includes(
      file.type as (typeof ACCEPTED_CUSTOM_BG_TYPES)[number]
    )
  ) {
    throw new Error('Chỉ hỗ trợ ảnh định dạng .jpg, .png hoặc .webp.');
  }
  if (file.size > MAX_CUSTOM_BG_BYTES) {
    throw new Error('Ảnh vượt quá giới hạn 12 MB. Hãy chọn ảnh nhẹ hơn.');
  }

  const img = await decodeImageFile(file);
  const full = await renderResizedBlob(img, 1920, 0.84);
  const thumb = await renderResizedBlob(img, 420, 0.8);

  const record: StoredCustomBackgroundRecord = {
    id: ACTIVE_KEY,
    name: file.name || 'Ảnh nền cá nhân',
    width: full.width,
    height: full.height,
    fullBlob: full.blob,
    thumbBlob: thumb.blob,
    updatedAt: Date.now(),
  };

  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () =>
      reject(tx.error ?? new Error('Không thể lưu ảnh vào bộ nhớ trình duyệt.'));
  });
  db.close();

  return {
    name: record.name,
    width: record.width,
    height: record.height,
    fullUrl: URL.createObjectURL(record.fullBlob),
    thumbUrl: URL.createObjectURL(record.thumbBlob),
  };
}

export async function loadCustomBackground(): Promise<LoadedCustomBackground | null> {
  try {
    const db = await openDb();
    const record = await new Promise<StoredCustomBackgroundRecord | undefined>(
      (resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).get(ACTIVE_KEY);
        req.onsuccess = () =>
          resolve(req.result as StoredCustomBackgroundRecord | undefined);
        req.onerror = () => reject(req.error);
      }
    );
    db.close();

    if (!record || !record.fullBlob) return null;
    return {
      name: record.name,
      width: record.width,
      height: record.height,
      fullUrl: URL.createObjectURL(record.fullBlob),
      thumbUrl: URL.createObjectURL(record.thumbBlob || record.fullBlob),
    };
  } catch {
    return null;
  }
}

export async function deleteCustomBackground(): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(ACTIVE_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore cleanup errors
  }
}
