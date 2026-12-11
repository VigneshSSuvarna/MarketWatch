import { useEffect, useRef } from 'react';
import { useTheme } from '../../context/ThemeContext';
import { SHAPES, sampleAllShapes } from './shapes';

const SLOT_DURATION = 8.0; // ~8 seconds per vegetable
const HOLD_DURATION = 6.4; // 6.4s hold, 1.6s morph to next vegetable
const LOOP_DURATION = SHAPES.length * SLOT_DURATION;

const DARK_AMBIENT_COLORS = [
  [20, 184, 166],
  [45, 212, 191],
  [94, 234, 212],
  [56, 189, 248],
  [167, 243, 208],
  [241, 245, 249],
];

const LIGHT_AMBIENT_COLORS = [
  [13, 148, 136],
  [15, 118, 110],
  [5, 150, 105],
  [2, 132, 199],
  [234, 88, 12],
  [51, 65, 85],
];

function createSoftSprite() {
  const size = 32;
  const sprite = document.createElement('canvas');
  sprite.width = size;
  sprite.height = size;
  const sctx = sprite.getContext('2d');
  const half = size / 2;
  const grad = sctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
  grad.addColorStop(0.35, 'rgba(255, 255, 255, 0.42)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  sctx.fillStyle = grad;
  sctx.fillRect(0, 0, size, size);
  return sprite;
}

function getInitialParticleCount(width, compact) {
  const isMobile = width < 768;
  if (compact) {
    return isMobile ? 900 : 1800;
  }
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

    const bloomCanvas = document.createElement('canvas');
    const bloomCtx = bloomCanvas.getContext('2d', { alpha: true });
    const softSprite = createSoftSprite();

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
      driftAmpX[i] = 8 + Math.random() * 24;
      driftAmpY[i] = 8 + Math.random() * 24;
      driftCyclesX[i] = 1 + Math.floor(Math.random() * 3);
      driftCyclesY[i] = 1 + Math.floor(Math.random() * 3);

      const roll = Math.random();
      const colorIdx =
        roll < 0.25 ? 0 : roll < 0.5 ? 1 : roll < 0.72 ? 2 : roll < 0.86 ? 3 : roll < 0.95 ? 4 : 5;
      const col = ambientPalette[colorIdx];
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

      bloomCanvas.width = Math.max(1, Math.floor(width * 0.25));
      bloomCanvas.height = Math.max(1, Math.floor(height * 0.25));

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    updateCanvasSize();

    const resizeObserver = new ResizeObserver(() => {
      updateCanvasSize();
      shapes = sampleAllShapes(maxCount, isDark ? 'dark' : 'light');
      if (prefersReduced) {
        renderFrame(0);
      }
    });
    resizeObserver.observe(container);

    // Smooth mouse parallax state
    let targetPtrX = 0;
    let targetPtrY = 0;
    let ptrX = 0;
    let ptrY = 0;

    const handlePointerMove = (e) => {
      if (prefersReduced || compact) return;
      targetPtrX = clamp((e.clientX / (window.innerWidth || 1) - 0.5) * 2, -1, 1);
      targetPtrY = clamp((e.clientY / (window.innerHeight || 1) - 0.5) * 2, -1, 1);
    };

    if (!compact && typeof window !== 'undefined') {
      window.addEventListener('pointermove', handlePointerMove, { passive: true });
    }

    let isVisible = true;
    let isTabVisible = typeof document !== 'undefined' ? !document.hidden : true;
    let rafId = null;
    const startTime = performance.now();
    let lastFrameTime = startTime;
    let slowFrameAccum = 0;
    let slowFrameCount = 0;
    let lastEmittedShapeIdx = -1;

    const renderFrame = (t) => {
      // Smoothly lerp mouse parallax
      ptrX += (targetPtrX - ptrX) * 0.06;
      ptrY += (targetPtrY - ptrY) * 0.06;

      const isMobile = width < 768;
      const shapeCenterX = compact
        ? width * 0.5
        : isMobile
          ? width * 0.5
          : width * 0.74 + ptrX * 14;
      const shapeCenterY = compact
        ? height * 0.5
        : isMobile
          ? height * 0.52
          : height * 0.5 + ptrY * 10;
      const shapeScale = compact
        ? Math.min(width * 0.65, height * 0.78)
        : isMobile
          ? Math.min(width * 0.78, height * 0.44)
          : Math.min(height * 0.56, width * 0.42);

      // Determine active shape & morph state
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
      // Gentle slow rotation of the point cloud
      const rotAngle = compact
        ? Math.sin(phaseNorm * 3) * 0.04
        : Math.sin(phaseNorm * SHAPES.length) * 0.075 + ptrX * 0.05;
      const cosR = Math.cos(rotAngle);
      const sinR = Math.sin(rotAngle);

      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = isDark ? 'lighter' : 'source-over';

      const fromShape = shapes[fromIdx];
      const toShape = shapes[toIdx];

      // Reserve ~14% of particles as ambient background stars/nebula on desktop hero
      const ambientCutoff = compact ? 0.05 : 0.14;

      for (let i = 0; i < activeCount; i++) {
        const z = zDepth[i];
        const delay = delayArr[i];

        const ambX =
          ambNormX[i] * width +
          Math.sin(phaseNorm * driftCyclesX[i] * 2 + twinklePhase[i]) * driftAmpX[i] * (0.4 + z * 0.6) +
          ptrX * (6 + z * 18);
        const ambY =
          ambNormY[i] * height +
          Math.cos(phaseNorm * driftCyclesY[i] * 2 + twinklePhase[i]) * driftAmpY[i] * (0.4 + z * 0.6) +
          ptrY * (6 + z * 14);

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
          const sx = shapeCenterX + rfx * shapeScale + ptrX * z * 10;
          const sy = shapeCenterY + rfy * shapeScale + ptrY * z * 8;

          if (isTransition) {
            const tnx = toShape.nx[i];
            const tny = toShape.ny[i];
            const rtx = tnx * cosR - tny * sinR;
            const rty = tnx * sinR + tny * cosR;
            const tx = shapeCenterX + rtx * shapeScale + ptrX * z * 10;
            const ty = shapeCenterY + rty * shapeScale + ptrY * z * 8;

            const u = clamp((progress - delay * 0.35) / 0.65, 0, 1);
            const e = u * u * (3 - 2 * u);

            const dx = tx - sx;
            const dy = ty - sy;
            const dist = Math.hypot(dx, dy) || 1;
            const perpX = -dy / dist;
            const perpY = dx / dist;
            const swirl = Math.sin(Math.PI * e) * 85 * (delay - 0.5) * 2;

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

          // Gentle living breath/jitter inside formed shapes
          const jitterAmp = compact ? 1.5 + z * 1.5 : 2 + z * 2.8;
          px += Math.sin(phaseNorm * 12 + twinklePhase[i] * 2) * jitterAmp;
          py += Math.cos(phaseNorm * 8 + twinklePhase[i] * 3) * jitterAmp;
        }

        const twinkle = 0.72 + 0.28 * Math.sin(phaseNorm * twinkleCycles[i] * 4 + twinklePhase[i]);
        const brightness = 0.38 + (1.28 - 0.38) * shapeWeight;
        const depthAlpha = 0.35 + z * 0.65;
        const alpha = clamp(
          (isDark ? 0.56 : 0.68) * brightness * twinkle * depthAlpha,
          0.08,
          isDark ? 0.94 : 0.9
        );

        const rInt = cr | 0;
        const gInt = cg | 0;
        const bInt = cb | 0;

        if (z < 0.42) {
          const spriteSize = 6 + (1 - z) * 10;
          ctx.globalAlpha = alpha * (isDark ? 0.4 : 0.2);
          ctx.drawImage(
            softSprite,
            px - spriteSize * 0.5,
            py - spriteSize * 0.5,
            spriteSize,
            spriteSize
          );
          ctx.globalAlpha = alpha * 0.85;
          ctx.fillStyle = `rgb(${rInt},${gInt},${bInt})`;
          ctx.fillRect(px - 0.75, py - 0.75, 1.5, 1.5);
        } else {
          const dotSize = z > 0.8 ? 2 : 1.4;
          ctx.globalAlpha = alpha;
          ctx.fillStyle = `rgb(${rInt},${gInt},${bInt})`;
          ctx.fillRect(px - dotSize * 0.5, py - dotSize * 0.5, dotSize, dotSize);
        }
      }

      if (bloomCtx && bloomCanvas.width > 0 && bloomCanvas.height > 0) {
        bloomCtx.clearRect(0, 0, bloomCanvas.width, bloomCanvas.height);
        bloomCtx.drawImage(canvas, 0, 0, bloomCanvas.width, bloomCanvas.height);

        ctx.save();
        ctx.globalCompositeOperation = isDark ? 'lighter' : 'source-over';
        ctx.globalAlpha = isDark ? 0.3 : 0.1;
        ctx.filter = 'blur(8px)';
        ctx.drawImage(bloomCanvas, 0, 0, width, height);
        ctx.restore();
      }

      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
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
      if (isTabVisible && isVisible) {
        startLoop();
      } else {
        stopLoop();
      }
    };

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        isVisible = Boolean(entry?.isIntersecting);
        if (isVisible && isTabVisible) {
          startLoop();
        } else {
          stopLoop();
        }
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
      if (!compact && typeof window !== 'undefined') {
        window.removeEventListener('pointermove', handlePointerMove);
      }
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
        className={`block w-full h-full transition-opacity duration-300 ${
          compact ? 'opacity-90' : 'opacity-45 md:opacity-100'
        }`}
      />
    </div>
  );
}
