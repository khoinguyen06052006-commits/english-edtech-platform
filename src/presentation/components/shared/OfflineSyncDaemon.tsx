'use client';

import { useEffect } from 'react';
import { flushOfflineSyncQueue } from '@/lib/offline/offline-vault';

/**
 * Lightweight background listener that replays queued IndexedDB offline reviews
 * whenever the browser reconnects to the internet.
 */
export function OfflineSyncDaemon() {
  useEffect(() => {
    const handleOnline = () => {
      void flushOfflineSyncQueue();
    };

    window.addEventListener('online', handleOnline);
    // Also flush any leftover queue on fresh page mount when online
    if (typeof navigator !== 'undefined' && navigator.onLine) {
      const timer = window.setTimeout(() => {
        void flushOfflineSyncQueue();
      }, 2500);
      return () => {
        window.clearTimeout(timer);
        window.removeEventListener('online', handleOnline);
      };
    }

    return () => {
      window.removeEventListener('online', handleOnline);
    };
  }, []);

  return null;
}
