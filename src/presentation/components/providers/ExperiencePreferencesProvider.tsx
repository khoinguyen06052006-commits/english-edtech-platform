'use client';

import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  MonthlyThemeConfig,
  resolveMonthlyTheme,
  ThemePreferenceMode,
} from '@/shared/constants/monthly-themes';

export const THEME_PREFERENCE_STORAGE_KEY = 'linguacore_monthly_theme_mode';
export const MEMES_ENABLED_STORAGE_KEY = 'linguacore_memes_enabled';
export const SNOWFALL_ENABLED_STORAGE_KEY = 'linguacore_snowfall_enabled';
export const SURFACE_MODE_STORAGE_KEY = 'linguacore_surface_mode';

export type SurfaceMode = 'light' | 'aurora';

interface ExperiencePreferencesContextValue {
  themeMode: ThemePreferenceMode;
  activeTheme: MonthlyThemeConfig;
  setThemeMode: (mode: ThemePreferenceMode) => void;
  memesEnabled: boolean;
  setMemesEnabled: (enabled: boolean) => void;
  snowfallEnabled: boolean;
  setSnowfallEnabled: (enabled: boolean) => void;
  toggleSnowfall: () => void;
  surfaceMode: SurfaceMode;
  isAuroraDark: boolean;
  setSurfaceMode: (mode: SurfaceMode) => void;
  toggleSurfaceMode: () => void;
}

const ExperiencePreferencesContext =
  createContext<ExperiencePreferencesContextValue | null>(null);

function parseStoredThemeMode(raw: string | null): ThemePreferenceMode {
  if (!raw || raw === 'auto') return 'auto';
  if (raw === 'minimal') return 'minimal';
  const num = Number(raw);
  if (Number.isInteger(num) && num >= 1 && num <= 12) {
    return num as ThemePreferenceMode;
  }
  return 'auto';
}

export function ExperiencePreferencesProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [themeMode, setThemeModeState] = useState<ThemePreferenceMode>('auto');
  const [memesEnabled, setMemesEnabledState] = useState<boolean>(true);
  const [snowfallOverride, setSnowfallOverride] = useState<boolean | null>(null);
  const [surfaceMode, setSurfaceModeState] = useState<SurfaceMode>('light');

  useEffect(() => {
    try {
      const storedTheme = window.localStorage.getItem(
        THEME_PREFERENCE_STORAGE_KEY
      );
      setThemeModeState(parseStoredThemeMode(storedTheme));

      const storedMemes = window.localStorage.getItem(MEMES_ENABLED_STORAGE_KEY);
      if (storedMemes === 'false') {
        setMemesEnabledState(false);
      } else {
        setMemesEnabledState(true);
      }

      const storedSnow = window.localStorage.getItem(
        SNOWFALL_ENABLED_STORAGE_KEY
      );
      if (storedSnow === 'true') {
        setSnowfallOverride(true);
      } else if (storedSnow === 'false') {
        setSnowfallOverride(false);
      } else {
        setSnowfallOverride(null);
      }

      const storedSurface = window.localStorage.getItem(
        SURFACE_MODE_STORAGE_KEY
      );
      if (storedSurface === 'aurora') {
        setSurfaceModeState('aurora');
      } else {
        setSurfaceModeState('light');
      }
    } catch {
      // Safe fallback when localStorage is unavailable
    }
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const isDark = surfaceMode === 'aurora';
    document.documentElement.classList.toggle('dark', isDark);
    document.documentElement.classList.toggle('linguacore-aurora', isDark);
  }, [surfaceMode]);

  const setThemeMode = useCallback((mode: ThemePreferenceMode) => {
    setThemeModeState(mode);
    try {
      window.localStorage.setItem(THEME_PREFERENCE_STORAGE_KEY, String(mode));
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const setMemesEnabled = useCallback((enabled: boolean) => {
    setMemesEnabledState(enabled);
    try {
      window.localStorage.setItem(MEMES_ENABLED_STORAGE_KEY, String(enabled));
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const activeTheme = useMemo(
    () => resolveMonthlyTheme(themeMode),
    [themeMode]
  );

  // Smart default: auto-enable snowfall in December / Winter theme unless user explicitly overrides
  const snowfallEnabled = useMemo(() => {
    if (snowfallOverride !== null) return snowfallOverride;
    return activeTheme.motif === 'winter';
  }, [snowfallOverride, activeTheme.motif]);

  const setSnowfallEnabled = useCallback((enabled: boolean) => {
    setSnowfallOverride(enabled);
    try {
      window.localStorage.setItem(
        SNOWFALL_ENABLED_STORAGE_KEY,
        String(enabled)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const toggleSnowfall = useCallback(() => {
    setSnowfallEnabled(!snowfallEnabled);
  }, [snowfallEnabled, setSnowfallEnabled]);

  const setSurfaceMode = useCallback((mode: SurfaceMode) => {
    setSurfaceModeState(mode);
    try {
      window.localStorage.setItem(SURFACE_MODE_STORAGE_KEY, mode);
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const toggleSurfaceMode = useCallback(() => {
    setSurfaceMode(surfaceMode === 'aurora' ? 'light' : 'aurora');
  }, [surfaceMode, setSurfaceMode]);

  const isAuroraDark = surfaceMode === 'aurora';

  const value = useMemo(
    () => ({
      themeMode,
      activeTheme,
      setThemeMode,
      memesEnabled,
      setMemesEnabled,
      snowfallEnabled,
      setSnowfallEnabled,
      toggleSnowfall,
      surfaceMode,
      isAuroraDark,
      setSurfaceMode,
      toggleSurfaceMode,
    }),
    [
      themeMode,
      activeTheme,
      setThemeMode,
      memesEnabled,
      setMemesEnabled,
      snowfallEnabled,
      setSnowfallEnabled,
      toggleSnowfall,
      surfaceMode,
      isAuroraDark,
      setSurfaceMode,
      toggleSurfaceMode,
    ]
  );

  return (
    <ExperiencePreferencesContext.Provider value={value}>
      {children}
    </ExperiencePreferencesContext.Provider>
  );
}

export function useExperiencePreferences(): ExperiencePreferencesContextValue {
  const ctx = useContext(ExperiencePreferencesContext);
  if (!ctx) {
    return {
      themeMode: 'auto',
      activeTheme: resolveMonthlyTheme('auto'),
      setThemeMode: () => {},
      memesEnabled: true,
      setMemesEnabled: () => {},
      snowfallEnabled: false,
      setSnowfallEnabled: () => {},
      toggleSnowfall: () => {},
      surfaceMode: 'light',
      isAuroraDark: false,
      setSurfaceMode: () => {},
      toggleSurfaceMode: () => {},
    };
  }
  return ctx;
}
