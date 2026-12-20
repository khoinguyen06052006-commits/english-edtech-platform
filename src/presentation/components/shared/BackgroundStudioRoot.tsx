'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useBackgroundStudio } from '@/presentation/components/providers/BackgroundStudioProvider';
import { useExperiencePreferences } from '@/presentation/components/providers/ExperiencePreferencesProvider';
import { AmbientBackgroundCanvas } from '@/presentation/components/shared/AmbientBackgroundCanvas';
import { HorizonSilhouetteSvg } from '@/presentation/components/shared/HorizonSilhouetteSvg';
import { BACKGROUND_ASSETS } from '@/shared/constants/background-assets';
import {
  BACKGROUND_WORLDS,
  CIRCADIAN_PALETTES,
  getMonthlyParticleProfile,
} from '@/shared/constants/background-worlds';

export function BackgroundStudioRoot() {
  const { activeTheme, isAuroraDark } = useExperiencePreferences();
  const {
    mounted,
    world,
    autoCircadian,
    circadianSlot,
    particlesEnabled,
    vibrance,
    density,
    keepNightSceneInLight,
    customBgUrl,
    isFocusCalmActive,
  } = useBackgroundStudio();

  const worldMeta = BACKGROUND_WORLDS[world];
  const circadianPalette = CIRCADIAN_PALETTES[circadianSlot];
  const particleProfile = useMemo(
    () => getMonthlyParticleProfile(activeTheme.month),
    [activeTheme.month]
  );

  // Determine whether to display the dark/night photography variant
  const useDarkScene = isAuroraDark || keepNightSceneInLight;
  const targetPhotoUrl = useMemo(() => {
    if (!mounted) return null;
    if (customBgUrl) return customBgUrl;
    const assetPair = BACKGROUND_ASSETS[world];
    const variant = useDarkScene ? assetPair?.dark : assetPair?.light;
    return variant?.full ?? null;
  }, [mounted, customBgUrl, world, useDarkScene]);

  // Smooth 700ms crossfade state (strictly lazy-loads only the active photo)
  const [previousPhotoUrl, setPreviousPhotoUrl] = useState<string | null>(null);
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);
  const [failedUrls, setFailedUrls] = useState<Record<string, true>>({});
  const lastActiveRef = useRef<string | null>(null);
  const fadeCleanupRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (lastActiveRef.current && lastActiveRef.current !== targetPhotoUrl) {
      const prev = lastActiveRef.current;
      setPreviousPhotoUrl(prev);
      if (fadeCleanupRef.current) {
        clearTimeout(fadeCleanupRef.current);
      }
      fadeCleanupRef.current = setTimeout(() => {
        setPreviousPhotoUrl(null);
      }, 760);
    }
    lastActiveRef.current = targetPhotoUrl;
    return () => {
      if (fadeCleanupRef.current) {
        clearTimeout(fadeCleanupRef.current);
      }
    };
  }, [targetPhotoUrl]);

  const activePhotoValid =
    Boolean(targetPhotoUrl) && !failedUrls[targetPhotoUrl ?? ''];
  const activePhotoLoaded =
    activePhotoValid && loadedUrl === targetPhotoUrl;
  const photoActive =
    activePhotoLoaded ||
    (Boolean(previousPhotoUrl) && !failedUrls[previousPhotoUrl ?? '']);

  // Vibrance (30%–100%) scaled smoothly + gently calmed on Focus Calm routes
  const clarity = Math.max(0.3, Math.min(1, vibrance / 100));
  const effectiveVibrance = Math.max(
    0.26,
    Math.min(1, clarity * (isFocusCalmActive ? 0.72 : 1))
  );

  // Smart Atmospheric Veil opacity (ensures WCAG AA text legibility across Light & Dark)
  const veilAlpha = useMemo(() => {
    const calmBoost = isFocusCalmActive ? 0.16 : 0;
    if (isAuroraDark) {
      // Dark Mode: rgba(9, 15, 29, alpha) -> 0.34 at 100% vibrance, 0.62 at 30% vibrance
      const base = 0.62 - (clarity - 0.3) * 0.4;
      return Math.min(0.8, Math.max(0.28, base + calmBoost));
    }
    if (keepNightSceneInLight && !customBgUrl) {
      // Night scene under Light Mode UI needs stronger protective bright veil for #0F172A text
      const base = 0.74 - (clarity - 0.3) * 0.24;
      return Math.min(0.86, Math.max(0.54, base + calmBoost * 0.85));
    }
    // Standard Light Mode: rgba(246, 248, 252, alpha) -> 0.40 at 100% vibrance, 0.68 at 30% vibrance
    const base = 0.68 - (clarity - 0.3) * 0.4;
    return Math.min(0.85, Math.max(0.36, base + calmBoost));
  }, [isAuroraDark, keepNightSceneInLight, customBgUrl, clarity, isFocusCalmActive]);

  const baseSkyBackground = isAuroraDark
    ? worldMeta.darkSkyGradient
    : world === 'zen-matte'
      ? worldMeta.lightSkyGradient
      : world === 'floating-glow' || world === 'aurora-ribbons'
        ? activeTheme.meshPalette.baseGradient
        : worldMeta.lightSkyGradient;

  return (
    <div
      aria-hidden="true"
      data-lc-calm={isFocusCalmActive ? 'true' : 'false'}
      className="lc-background-root pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* ── Base Layer: Rich Multi-Layer Sky Gradient Fallback (always present, 0 broken images) ── */}
      <div
        className="absolute inset-0 transition-all duration-700"
        style={{ background: baseSkyBackground }}
      />

      {/* Fallback atmospheric orbs (visible subtly or full when real photo is unavailable) */}
      {world !== 'zen-matte' && !photoActive && (
        <div
          className="absolute inset-0 transition-opacity duration-700"
          style={{ opacity: effectiveVibrance }}
        >
          <div
            className="absolute -left-24 -top-24 h-[440px] w-[440px] rounded-full blur-3xl transition-colors duration-700"
            style={{
              background: `radial-gradient(circle, ${activeTheme.meshPalette.orbTopLeft} 0%, transparent 72%)`,
            }}
          />
          <div
            className="absolute -right-24 top-8 h-[420px] w-[420px] rounded-full blur-3xl transition-colors duration-700"
            style={{
              background: `radial-gradient(circle, ${activeTheme.meshPalette.orbTopRight} 0%, transparent 72%)`,
            }}
          />
          <div
            className="absolute bottom-[-130px] left-1/3 h-[380px] w-[480px] rounded-full blur-3xl transition-colors duration-700"
            style={{
              background: `radial-gradient(circle, ${activeTheme.meshPalette.orbBottomCenter} 0%, transparent 74%)`,
            }}
          />
        </div>
      )}

      {/* ── Layer 1: Local Real-World Photography (or Custom IndexedDB Photo) + 700ms Crossfade + GPU Ken Burns ── */}
      {previousPhotoUrl &&
        previousPhotoUrl !== targetPhotoUrl &&
        !failedUrls[previousPhotoUrl] && (
          <div className="absolute inset-0 overflow-hidden transition-opacity duration-700 opacity-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previousPhotoUrl}
              alt=""
              decoding="async"
              className="lc-ken-burns h-full w-full object-cover object-center"
            />
          </div>
        )}

      {activePhotoValid && targetPhotoUrl && (
        <div
          className={`absolute inset-0 overflow-hidden transition-opacity duration-700 ${
            activePhotoLoaded ? 'opacity-100' : 'opacity-0'
          }`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            key={targetPhotoUrl}
            src={targetPhotoUrl}
            alt=""
            loading="eager"
            decoding="async"
            onLoad={() => setLoadedUrl(targetPhotoUrl)}
            onError={() =>
              setFailedUrls((prev) => ({ ...prev, [targetPhotoUrl]: true }))
            }
            className={`lc-ken-burns h-full w-full object-cover object-center ${
              isFocusCalmActive ? 'lc-ken-burns-paused' : ''
            }`}
          />
        </div>
      )}

      {/* ── Smart Atmospheric Veil (WCAG AA contrast balancing + Auto-Calm darkening/brightening) ── */}
      <div
        className="absolute inset-0 transition-all duration-500"
        style={{
          backgroundColor: isAuroraDark
            ? `rgba(9, 15, 29, ${veilAlpha.toFixed(3)})`
            : `rgba(246, 248, 252, ${veilAlpha.toFixed(3)})`,
        }}
      />

      {/* Soft cinematic vignette for visual focus around page center */}
      <div
        className="absolute inset-0 transition-opacity duration-500"
        style={{
          background: isAuroraDark
            ? 'radial-gradient(ellipse 85% 75% at 50% 42%, transparent 34%, rgba(5, 10, 22, 0.48) 100%)'
            : 'radial-gradient(ellipse 85% 75% at 50% 40%, rgba(255, 255, 255, 0.06) 24%, rgba(226, 232, 240, 0.34) 100%)',
        }}
      />

      {/* Optional 4-slot Circadian tint overlay (only active when user enables Auto-Circadian) */}
      {mounted && autoCircadian && world !== 'zen-matte' && (
        <div
          className="absolute inset-0 transition-all duration-700"
          style={{
            opacity: isFocusCalmActive ? 0.55 : 0.85,
            background: isAuroraDark
              ? circadianPalette.darkOverlay
              : circadianPalette.lightOverlay,
          }}
        />
      )}

      {/* Anti-banding ultra-subtle inline SVG noise grain (0 external assets) */}
      <svg
        className="absolute inset-0 h-full w-full opacity-[0.022] dark:opacity-[0.032]"
        xmlns="http://www.w3.org/2000/svg"
      >
        <filter id="lc-bg-grain-filter">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.72"
            numOctaves="2"
            stitchTiles="stitch"
          />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#lc-bg-grain-filter)" />
      </svg>

      {/* ── Layer 2: Unified Single 60fps Optical Physics Canvas (6 Worlds + 12-Month 3-Tier Particles) ── */}
      {mounted && (
        <AmbientBackgroundCanvas
          world={world}
          particleProfile={particleProfile}
          particlesEnabled={particlesEnabled}
          density={density}
          vibrance={vibrance}
          isDark={isAuroraDark}
          useDarkScene={useDarkScene}
          isFocusCalm={isFocusCalmActive}
          hasCustomBg={Boolean(customBgUrl)}
        />
      )}

      {/* ── Reactive Sky Pulse Horizon Wave (+ SVG silhouette fallback only if photo unavailable) ── */}
      <HorizonSilhouetteSvg
        world={world}
        motif={activeTheme.motif}
        month={activeTheme.month}
        isDark={isAuroraDark}
        isFocusCalm={isFocusCalmActive}
        circadianGlow={
          mounted && autoCircadian ? circadianPalette.horizonGlow : null
        }
        photoActive={photoActive}
      />
    </div>
  );
}
