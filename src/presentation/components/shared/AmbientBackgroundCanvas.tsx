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
  isFocusCalm: boolean;
}

interface DepthParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  color: string;
  tier: 0 | 1 | 2; // 0 = far, 1 = mid, 2 = near
  phase: number;
  spin: number;
  angle: number;
  crystal: boolean;
  trailLen: number;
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

const DENSITY_MULTIPLIER: Record<ParticleDensity, number> = {
  low: 0.55,
  medium: 1.0,
  high: 1.45,
};

function randomRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function pickTier(): 0 | 1 | 2 {
  const r = Math.random();
  if (r < 0.45) return 0; // Far (45%)
  if (r < 0.8) return 1; // Mid (35%)
  return 2; // Near (20%)
}

export function AmbientBackgroundCanvas({
  world,
  particleProfile,
  particlesEnabled,
  density,
  vibrance,
  isDark,
  isFocusCalm,
}: AmbientBackgroundCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const focusCalmRef = useRef(isFocusCalm);
  const vibranceRef = useRef(vibrance);
  const speedScaleRef = useRef(isFocusCalm ? 0.36 : 1);
  const alphaScaleRef = useRef(isFocusCalm ? 0.65 : 1);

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

    // Zen matte or particles disabled: clear canvas immediately, 0% CPU loop
    if (world === 'zen-matte' || !particlesEnabled) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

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

    const palette = isDark
      ? particleProfile.colorsDark
      : particleProfile.colorsLight;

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

    const getBaseCount = (): number => {
      const mobileFactor = width < 768 ? 0.55 : 1;
      const densityFactor = DENSITY_MULTIPLIER[density];
      let base = 54;
      if (world === 'starfield-parallax') base = 95;
      else if (world === 'rainy-window') base = 58;
      else if (world === 'constellation-mesh') base = width < 768 ? 34 : 52;
      else if (world === 'floating-glow') base = 42;
      else if (world === 'aurora-ribbons') base = 56;

      return Math.max(12, Math.round(base * mobileFactor * densityFactor));
    };

    const createParticle = (initial = true): DepthParticle => {
      const tier = pickTier();
      const tierFactor = tier === 0 ? 0.55 : tier === 1 ? 1.0 : 1.55;
      const color =
        palette[Math.floor(Math.random() * palette.length)] ?? '#7dd3fc';

      if (world === 'starfield-parallax') {
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          vx: randomRange(-4, 4) * tierFactor,
          vy: randomRange(-3, 2) * tierFactor,
          size: tier === 0 ? randomRange(0.7, 1.3) : tier === 1 ? randomRange(1.2, 2.0) : randomRange(1.8, 2.9),
          alpha: tier === 0 ? randomRange(0.28, 0.55) : tier === 1 ? randomRange(0.45, 0.78) : randomRange(0.65, 0.95),
          color: isDark
            ? ['#ffffff', '#e0f2fe', '#bae6fd', '#c7d2fe', '#a7f3d0'][Math.floor(Math.random() * 5)]!
            : ['#6366f1', '#0ea5e9', '#10b981', '#8b5cf6'][Math.floor(Math.random() * 4)]!,
          tier,
          phase: Math.random() * Math.PI * 2,
          spin: randomRange(0.6, 1.8),
          angle: 0,
          crystal: tier === 2 && Math.random() > 0.65,
          trailLen: 0,
        };
      }

      if (world === 'rainy-window') {
        const isBokeh = tier === 0;
        return {
          x: Math.random() * width,
          y: initial ? Math.random() * height : -randomRange(10, 60),
          vx: isBokeh ? randomRange(-4, 4) : randomRange(-6, 4),
          vy: isBokeh ? randomRange(3, 9) : randomRange(75, 190) * (tier === 2 ? 1.35 : 0.9),
          size: isBokeh
            ? randomRange(18, 44)
            : tier === 1
              ? randomRange(1.5, 2.8)
              : randomRange(2.4, 4.2),
          alpha: isBokeh
            ? isDark
              ? randomRange(0.06, 0.14)
              : randomRange(0.08, 0.16)
            : isDark
              ? randomRange(0.28, 0.58)
              : randomRange(0.26, 0.52),
          color: isBokeh
            ? ['#fbbf24', '#38bdf8', '#fb923c', '#34d399'][Math.floor(Math.random() * 4)]!
            : isDark
              ? '#bae6fd'
              : '#64748b',
          tier,
          phase: Math.random() * Math.PI * 2,
          spin: randomRange(0.5, 1.4),
          angle: 0,
          crystal: false,
          trailLen: isBokeh ? 0 : randomRange(18, 48) * (tier === 2 ? 1.25 : 0.85),
        };
      }

      if (world === 'constellation-mesh') {
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          vx: randomRange(-18, 18) * tierFactor,
          vy: randomRange(-16, 16) * tierFactor,
          size: tier === 0 ? randomRange(1.3, 2.0) : tier === 1 ? randomRange(2.0, 2.8) : randomRange(2.6, 3.6),
          alpha: tier === 0 ? randomRange(0.32, 0.52) : randomRange(0.55, 0.85),
          color: isDark
            ? ['#38bdf8', '#34d399', '#818cf8', '#e2e8f0'][Math.floor(Math.random() * 4)]!
            : ['#0284c7', '#059669', '#4f46e5', '#64748b'][Math.floor(Math.random() * 4)]!,
          tier,
          phase: Math.random() * Math.PI * 2,
          spin: randomRange(0.5, 1.3),
          angle: 0,
          crystal: false,
          trailLen: 0,
        };
      }

      if (world === 'floating-glow') {
        const isBokehOrb = Math.random() < 0.52;
        return {
          x: Math.random() * width,
          y: initial ? Math.random() * height : height + randomRange(10, 50),
          vx: randomRange(-12, 12) * tierFactor,
          vy: -randomRange(10, 28) * tierFactor,
          size: isBokehOrb
            ? tier === 0
              ? randomRange(14, 24)
              : tier === 1
                ? randomRange(22, 36)
                : randomRange(30, 48)
            : tier === 0
              ? randomRange(2, 3.5)
              : tier === 1
                ? randomRange(3.2, 5.2)
                : randomRange(4.8, 7.2),
          alpha: isBokehOrb
            ? isDark
              ? randomRange(0.06, 0.14)
              : randomRange(0.08, 0.17)
            : tier === 0
              ? randomRange(0.35, 0.58)
              : randomRange(0.55, 0.85),
          color,
          tier,
          phase: Math.random() * Math.PI * 2,
          spin: randomRange(0.6, 1.8),
          angle: Math.random() * Math.PI * 2,
          crystal: !isBokehOrb,
          trailLen: 0,
        };
      }

      // Default: aurora-ribbons -> full 12-month 3-depth-tier particle profile!
      const riseUp = Boolean(particleProfile.riseUp);
      const speedY =
        randomRange(20, 44) * particleProfile.baseSpeed * tierFactor;
      const baseSize =
        particleProfile.kind === 'autumn-leaves'
          ? randomRange(5.5, 9.5)
          : particleProfile.kind === 'sakura' ||
              particleProfile.kind === 'tet-petals'
            ? randomRange(4.2, 7.8)
            : particleProfile.kind === 'sun-bubbles'
              ? randomRange(3.5, 8.5)
              : randomRange(2.0, 5.2);

      return {
        x: Math.random() * width,
        y: initial
          ? Math.random() * height
          : riseUp
            ? height + randomRange(10, 40)
            : -randomRange(10, 40),
        vx:
          randomRange(-16, 16) *
          Math.max(0.35, particleProfile.driftX) *
          tierFactor,
        vy: riseUp ? -speedY : speedY,
        size: baseSize * (tier === 0 ? 0.58 : tier === 1 ? 0.95 : 1.32),
        alpha:
          tier === 0
            ? randomRange(0.28, 0.48)
            : tier === 1
              ? randomRange(0.5, 0.76)
              : randomRange(0.72, 0.94),
        color,
        tier,
        phase: Math.random() * Math.PI * 2,
        spin: randomRange(-1.4, 1.4),
        angle: Math.random() * Math.PI * 2,
        crystal:
          particleProfile.kind === 'winter-snow' &&
          (tier === 2 || (tier === 1 && Math.random() > 0.55)),
        trailLen: 0,
      };
    };

    resizeCanvas();
    let particles: DepthParticle[] = Array.from({ length: getBaseCount() }, () =>
      createParticle(true)
    );
    let shootingStar: ShootingStar | null = null;
    let nextShootingStarIn = randomRange(3.2, 7.5);

    const drawSnowCrystal = (x: number, y: number, r: number, angle: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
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

    const drawFrame = (dt: number, elapsed: number) => {
      ctx.clearRect(0, 0, width, height);

      // Smoothly ease into/out of Auto-Calm on Focus (~500ms)
      const targetSpeed = focusCalmRef.current ? 0.36 : 1.0;
      const targetAlpha = focusCalmRef.current ? 0.62 : 1.0;
      const easeRate = Math.min(1, dt * 4.5);
      speedScaleRef.current += (targetSpeed - speedScaleRef.current) * easeRate;
      alphaScaleRef.current += (targetAlpha - alphaScaleRef.current) * easeRate;

      const vibranceFactor = Math.max(
        0.4,
        Math.min(1.15, (vibranceRef.current / 75) * alphaScaleRef.current)
      );
      const speedMult = speedScaleRef.current;

      // 1. Starfield Parallax
      if (world === 'starfield-parallax') {
        const scrollShift = (scrollOffset % 600) * 0.04;
        for (const p of particles) {
          p.x += p.vx * dt * speedMult;
          p.y += p.vy * dt * speedMult;
          if (p.x < -10) p.x = width + 10;
          if (p.x > width + 10) p.x = -10;
          if (p.y < -10) p.y = height + 10;
          if (p.y > height + 10) p.y = -10;

          const parallaxDepth = p.tier === 0 ? 4 : p.tier === 1 ? 10 : 18;
          const drawX = p.x + (isFinePointer ? pointer.normX * parallaxDepth : 0);
          const drawY =
            p.y +
            (isFinePointer ? pointer.normY * parallaxDepth : 0) -
            scrollShift * (p.tier + 1);
          const twinkle = 0.65 + 0.35 * Math.sin(elapsed * p.spin + p.phase);

          ctx.globalAlpha = Math.min(1, p.alpha * twinkle * vibranceFactor);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(drawX, drawY, p.size, 0, Math.PI * 2);
          ctx.fill();

          if (p.crystal) {
            ctx.strokeStyle = p.color;
            ctx.lineWidth = 0.7;
            ctx.beginPath();
            ctx.moveTo(drawX - p.size * 2.2, drawY);
            ctx.lineTo(drawX + p.size * 2.2, drawY);
            ctx.moveTo(drawX, drawY - p.size * 2.2);
            ctx.lineTo(drawX, drawY + p.size * 2.2);
            ctx.stroke();
          }
        }

        // Occasional shooting star streak (disabled in reduced motion or calm focus)
        if (!isReducedMotion && !focusCalmRef.current) {
          nextShootingStarIn -= dt;
          if (!shootingStar && nextShootingStarIn <= 0) {
            shootingStar = {
              x: randomRange(width * 0.15, width * 0.85),
              y: randomRange(height * 0.05, height * 0.35),
              vx: randomRange(320, 480) * (Math.random() > 0.5 ? 1 : -1),
              vy: randomRange(150, 240),
              life: 0,
              maxLife: randomRange(0.55, 0.9),
              length: randomRange(65, 110),
            };
            nextShootingStarIn = randomRange(4.8, 10.5);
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
              grad.addColorStop(
                0,
                isDark
                  ? `rgba(224, 242, 254, ${(0.85 * fade).toFixed(2)})`
                  : `rgba(99, 102, 241, ${(0.55 * fade).toFixed(2)})`
              );
              grad.addColorStop(1, 'rgba(224, 242, 254, 0)');
              ctx.globalAlpha = 1;
              ctx.strokeStyle = grad;
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.moveTo(shootingStar.x, shootingStar.y);
              ctx.lineTo(tx, ty);
              ctx.stroke();
            }
          }
        }
        ctx.globalAlpha = 1;
        return;
      }

      // 2. Rainy Window (warm bokeh + sliding rain droplets with trails)
      if (world === 'rainy-window') {
        for (const p of particles) {
          if (p.tier === 0) {
            // Soft bokeh background circle
            p.x += Math.sin(elapsed * 0.4 + p.phase) * 4 * dt * speedMult;
            p.y += p.vy * dt * speedMult;
            if (p.y - p.size > height) {
              p.y = -p.size;
              p.x = Math.random() * width;
            }
            const grad = ctx.createRadialGradient(
              p.x,
              p.y,
              0,
              p.x,
              p.y,
              p.size
            );
            grad.addColorStop(0, p.color);
            grad.addColorStop(1, 'transparent');
            ctx.globalAlpha = Math.min(1, p.alpha * vibranceFactor);
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
          } else {
            // Vertical sliding glass raindrop + translucent trail
            const surge = 0.72 + 0.35 * Math.sin(elapsed * 1.9 + p.phase);
            p.x += p.vx * dt * speedMult;
            p.y += p.vy * surge * dt * speedMult;
            if (p.y - p.trailLen > height) {
              p.y = -randomRange(10, 60);
              p.x = Math.random() * width;
            }
            const trailGrad = ctx.createLinearGradient(
              p.x,
              p.y,
              p.x - p.vx * 0.14,
              p.y - p.trailLen
            );
            trailGrad.addColorStop(0, p.color);
            trailGrad.addColorStop(1, 'transparent');
            ctx.globalAlpha = Math.min(1, p.alpha * 0.55 * vibranceFactor);
            ctx.strokeStyle = trailGrad;
            ctx.lineWidth = Math.max(0.9, p.size * 0.5);
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p.x - p.vx * 0.14, p.y - p.trailLen);
            ctx.stroke();

            ctx.globalAlpha = Math.min(1, p.alpha * vibranceFactor);
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.ellipse(p.x, p.y, p.size * 0.75, p.size * 1.15, 0, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.globalAlpha = 1;
        return;
      }

      // 3. Constellation Mesh (nodes + proximity lines + fine-pointer cursor lines)
      if (world === 'constellation-mesh') {
        const linkDist = width < 768 ? 95 : 132;
        const linkDistSq = linkDist * linkDist;
        const mouseDist = 165;
        const mouseDistSq = mouseDist * mouseDist;

        for (const p of particles) {
          p.x += p.vx * dt * speedMult;
          p.y += p.vy * dt * speedMult;
          if (p.x < 0 || p.x > width) {
            p.vx *= -1;
            p.x = Math.max(0, Math.min(width, p.x));
          }
          if (p.y < 0 || p.y > height) {
            p.vy *= -1;
            p.y = Math.max(0, Math.min(height, p.y));
          }
        }

        // Draw node-to-node links
        ctx.lineWidth = 0.85;
        for (let i = 0; i < particles.length; i++) {
          const a = particles[i]!;
          for (let j = i + 1; j < particles.length; j++) {
            const b = particles[j]!;
            const dx = a.x - b.x;
            const dy = a.y - b.y;
            const dSq = dx * dx + dy * dy;
            if (dSq < linkDistSq) {
              const ratio = 1 - Math.sqrt(dSq) / linkDist;
              ctx.globalAlpha = ratio * (isDark ? 0.24 : 0.17) * vibranceFactor;
              ctx.strokeStyle = isDark ? '#7dd3fc' : '#6366f1';
              ctx.beginPath();
              ctx.moveTo(a.x, a.y);
              ctx.lineTo(b.x, b.y);
              ctx.stroke();
            }
          }

          // Fine pointer cursor link ONLY (explicitly disabled on touch/coarse screens)
          if (isFinePointer && pointer.active && !focusCalmRef.current) {
            const dx = a.x - pointer.x;
            const dy = a.y - pointer.y;
            const dSq = dx * dx + dy * dy;
            if (dSq < mouseDistSq) {
              const ratio = 1 - Math.sqrt(dSq) / mouseDist;
              ctx.globalAlpha = ratio * (isDark ? 0.42 : 0.28) * vibranceFactor;
              ctx.strokeStyle = isDark ? '#34d399' : '#10b981';
              ctx.beginPath();
              ctx.moveTo(a.x, a.y);
              ctx.lineTo(pointer.x, pointer.y);
              ctx.stroke();
            }
          }
        }

        // Draw luminous nodes
        for (const p of particles) {
          const pulse = 0.78 + 0.22 * Math.sin(elapsed * p.spin + p.phase);
          ctx.globalAlpha = Math.min(1, p.alpha * pulse * vibranceFactor);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        return;
      }

      // 4. Floating Glow (bokeh orbs + firefly sparks rising gently)
      if (world === 'floating-glow') {
        for (const p of particles) {
          p.x += (p.vx + Math.sin(elapsed * 0.7 + p.phase) * 9) * dt * speedMult;
          p.y += p.vy * dt * speedMult;
          if (p.y + p.size < -20) {
            p.y = height + p.size + 12;
            p.x = Math.random() * width;
          }
          if (p.x < -p.size - 10) p.x = width + p.size;
          if (p.x > width + p.size + 10) p.x = -p.size;

          const glowPulse = 0.72 + 0.28 * Math.sin(elapsed * p.spin + p.phase);
          ctx.globalAlpha = Math.min(1, p.alpha * glowPulse * vibranceFactor);
          const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size);
          grad.addColorStop(0, p.color);
          grad.addColorStop(1, 'transparent');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        return;
      }

      // 5. Aurora Ribbons + 12-Month 3-Depth-Tier Particles (default)
      const riseUp = Boolean(particleProfile.riseUp);
      for (const p of particles) {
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

        ctx.globalAlpha = Math.min(1, p.alpha * vibranceFactor);

        if (particleProfile.kind === 'winter-snow') {
          if (p.crystal) {
            ctx.strokeStyle = p.color;
            ctx.lineWidth = p.tier === 2 ? 1.2 : 0.9;
            drawSnowCrystal(p.x, p.y, p.size * 1.45, p.angle);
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
          ctx.globalAlpha = Math.min(1, p.alpha * 0.22 * vibranceFactor);
          ctx.fill();
        } else {
          // halloween-fireflies, amber-motes, minimal-dust
          const pulse = 0.65 + 0.35 * Math.sin(elapsed * 2.1 + p.phase);
          ctx.globalAlpha = Math.min(1, p.alpha * pulse * vibranceFactor);
          const grad = ctx.createRadialGradient(
            p.x,
            p.y,
            0,
            p.x,
            p.y,
            p.size * 2.2
          );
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

    // Draw 1 calm static frame under prefers-reduced-motion (no RAF loop)
    if (isReducedMotion) {
      drawFrame(0.016, 0);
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
      const targetCount = getBaseCount();
      if (particles.length < targetCount) {
        const extra = targetCount - particles.length;
        for (let i = 0; i < extra; i++) {
          particles.push(createParticle(true));
        }
      } else if (particles.length > targetCount) {
        particles = particles.slice(0, targetCount);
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

    const onPointerQueryChange = (e: MediaQueryListEvent) => {
      isFinePointer = e.matches;
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('resize', onResize);
    window.addEventListener('scroll', onScroll, { passive: true });
    if (isFinePointer) {
      window.addEventListener('pointermove', onPointerMove, { passive: true });
      window.addEventListener('pointerleave', onPointerLeave, { passive: true });
    }
    reducedMotionQuery.addEventListener('change', onReducedMotionChange);
    finePointerQuery.addEventListener('change', onPointerQueryChange);

    startLoop();

    return () => {
      stopLoop();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
      reducedMotionQuery.removeEventListener('change', onReducedMotionChange);
      finePointerQuery.removeEventListener('change', onPointerQueryChange);
    };
  }, [world, particleProfile, particlesEnabled, density, isDark]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 h-full w-full"
    />
  );
}
