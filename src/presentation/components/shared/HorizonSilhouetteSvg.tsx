'use client';

import { useEffect, useRef, useState } from 'react';
import {
  SKY_PULSE_EVENT,
  SkyPulseEventDetail,
  SkyPulseTone,
} from '@/lib/events/sky-pulse';
import { BackgroundWorldId } from '@/shared/constants/background-worlds';
import { MonthlyMotif } from '@/shared/constants/monthly-themes';

interface HorizonSilhouetteSvgProps {
  world: BackgroundWorldId;
  motif: MonthlyMotif;
  month: number | null;
  isDark: boolean;
  isFocusCalm: boolean;
  circadianGlow: string | null;
  photoActive?: boolean;
}

const PULSE_TONE_STYLES: Record<
  SkyPulseTone,
  { glowDark: string; glowLight: string; beam: string }
> = {
  emerald: {
    glowDark:
      'radial-gradient(ellipse 72% 100% at 50% 100%, rgba(16, 185, 129, 0.52), rgba(56, 189, 248, 0.18) 52%, transparent 78%)',
    glowLight:
      'radial-gradient(ellipse 72% 100% at 50% 100%, rgba(16, 185, 129, 0.34), rgba(52, 211, 153, 0.14) 52%, transparent 78%)',
    beam: '#34d399',
  },
  gold: {
    glowDark:
      'radial-gradient(ellipse 72% 100% at 50% 100%, rgba(251, 191, 36, 0.50), rgba(245, 158, 11, 0.20) 52%, transparent 78%)',
    glowLight:
      'radial-gradient(ellipse 72% 100% at 50% 100%, rgba(245, 158, 11, 0.34), rgba(253, 224, 71, 0.16) 52%, transparent 78%)',
    beam: '#fbbf24',
  },
  violet: {
    glowDark:
      'radial-gradient(ellipse 72% 100% at 50% 100%, rgba(167, 139, 250, 0.50), rgba(99, 102, 241, 0.20) 52%, transparent 78%)',
    glowLight:
      'radial-gradient(ellipse 72% 100% at 50% 100%, rgba(139, 92, 246, 0.30), rgba(167, 139, 250, 0.15) 52%, transparent 78%)',
    beam: '#a78bfa',
  },
};

export function HorizonSilhouetteSvg({
  world,
  motif,
  month,
  isDark,
  isFocusCalm,
  circadianGlow,
  photoActive = false,
}: HorizonSilhouetteSvgProps) {
  const [pulseState, setPulseState] = useState<{
    tone: SkyPulseTone;
    key: number;
  } | null>(null);
  const clearTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const onPulse = (event: Event) => {
      const customEvent = event as CustomEvent<SkyPulseEventDetail>;
      const tone: SkyPulseTone = customEvent.detail?.tone ?? 'emerald';
      setPulseState({ tone, key: Date.now() });

      if (clearTimerRef.current) {
        clearTimeout(clearTimerRef.current);
      }
      clearTimerRef.current = setTimeout(() => {
        setPulseState(null);
      }, 1550);
    };

    window.addEventListener(SKY_PULSE_EVENT, onPulse);
    return () => {
      window.removeEventListener(SKY_PULSE_EVENT, onPulse);
      if (clearTimerRef.current) {
        clearTimeout(clearTimerRef.current);
      }
    };
  }, []);

  const isWinterPine =
    world !== 'zen-matte' &&
    world !== 'rainy-window' &&
    (motif === 'winter' || month === 12);
  const isMistyPeaks =
    !isWinterPine &&
    (world === 'aurora-ribbons' || world === 'starfield-parallax');
  const isRainySkyline = world === 'rainy-window';
  const isZen = world === 'zen-matte';

  const baseOpacity = isFocusCalm ? 0.52 : 1;
  const farFill = isDark
    ? isWinterPine
      ? 'rgba(15, 34, 58, 0.52)'
      : 'rgba(15, 23, 42, 0.45)'
    : isWinterPine
      ? 'rgba(125, 211, 252, 0.24)'
      : 'rgba(148, 163, 184, 0.16)';

  const midFill = isDark
    ? isWinterPine
      ? 'rgba(11, 24, 43, 0.72)'
      : 'rgba(10, 17, 34, 0.65)'
    : isWinterPine
      ? 'rgba(148, 197, 233, 0.28)'
      : 'rgba(148, 163, 184, 0.22)';

  const nearFill = isDark
    ? 'rgba(7, 12, 24, 0.86)'
    : isWinterPine
      ? 'rgba(186, 230, 253, 0.34)'
      : 'rgba(203, 213, 225, 0.28)';

  const pulseStyle = pulseState ? PULSE_TONE_STYLES[pulseState.tone] : null;

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-0 h-[34vh] max-h-[290px] min-h-[150px] select-none transition-opacity duration-500"
      style={{ opacity: baseOpacity }}
    >
      {/* Optional subtle Circadian horizon glow */}
      {circadianGlow && !isZen && (
        <div
          className="absolute inset-x-0 bottom-0 h-44 transition-opacity duration-700"
          style={{
            background: `radial-gradient(ellipse 75% 95% at 50% 100%, ${circadianGlow}26, transparent 74%)`,
          }}
        />
      )}

      {/* Reactive Sky Pulse wave along the horizon (1.5s non-blocking glow) */}
      {pulseState && pulseStyle && (
        <div
          key={pulseState.key}
          className="lc-sky-pulse-wave absolute inset-x-0 bottom-0 h-56"
          style={{
            background: isDark ? pulseStyle.glowDark : pulseStyle.glowLight,
          }}
        />
      )}

      {/* Layered SVG Horizon Silhouettes (only rendered as fallback when real photography is inactive) */}
      {photoActive ? null : isZen ? (
        <svg
          viewBox="0 0 1440 200"
          preserveAspectRatio="none"
          className="absolute inset-x-0 bottom-0 h-28 w-full opacity-35"
        >
          <path
            d="M0,152 C320,124 640,174 960,142 C1180,120 1320,136 1440,148 L1440,200 L0,200 Z"
            fill={midFill}
          />
        </svg>
      ) : isWinterPine ? (
        <svg
          viewBox="0 0 1440 260"
          preserveAspectRatio="none"
          className="absolute inset-x-0 bottom-0 h-full w-full"
        >
          {/* Far snowy alpine ridge */}
          <path
            d="M0,178 L140,122 L285,156 L455,96 L640,152 L835,88 L1035,148 L1225,104 L1440,152 L1440,260 L0,260 Z"
            fill={farFill}
          />
          {/* Subtle snow crest glint */}
          <path
            d="M455,96 L488,118 L466,114 L455,108 L442,115 L426,112 Z M835,88 L872,114 L848,110 L835,102 L820,111 L804,108 Z M1225,104 L1258,125 L1236,120 L1225,114 L1212,122 L1198,119 Z"
            fill={isDark ? 'rgba(224, 242, 254, 0.24)' : 'rgba(255, 255, 255, 0.65)'}
          />
          {/* Mid misty ridge + sparse pine spires */}
          <path
            d="M0,208 L75,182 L130,200 L210,164 L270,192 L370,174 L460,202 L585,168 L695,198 L810,162 L925,196 L1050,170 L1165,198 L1295,166 L1440,196 L1440,260 L0,260 Z"
            fill={midFill}
          />
          {/* Near evergreen pine forest silhouette */}
          <path
            d="M0,260 L0,218 L18,198 L28,214 L44,180 L60,214 L74,196 L88,220 L112,226 L132,190 L150,224 L168,176 L186,216 L204,194 L220,226 L278,232 L296,198 L314,228 L336,184 L356,226 L388,234 L450,238 L472,202 L492,232 L512,190 L532,230 L615,240 L690,236 L712,204 L730,232 L748,188 L768,232 L855,238 L945,232 L968,194 L988,228 L1012,178 L1034,224 L1052,200 L1072,232 L1160,234 L1182,192 L1202,226 L1224,180 L1246,222 L1264,198 L1284,228 L1312,192 L1336,226 L1358,174 L1382,218 L1404,194 L1426,220 L1440,212 L1440,260 Z"
            fill={nearFill}
          />
        </svg>
      ) : isMistyPeaks ? (
        <svg
          viewBox="0 0 1440 260"
          preserveAspectRatio="none"
          className="absolute inset-x-0 bottom-0 h-full w-full"
        >
          {/* Far mountain range */}
          <path
            d="M0,188 C140,142 260,118 410,148 C560,178 720,92 895,126 C1060,158 1220,100 1440,144 L1440,260 L0,260 Z"
            fill={farFill}
          />
          {/* Mid misty ridge */}
          <path
            d="M0,212 C210,162 390,192 590,154 C790,116 980,184 1190,148 C1310,128 1390,142 1440,160 L1440,260 L0,260 Z"
            fill={midFill}
          />
          {/* Foreground horizon contour */}
          <path
            d="M0,230 C260,198 480,224 740,204 C980,186 1210,218 1440,196 L1440,260 L0,260 Z"
            fill={nearFill}
          />
        </svg>
      ) : isRainySkyline ? (
        <svg
          viewBox="0 0 1440 240"
          preserveAspectRatio="none"
          className="absolute inset-x-0 bottom-0 h-full w-full"
        >
          {/* Distant skyline blocks */}
          <path
            d="M0,240 L0,164 L78,164 L78,136 L142,136 L142,172 L226,172 L226,118 L302,118 L302,158 L410,158 L410,132 L496,132 L496,176 L620,176 L620,140 L710,140 L710,168 L830,168 L830,124 L916,124 L916,162 L1040,162 L1040,134 L1132,134 L1132,170 L1248,170 L1248,128 L1344,128 L1344,160 L1440,160 L1440,240 Z"
            fill={farFill}
          />
          {/* Warm rain-blurred window light dots */}
          <g fill={isDark ? 'rgba(251, 191, 36, 0.38)' : 'rgba(245, 158, 11, 0.28)'}>
            <circle cx="256" cy="146" r="3" />
            <circle cx="272" cy="146" r="2.5" />
            <circle cx="444" cy="156" r="3" />
            <circle cx="868" cy="152" r="3" />
            <circle cx="886" cy="166" r="2.5" />
            <circle cx="1074" cy="158" r="3" />
            <circle cx="1292" cy="154" r="3" />
          </g>
          {/* Foreground dark window sill contour */}
          <path
            d="M0,214 C360,204 720,218 1080,206 C1260,200 1360,206 1440,212 L1440,240 L0,240 Z"
            fill={nearFill}
          />
        </svg>
      ) : (
        <svg
          viewBox="0 0 1440 240"
          preserveAspectRatio="none"
          className="absolute inset-x-0 bottom-0 h-full w-full"
        >
          {/* Rolling seasonal hills */}
          <path
            d="M0,186 C220,136 440,154 680,176 C920,198 1180,126 1440,164 L1440,240 L0,240 Z"
            fill={farFill}
          />
          <path
            d="M0,208 C290,170 520,206 820,176 C1060,152 1260,188 1440,174 L1440,240 L0,240 Z"
            fill={midFill}
          />
          <path
            d="M0,224 C320,202 620,226 960,206 C1180,194 1340,212 1440,204 L1440,240 L0,240 Z"
            fill={nearFill}
          />
        </svg>
      )}
    </div>
  );
}
