'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

export type GlobalEnglishAccent = 'en-US' | 'en-GB';

export const GLOBAL_ACCENT_STORAGE_KEY = 'linguacore_global_accent_v1';
export const GLOBAL_ACCENT_EVENT = 'linguacore:global-accent-updated';

export function readStoredAccentPreference(): GlobalEnglishAccent {
  if (typeof window === 'undefined') return 'en-US';
  try {
    const raw = window.localStorage.getItem(GLOBAL_ACCENT_STORAGE_KEY);
    return raw === 'en-GB' ? 'en-GB' : 'en-US';
  } catch {
    return 'en-US';
  }
}

export function writeStoredAccentPreference(accent: GlobalEnglishAccent): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(GLOBAL_ACCENT_STORAGE_KEY, accent);
    window.dispatchEvent(
      new CustomEvent(GLOBAL_ACCENT_EVENT, { detail: accent })
    );
  } catch {
    // Ignore storage quota errors
  }
}

interface AccentPreferenceContextValue {
  accent: GlobalEnglishAccent;
  setAccent: (next: GlobalEnglishAccent) => void;
  toggleAccent: () => void;
}

const AccentPreferenceContext = createContext<AccentPreferenceContextValue>({
  accent: 'en-US',
  setAccent: () => {},
  toggleAccent: () => {},
});

export function AccentPreferenceProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [accent, setAccentState] = useState<GlobalEnglishAccent>('en-US');

  useEffect(() => {
    setAccentState(readStoredAccentPreference());

    const sync = () => {
      setAccentState(readStoredAccentPreference());
    };
    window.addEventListener(GLOBAL_ACCENT_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(GLOBAL_ACCENT_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const setAccent = useCallback((next: GlobalEnglishAccent) => {
    setAccentState(next);
    writeStoredAccentPreference(next);
  }, []);

  const toggleAccent = useCallback(() => {
    setAccentState((prev) => {
      const next: GlobalEnglishAccent = prev === 'en-US' ? 'en-GB' : 'en-US';
      writeStoredAccentPreference(next);
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({ accent, setAccent, toggleAccent }),
    [accent, setAccent, toggleAccent]
  );

  return (
    <AccentPreferenceContext.Provider value={value}>
      {children}
    </AccentPreferenceContext.Provider>
  );
}

export function useAccentPreference(): AccentPreferenceContextValue {
  return useContext(AccentPreferenceContext);
}
