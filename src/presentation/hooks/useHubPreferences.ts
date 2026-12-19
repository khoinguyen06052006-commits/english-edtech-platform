'use client';

import { useCallback, useEffect, useState } from 'react';

const PINNED_STORAGE_KEY = 'linguacore_hub_pinned_v1';
const RECENT_STORAGE_KEY = 'linguacore_hub_recent_v1';
const HUB_PREFS_EVENT = 'linguacore:hub-prefs-changed';

const MAX_PINNED = 8;
const MAX_RECENT = 6;

function readStringArray(key: string, max: number): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is string => typeof item === 'string' && item.length > 0)
      .slice(0, max);
  } catch {
    return [];
  }
}

function writeStringArray(key: string, values: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(values));
    window.dispatchEvent(new Event(HUB_PREFS_EVENT));
  } catch {
    // Ignore storage quota errors
  }
}

export function recordHubToolVisit(toolId: string): void {
  if (!toolId || typeof window === 'undefined') return;
  const existing = readStringArray(RECENT_STORAGE_KEY, MAX_RECENT);
  const next = [toolId, ...existing.filter((id) => id !== toolId)].slice(
    0,
    MAX_RECENT
  );
  writeStringArray(RECENT_STORAGE_KEY, next);
}

export function useHubPreferences() {
  const [mounted, setMounted] = useState(false);
  const [pinnedIds, setPinnedIds] = useState<string[]>([]);
  const [recentIds, setRecentIds] = useState<string[]>([]);

  const syncFromStorage = useCallback(() => {
    setPinnedIds(readStringArray(PINNED_STORAGE_KEY, MAX_PINNED));
    setRecentIds(readStringArray(RECENT_STORAGE_KEY, MAX_RECENT));
  }, []);

  useEffect(() => {
    setMounted(true);
    syncFromStorage();
    window.addEventListener(HUB_PREFS_EVENT, syncFromStorage);
    window.addEventListener('storage', syncFromStorage);
    return () => {
      window.removeEventListener(HUB_PREFS_EVENT, syncFromStorage);
      window.removeEventListener('storage', syncFromStorage);
    };
  }, [syncFromStorage]);

  const isPinned = useCallback(
    (toolId: string) => pinnedIds.includes(toolId),
    [pinnedIds]
  );

  const togglePin = useCallback((toolId: string) => {
    const current = readStringArray(PINNED_STORAGE_KEY, MAX_PINNED);
    const exists = current.includes(toolId);
    const next = exists
      ? current.filter((id) => id !== toolId)
      : [toolId, ...current].slice(0, MAX_PINNED);
    setPinnedIds(next);
    writeStringArray(PINNED_STORAGE_KEY, next);
  }, []);

  const recordRecent = useCallback((toolId: string) => {
    recordHubToolVisit(toolId);
    setRecentIds(readStringArray(RECENT_STORAGE_KEY, MAX_RECENT));
  }, []);

  const clearRecent = useCallback(() => {
    setRecentIds([]);
    writeStringArray(RECENT_STORAGE_KEY, []);
  }, []);

  return {
    mounted,
    pinnedIds,
    recentIds,
    isPinned,
    togglePin,
    recordRecent,
    clearRecent,
  };
}
