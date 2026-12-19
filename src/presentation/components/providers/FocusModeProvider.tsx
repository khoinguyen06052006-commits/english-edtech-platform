'use client';

import React, {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { usePathname } from 'next/navigation';
import { useBackgroundStudio } from '@/presentation/components/providers/BackgroundStudioProvider';

export interface FocusModeContextValue {
  /** True when either the URL is an active study session route OR a component called setFocusActive(true). */
  isFocusActive: boolean;
  /** True only when triggered by URL route matching. */
  isRouteFocus: boolean;
  /** True only when explicitly set by an active session component (e.g., FlashcardSession, QuizRoom, MockExamRunner). */
  isManualFocus: boolean;
  setFocusActive: (active: boolean) => void;
}

const FocusModeContext = createContext<FocusModeContextValue | null>(null);

/**
 * Layer 1: Route-level Focus Mode detection.
 * Strictly activates ONLY on actual active study/play/reading session URLs —
 * NEVER on catalog/configuration pages (/flashcards, /mindmap, /quiz, /reading, /grammar, /mock-exams).
 */
export function isFocusSessionRoute(pathname: string | null): boolean {
  if (!pathname) return false;
  // Active flashcard study routes: /decks/[id]/study or /flashcards/[id]/study
  if (/^\/(decks|flashcards)\/[^/]+\/study\/?$/.test(pathname)) return true;
  // Active passage reader: /reading/[slug] (not /reading catalog)
  if (/^\/reading\/[^/]+\/?$/.test(pathname)) return true;
  // Active mini-game play routes: /games/* (not /games hub)
  if (/^\/games\/[^/]+/.test(pathname)) return true;
  // Immersive active study labs
  if (
    pathname === '/shadow-cinema' ||
    pathname.startsWith('/shadow-cinema/') ||
    pathname === '/palace' ||
    pathname.startsWith('/palace/') ||
    pathname === '/galaxy' ||
    pathname.startsWith('/galaxy/') ||
    pathname === '/duel' ||
    pathname.startsWith('/duel/')
  ) {
    return true;
  }
  return false;
}

export function FocusModeProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { setFocusCalmOverride } = useBackgroundStudio();
  const [isManualFocus, setIsManualFocus] = useState(false);

  // Reset manual focus automatically whenever user navigates to a new route
  useEffect(() => {
    setIsManualFocus(false);
  }, [pathname]);

  const isRouteFocus = useMemo(
    () => isFocusSessionRoute(pathname),
    [pathname]
  );

  const isFocusActive = isRouteFocus || isManualFocus;

  // Automatically calm Background Studio (~500ms smooth dim) while Focus Mode is active
  useEffect(() => {
    setFocusCalmOverride(isFocusActive);
    return () => setFocusCalmOverride(false);
  }, [isFocusActive, setFocusCalmOverride]);

  // Sync data attribute on documentElement for subtle focus styling hooks
  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.setAttribute(
      'data-lc-focus',
      isFocusActive ? 'true' : 'false'
    );
    return () => {
      document.documentElement.setAttribute('data-lc-focus', 'false');
    };
  }, [isFocusActive]);

  const setFocusActive = useCallback((active: boolean) => {
    setIsManualFocus(active);
  }, []);

  const value = useMemo<FocusModeContextValue>(
    () => ({
      isFocusActive,
      isRouteFocus,
      isManualFocus,
      setFocusActive,
    }),
    [isFocusActive, isRouteFocus, isManualFocus, setFocusActive]
  );

  return (
    <FocusModeContext.Provider value={value}>
      {children}
    </FocusModeContext.Provider>
  );
}

export function useFocusMode(): FocusModeContextValue {
  const ctx = useContext(FocusModeContext);
  if (!ctx) {
    return {
      isFocusActive: false,
      isRouteFocus: false,
      isManualFocus: false,
      setFocusActive: () => {},
    };
  }
  return ctx;
}
