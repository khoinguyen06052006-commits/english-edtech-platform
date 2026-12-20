'use client';

import { useEffect, useRef } from 'react';
import {
  BackgroundWorldId,
  MonthlyParticleProfile,
  ParticleDensity,
} from '@/shared/constants/background-worlds';

interface AmbientBackgroundCanvasProps {
  world: BackgroundWorldId;
  particleProfile: MonthlyParticleProfile;
  particlesEnabled: boolean;
  density: ParticleDensity;
  vibrance: number;
  isDark: boolean;
  useDarkScene?: boolean;
  isFocusCalm: boolean;
  hasCustomBg?: boolean;
}

interface SeasonalParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  color: string;
  tier: 0 | 1 | 2;
  phase: number;
  spin: number;
  angle: number;
  crystal: boolean;
}

interface AstroStar {
  x: number;
  y: number;
  size: number;
  alpha: number;
  color: string;
  tier: 0 | 1 | 2;
  phase: number;
  twinkleSpeed: number;
  bright: boolean;
}

interface CirrusWisp {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  alpha: number;
  tilt: number;
}

interface ShootingStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  length: number;
}

interface MicroDroplet {
  x: number;
  y: number;
  r: number;
  alpha: number;
  respawnTimer: number;
}

interface RainDrop {
  x: number;
  y: number;
  r: number;
  vy: number;
  friction: number;
  phase: number;
  wobbleAmp: number;
  stuckTimer: number;
  trail: Array<{ x: number; y: number; r: number; age: number }>;
}

interface Firefly {
  baseX: number;
  baseY: number;
  x: number;
  y: number;
  orbitX: number;
  orbitY: number;
  speedX: number;
  speedY: number;
  driftVx: number;
  driftVy: number;
  r: number;
  phase: number;
  pulseSpeed: number;
  warm: boolean;
}

interface SunDust {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  phase: number;
}

interface SatelliteNode {
  x: number;
  y: number;
  angle: number;
  angularSpeed: number;
  speed: number;
  r: number;
  alpha: number;
  color: string;
  phase: number;
}

const DENSITY_MULTIPLIER: Record<ParticleDensity, number> = {
  low: 0.58,
  medium: 1.0,
  high: 1.42,
};

const ASTRO_COLORS = [
  '#9bb8ff', // O/B blue-white
  '#cad7ff', // A icy blue
  '#f8f7ff', // F pure white
  '#fff4ea', // G solar white
  '#ffd2a1', // K warm amber
];

function randomRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function pickTier(): 0 | 1 | 2 {
  const r = Math.random();
  if (r < 0.45) return 0;
  if (r < 0.8) return 1;
  return 2;
}

export function AmbientBackgroundCanvas({
  world,
  particleProfile,
  particlesEnabled,
  density,
  vibrance,
  isDark,
  useDarkScene = isDark,
  isFocusCalm,
  hasCustomBg = false,
}: AmbientBackgroundCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const focusCalmRef = useRef(isFocusCalm);
  const vibranceRef = useRef(vibrance);
  const speedScaleRef = useRef(isFocusCalm ? 0.3 : 1);
  const alphaScaleRef = useRef(isFocusCalm ? 0.62 : 1);

  useEffect(() => {
    focusCalmRef.current = isFocusCalm;
  }, [isFocusCalm]);

  useEffect(() => {
    vibranceRef.current = vibrance;
  }, [vibrance]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotionQuery = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    );
    const finePointerQuery = window.matchMedia('(pointer: fine)');

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, width < 768 ? 1.5 : 2);
    let isFinePointer = finePointerQuery.matches;
    let isReducedMotion = reducedMotionQuery.matches;

    const pointer = {
      x: width * 0.5,
      y: height * 0.5,
      active: false,
      normX: 0,
      normY: 0,
    };
    let scrollOffset = window.scrollY || 0;

    const resizeCanvas = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, width < 768 ? 1.5 : 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resizeCanvas();

    const mobileFactor = width < 768 ? 0.55 : 1;
    const densityFactor = DENSITY_MULTIPLIER[density];

    // ── 12-Month 3-Tier Seasonal Particles (harmoniously layered when enabled & not zen-matte) ──
    const seasonalPalette = isDark
      ? particleProfile.colorsDark
      : particleProfile.colorsLight;

    const getSeasonalCount = () => {
      if (!particlesEnabled || world === 'zen-matte') return 0;
      const worldWeight =
        world === 'aurora-ribbons' || hasCustomBg
          ? 46
          : world === 'rainy-window'
            ? 18
            : 24;
      return Math.max(8, Math.round(worldWeight * mobileFactor * densityFactor));
    };

    const createSeasonalParticle = (initial = true): SeasonalParticle => {
      const tier = pickTier();
      const tierFactor = tier === 0 ? 0.55 : tier === 1 ? 1.0 : 1.52;
      const riseUp = Boolean(particleProfile.riseUp);
      const speedY = randomRange(18, 40) * particleProfile.baseSpeed * tierFactor;
      const baseSize =
        particleProfile.kind === 'autumn-leaves'
          ? randomRange(5.0, 8.8)
          : particleProfile.kind === 'sakura' ||
              particleProfile.kind === 'tet-petals'
            ? randomRange(4.0, 7.2)
            : particleProfile.kind === 'sun-bubbles'
              ? randomRange(3.2, 7.6)
              : randomRange(1.8, 4.6);

      return {
        x: Math.random() * width,
        y: initial
          ? Math.random() * height
          : riseUp
            ? height + randomRange(10, 40)
            : -randomRange(10, 40),
        vx:
          randomRange(-14, 14) *
          Math.max(0.35, particleProfile.driftX) *
          tierFactor,
        vy: riseUp ? -speedY : speedY,
        size: baseSize * (tier === 0 ? 0.58 : tier === 1 ? 0.95 : 1.3),
        alpha:
          tier === 0
            ? randomRange(0.24, 0.44)
            : tier === 1
              ? randomRange(0.42, 0.68)
              : randomRange(0.62, 0.86),
        color:
          seasonalPalette[Math.floor(Math.random() * seasonalPalette.length)] ??
          '#7dd3fc',
        tier,
        phase: Math.random() * Math.PI * 2,
        spin: randomRange(-1.3, 1.3),
        angle: Math.random() * Math.PI * 2,
        crystal:
          particleProfile.kind === 'winter-snow' &&
          (tier === 2 || (tier === 1 && Math.random() > 0.55)),
      };
    };

    let seasonalParticles: SeasonalParticle[] = Array.from(
      { length: getSeasonalCount() },
      () => createSeasonalParticle(true)
    );

    // ── World-Specific Physics State ──
    // Starfield (Dark) & Cirrus Clouds (Light)
    const starCount =
      world === 'starfield-parallax' && useDarkScene
        ? Math.min(220, Math.max(95, Math.round(175 * mobileFactor * densityFactor)))
        : 0;
    const stars: AstroStar[] = Array.from({ length: starCount }, () => {
      const tier = pickTier();
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        size:
          tier === 0
            ? randomRange(0.55, 1.05)
            : tier === 1
              ? randomRange(1.0, 1.65)
              : randomRange(1.5, 2.35),
        alpha:
          tier === 0
            ? randomRange(0.28, 0.55)
            : tier === 1
              ? randomRange(0.5, 0.8)
              : randomRange(0.75, 1.0),
        color: ASTRO_COLORS[Math.floor(Math.random() * ASTRO_COLORS.length)]!,
        tier,
        phase: Math.random() * Math.PI * 2,
        twinkleSpeed: randomRange(0.9, 2.8),
        bright: tier === 2 && Math.random() > 0.62,
      };
    });

    const cirrusWisps: CirrusWisp[] =
      world === 'starfield-parallax' && !useDarkScene
        ? Array.from({ length: width < 768 ? 5 : 8 }, () => ({
            x: Math.random() * width,
            y: randomRange(height * 0.06, height * 0.58),
            w: randomRange(width * 0.22, width * 0.46),
            h: randomRange(26, 64),
            vx: randomRange(4, 11),
            alpha: randomRange(0.08, 0.18),
            tilt: randomRange(-0.08, 0.08),
          }))
        : [];

    let shootingStar: ShootingStar | null = null;
    let nextShootingStarIn = randomRange(3.5, 8.0);

    // Rainy Window Glass Physics (static micro-droplets + gravity-sliding drops that merge)
    const microCount =
      world === 'rainy-window'
        ? Math.round((width < 768 ? 70 : 140) * densityFactor)
        : 0;
    const microDroplets: MicroDroplet[] = Array.from({ length: microCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: randomRange(0.9, 2.3),
      alpha: randomRange(0.24, 0.56),
      respawnTimer: 0,
    }));

    const createRainDrop = (initial = true): RainDrop => ({
      x: Math.random() * width,
      y: initial ? Math.random() * height : -randomRange(10, 80),
      r: randomRange(2.4, 5.2),
      vy: randomRange(24, 68),
      friction: randomRange(0.45, 0.9),
      phase: Math.random() * Math.PI * 2,
      wobbleAmp: randomRange(6, 18),
      stuckTimer: Math.random() < 0.35 ? randomRange(0.4, 1.8) : 0,
      trail: [],
    });

    const mainDropCount =
      world === 'rainy-window'
        ? Math.max(14, Math.round((width < 768 ? 18 : 34) * densityFactor))
        : 0;
    const rainDrops: RainDrop[] = Array.from({ length: mainDropCount }, () =>
      createRainDrop(true)
    );

    // Floating Glow: Fireflies (Dark) & God Rays + Sunlit Dust Motes (Light)
    const fireflyCount =
      world === 'floating-glow' && useDarkScene
        ? Math.max(16, Math.round((width < 768 ? 22 : 40) * densityFactor))
        : 0;
    const fireflies: Firefly[] = Array.from({ length: fireflyCount }, () => {
      const bx = Math.random() * width;
      const by = Math.random() * height;
      return {
        baseX: bx,
        baseY: by,
        x: bx,
        y: by,
        orbitX: randomRange(22, 65),
        orbitY: randomRange(16, 48),
        speedX: randomRange(0.22, 0.55),
        speedY: randomRange(0.18, 0.45),
        driftVx: randomRange(-6, 6),
        driftVy: randomRange(-8, -2),
        r: randomRange(2.0, 4.2),
        phase: Math.random() * Math.PI * 2,
        pulseSpeed: randomRange(1.1, 2.6),
        warm: Math.random() > 0.22,
      };
    });

    const sunDustCount =
      world === 'floating-glow' && !useDarkScene
        ? Math.max(20, Math.round((width < 768 ? 24 : 46) * densityFactor))
        : 0;
    const sunDusts: SunDust[] = Array.from({ length: sunDustCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: randomRange(4, 14),
      vy: randomRange(-7, 5),
      r: randomRange(1.1, 3.0),
      alpha: randomRange(0.24, 0.6),
      phase: Math.random() * Math.PI * 2,
    }));

    // Constellation Mesh: Orbital Satellite Nodes
    const satCount =
      world === 'constellation-mesh'
        ? Math.max(22, Math.round((width < 768 ? 28 : 50) * densityFactor))
        : 0;
    const satellites: SatelliteNode[] = Array.from({ length: satCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      angle: Math.random() * Math.PI * 2,
      angularSpeed: randomRange(-0.18, 0.18),
      speed: randomRange(8, 22),
      r: randomRange(1.4, 2.9),
      alpha: randomRange(0.45, 0.88),
      color: useDarkScene
        ? ['#7dd3fc', '#34d399', '#a5b4fc', '#e2e8f0'][Math.floor(Math.random() * 4)]!
        : ['#0284c7', '#059669', '#4f46e5', '#475569'][Math.floor(Math.random() * 4)]!,
      phase: Math.random() * Math.PI * 2,
    }));

    // ── Shared Seasonal Shape Helpers ──
    const drawSnowCrystal = (x: number, y: number, r: number, angle: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.beginPath();
      for (let i = 0; i < 6; i += 1) {
        const theta = (Math.PI / 3) * i;
        const cos = Math.cos(theta);
        const sin = Math.sin(theta);
        ctx.moveTo(0, 0);
        ctx.lineTo(cos * r, sin * r);
        const bx = cos * r * 0.62;
        const by = sin * r * 0.62;
        const sideLen = r * 0.32;
        ctx.moveTo(bx, by);
        ctx.lineTo(
          bx + Math.cos(theta + 0.65) * sideLen,
          by + Math.sin(theta + 0.65) * sideLen
        );
        ctx.moveTo(bx, by);
        ctx.lineTo(
          bx + Math.cos(theta - 0.65) * sideLen,
          by + Math.sin(theta - 0.65) * sideLen
        );
      }
      ctx.stroke();
      ctx.restore();
    };

    const drawPetal = (
      x: number,
      y: number,
      r: number,
      angle: number,
      isMaple: boolean
    ) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.beginPath();
      if (isMaple) {
        ctx.moveTo(0, -r);
        ctx.lineTo(r * 0.35, -r * 0.3);
        ctx.lineTo(r * 0.95, -r * 0.15);
        ctx.lineTo(r * 0.42, r * 0.25);
        ctx.lineTo(r * 0.6, r * 0.85);
        ctx.lineTo(0, r * 0.48);
        ctx.lineTo(-r * 0.6, r * 0.85);
        ctx.lineTo(-r * 0.42, r * 0.25);
        ctx.lineTo(-r * 0.95, -r * 0.15);
        ctx.lineTo(-r * 0.35, -r * 0.3);
        ctx.closePath();
      } else {
        ctx.ellipse(0, 0, r * 0.95, r * 0.52, 0, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.restore();
    };

    // ── 1. Aurora Curtains + Soft Lake Reflection ──
    const drawAuroraCurtains = (elapsed: number, vibranceFactor: number) => {
      ctx.save();
      ctx.globalCompositeOperation = useDarkScene ? 'lighter' : 'source-over';
      const curtainConfigs = useDarkScene
        ? [
            { yBase: height * 0.18, amp: 34, heightScale: 0.34, speed: 0.35, freq: 0.0032, colors: ['rgba(52, 211, 153, 0)', 'rgba(52, 211, 153, 0.24)', 'rgba(45, 212, 191, 0.14)', 'rgba(167, 139, 250, 0)'] },
            { yBase: height * 0.26, amp: 42, heightScale: 0.3, speed: -0.26, freq: 0.0024, colors: ['rgba(45, 212, 191, 0)', 'rgba(45, 212, 191, 0.20)', 'rgba(167, 139, 250, 0.16)', 'rgba(167, 139, 250, 0)'] },
            { yBase: height * 0.13, amp: 24, heightScale: 0.26, speed: 0.44, freq: 0.0041, colors: ['rgba(167, 139, 250, 0)', 'rgba(52, 211, 153, 0.16)', 'rgba(56, 189, 248, 0.12)', 'rgba(56, 189, 248, 0)'] },
          ]
        : [
            { yBase: height * 0.16, amp: 26, heightScale: 0.28, speed: 0.3, freq: 0.003, colors: ['rgba(16, 185, 129, 0)', 'rgba(45, 212, 191, 0.12)', 'rgba(56, 189, 248, 0.08)', 'rgba(139, 92, 246, 0)'] },
            { yBase: height * 0.24, amp: 30, heightScale: 0.24, speed: -0.22, freq: 0.0025, colors: ['rgba(56, 189, 248, 0)', 'rgba(167, 139, 250, 0.10)', 'rgba(52, 211, 153, 0.07)', 'rgba(52, 211, 153, 0)'] },
          ];

      const stepX = width < 768 ? 22 : 16;
      for (let cIdx = 0; cIdx < curtainConfigs.length; cIdx += 1) {
        const cfg = curtainConfigs[cIdx]!;
        const curtainH = height * cfg.heightScale;
        for (let x = 0; x <= width + stepX; x += stepX) {
          const wave1 = Math.sin(x * cfg.freq + elapsed * cfg.speed + cIdx * 1.7);
          const wave2 = Math.sin(x * cfg.freq * 2.1 - elapsed * cfg.speed * 0.65 + cIdx);
          const wave3 = Math.cos(x * cfg.freq * 0.55 + elapsed * 0.18);
          const yTop = cfg.yBase + (wave1 * 0.6 + wave2 * 0.4) * cfg.amp;
          const shimmer = 0.55 + 0.45 * Math.sin(x * 0.015 + elapsed * 0.9 + cIdx * 2.1);
          const localH = curtainH * (0.78 + 0.28 * wave3);

          const grad = ctx.createLinearGradient(x, yTop, x, yTop + localH);
          grad.addColorStop(0, cfg.colors[0]!);
          grad.addColorStop(0.28, cfg.colors[1]!);
          grad.addColorStop(0.65, cfg.colors[2]!);
          grad.addColorStop(1, cfg.colors[3]!);

          ctx.globalAlpha = Math.min(1, shimmer * vibranceFactor * 0.85);
          ctx.fillStyle = grad;
          ctx.fillRect(x, yTop, stepX + 1.5, localH);
        }
      }

      // Soft bottom lake reflection band
      const lakeTop = height * 0.82;
      const lakeHeight = height - lakeTop;
      const reflectionGrad = ctx.createLinearGradient(0, lakeTop, 0, height);
      if (useDarkScene) {
        reflectionGrad.addColorStop(0, 'rgba(52, 211, 153, 0)');
        reflectionGrad.addColorStop(0.45, 'rgba(45, 212, 191, 0.12)');
        reflectionGrad.addColorStop(0.8, 'rgba(167, 139, 250, 0.08)');
        reflectionGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
      } else {
        reflectionGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
        reflectionGrad.addColorStop(0.55, 'rgba(45, 212, 191, 0.09)');
        reflectionGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      }
      ctx.globalAlpha = Math.min(1, (0.65 + 0.2 * Math.sin(elapsed * 0.6)) * vibranceFactor);
      ctx.fillStyle = reflectionGrad;
      ctx.fillRect(0, lakeTop, width, lakeHeight);

      // Horizontal water ripple glints
      ctx.globalAlpha = (useDarkScene ? 0.12 : 0.08) * vibranceFactor;
      ctx.fillStyle = useDarkScene ? '#5eead4' : '#38bdf8';
      for (let i = 0; i < 6; i += 1) {
        const ry = lakeTop + lakeHeight * (0.2 + i * 0.13);
        const rw = width * (0.14 + 0.06 * Math.sin(elapsed * 0.5 + i));
        const rx =
          width * (0.18 + ((i * 0.17) % 0.68)) +
          Math.sin(elapsed * 0.4 + i * 1.4) * 28;
        ctx.fillRect(rx, ry, rw, 1.4);
      }
      ctx.restore();
    };

    // ── 2. Starfield Parallax (Dark) / Cirrus Wisps (Light) ──
    const drawStarfieldOrCirrus = (
      dt: number,
      elapsed: number,
      speedMult: number,
      vibranceFactor: number
    ) => {
      if (useDarkScene) {
        const scrollShift = (scrollOffset % 600) * 0.035;
        for (const s of stars) {
          const parallaxDepth = s.tier === 0 ? 4 : s.tier === 1 ? 10 : 18;
          const drawX =
            (s.x + (isFinePointer ? pointer.normX * parallaxDepth : 0) + width) %
            width;
          const drawY =
            (s.y +
              (isFinePointer ? pointer.normY * parallaxDepth : 0) -
              scrollShift * (s.tier + 1) +
              height) %
            height;

          const twinkle =
            0.58 + 0.42 * Math.sin(elapsed * s.twinkleSpeed * speedMult + s.phase);
          ctx.globalAlpha = Math.min(1, s.alpha * twinkle * vibranceFactor);
          ctx.fillStyle = s.color;
          ctx.beginPath();
          ctx.arc(drawX, drawY, s.size, 0, Math.PI * 2);
          ctx.fill();

          if (s.bright) {
            ctx.strokeStyle = s.color;
            ctx.lineWidth = 0.65;
            ctx.globalAlpha = Math.min(0.65, s.alpha * twinkle * 0.55 * vibranceFactor);
            ctx.beginPath();
            ctx.moveTo(drawX - s.size * 3.1, drawY);
            ctx.lineTo(drawX + s.size * 3.1, drawY);
            ctx.moveTo(drawX, drawY - s.size * 3.1);
            ctx.lineTo(drawX, drawY + s.size * 3.1);
            ctx.stroke();
          }
        }

        // Periodic shooting star with luminous fading tail
        if (!isReducedMotion && !focusCalmRef.current) {
          nextShootingStarIn -= dt;
          if (!shootingStar && nextShootingStarIn <= 0) {
            shootingStar = {
              x: randomRange(width * 0.12, width * 0.88),
              y: randomRange(height * 0.04, height * 0.34),
              vx: randomRange(380, 560) * (Math.random() > 0.5 ? 1 : -1),
              vy: randomRange(150, 250),
              life: 0,
              maxLife: randomRange(0.55, 0.92),
              length: randomRange(80, 140),
            };
            nextShootingStarIn = randomRange(5.0, 11.0);
          }

          if (shootingStar) {
            shootingStar.life += dt;
            shootingStar.x += shootingStar.vx * dt;
            shootingStar.y += shootingStar.vy * dt;
            const progress = shootingStar.life / shootingStar.maxLife;
            if (progress >= 1) {
              shootingStar = null;
            } else {
              const fade = Math.sin(progress * Math.PI);
              const mag = Math.hypot(shootingStar.vx, shootingStar.vy) || 1;
              const tx =
                shootingStar.x - (shootingStar.vx / mag) * shootingStar.length;
              const ty =
                shootingStar.y - (shootingStar.vy / mag) * shootingStar.length;
              const grad = ctx.createLinearGradient(
                shootingStar.x,
                shootingStar.y,
                tx,
                ty
              );
              grad.addColorStop(0, `rgba(248, 250, 252, ${(0.95 * fade).toFixed(2)})`);
              grad.addColorStop(0.35, `rgba(186, 230, 253, ${(0.55 * fade).toFixed(2)})`);
              grad.addColorStop(1, 'rgba(186, 230, 253, 0)');
              ctx.globalAlpha = 1;
              ctx.strokeStyle = grad;
              ctx.lineWidth = 1.8;
              ctx.beginPath();
              ctx.moveTo(shootingStar.x, shootingStar.y);
              ctx.lineTo(tx, ty);
              ctx.stroke();

              // Bright head spark
              ctx.fillStyle = `rgba(255, 255, 255, ${(0.95 * fade).toFixed(2)})`;
              ctx.beginPath();
              ctx.arc(shootingStar.x, shootingStar.y, 1.9, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
      } else {
        // Light mode: ultra-slow drifting thin cirrus cloud wisps
        for (const w of cirrusWisps) {
          w.x += w.vx * dt * speedMult;
          if (w.x - w.w > width + 40) {
            w.x = -w.w - 40;
            w.y = randomRange(height * 0.06, height * 0.56);
          }
          ctx.save();
          ctx.translate(w.x, w.y);
          ctx.rotate(w.tilt);
          const grad = ctx.createRadialGradient(0, 0, w.h * 0.1, 0, 0, w.w * 0.5);
          grad.addColorStop(0, `rgba(255, 255, 255, ${(w.alpha * 1.4).toFixed(3)})`);
          grad.addColorStop(0.6, `rgba(241, 245, 249, ${(w.alpha * 0.65).toFixed(3)})`);
          grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
          ctx.globalAlpha = Math.min(1, vibranceFactor);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.ellipse(0, 0, w.w * 0.5, w.h * 0.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
      ctx.globalAlpha = 1;
    };

    // ── 3. Realistic Glass Raindrop Physics (specular highlights, trails, merging) ──
    const drawRainyWindowPhysics = (
      dt: number,
      elapsed: number,
      speedMult: number,
      vibranceFactor: number
    ) => {
      // Static micro condensation droplets
      for (const m of microDroplets) {
        if (m.respawnTimer > 0) {
          m.respawnTimer -= dt;
          continue;
        }
        ctx.globalAlpha = m.alpha * vibranceFactor * (isDark ? 0.85 : 0.72);
        // Body
        ctx.fillStyle = isDark
          ? 'rgba(186, 230, 253, 0.22)'
          : 'rgba(100, 116, 139, 0.16)';
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();

        // Crisp upper specular glint
        ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
        ctx.beginPath();
        ctx.arc(m.x - m.r * 0.28, m.y - m.r * 0.28, Math.max(0.45, m.r * 0.34), 0, Math.PI * 2);
        ctx.fill();
      }

      // Gravity-sliding main drops with stick-slip motion, trails, and absorption
      for (const d of rainDrops) {
        if (d.stuckTimer > 0) {
          d.stuckTimer -= dt * speedMult;
        } else {
          // Stick-slip surge physics
          const slipPulse = 0.38 + 0.62 * Math.max(0, Math.sin(elapsed * 2.1 + d.phase));
          const massBoost = 0.75 + d.r * 0.18;
          const stepY = d.vy * massBoost * (0.35 + slipPulse * 0.95) * dt * speedMult;
          const stepX = Math.sin(elapsed * 3.4 + d.phase + d.y * 0.025) * d.wobbleAmp * dt * speedMult;

          d.x += stepX;
          d.y += stepY;

          // Leave thin fading wet trail beads
          if (stepY > 0.35 && Math.random() < 0.45) {
            d.trail.push({ x: d.x, y: d.y - d.r * 0.7, r: d.r * 0.45, age: 0 });
            if (d.trail.length > 18) d.trail.shift();
          }

          // Random brief stick on glass friction
          if (Math.random() < 0.004 * d.friction) {
            d.stuckTimer = randomRange(0.25, 1.1);
          }

          // Absorb colliding micro-droplets -> grow slightly & accelerate!
          for (const m of microDroplets) {
            if (m.respawnTimer > 0) continue;
            const dx = d.x - m.x;
            const dy = d.y - m.y;
            const hitDist = d.r + m.r + 1.5;
            if (dx * dx + dy * dy < hitDist * hitDist) {
              d.r = Math.min(6.4, Math.hypot(d.r, m.r * 0.55));
              d.vy = Math.min(140, d.vy + 7);
              m.respawnTimer = randomRange(4.0, 9.5);
              m.x = Math.random() * width;
              m.y = Math.random() * height;
            }
          }
        }

        // Age and render water trail
        for (let i = d.trail.length - 1; i >= 0; i -= 1) {
          const t = d.trail[i]!;
          t.age += dt;
          if (t.age > 2.4) {
            d.trail.splice(i, 1);
            continue;
          }
          const fade = 1 - t.age / 2.4;
          ctx.globalAlpha = fade * (isDark ? 0.24 : 0.18) * vibranceFactor;
          ctx.fillStyle = isDark
            ? 'rgba(186, 230, 253, 0.55)'
            : 'rgba(100, 116, 139, 0.45)';
          ctx.beginPath();
          ctx.arc(t.x, t.y, Math.max(0.6, t.r * fade), 0, Math.PI * 2);
          ctx.fill();
        }

        // Reset drop at top when off bottom edge
        if (d.y - d.r > height + 24) {
          d.x = Math.random() * width;
          d.y = -randomRange(10, 60);
          d.r = randomRange(2.4, 5.0);
          d.vy = randomRange(24, 66);
          d.trail = [];
        }

        // Draw gravity-flattened realistic oval raindrop
        const rx = d.r * 0.88;
        const ry = d.r * 1.24;

        // 1. Subtle drop shadow underneath
        ctx.globalAlpha = (isDark ? 0.28 : 0.18) * vibranceFactor;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.65)';
        ctx.beginPath();
        ctx.ellipse(d.x + 1.1, d.y + 1.6, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();

        // 2. Translucent refracted droplet body
        const bodyGrad = ctx.createRadialGradient(
          d.x - rx * 0.25,
          d.y - ry * 0.25,
          0.3,
          d.x,
          d.y + ry * 0.2,
          ry * 1.1
        );
        if (isDark) {
          bodyGrad.addColorStop(0, 'rgba(224, 242, 254, 0.34)');
          bodyGrad.addColorStop(0.65, 'rgba(125, 211, 252, 0.18)');
          bodyGrad.addColorStop(1, 'rgba(186, 230, 253, 0.48)');
        } else {
          bodyGrad.addColorStop(0, 'rgba(255, 255, 255, 0.46)');
          bodyGrad.addColorStop(0.65, 'rgba(148, 163, 184, 0.16)');
          bodyGrad.addColorStop(1, 'rgba(100, 116, 139, 0.34)');
        }
        ctx.globalAlpha = Math.min(1, 0.9 * vibranceFactor);
        ctx.fillStyle = bodyGrad;
        ctx.beginPath();
        ctx.ellipse(d.x, d.y, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();

        // 3. Bottom refracted bright crescent rim
        ctx.globalAlpha = (isDark ? 0.62 : 0.55) * vibranceFactor;
        ctx.strokeStyle = isDark
          ? 'rgba(224, 242, 254, 0.85)'
          : 'rgba(255, 255, 255, 0.9)';
        ctx.lineWidth = Math.max(0.8, d.r * 0.24);
        ctx.beginPath();
        ctx.arc(d.x, d.y + ry * 0.12, rx * 0.78, Math.PI * 0.2, Math.PI * 0.8);
        ctx.stroke();

        // 4. Crisp upper-left white specular highlight
        ctx.globalAlpha = (isDark ? 0.9 : 0.86) * vibranceFactor;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(
          d.x - rx * 0.3,
          d.y - ry * 0.34,
          Math.max(0.7, rx * 0.28),
          Math.max(0.9, ry * 0.22),
          -0.45,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    // ── 4. Floating Glow: Fireflies (Dark) & Volumetric God Rays + Dust (Light) ──
    const drawFloatingGlow = (
      dt: number,
      elapsed: number,
      speedMult: number,
      vibranceFactor: number
    ) => {
      if (useDarkScene) {
        for (const f of fireflies) {
          f.baseX += f.driftVx * dt * speedMult;
          f.baseY += f.driftVy * dt * speedMult;
          if (f.baseY < -60) {
            f.baseY = height + 60;
            f.baseX = Math.random() * width;
          }
          if (f.baseX < -80) f.baseX = width + 80;
          if (f.baseX > width + 80) f.baseX = -80;

          f.x = f.baseX + Math.sin(elapsed * f.speedX + f.phase) * f.orbitX;
          f.y = f.baseY + Math.cos(elapsed * f.speedY + f.phase * 1.3) * f.orbitY;

          // Independent organic bioluminescent pulse (fades smoothly to near-zero then glows)
          const rawPulse = 0.5 + 0.5 * Math.sin(elapsed * f.pulseSpeed + f.phase);
          const glow = 0.14 + 0.86 * Math.pow(rawPulse, 2.2);

          // Outer warm radial halo
          const haloRadius = f.r * 5.2;
          const halo = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, haloRadius);
          halo.addColorStop(0, f.warm ? 'rgba(253, 224, 71, 0.72)' : 'rgba(167, 243, 208, 0.65)');
          halo.addColorStop(0.4, f.warm ? 'rgba(245, 158, 11, 0.28)' : 'rgba(52, 211, 153, 0.22)');
          halo.addColorStop(1, 'rgba(245, 158, 11, 0)');

          ctx.globalAlpha = Math.min(1, glow * vibranceFactor);
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(f.x, f.y, haloRadius, 0, Math.PI * 2);
          ctx.fill();

          // Bright core spark
          ctx.fillStyle = f.warm ? '#fef9c3' : '#ecfdf5';
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r * (0.45 + glow * 0.4), 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // Light mode: 4 gently rotating volumetric god rays from top-left corner
        ctx.save();
        const originX = -width * 0.08;
        const originY = -height * 0.12;
        const rayLength = Math.hypot(width, height) * 1.15;
        const rays = [
          { baseAngle: 0.42, spread: 0.11, alpha: 0.11, speed: 0.16, phase: 0 },
          { baseAngle: 0.62, spread: 0.14, alpha: 0.13, speed: -0.12, phase: 1.5 },
          { baseAngle: 0.84, spread: 0.1, alpha: 0.09, speed: 0.14, phase: 3.1 },
          { baseAngle: 1.04, spread: 0.12, alpha: 0.08, speed: -0.1, phase: 4.4 },
        ];

        for (const ray of rays) {
          const swing = Math.sin(elapsed * ray.speed * speedMult + ray.phase) * 0.045;
          const a1 = ray.baseAngle + swing - ray.spread * 0.5;
          const a2 = ray.baseAngle + swing + ray.spread * 0.5;
          const shimmer = 0.78 + 0.22 * Math.sin(elapsed * 0.45 + ray.phase);

          const grad = ctx.createLinearGradient(
            originX,
            originY,
            originX + Math.cos(ray.baseAngle) * rayLength * 0.85,
            originY + Math.sin(ray.baseAngle) * rayLength * 0.85
          );
          grad.addColorStop(0, `rgba(254, 243, 199, ${(ray.alpha * 1.6).toFixed(3)})`);
          grad.addColorStop(0.45, `rgba(253, 230, 138, ${(ray.alpha * 0.85).toFixed(3)})`);
          grad.addColorStop(1, 'rgba(255, 255, 255, 0)');

          ctx.globalAlpha = Math.min(1, shimmer * vibranceFactor);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(originX, originY);
          ctx.lineTo(
            originX + Math.cos(a1) * rayLength,
            originY + Math.sin(a1) * rayLength
          );
          ctx.lineTo(
            originX + Math.cos(a2) * rayLength,
            originY + Math.sin(a2) * rayLength
          );
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();

        // Floating sunlit dust motes drifting lazily through rays
        for (const d of sunDusts) {
          d.x += (d.vx + Math.sin(elapsed * 0.6 + d.phase) * 6) * dt * speedMult;
          d.y += (d.vy + Math.cos(elapsed * 0.5 + d.phase) * 4) * dt * speedMult;
          if (d.x > width + 20) d.x = -20;
          if (d.y < -20) d.y = height + 20;
          if (d.y > height + 20) d.y = -20;

          const glint = 0.55 + 0.45 * Math.sin(elapsed * 1.4 + d.phase);
          ctx.globalAlpha = Math.min(1, d.alpha * glint * vibranceFactor);
          const grad = ctx.createRadialGradient(d.x, d.y, 0, d.x, d.y, d.r * 2.4);
          grad.addColorStop(0, 'rgba(254, 240, 138, 0.92)');
          grad.addColorStop(0.5, 'rgba(251, 191, 36, 0.35)');
          grad.addColorStop(1, 'rgba(251, 191, 36, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.r * 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    };

    // ── 5. Constellation Mesh: Ultra-fine Orbital Satellites + Fine-Pointer Optical Links ──
    const drawConstellationOrbit = (
      dt: number,
      elapsed: number,
      speedMult: number,
      vibranceFactor: number
    ) => {
      const linkDist = width < 768 ? 92 : 128;
      const linkDistSq = linkDist * linkDist;
      const mouseDist = 175;
      const mouseDistSq = mouseDist * mouseDist;

      for (const s of satellites) {
        s.angle += s.angularSpeed * dt * speedMult;
        s.x += Math.cos(s.angle) * s.speed * dt * speedMult;
        s.y += Math.sin(s.angle) * s.speed * dt * speedMult;
        if (s.x < -16) s.x = width + 16;
        if (s.x > width + 16) s.x = -16;
        if (s.y < -16) s.y = height + 16;
        if (s.y > height + 16) s.y = -16;
      }

      // Ultra-fine satellite links
      ctx.lineWidth = 0.75;
      for (let i = 0; i < satellites.length; i += 1) {
        const a = satellites[i]!;
        for (let j = i + 1; j < satellites.length; j += 1) {
          const b = satellites[j]!;
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dSq = dx * dx + dy * dy;
          if (dSq < linkDistSq) {
            const ratio = 1 - Math.sqrt(dSq) / linkDist;
            ctx.globalAlpha = ratio * (useDarkScene ? 0.22 : 0.15) * vibranceFactor;
            ctx.strokeStyle = useDarkScene ? '#7dd3fc' : '#4f46e5';
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }

        // Fine-pointer optical connections + node bloom
        if (isFinePointer && pointer.active && !focusCalmRef.current) {
          const dx = a.x - pointer.x;
          const dy = a.y - pointer.y;
          const dSq = dx * dx + dy * dy;
          if (dSq < mouseDistSq) {
            const ratio = 1 - Math.sqrt(dSq) / mouseDist;
            ctx.globalAlpha = ratio * (useDarkScene ? 0.48 : 0.34) * vibranceFactor;
            ctx.strokeStyle = useDarkScene ? '#34d399' : '#059669';
            ctx.lineWidth = 0.95;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(pointer.x, pointer.y);
            ctx.stroke();
            ctx.lineWidth = 0.75;
          }
        }
      }

      // Draw luminous orbital satellite nodes
      for (const s of satellites) {
        const pulse = 0.72 + 0.28 * Math.sin(elapsed * 1.4 + s.phase);
        const halo = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r * 3.4);
        halo.addColorStop(0, s.color);
        halo.addColorStop(1, 'transparent');
        ctx.globalAlpha = Math.min(0.45, s.alpha * 0.42 * pulse * vibranceFactor);
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r * 3.4, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = Math.min(1, s.alpha * pulse * vibranceFactor);
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    // ── 6. Zen Matte: Zero Flying Particles — ONLY Slow Dappled Window/Leaf Shadows (12–16s cycle) ──
    const drawZenDappledShadows = (elapsed: number, speedMult: number, vibranceFactor: number) => {
      ctx.save();
      const sway1 = Math.sin(elapsed * 0.42 * speedMult) * 26; // ~15s cycle
      const sway2 = Math.cos(elapsed * 0.36 * speedMult + 1.1) * 20;

      // Soft angled window-pane light shafts
      const paneCount = 3;
      for (let i = 0; i < paneCount; i += 1) {
        const offsetX = width * (0.08 + i * 0.28) + sway1 * (0.6 + i * 0.2);
        const beamW = width * 0.16;
        const slant = width * 0.24;

        const grad = ctx.createLinearGradient(offsetX, 0, offsetX + slant, height);
        if (isDark) {
          grad.addColorStop(0, 'rgba(254, 243, 199, 0.055)');
          grad.addColorStop(0.55, 'rgba(251, 191, 36, 0.028)');
          grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
        } else {
          grad.addColorStop(0, 'rgba(255, 251, 235, 0.24)');
          grad.addColorStop(0.55, 'rgba(254, 243, 199, 0.11)');
          grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        }

        ctx.globalAlpha = Math.min(1, vibranceFactor);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(offsetX, 0);
        ctx.lineTo(offsetX + beamW, 0);
        ctx.lineTo(offsetX + beamW + slant, height);
        ctx.lineTo(offsetX + slant, height);
        ctx.closePath();
        ctx.fill();
      }

      // Soft botanical leaf shadow silhouettes gently swaying along the upper-right edge
      const leafClusters = [
        { cx: width * 0.78 + sway2, cy: height * 0.18 + sway1 * 0.3, rx: 140, ry: 42, rot: -0.42 },
        { cx: width * 0.86 - sway1 * 0.5, cy: height * 0.34 + sway2 * 0.35, rx: 120, ry: 36, rot: -0.25 },
        { cx: width * 0.16 + sway1 * 0.45, cy: height * 0.22 - sway2 * 0.25, rx: 110, ry: 32, rot: 0.38 },
      ];
      for (const leaf of leafClusters) {
        ctx.save();
        ctx.translate(leaf.cx, leaf.cy);
        ctx.rotate(leaf.rot + Math.sin(elapsed * 0.38 * speedMult) * 0.04);
        const shadowGrad = ctx.createRadialGradient(0, 0, 10, 0, 0, leaf.rx);
        shadowGrad.addColorStop(
          0,
          isDark ? 'rgba(2, 6, 23, 0.22)' : 'rgba(100, 116, 139, 0.085)'
        );
        shadowGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
        ctx.fillStyle = shadowGrad;
        ctx.beginPath();
        ctx.ellipse(0, 0, leaf.rx, leaf.ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    };

    // ── 7. 12-Month 3-Tier Seasonal Particles Overlay ──
    const drawSeasonalParticles = (
      dt: number,
      elapsed: number,
      speedMult: number,
      vibranceFactor: number
    ) => {
      if (seasonalParticles.length === 0) return;
      const riseUp = Boolean(particleProfile.riseUp);
      const subtleWorldScale =
        world === 'aurora-ribbons' || hasCustomBg ? 1 : 0.72;

      for (const p of seasonalParticles) {
        const sway =
          Math.sin(elapsed * (0.85 + p.tier * 0.22) + p.phase) *
          (14 + p.tier * 8) *
          Math.max(0.35, particleProfile.driftX);
        p.x += (p.vx + sway) * dt * speedMult;
        p.y += p.vy * dt * speedMult;
        p.angle += p.spin * dt * speedMult;

        if (!riseUp && p.y - p.size > height + 16) {
          p.y = -p.size - randomRange(6, 24);
          p.x = Math.random() * width;
        } else if (riseUp && p.y + p.size < -16) {
          p.y = height + p.size + randomRange(6, 24);
          p.x = Math.random() * width;
        }
        if (p.x < -24) p.x = width + 24;
        if (p.x > width + 24) p.x = -24;

        ctx.globalAlpha = Math.min(1, p.alpha * vibranceFactor * subtleWorldScale);

        if (particleProfile.kind === 'winter-snow') {
          if (p.crystal) {
            ctx.strokeStyle = p.color;
            ctx.lineWidth = p.tier === 2 ? 1.15 : 0.85;
            drawSnowCrystal(p.x, p.y, p.size * 1.4, p.angle);
          } else {
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (
          particleProfile.kind === 'sakura' ||
          particleProfile.kind === 'tet-petals' ||
          particleProfile.kind === 'autumn-leaves'
        ) {
          ctx.fillStyle = p.color;
          drawPetal(
            p.x,
            p.y,
            p.size,
            p.angle,
            particleProfile.kind === 'autumn-leaves'
          );
        } else if (particleProfile.kind === 'sun-bubbles') {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = p.color;
          ctx.globalAlpha = Math.min(1, p.alpha * 0.2 * vibranceFactor * subtleWorldScale);
          ctx.fill();
        } else {
          const pulse = 0.65 + 0.35 * Math.sin(elapsed * 2.1 + p.phase);
          ctx.globalAlpha = Math.min(1, p.alpha * pulse * vibranceFactor * subtleWorldScale);
          const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size * 2.2);
          grad.addColorStop(0, p.color);
          grad.addColorStop(1, 'transparent');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    };

    const drawFrame = (dt: number, elapsed: number) => {
      ctx.clearRect(0, 0, width, height);

      // Smoothly ease into/out of Auto-Calm on Focus (~500ms -> speed 0.30x)
      const targetSpeed = focusCalmRef.current ? 0.3 : 1.0;
      const targetAlpha = focusCalmRef.current ? 0.58 : 1.0;
      const easeRate = Math.min(1, dt * 4.5);
      speedScaleRef.current += (targetSpeed - speedScaleRef.current) * easeRate;
      alphaScaleRef.current += (targetAlpha - alphaScaleRef.current) * easeRate;

      const vibranceFactor = Math.max(
        0.38,
        Math.min(1.15, (vibranceRef.current / 75) * alphaScaleRef.current)
      );
      const speedMult = speedScaleRef.current;

      // Render world-specific real-time optical physics
      if (world === 'zen-matte') {
        drawZenDappledShadows(elapsed, speedMult, vibranceFactor);
        return; // Strictly zero flying particles in Zen Matte!
      }

      if (world === 'aurora-ribbons') {
        drawAuroraCurtains(elapsed, vibranceFactor);
      } else if (world === 'starfield-parallax') {
        drawStarfieldOrCirrus(dt, elapsed, speedMult, vibranceFactor);
      } else if (world === 'rainy-window') {
        drawRainyWindowPhysics(dt, elapsed, speedMult, vibranceFactor);
      } else if (world === 'floating-glow') {
        drawFloatingGlow(dt, elapsed, speedMult, vibranceFactor);
      } else if (world === 'constellation-mesh') {
        drawConstellationOrbit(dt, elapsed, speedMult, vibranceFactor);
      }

      // Layer 12-month 3-tier particles harmoniously on top (also works on custom uploaded photos)
      if (particlesEnabled) {
        drawSeasonalParticles(dt, elapsed, speedMult, vibranceFactor);
      }
    };

    // Draw 1 calm static frame under prefers-reduced-motion (0% CPU RAF loop)
    if (isReducedMotion) {
      drawFrame(0.016, 1.2);
      return;
    }

    let rafId: number | null = null;
    let lastTs = performance.now();
    let elapsed = 0;

    const tick = (now: number) => {
      if (document.hidden) {
        rafId = null;
        return;
      }
      const rawDt = (now - lastTs) / 1000;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));
      lastTs = now;
      elapsed += dt;

      drawFrame(dt, elapsed);
      rafId = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (rafId !== null || document.hidden || isReducedMotion) return;
      lastTs = performance.now();
      rafId = window.requestAnimationFrame(tick);
    };

    const stopLoop = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        stopLoop();
      } else {
        startLoop();
      }
    };

    const onResize = () => {
      resizeCanvas();
      const targetSeasonal = getSeasonalCount();
      if (seasonalParticles.length < targetSeasonal) {
        const extra = targetSeasonal - seasonalParticles.length;
        for (let i = 0; i < extra; i += 1) {
          seasonalParticles.push(createSeasonalParticle(true));
        }
      } else if (seasonalParticles.length > targetSeasonal) {
        seasonalParticles = seasonalParticles.slice(0, targetSeasonal);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isFinePointer) return;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
      pointer.normX = (e.clientX / Math.max(1, width) - 0.5) * 2;
      pointer.normY = (e.clientY / Math.max(1, height) - 0.5) * 2;
    };

    const onPointerLeave = () => {
      pointer.active = false;
    };

    const onScroll = () => {
      scrollOffset = window.scrollY || 0;
    };

    const onReducedMotionChange = (e: MediaQueryListEvent) => {
      isReducedMotion = e.matches;
      if (isReducedMotion) {
        stopLoop();
        drawFrame(0.016, elapsed);
      } else {
        startLoop();
      }
    };

    const onFinePointerChange = (e: MediaQueryListEvent) => {
      isFinePointer = e.matches;
      if (!isFinePointer) pointer.active = false;
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    reducedMotionQuery.addEventListener('change', onReducedMotionChange);
    finePointerQuery.addEventListener('change', onFinePointerChange);

    startLoop();

    return () => {
      stopLoop();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('scroll', onScroll);
      reducedMotionQuery.removeEventListener('change', onReducedMotionChange);
      finePointerQuery.removeEventListener('change', onFinePointerChange);
    };
  }, [
    world,
    particleProfile,
    particlesEnabled,
    density,
    isDark,
    useDarkScene,
    hasCustomBg,
  ]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 h-full w-full select-none"
    />
  );
}
