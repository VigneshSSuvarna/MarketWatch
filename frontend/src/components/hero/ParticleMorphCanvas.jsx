import { useEffect, useRef } from 'react';
import { useTheme } from '../../context/ThemeContext';
import { sampleAllShapes } from './shapes';

const LOOP_DURATION = 12.0;

// Timeline segments in seconds: [start, end, fromState, toState]
// State -1 = ambient nebula, 0..3 = SHAPES index (tomato, carrot, chilli, chart)
const TIMELINE = [
  [0.0, 0.9, -1, -1],
  [0.9, 2.0, -1, 0],
  [2.0, 3.3, 0, 0],
  [3.3, 4.3, 0, 1],
  [4.3, 5.6, 1, 1],
  [5.6, 6.6, 1, 2],
  [6.6, 7.9, 2, 2],
  [7.9, 8.9, 2, 3],
  [8.9, 10.2, 3, 3],
  [10.2, 11.3, 3, -1],
  [11.3, 12.0, -1, -1],
];

const DARK_AMBIENT_COLORS = [
  [20, 184, 166],  // #14b8a6
  [45, 212, 191],  // #2dd4bf
  [94, 234, 212],  // #5eead4
  [56, 189, 248],  // #38bdf8
  [167, 243, 208], // #a7f3d0
  [241, 245, 249], // near-white
];

const LIGHT_AMBIENT_COLORS = [
  [13, 148, 136],  // #0d9488
  [15, 118, 110],  // #0f766e
  [5, 150, 105],   // #059669
  [2, 132, 199],   // #0284c7
  [234, 88, 12],   // #ea580c
  [51, 65, 85],    // #334155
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

function getInitialParticleCount(width) {
  const isMobile = width < 768;
  if (isMobile) return 3500;
  const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 8 : 8;
  if (cores <= 4) return 5500;
  return 9000;
}

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

export default function ParticleMorphCanvas({ className = '' }) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const { theme } = useTheme();
  const isDark = theme === 'dark';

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

    const maxCount = getInitialParticleCount(width);
    let activeCount = maxCount;

    // Typed arrays for particle state (no per-frame object allocations)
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
      // Slightly bias ambient nebula toward center-right on desktop while covering full viewport
      ambNormX[i] = Math.random();
      ambNormY[i] = Math.random();
      zDepth[i] = Math.random();
      twinklePhase[i] = Math.random() * Math.PI * 2;
      twinkleCycles[i] = 1 + Math.floor(Math.random() * 3);
      delayArr[i] = Math.random();
      driftAmpX[i] = 10 + Math.random() * 28;
      driftAmpY[i] = 10 + Math.random() * 28;
      driftCyclesX[i] = 1 + Math.floor(Math.random() * 2);
      driftCyclesY[i] = 1 + Math.floor(Math.random() * 2);

      // Weight toward teal/sky/mint, fewer near-white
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
        renderFrame(2.6);
      }
    });
    resizeObserver.observe(container);

    let isVisible = true;
    let isTabVisible = typeof document !== 'undefined' ? !document.hidden : true;
    let rafId = null;
    let startTime = performance.now();
    let lastFrameTime = startTime;
    let slowFrameAccum = 0;
    let slowFrameCount = 0;

    const renderFrame = (t) => {
      const isMobile = width < 768;
      const shapeCenterX = isMobile ? width * 0.5 : width * 0.74;
      const shapeCenterY = isMobile ? height * 0.52 : height * 0.5;
      const shapeScale = isMobile
        ? Math.min(width * 0.78, height * 0.44)
        : Math.min(height * 0.56, width * 0.42);

      // Find current timeline segment
      let seg = TIMELINE[0];
      for (let s = 0; s < TIMELINE.length; s++) {
        if (t >= TIMELINE[s][0] && t <= TIMELINE[s][1]) {
          seg = TIMELINE[s];
          break;
        }
      }

      const tStart = seg[0];
      const tEnd = seg[1];
      const fromState = seg[2];
      const toState = seg[3];
      const isTransition = fromState !== toState;
      const progress = isTransition ? (t - tStart) / (tEnd - tStart) : 1;

      const phaseNorm = (t / LOOP_DURATION) * Math.PI * 2;

      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = isDark ? 'lighter' : 'source-over';

      const fromShape = fromState >= 0 ? shapes[fromState] : null;
      const toShape = toState >= 0 ? shapes[toState] : null;

      for (let i = 0; i < activeCount; i++) {
        const z = zDepth[i];
        const delay = delayArr[i];

        const ambX =
          ambNormX[i] * width +
          Math.sin(phaseNorm * driftCyclesX[i] + twinklePhase[i]) * driftAmpX[i] * (0.4 + z * 0.6);
        const ambY =
          ambNormY[i] * height +
          Math.cos(phaseNorm * driftCyclesY[i] + twinklePhase[i]) * driftAmpY[i] * (0.4 + z * 0.6);

        let sx = ambX;
        let sy = ambY;
        let sr = ambR[i];
        let sg = ambG[i];
        let sb = ambB[i];
        let sShapeWeight = 0;

        if (fromShape) {
          sx = shapeCenterX + fromShape.nx[i] * shapeScale;
          sy = shapeCenterY + fromShape.ny[i] * shapeScale;
          sr = fromShape.r[i];
          sg = fromShape.g[i];
          sb = fromShape.b[i];
          sShapeWeight = 1;
        }

        let tx = ambX;
        let ty = ambY;
        let tr = ambR[i];
        let tg = ambG[i];
        let tb = ambB[i];
        let tShapeWeight = 0;

        if (toShape) {
          tx = shapeCenterX + toShape.nx[i] * shapeScale;
          ty = shapeCenterY + toShape.ny[i] * shapeScale;
          tr = toShape.r[i];
          tg = toShape.g[i];
          tb = toShape.b[i];
          tShapeWeight = 1;
        }

        let px;
        let py;
        let cr;
        let cg;
        let cb;
        let shapeWeight;

        if (isTransition) {
          const u = clamp((progress - delay * 0.35) / 0.65, 0, 1);
          const e = u * u * (3 - 2 * u);

          const dx = tx - sx;
          const dy = ty - sy;
          const dist = Math.hypot(dx, dy) || 1;
          const perpX = -dy / dist;
          const perpY = dx / dist;
          const swirl = Math.sin(Math.PI * e) * 90 * (delay - 0.5) * 2;

          px = sx + dx * e + perpX * swirl;
          py = sy + dy * e + perpY * swirl;
          cr = sr + (tr - sr) * e;
          cg = sg + (tg - sg) * e;
          cb = sb + (tb - sb) * e;
          shapeWeight = sShapeWeight + (tShapeWeight - sShapeWeight) * e;
        } else {
          px = tx;
          py = ty;
          cr = tr;
          cg = tg;
          cb = tb;
          shapeWeight = tShapeWeight;
        }

        // Subtle living breath/jitter inside formed shapes (integer cycles -> seamless)
        if (shapeWeight > 0.01) {
          const jitterAmp = (2 + z * 3) * shapeWeight;
          px += Math.sin(phaseNorm * 3 + twinklePhase[i] * 2) * jitterAmp;
          py += Math.cos(phaseNorm * 2 + twinklePhase[i] * 3) * jitterAmp;
        }

        // Twinkle + brightness scaling (ambient ~0.38, shape ~1.3)
        const twinkle = 0.72 + 0.28 * Math.sin(phaseNorm * twinkleCycles[i] + twinklePhase[i]);
        const brightness = 0.38 + (1.3 - 0.38) * shapeWeight;
        const depthAlpha = 0.35 + z * 0.65;
        const alpha = clamp(
          (isDark ? 0.58 : 0.68) * brightness * twinkle * depthAlpha,
          0.08,
          isDark ? 0.95 : 0.92
        );

        const rInt = cr | 0;
        const gInt = cg | 0;
        const bInt = cb | 0;

        if (z < 0.42) {
          // Far particle: soft pre-rendered radial sprite + subtle core
          const spriteSize = 6 + (1 - z) * 10;
          ctx.globalAlpha = alpha * (isDark ? 0.42 : 0.22);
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
          // Near particle: sharp 1-2px dot
          const dotSize = z > 0.8 ? 2 : 1.4;
          ctx.globalAlpha = alpha;
          ctx.fillStyle = `rgb(${rInt},${gInt},${bInt})`;
          ctx.fillRect(px - dotSize * 0.5, py - dotSize * 0.5, dotSize, dotSize);
        }
      }

      // Cheap downscaled bloom pass
      if (bloomCtx && bloomCanvas.width > 0 && bloomCanvas.height > 0) {
        bloomCtx.clearRect(0, 0, bloomCanvas.width, bloomCanvas.height);
        bloomCtx.drawImage(canvas, 0, 0, bloomCanvas.width, bloomCanvas.height);

        ctx.save();
        ctx.globalCompositeOperation = isDark ? 'lighter' : 'source-over';
        ctx.globalAlpha = isDark ? 0.32 : 0.1;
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

      // Auto-degrade if average frame time > 24ms for ~1s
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
        renderFrame(2.6);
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
    };
  }, [isDark]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="block w-full h-full opacity-45 md:opacity-100 transition-opacity duration-300"
      />
    </div>
  );
}
