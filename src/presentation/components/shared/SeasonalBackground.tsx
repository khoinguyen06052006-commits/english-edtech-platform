'use client';

import { useEffect, useRef, useState } from 'react';
import { useExperiencePreferences } from '@/presentation/components/providers/ExperiencePreferencesProvider';

/**
 * 3-Layer Ambient Backdrop:
 * - Layer 1: 12-Month Seasonal Ambient Mesh Gradient (Light) or Dark Aurora Night Sky (#0B1120)
 * - Layer 2: Subtle knowledge dot grid (~0.04 opacity) + GPU-friendly mouse-tracking glow
 * - Layer 3: Rendered immediately above via <SnowfallEffect />
 */
export function SeasonalBackground() {
  const { activeTheme, isAuroraDark } = useExperiencePreferences();
  const spotlightRef = useRef<HTMLDivElement>(null);
  const [canTrackMouse, setCanTrackMouse] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    if (!finePointer || reducedMotion) return;
    setCanTrackMouse(true);

    let rafId = 0;
    let latestX = window.innerWidth * 0.5;
    let latestY = window.innerHeight * 0.3;

    const applyPosition = () => {
      rafId = 0;
      if (spotlightRef.current) {
        spotlightRef.current.style.setProperty('--mx', `${latestX}px`);
        spotlightRef.current.style.setProperty('--my', `${latestY}px`);
      }
    };

    const handleMove = (e: MouseEvent) => {
      latestX = e.clientX;
      latestY = e.clientY;
      if (!rafId) {
        rafId = window.requestAnimationFrame(applyPosition);
      }
    };

    window.addEventListener('mousemove', handleMove, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('mousemove', handleMove);
    };
  }, []);

  const mesh = activeTheme.meshPalette;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      {/* LAYER 1: Seasonal Ambient Mesh Gradient OR Dark Aurora Canvas */}
      {isAuroraDark ? (
        <div
          className="absolute inset-0 transition-colors duration-700"
          style={{
            background:
              'radial-gradient(ellipse 90% 60% at 15% 10%, rgba(16, 185, 129, 0.22), transparent 60%), radial-gradient(ellipse 80% 55% at 85% 15%, rgba(99, 102, 241, 0.24), transparent 62%), radial-gradient(ellipse 70% 50% at 50% 95%, rgba(6, 182, 212, 0.16), transparent 65%), #0B1120',
          }}
        />
      ) : (
        <div
          className="absolute inset-0 transition-all duration-700"
          style={{ background: mesh.baseGradient }}
        >
          <div
            className="absolute -left-24 -top-24 h-[460px] w-[460px] rounded-full blur-3xl transition-colors duration-700"
            style={{ background: mesh.orbTopLeft }}
          />
          <div
            className="absolute -right-24 top-12 h-[420px] w-[420px] rounded-full blur-3xl transition-colors duration-700"
            style={{ background: mesh.orbTopRight }}
          />
          <div
            className="absolute -bottom-28 left-1/3 h-[440px] w-[520px] rounded-full blur-3xl transition-colors duration-700"
            style={{ background: mesh.orbBottomCenter }}
          />
        </div>
      )}

      {/* LAYER 2: Knowledge Dot Grid + Smooth Cursor Spotlight */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: isAuroraDark
            ? 'radial-gradient(circle, rgba(226, 232, 240, 0.12) 1px, transparent 1px)'
            : 'radial-gradient(circle, rgba(15, 23, 42, 0.9) 1px, transparent 1px)',
          backgroundSize: '26px 26px',
          opacity: isAuroraDark ? 0.22 : 0.04,
        }}
      />

      {canTrackMouse && (
        <div
          ref={spotlightRef}
          className="absolute inset-0 transition-opacity duration-500"
          style={{
            background: isAuroraDark
              ? 'radial-gradient(520px circle at var(--mx, 50vw) var(--my, 30vh), rgba(52, 211, 153, 0.12), transparent 65%)'
              : 'radial-gradient(480px circle at var(--mx, 50vw) var(--my, 30vh), rgba(255, 255, 255, 0.55), transparent 68%)',
          }}
        />
      )}
    </div>
  );
}
