'use client';

import React, {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { usePathname } from 'next/navigation';
import {
  deleteCustomBackground,
  loadCustomBackground,
  saveCustomBackgroundFile,
} from '@/lib/storage/custom-background-db';
import { useExperiencePreferences } from '@/presentation/components/providers/ExperiencePreferencesProvider';
import {
  BackgroundWorldId,
  CircadianSlot,
  GlassOpacityLevel,
  ParticleDensity,
  getCurrentCircadianSlot,
} from '@/shared/constants/background-worlds';

export const BG_STUDIO_STORAGE_KEY = 'linguacore_bg_studio_v1';

interface StoredBgStudioConfig {
  world?: BackgroundWorldId;
  worldUserSet?: boolean;
  autoCircadian?: boolean;
  keepNightSceneInLight?: boolean;
  vibrance?: number;
  density?: ParticleDensity;
  glassOpacity?: GlassOpacityLevel;
}

export interface BackgroundStudioContextValue {
  mounted: boolean;
  world: BackgroundWorldId;
  setWorld: (world: BackgroundWorldId) => void;
  autoCircadian: boolean;
  setAutoCircadian: (enabled: boolean) => void;
  circadianSlot: CircadianSlot;
  keepNightSceneInLight: boolean;
  setKeepNightSceneInLight: (enabled: boolean) => void;
  particlesEnabled: boolean;
  setParticlesEnabled: (enabled: boolean) => void;
  toggleParticles: () => void;
  vibrance: number;
  setVibrance: (value: number) => void;
  density: ParticleDensity;
  setDensity: (density: ParticleDensity) => void;
  glassOpacity: GlassOpacityLevel;
  setGlassOpacity: (level: GlassOpacityLevel) => void;
  focusCalmOverride: boolean;
  setFocusCalmOverride: (active: boolean) => void;
  isFocusCalmActive: boolean;
  customBgUrl: string | null;
  customBgThumbUrl: string | null;
  customBgName: string | null;
  customBgBusy: boolean;
  customBgError: string | null;
  uploadCustomBackground: (file: File) => Promise<boolean>;
  removeCustomBackground: () => Promise<void>;
  resetToDefaults: () => void;
}

const VALID_WORLDS: BackgroundWorldId[] = [
  'aurora-ribbons',
  'starfield-parallax',
  'rainy-window',
  'floating-glow',
  'constellation-mesh',
  'zen-matte',
];

const VALID_DENSITIES: ParticleDensity[] = ['low', 'medium', 'high'];
const VALID_GLASS_LEVELS: GlassOpacityLevel[] = ['sheer', 'balanced', 'solid'];

const GLASS_VARS: Record<
  GlassOpacityLevel,
  { darkAlpha: string; lightAlpha: string; blur: string }
> = {
  sheer: { darkAlpha: '0.62', lightAlpha: '0.78', blur: '14px' },
  balanced: { darkAlpha: '0.80', lightAlpha: '0.92', blur: '12px' },
  solid: { darkAlpha: '0.94', lightAlpha: '0.98', blur: '8px' },
};

const BackgroundStudioContext =
  createContext<BackgroundStudioContextValue | null>(null);

function isAutoCalmPath(pathname: string | null): boolean {
  if (!pathname) return false;
  if (/^\/(decks|flashcards)\/[^/]+\/study\/?$/.test(pathname)) return true;
  if (pathname.startsWith('/reading/') && pathname !== '/reading') return true;
  if (pathname.startsWith('/games/') && pathname !== '/games') return true;
  if (pathname.startsWith('/quizzes/') && pathname !== '/quizzes') return true;
  return false;
}

export function BackgroundStudioProvider({
  children,
}: {
  children: ReactNode;
}) {
  const pathname = usePathname();
  const {
    isAuroraDark,
    snowfallEnabled,
    setSnowfallEnabled,
    toggleSnowfall,
  } = useExperiencePreferences();

  const [mounted, setMounted] = useState(false);
  const [explicitWorld, setExplicitWorld] = useState<BackgroundWorldId | null>(
    null
  );
  const [autoCircadian, setAutoCircadianState] = useState(false);
  const [keepNightSceneInLight, setKeepNightSceneInLightState] =
    useState(false);
  const [circadianSlot, setCircadianSlot] = useState<CircadianSlot>('day');
  const [vibrance, setVibranceState] = useState(75);
  const [density, setDensityState] = useState<ParticleDensity>('medium');
  const [glassOpacity, setGlassOpacityState] =
    useState<GlassOpacityLevel>('balanced');
  const [focusCalmOverride, setFocusCalmOverride] = useState(false);

  // User custom background stored locally in IndexedDB
  const [customBgUrl, setCustomBgUrl] = useState<string | null>(null);
  const [customBgThumbUrl, setCustomBgThumbUrl] = useState<string | null>(null);
  const [customBgName, setCustomBgName] = useState<string | null>(null);
  const [customBgBusy, setCustomBgBusy] = useState(false);
  const [customBgError, setCustomBgError] = useState<string | null>(null);
  const customUrlsRef = useRef<{ full: string | null; thumb: string | null }>({
    full: null,
    thumb: null,
  });

  const revokeCustomUrls = useCallback(() => {
    if (customUrlsRef.current.full) {
      URL.revokeObjectURL(customUrlsRef.current.full);
      customUrlsRef.current.full = null;
    }
    if (customUrlsRef.current.thumb) {
      URL.revokeObjectURL(customUrlsRef.current.thumb);
      customUrlsRef.current.thumb = null;
    }
  }, []);

  // Hydrate cleanly on client mount + load IndexedDB custom background if saved
  useEffect(() => {
    let active = true;
    setMounted(true);
    setCircadianSlot(getCurrentCircadianSlot());

    try {
      const raw = window.localStorage.getItem(BG_STUDIO_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as StoredBgStudioConfig;
        if (
          parsed.worldUserSet &&
          parsed.world &&
          VALID_WORLDS.includes(parsed.world)
        ) {
          setExplicitWorld(parsed.world);
        }
        if (typeof parsed.autoCircadian === 'boolean') {
          setAutoCircadianState(parsed.autoCircadian);
        }
        if (typeof parsed.keepNightSceneInLight === 'boolean') {
          setKeepNightSceneInLightState(parsed.keepNightSceneInLight);
        }
        if (
          typeof parsed.vibrance === 'number' &&
          Number.isFinite(parsed.vibrance)
        ) {
          setVibranceState(
            Math.max(30, Math.min(100, Math.round(parsed.vibrance)))
          );
        }
        if (parsed.density && VALID_DENSITIES.includes(parsed.density)) {
          setDensityState(parsed.density);
        }
        if (
          parsed.glassOpacity &&
          VALID_GLASS_LEVELS.includes(parsed.glassOpacity)
        ) {
          setGlassOpacityState(parsed.glassOpacity);
        }
      }
    } catch {
      // Safe fallback when storage is unavailable
    }

    void loadCustomBackground().then((loaded) => {
      if (!active) {
        if (loaded) {
          URL.revokeObjectURL(loaded.fullUrl);
          URL.revokeObjectURL(loaded.thumbUrl);
        }
        return;
      }
      if (loaded) {
        revokeCustomUrls();
        customUrlsRef.current = {
          full: loaded.fullUrl,
          thumb: loaded.thumbUrl,
        };
        setCustomBgUrl(loaded.fullUrl);
        setCustomBgThumbUrl(loaded.thumbUrl);
        setCustomBgName(loaded.name);
      }
    });

    return () => {
      active = false;
      revokeCustomUrls();
    };
  }, [revokeCustomUrls]);

  // Keep circadian time slot accurate every minute when enabled
  useEffect(() => {
    if (!autoCircadian) return;
    setCircadianSlot(getCurrentCircadianSlot());
    const id = window.setInterval(() => {
      setCircadianSlot(getCurrentCircadianSlot());
    }, 60000);
    return () => window.clearInterval(id);
  }, [autoCircadian]);

  // Effective world: defaults to aurora-ribbons in Dark, floating-glow in Light until user picks
  const world: BackgroundWorldId =
    explicitWorld ?? (isAuroraDark ? 'aurora-ribbons' : 'floating-glow');

  const persistConfig = useCallback((next: StoredBgStudioConfig) => {
    try {
      const existingRaw = window.localStorage.getItem(BG_STUDIO_STORAGE_KEY);
      const existing = existingRaw
        ? (JSON.parse(existingRaw) as StoredBgStudioConfig)
        : {};
      window.localStorage.setItem(
        BG_STUDIO_STORAGE_KEY,
        JSON.stringify({ ...existing, ...next })
      );
    } catch {
      // Ignore quota errors
    }
  }, []);

  // Sync CSS variables & data-lc-glass attribute on documentElement
  useEffect(() => {
    if (typeof document === 'undefined' || !mounted) return;
    const root = document.documentElement;
    const vars = GLASS_VARS[glassOpacity];
    root.style.setProperty('--lc-glass-alpha-dark', vars.darkAlpha);
    root.style.setProperty('--lc-glass-alpha-light', vars.lightAlpha);
    root.style.setProperty(
      '--lc-glass-alpha',
      isAuroraDark ? vars.darkAlpha : vars.lightAlpha
    );
    root.style.setProperty('--lc-glass-blur', vars.blur);
    root.style.setProperty('--lc-bg-vibrance', (vibrance / 100).toFixed(2));
    root.setAttribute('data-lc-glass', glassOpacity);
  }, [glassOpacity, isAuroraDark, mounted, vibrance]);

  const setWorld = useCallback(
    (nextWorld: BackgroundWorldId) => {
      setExplicitWorld(nextWorld);
      persistConfig({ world: nextWorld, worldUserSet: true });
    },
    [persistConfig]
  );

  const setAutoCircadian = useCallback(
    (enabled: boolean) => {
      setAutoCircadianState(enabled);
      if (enabled) setCircadianSlot(getCurrentCircadianSlot());
      persistConfig({ autoCircadian: enabled });
    },
    [persistConfig]
  );

  const setKeepNightSceneInLight = useCallback(
    (enabled: boolean) => {
      setKeepNightSceneInLightState(enabled);
      persistConfig({ keepNightSceneInLight: enabled });
    },
    [persistConfig]
  );

  const setVibrance = useCallback(
    (value: number) => {
      const clamped = Math.max(30, Math.min(100, Math.round(value)));
      setVibranceState(clamped);
      persistConfig({ vibrance: clamped });
    },
    [persistConfig]
  );

  const setDensity = useCallback(
    (nextDensity: ParticleDensity) => {
      setDensityState(nextDensity);
      persistConfig({ density: nextDensity });
    },
    [persistConfig]
  );

  const setGlassOpacity = useCallback(
    (level: GlassOpacityLevel) => {
      setGlassOpacityState(level);
      persistConfig({ glassOpacity: level });
    },
    [persistConfig]
  );

  const uploadCustomBackground = useCallback(
    async (file: File): Promise<boolean> => {
      setCustomBgBusy(true);
      setCustomBgError(null);
      try {
        const saved = await saveCustomBackgroundFile(file);
        revokeCustomUrls();
        customUrlsRef.current = {
          full: saved.fullUrl,
          thumb: saved.thumbUrl,
        };
        setCustomBgUrl(saved.fullUrl);
        setCustomBgThumbUrl(saved.thumbUrl);
        setCustomBgName(saved.name);
        return true;
      } catch (err) {
        setCustomBgError(
          err instanceof Error
            ? err.message
            : 'Không thể tải ảnh nền riêng lên trình duyệt.'
        );
        return false;
      } finally {
        setCustomBgBusy(false);
      }
    },
    [revokeCustomUrls]
  );

  const removeCustomBackground = useCallback(async () => {
    setCustomBgBusy(true);
    setCustomBgError(null);
    try {
      await deleteCustomBackground();
      revokeCustomUrls();
      setCustomBgUrl(null);
      setCustomBgThumbUrl(null);
      setCustomBgName(null);
    } finally {
      setCustomBgBusy(false);
    }
  }, [revokeCustomUrls]);

  const resetToDefaults = useCallback(() => {
    setExplicitWorld(null);
    setAutoCircadianState(false);
    setKeepNightSceneInLightState(false);
    setVibranceState(75);
    setDensityState('medium');
    setGlassOpacityState('balanced');
    setSnowfallEnabled(true);
    void removeCustomBackground();
    try {
      window.localStorage.removeItem(BG_STUDIO_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }, [removeCustomBackground, setSnowfallEnabled]);

  const isFocusCalmActive = useMemo(
    () => focusCalmOverride || isAutoCalmPath(pathname),
    [focusCalmOverride, pathname]
  );

  const value = useMemo<BackgroundStudioContextValue>(
    () => ({
      mounted,
      world,
      setWorld,
      autoCircadian,
      setAutoCircadian,
      circadianSlot,
      keepNightSceneInLight,
      setKeepNightSceneInLight,
      particlesEnabled: snowfallEnabled,
      setParticlesEnabled: setSnowfallEnabled,
      toggleParticles: toggleSnowfall,
      vibrance,
      setVibrance,
      density,
      setDensity,
      glassOpacity,
      setGlassOpacity,
      focusCalmOverride,
      setFocusCalmOverride,
      isFocusCalmActive,
      customBgUrl,
      customBgThumbUrl,
      customBgName,
      customBgBusy,
      customBgError,
      uploadCustomBackground,
      removeCustomBackground,
      resetToDefaults,
    }),
    [
      mounted,
      world,
      setWorld,
      autoCircadian,
      setAutoCircadian,
      circadianSlot,
      keepNightSceneInLight,
      setKeepNightSceneInLight,
      snowfallEnabled,
      setSnowfallEnabled,
      toggleSnowfall,
      vibrance,
      setVibrance,
      density,
      setDensity,
      glassOpacity,
      setGlassOpacity,
      focusCalmOverride,
      isFocusCalmActive,
      customBgUrl,
      customBgThumbUrl,
      customBgName,
      customBgBusy,
      customBgError,
      uploadCustomBackground,
      removeCustomBackground,
      resetToDefaults,
    ]
  );

  return (
    <BackgroundStudioContext.Provider value={value}>
      {children}
    </BackgroundStudioContext.Provider>
  );
}

export function useBackgroundStudio(): BackgroundStudioContextValue {
  const ctx = useContext(BackgroundStudioContext);
  if (!ctx) {
    return {
      mounted: false,
      world: 'aurora-ribbons',
      setWorld: () => {},
      autoCircadian: false,
      setAutoCircadian: () => {},
      circadianSlot: 'day',
      keepNightSceneInLight: false,
      setKeepNightSceneInLight: () => {},
      particlesEnabled: false,
      setParticlesEnabled: () => {},
      toggleParticles: () => {},
      vibrance: 75,
      setVibrance: () => {},
      density: 'medium',
      setDensity: () => {},
      glassOpacity: 'balanced',
      setGlassOpacity: () => {},
      focusCalmOverride: false,
      setFocusCalmOverride: () => {},
      isFocusCalmActive: false,
      customBgUrl: null,
      customBgThumbUrl: null,
      customBgName: null,
      customBgBusy: false,
      customBgError: null,
      uploadCustomBackground: async () => false,
      removeCustomBackground: async () => {},
      resetToDefaults: () => {},
    };
  }
  return ctx;
}
