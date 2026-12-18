'use client';

import { useMemo } from 'react';
import { useBackgroundStudio } from '@/presentation/components/providers/BackgroundStudioProvider';
import { useExperiencePreferences } from '@/presentation/components/providers/ExperiencePreferencesProvider';
import { AmbientBackgroundCanvas } from '@/presentation/components/shared/AmbientBackgroundCanvas';
import { HorizonSilhouetteSvg } from '@/presentation/components/shared/HorizonSilhouetteSvg';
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
    isFocusCalmActive,
  } = useBackgroundStudio();

  const worldMeta = BACKGROUND_WORLDS[world];
  const circadianPalette = CIRCADIAN_PALETTES[circadianSlot];
  const particleProfile = useMemo(
    () => getMonthlyParticleProfile(activeTheme.month),
    [activeTheme.month]
  );

  // Vibrance (30%–100%) scaled smoothly + gently dimmed on Focus Calm routes
  const effectiveVibrance = Math.max(
    0.26,
    Math.min(1, (vibrance / 100) * (isFocusCalmActive ? 0.72 : 1))
  );

  const ribbonColors = isAuroraDark
    ? worldMeta.ribbonColorsDark
    : worldMeta.ribbonColorsLight;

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
      className="lc-background-root pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* ── Layer 1: Multi-point Sky Mesh Gradient + Monthly Atmospheric Orbs + Circadian Overlay + Grain ── */}
      <div
        className="absolute inset-0 transition-all duration-700"
        style={{ background: baseSkyBackground }}
      />

      {/* World ambient tint & monthly orbs (modulated by vibrance + Auto-Calm) */}
      {world !== 'zen-matte' && (
        <div
          className="absolute inset-0 transition-opacity duration-700"
          style={{ opacity: effectiveVibrance }}
        >
          {/* Monthly theme atmospheric orbs */}
          <div
            className="absolute -left-24 -top-24 h-[440px] w-[440px] rounded-full blur-3xl transition-colors duration-700"
            style={{
              background: isAuroraDark
                ? `radial-gradient(circle, ${activeTheme.meshPalette.orbTopLeft} 0%, transparent 72%)`
                : `radial-gradient(circle, ${activeTheme.meshPalette.orbTopLeft} 0%, transparent 70%)`,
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

          {/* Optional 4-slot Circadian overlay (only active when user enables Auto-Circadian) */}
          {mounted && autoCircadian && (
            <div
              className="absolute inset-0 transition-all duration-700"
              style={{
                background: isAuroraDark
                  ? circadianPalette.darkOverlay
                  : circadianPalette.lightOverlay,
              }}
            />
          )}
        </div>
      )}

      {/* Anti-banding ultra-subtle inline SVG noise grain (0 external assets) */}
      <svg
        className="absolute inset-0 h-full w-full opacity-[0.028] dark:opacity-[0.036]"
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

      {/* ── Layer 2: 3 GPU-Accelerated Blurred Silk Aurora Ribbons (aurora-ribbons world) ── */}
      {world === 'aurora-ribbons' && (
        <div
          className="absolute inset-0 overflow-hidden transition-opacity duration-700"
          style={{
            opacity: effectiveVibrance * (isFocusCalmActive ? 0.58 : 0.92),
          }}
        >
          <div
            className="lc-aurora-ribbon lc-aurora-ribbon-a absolute -left-[15%] top-[-12%] h-[46vh] w-[80vw] rounded-full blur-3xl"
            style={{
              background: `linear-gradient(115deg, transparent 10%, ${ribbonColors[0]} 48%, transparent 88%)`,
            }}
          />
          <div
            className="lc-aurora-ribbon lc-aurora-ribbon-b absolute left-[12%] top-[4%] h-[42vh] w-[85vw] rounded-full blur-3xl"
            style={{
              background: `linear-gradient(102deg, transparent 12%, ${ribbonColors[1]} 52%, transparent 88%)`,
            }}
          />
          <div
            className="lc-aurora-ribbon lc-aurora-ribbon-c absolute -right-[12%] top-[10%] h-[44vh] w-[76vw] rounded-full blur-3xl"
            style={{
              background: `linear-gradient(125deg, transparent 14%, ${ribbonColors[2]} 50%, transparent 86%)`,
            }}
          />
        </div>
      )}

      {/* ── Layer 3: Layered Horizon Silhouette SVG + Reactive Sky Pulse Wave ── */}
      <HorizonSilhouetteSvg
        world={world}
        motif={activeTheme.motif}
        month={activeTheme.month}
        isDark={isAuroraDark}
        isFocusCalm={isFocusCalmActive}
        circadianGlow={
          mounted && autoCircadian ? circadianPalette.horizonGlow : null
        }
      />

      {/* ── Layer 4: Unified Single 2D Canvas (6 Worlds + 12-Month 3-Tier Particles) ── */}
      {mounted && (
        <AmbientBackgroundCanvas
          world={world}
          particleProfile={particleProfile}
          particlesEnabled={particlesEnabled}
          density={density}
          vibrance={vibrance}
          isDark={isAuroraDark}
          isFocusCalm={isFocusCalmActive}
        />
      )}
    </div>
  );
}
