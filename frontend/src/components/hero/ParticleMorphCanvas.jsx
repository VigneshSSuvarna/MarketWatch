import { useEffect, useRef } from 'react';
import { useTheme } from '../../context/ThemeContext';
import { SHAPES, sampleAllShapes } from './shapes';

const SLOT_DURATION = 8.0;
const HOLD_DURATION = 6.4;
const LOOP_DURATION = SHAPES.length * SLOT_DURATION;

const DARK_AMBIENT_COLORS = [
  [143, 176, 217], // #8FB0D9 ink blue
  [217, 164, 65],  // #D9A441 ochre
  [208, 138, 104], // #D08A68 brick
  [154, 160, 154], // #9AA09A muted
  [236, 231, 220], // #ECE7DC ink
];

const LIGHT_AMBIENT_COLORS = [
  [35, 57, 91],    // #23395B ink blue
  [184, 131, 42],  // #B8832A ochre
  [156, 74, 47],   // #9C4A2F brick
  [94, 101, 95],   // #5E655F muted
  [27, 36, 32],    // #1B2420 ink
];

function getInitialParticleCount(width, compact) {
  const isMobile = width < 768;
  if (compact) return isMobile ? 900 : 1800;
  if (isMobile) return 3500;
  const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 8 : 8;
  if (cores <= 4) return 5500;
  return 9000;
}

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

export default function ParticleMorphCanvas({
  className = '',
  compact = false,
  onActiveShapeChange,
}) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const shapeCallbackRef = useRef(onActiveShapeChange);
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  useEffect(() => {
    shapeCallbackRef.current = onActiveShapeChange;
  }, [onActiveShapeChange]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = container.clientWidth || window.innerWidth;
    let height = container.clientHeight || window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const maxCount = getInitialParticleCount(width, compact);
    let activeCount = maxCount;

    const ambNormX = new Float32Array(maxCount);
    const ambNormY = new Float32Array(maxCount);
    const zDepth = new Float32Array(maxCount);
    const twinklePhase = new Float32Array(maxCount);
    const twinkleCycles = new Float32Array(maxCount);
    const delayArr = new Float32Array(maxCount);
    const driftAmpX = new Float32Array(maxCount);
    const driftAmpY = new Float32Array(maxCount);
    const driftCyclesX = new Float32Array(maxCount);
    const driftCyclesY = new Float32Array(maxCount);
    const ambR = new Float32Array(maxCount);
    const ambG = new Float32Array(maxCount);
    const ambB = new Float32Array(maxCount);

    const ambientPalette = isDark ? DARK_AMBIENT_COLORS : LIGHT_AMBIENT_COLORS;

    for (let i = 0; i < maxCount; i++) {
      ambNormX[i] = Math.random();
      ambNormY[i] = Math.random();
      zDepth[i] = Math.random();
      twinklePhase[i] = Math.random() * Math.PI * 2;
      twinkleCycles[i] = 1 + Math.floor(Math.random() * 4);
      delayArr[i] = Math.random();
      driftAmpX[i] = 6 + Math.random() * 18;
      driftAmpY[i] = 6 + Math.random() * 18;
      driftCyclesX[i] = 1 + Math.floor(Math.random() * 3);
      driftCyclesY[i] = 1 + Math.floor(Math.random() * 3);

      const col = ambientPalette[i % ambientPalette.length];
      ambR[i] = col[0];
      ambG[i] = col[1];
      ambB[i] = col[2];
    }

    let shapes = sampleAllShapes(maxCount, isDark ? 'dark' : 'light');

    const updateCanvasSize = () => {
      width = container.clientWidth || window.innerWidth;
      height = container.clientHeight || window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    updateCanvasSize();

    const resizeObserver = new ResizeObserver(() => {
      updateCanvasSize();
      shapes = sampleAllShapes(maxCount, isDark ? 'dark' : 'light');
      if (prefersReduced) renderFrame(0);
    });
    resizeObserver.observe(container);

    let isVisible = true;
    let isTabVisible = typeof document !== 'undefined' ? !document.hidden : true;
    let rafId = null;
    const startTime = performance.now();
    let lastFrameTime = startTime;
    let slowFrameAccum = 0;
    let slowFrameCount = 0;
    let lastEmittedShapeIdx = -1;

    const renderFrame = (t) => {
      const isMobile = width < 768;
      const shapeCenterX = compact ? width * 0.5 : isMobile ? width * 0.5 : width * 0.74;
      const shapeCenterY = compact ? height * 0.5 : isMobile ? height * 0.52 : height * 0.5;
      const shapeScale = compact
        ? Math.min(width * 0.65, height * 0.78)
        : isMobile
          ? Math.min(width * 0.78, height * 0.44)
          : Math.min(height * 0.56, width * 0.42);

      let fromIdx = 0;
      let toIdx = 0;
      let isTransition = false;
      let progress = 1;

      if (!compact) {
        const slot = Math.floor(t / SLOT_DURATION) % SHAPES.length;
        const slotT = t - slot * SLOT_DURATION;
        fromIdx = slot;
        toIdx = slot;
        if (slotT > HOLD_DURATION) {
          isTransition = true;
          toIdx = (slot + 1) % SHAPES.length;
          progress = (slotT - HOLD_DURATION) / (SLOT_DURATION - HOLD_DURATION);
        }
        const displayIdx = isTransition && progress > 0.45 ? toIdx : fromIdx;
        if (displayIdx !== lastEmittedShapeIdx) {
          lastEmittedShapeIdx = displayIdx;
          shapeCallbackRef.current?.(SHAPES[displayIdx]);
        }
      }

      const phaseNorm = (t / LOOP_DURATION) * Math.PI * 2;
      const rotAngle = compact
        ? Math.sin(phaseNorm * 3) * 0.03
        : Math.sin(phaseNorm * SHAPES.length) * 0.055;
      const cosR = Math.cos(rotAngle);
      const sinR = Math.sin(rotAngle);

      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'source-over';

      const fromShape = shapes[fromIdx];
      const toShape = shapes[toIdx];
      const ambientCutoff = compact ? 0.05 : 0.14;

      for (let i = 0; i < activeCount; i++) {
        const z = zDepth[i];
        const delay = delayArr[i];

        const ambX =
          ambNormX[i] * width +
          Math.sin(phaseNorm * driftCyclesX[i] * 2 + twinklePhase[i]) * driftAmpX[i] * (0.4 + z * 0.6);
        const ambY =
          ambNormY[i] * height +
          Math.cos(phaseNorm * driftCyclesY[i] * 2 + twinklePhase[i]) * driftAmpY[i] * (0.4 + z * 0.6);

        let px;
        let py;
        let cr;
        let cg;
        let cb;
        let shapeWeight = 1;

        if (i < activeCount * ambientCutoff) {
          px = ambX;
          py = ambY;
          cr = ambR[i];
          cg = ambG[i];
          cb = ambB[i];
          shapeWeight = 0;
        } else {
          const fnx = fromShape.nx[i];
          const fny = fromShape.ny[i];
          const rfx = fnx * cosR - fny * sinR;
          const rfy = fnx * sinR + fny * cosR;
          const sx = shapeCenterX + rfx * shapeScale;
          const sy = shapeCenterY + rfy * shapeScale;

          if (isTransition) {
            const tnx = toShape.nx[i];
            const tny = toShape.ny[i];
            const rtx = tnx * cosR - tny * sinR;
            const rty = tnx * sinR + tny * cosR;
            const tx = shapeCenterX + rtx * shapeScale;
            const ty = shapeCenterY + rty * shapeScale;

            const u = clamp((progress - delay * 0.35) / 0.65, 0, 1);
            const e = u * u * (3 - 2 * u);

            const dx = tx - sx;
            const dy = ty - sy;
            const dist = Math.hypot(dx, dy) || 1;
            const perpX = -dy / dist;
            const perpY = dx / dist;
            const swirl = Math.sin(Math.PI * e) * 75 * (delay - 0.5) * 2;

            px = sx + dx * e + perpX * swirl;
            py = sy + dy * e + perpY * swirl;
            cr = fromShape.r[i] + (toShape.r[i] - fromShape.r[i]) * e;
            cg = fromShape.g[i] + (toShape.g[i] - fromShape.g[i]) * e;
            cb = fromShape.b[i] + (toShape.b[i] - fromShape.b[i]) * e;
          } else {
            px = sx;
            py = sy;
            cr = fromShape.r[i];
            cg = fromShape.g[i];
            cb = fromShape.b[i];
          }

          const jitterAmp = compact ? 1.2 + z * 1.2 : 1.5 + z * 2.2;
          px += Math.sin(phaseNorm * 12 + twinklePhase[i] * 2) * jitterAmp;
          py += Math.cos(phaseNorm * 8 + twinklePhase[i] * 3) * jitterAmp;
        }

        const twinkle = 0.78 + 0.22 * Math.sin(phaseNorm * twinkleCycles[i] * 4 + twinklePhase[i]);
        const brightness = 0.28 + (1.0 - 0.28) * shapeWeight;
        const depthAlpha = 0.4 + z * 0.6;
        const alpha = clamp(
          (isDark ? 0.85 : 0.9) * brightness * twinkle * depthAlpha,
          0.12,
          0.95
        );

        const dotSize = z > 0.78 ? 2.1 : z > 0.4 ? 1.6 : 1.2;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = `rgb(${cr | 0},${cg | 0},${cb | 0})`;
        ctx.fillRect(px - dotSize * 0.5, py - dotSize * 0.5, dotSize, dotSize);
      }

      ctx.globalAlpha = 1;
    };

    const tick = (now) => {
      if (!isVisible || !isTabVisible) {
        rafId = null;
        return;
      }

      const dt = now - lastFrameTime;
      lastFrameTime = now;

      if (dt > 0 && dt < 250) {
        slowFrameAccum += dt;
        slowFrameCount += 1;
        if (slowFrameAccum >= 1000) {
          const avgDt = slowFrameAccum / slowFrameCount;
          if (avgDt > 24 && activeCount > 2500) {
            activeCount = Math.max(2500, Math.floor(activeCount * 0.7));
          }
          slowFrameAccum = 0;
          slowFrameCount = 0;
        }
      }

      const elapsedSec = ((now - startTime) / 1000) % LOOP_DURATION;
      renderFrame(elapsedSec);
      rafId = requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (prefersReduced) {
        renderFrame(0);
        return;
      }
      if (!rafId && isVisible && isTabVisible) {
        lastFrameTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    const stopLoop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const handleVisibility = () => {
      isTabVisible = !document.hidden;
      if (isTabVisible && isVisible) startLoop();
      else stopLoop();
    };

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        isVisible = Boolean(entry?.isIntersecting);
        if (isVisible && isTabVisible) startLoop();
        else stopLoop();
      },
      { threshold: 0.02 }
    );

    intersectionObserver.observe(container);
    document.addEventListener('visibilitychange', handleVisibility);
    startLoop();

    return () => {
      stopLoop();
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [isDark, compact]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={`block w-full h-full transition-opacity duration-200 ${
          compact ? 'opacity-90' : 'opacity-45 md:opacity-100'
        }`}
      />
    </div>
  );
}
