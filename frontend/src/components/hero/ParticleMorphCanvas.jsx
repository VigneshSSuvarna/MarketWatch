import { useEffect, useRef } from 'react';
import { useTheme } from '../../context/ThemeContext';
import { SHAPES, sampleAllShapes } from './shapes';

const SLOT_DURATION = 7.6;
const HOLD_DURATION = 6.2;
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
  if (compact) return isMobile ? 550 : 900;
  if (isMobile) return 1800;
  const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 8 : 8;
  if (cores <= 4) return 2200;
  return 4500;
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
    let hasValidSize = container.clientWidth > 0 && container.clientHeight > 0;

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
    const baseAlphaArr = new Float32Array(maxCount);
    const sizeArr = new Float32Array(maxCount);
    const ambColorStr = new Array(maxCount);

    const ambientPalette = isDark ? DARK_AMBIENT_COLORS : LIGHT_AMBIENT_COLORS;
    const baseScale = isDark ? 0.85 : 0.9;
    const ambientCutoff = compact ? 0.05 : 0.14;

    for (let i = 0; i < maxCount; i++) {
      const z = Math.random();
      ambNormX[i] = Math.random();
      ambNormY[i] = Math.random();
      zDepth[i] = z;
      twinklePhase[i] = Math.random() * Math.PI * 2;
      twinkleCycles[i] = 1 + Math.floor(Math.random() * 4);
      delayArr[i] = Math.random();
      driftAmpX[i] = 6 + Math.random() * 16;
      driftAmpY[i] = 6 + Math.random() * 16;
      driftCyclesX[i] = 1 + Math.floor(Math.random() * 3);
      driftCyclesY[i] = 1 + Math.floor(Math.random() * 3);

      const shapeWeight = i < maxCount * ambientCutoff ? 0 : 1;
      const brightness = 0.28 + 0.72 * shapeWeight;
      const depthAlpha = 0.4 + z * 0.6;
      baseAlphaArr[i] = baseScale * brightness * depthAlpha;
      sizeArr[i] = z > 0.78 ? 2.1 : z > 0.4 ? 1.6 : 1.25;

      const col = ambientPalette[i % ambientPalette.length];
      ambColorStr[i] = `rgb(${col[0]},${col[1]},${col[2]})`;
    }

    const colorMode = isDark ? 'dark' : 'light';
    let shapes = sampleAllShapes(maxCount, colorMode);

    let isVisible = true;
    let isTabVisible = typeof document !== 'undefined' ? !document.hidden : true;
    let rafId = null;
    const startTime = performance.now();
    let lastFrameTime = startTime;
    let slowFrameAccum = 0;
    let slowFrameCount = 0;
    let lastEmittedShapeIdx = -1;

    const renderFrame = (t) => {
      if (!width || !height || !shapes || !shapes.length) return;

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
      if (!fromShape || !toShape) return;

      const ambientLimit = Math.floor(activeCount * ambientCutoff);
      const jitterBase = compact ? 1.1 : 1.4;
      const jitterSpan = compact ? 1.1 : 2.0;

      for (let i = 0; i < activeCount; i++) {
        const z = zDepth[i];
        const phase = twinklePhase[i];
        const twinkle = 0.78 + 0.22 * Math.sin(phaseNorm * twinkleCycles[i] * 4 + phase);
        const alpha = clamp(baseAlphaArr[i] * twinkle, 0.12, 0.95);
        const dotSize = sizeArr[i];
        const half = dotSize * 0.5;

        let px;
        let py;
        let fillStyle;

        if (i < ambientLimit) {
          const driftScale = 0.4 + z * 0.6;
          px =
            ambNormX[i] * width +
            Math.sin(phaseNorm * driftCyclesX[i] * 2 + phase) * driftAmpX[i] * driftScale;
          py =
            ambNormY[i] * height +
            Math.cos(phaseNorm * driftCyclesY[i] * 2 + phase) * driftAmpY[i] * driftScale;
          fillStyle = ambColorStr[i];
        } else {
          const fnx = fromShape.nx[i];
          const fny = fromShape.ny[i];
          const sx = shapeCenterX + (fnx * cosR - fny * sinR) * shapeScale;
          const sy = shapeCenterY + (fnx * sinR + fny * cosR) * shapeScale;

          if (isTransition) {
            const delay = delayArr[i];
            const tnx = toShape.nx[i];
            const tny = toShape.ny[i];
            const tx = shapeCenterX + (tnx * cosR - tny * sinR) * shapeScale;
            const ty = shapeCenterY + (tnx * sinR + tny * cosR) * shapeScale;

            const u = clamp((progress - delay * 0.28) / 0.72, 0, 1);
            const e = u * u * (3 - 2 * u);

            const dx = tx - sx;
            const dy = ty - sy;
            const dist = Math.hypot(dx, dy) || 1;
            const swirl = Math.sin(Math.PI * e) * 65 * (delay - 0.5) * 2;

            px = sx + dx * e + (-dy / dist) * swirl;
            py = sy + dy * e + (dx / dist) * swirl;

            const cr = (fromShape.r[i] + (toShape.r[i] - fromShape.r[i]) * e) | 0;
            const cg = (fromShape.g[i] + (toShape.g[i] - fromShape.g[i]) * e) | 0;
            const cb = (fromShape.b[i] + (toShape.b[i] - fromShape.b[i]) * e) | 0;
            fillStyle = `rgb(${cr},${cg},${cb})`;
          } else {
            px = sx;
            py = sy;
            fillStyle = `rgb(${fromShape.r[i] | 0},${fromShape.g[i] | 0},${fromShape.b[i] | 0})`;
          }

          const jitterAmp = jitterBase + z * jitterSpan;
          px += Math.sin(phaseNorm * 12 + phase * 2) * jitterAmp;
          py += Math.cos(phaseNorm * 8 + phase * 3) * jitterAmp;
        }

        ctx.globalAlpha = alpha;
        ctx.fillStyle = fillStyle;
        ctx.fillRect(px - half, py - half, dotSize, dotSize);
      }

      ctx.globalAlpha = 1;
    };

    const updateCanvasSize = () => {
      const nextW = container.clientWidth || window.innerWidth;
      const nextH = container.clientHeight || window.innerHeight;
      if (nextW <= 0 || nextH <= 0) return false;

      width = nextW;
      height = nextH;
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      hasValidSize = true;
      return true;
    };

    const tick = (now) => {
      if (!isVisible || !isTabVisible) {
        rafId = null;
        return;
      }

      if (!hasValidSize) {
        updateCanvasSize();
      }

      const dt = now - lastFrameTime;
      lastFrameTime = now;

      if (dt > 0 && dt < 250) {
        slowFrameAccum += dt;
        slowFrameCount += 1;
        if (slowFrameAccum >= 1000) {
          const avgDt = slowFrameAccum / slowFrameCount;
          if (avgDt > 22 && activeCount > 1500) {
            activeCount = Math.max(1500, Math.floor(activeCount * 0.7));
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

    updateCanvasSize();
    renderFrame(0);
    startLoop();

    // Re-sample once fonts/assets settle in case shapes.js draws offscreen canvas glyphs/paths
    let cancelled = false;
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (cancelled) return;
        shapes = sampleAllShapes(maxCount, colorMode);
        const elapsedSec = ((performance.now() - startTime) / 1000) % LOOP_DURATION;
        renderFrame(elapsedSec);
      });
    }

    const resizeObserver = new ResizeObserver(() => {
      if (updateCanvasSize()) {
        shapes = sampleAllShapes(maxCount, colorMode);
        const elapsedSec = ((performance.now() - startTime) / 1000) % LOOP_DURATION;
        renderFrame(elapsedSec);
        startLoop();
      }
    });
    resizeObserver.observe(container);

    const handleVisibility = () => {
      isTabVisible = !document.hidden;
      if (isTabVisible && isVisible) {
        updateCanvasSize();
        startLoop();
      } else {
        stopLoop();
      }
    };

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        isVisible = entry.isIntersecting;
        if (isVisible && isTabVisible) startLoop();
        else stopLoop();
      },
      { threshold: 0 }
    );

    intersectionObserver.observe(container);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      cancelled = true;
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
        className={`block w-full h-full ${
          compact ? 'opacity-90' : 'opacity-45 md:opacity-100'
        }`}
      />
    </div>
  );
}