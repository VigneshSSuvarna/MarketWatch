const SHAPE_CANVAS_SIZE = 800;

function createSeededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function getPalettes(theme) {
  if (theme === 'light') {
    return {
      tomato: {
        body: '#e11d48',
        highlight: '#fb7185',
        stem: '#059669',
      },
      carrot: {
        body: '#ea580c',
        ridge: '#9a3412',
        leaf: '#059669',
      },
      chilli: {
        body: '#dc2626',
        highlight: '#f87171',
        stem: '#059669',
      },
      chart: {
        axis: '#0f766e',
        grid: '#0d9488',
        area: 'rgba(13, 148, 136, 0.35)',
        line: '#0d9488',
        dot: '#d97706',
      },
    };
  }

  return {
    tomato: {
      body: '#f43f5e',
      highlight: '#fda4af',
      stem: '#34d399',
    },
    carrot: {
      body: '#fb923c',
      ridge: '#c2410c',
      leaf: '#34d399',
    },
    chilli: {
      body: '#ef4444',
      highlight: '#fca5a5',
      stem: '#34d399',
    },
    chart: {
      axis: '#5eead4',
      grid: '#14b8a6',
      area: '#0f766e',
      line: '#2dd4bf',
      dot: '#fbbf24',
    },
  };
}

function drawTomato(ctx, size, mode, palettes) {
  const c = palettes.tomato;
  const cx = size * 0.5;
  const cy = size * 0.54;
  const rx = size * 0.31;
  const ry = size * 0.27;

  ctx.save();
  if (mode === 'fill') {
    // Main plump tomato body
    ctx.fillStyle = c.body;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();

    // Soft upper-left highlight
    const grad = ctx.createRadialGradient(
      cx - rx * 0.36,
      cy - ry * 0.34,
      size * 0.02,
      cx - rx * 0.28,
      cy - ry * 0.24,
      rx * 0.65
    );
    grad.addColorStop(0, c.highlight);
    grad.addColorStop(1, 'rgba(253, 164, 175, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();

    // 5-point green calyx
    ctx.fillStyle = c.stem;
    const calyxY = cy - ry * 0.78;
    for (let i = 0; i < 5; i++) {
      const angle = -Math.PI / 2 + (i * Math.PI * 2) / 5;
      ctx.save();
      ctx.translate(cx, calyxY);
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(size * 0.04, -size * 0.055, size * 0.095, -size * 0.015);
      ctx.quadraticCurveTo(size * 0.045, size * 0.03, 0, 0);
      ctx.fill();
      ctx.restore();
    }

    // Stem
    ctx.strokeStyle = c.stem;
    ctx.lineWidth = size * 0.026;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, calyxY);
    ctx.quadraticCurveTo(cx + size * 0.015, calyxY - size * 0.075, cx + size * 0.04, calyxY - size * 0.11);
    ctx.stroke();
  } else {
    ctx.lineWidth = 10;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    ctx.strokeStyle = c.body;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Highlight arc outline
    ctx.strokeStyle = c.highlight;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx * 0.72, ry * 0.7, -0.35, Math.PI * 1.05, Math.PI * 1.48);
    ctx.stroke();

    // Calyx & stem outline
    ctx.strokeStyle = c.stem;
    ctx.lineWidth = 8;
    const calyxY = cy - ry * 0.78;
    for (let i = 0; i < 5; i++) {
      const angle = -Math.PI / 2 + (i * Math.PI * 2) / 5;
      ctx.save();
      ctx.translate(cx, calyxY);
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(size * 0.04, -size * 0.055, size * 0.095, -size * 0.015);
      ctx.quadraticCurveTo(size * 0.045, size * 0.03, 0, 0);
      ctx.stroke();
      ctx.restore();
    }
    ctx.beginPath();
    ctx.moveTo(cx, calyxY);
    ctx.quadraticCurveTo(cx + size * 0.015, calyxY - size * 0.075, cx + size * 0.04, calyxY - size * 0.11);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCarrot(ctx, size, mode, palettes) {
  const c = palettes.carrot;
  ctx.save();
  ctx.translate(size * 0.5, size * 0.52);
  ctx.rotate(-0.42);

  const topY = -size * 0.22;
  const tipY = size * 0.34;
  const halfW = size * 0.145;

  const traceBody = () => {
    ctx.beginPath();
    ctx.moveTo(-halfW, topY);
    ctx.quadraticCurveTo(0, topY - size * 0.075, halfW, topY);
    ctx.quadraticCurveTo(halfW * 0.9, size * 0.08, size * 0.02, tipY);
    ctx.quadraticCurveTo(0, tipY + size * 0.02, -size * 0.02, tipY);
    ctx.quadraticCurveTo(-halfW * 0.9, size * 0.08, -halfW, topY);
    ctx.closePath();
  };

  if (mode === 'fill') {
    ctx.fillStyle = c.body;
    traceBody();
    ctx.fill();

    // Darker carrot ridges
    ctx.strokeStyle = c.ridge;
    ctx.lineWidth = size * 0.016;
    ctx.lineCap = 'round';
    const ridges = [
      { y: -size * 0.1, x1: -halfW * 0.65, x2: halfW * 0.15 },
      { y: -size * 0.01, x1: -halfW * 0.1, x2: halfW * 0.58 },
      { y: size * 0.09, x1: -halfW * 0.45, x2: halfW * 0.18 },
      { y: size * 0.19, x1: -halfW * 0.08, x2: halfW * 0.26 },
    ];
    for (const r of ridges) {
      ctx.beginPath();
      ctx.moveTo(r.x1, r.y);
      ctx.quadraticCurveTo((r.x1 + r.x2) * 0.5, r.y + size * 0.012, r.x2, r.y);
      ctx.stroke();
    }

    // 3 green leaves
    ctx.fillStyle = c.leaf;
    const leafAngles = [-0.45, 0, 0.45];
    for (const a of leafAngles) {
      ctx.save();
      ctx.translate(0, topY - size * 0.03);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-size * 0.045, -size * 0.09, 0, -size * 0.17);
      ctx.quadraticCurveTo(size * 0.045, -size * 0.09, 0, 0);
      ctx.fill();
      ctx.restore();
    }
  } else {
    ctx.lineWidth = 10;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = c.body;
    traceBody();
    ctx.stroke();

    ctx.strokeStyle = c.ridge;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-halfW * 0.55, -size * 0.08);
    ctx.lineTo(halfW * 0.18, -size * 0.08);
    ctx.moveTo(-halfW * 0.05, size * 0.04);
    ctx.lineTo(halfW * 0.48, size * 0.04);
    ctx.stroke();

    ctx.strokeStyle = c.leaf;
    ctx.lineWidth = 8;
    const leafAngles = [-0.45, 0, 0.45];
    for (const a of leafAngles) {
      ctx.save();
      ctx.translate(0, topY - size * 0.03);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-size * 0.045, -size * 0.09, 0, -size * 0.17);
      ctx.quadraticCurveTo(size * 0.045, -size * 0.09, 0, 0);
      ctx.stroke();
      ctx.restore();
    }
  }

  ctx.restore();
}

function drawChilli(ctx, size, mode, palettes) {
  const c = palettes.chilli;
  ctx.save();

  // Curved tapered chilli body using quadratic beziers
  const traceBody = () => {
    ctx.beginPath();
    ctx.moveTo(size * 0.34, size * 0.28);
    ctx.quadraticCurveTo(size * 0.56, size * 0.24, size * 0.64, size * 0.46);
    ctx.quadraticCurveTo(size * 0.72, size * 0.66, size * 0.54, size * 0.8);
    ctx.quadraticCurveTo(size * 0.56, size * 0.62, size * 0.46, size * 0.49);
    ctx.quadraticCurveTo(size * 0.37, size * 0.38, size * 0.29, size * 0.37);
    ctx.closePath();
  };

  if (mode === 'fill') {
    ctx.fillStyle = c.body;
    traceBody();
    ctx.fill();

    // Glossy highlight along outer curve
    ctx.strokeStyle = c.highlight;
    ctx.lineWidth = size * 0.022;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(size * 0.4, size * 0.33);
    ctx.quadraticCurveTo(size * 0.54, size * 0.35, size * 0.59, size * 0.54);
    ctx.stroke();

    // Green cap + curved stem
    ctx.fillStyle = c.stem;
    ctx.beginPath();
    ctx.ellipse(size * 0.315, size * 0.325, size * 0.055, size * 0.068, -0.7, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = c.stem;
    ctx.lineWidth = size * 0.024;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(size * 0.29, size * 0.3);
    ctx.quadraticCurveTo(size * 0.23, size * 0.23, size * 0.26, size * 0.16);
    ctx.stroke();
  } else {
    ctx.lineWidth = 10;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    ctx.strokeStyle = c.body;
    traceBody();
    ctx.stroke();

    ctx.strokeStyle = c.highlight;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(size * 0.4, size * 0.33);
    ctx.quadraticCurveTo(size * 0.54, size * 0.35, size * 0.59, size * 0.54);
    ctx.stroke();

    ctx.strokeStyle = c.stem;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.ellipse(size * 0.315, size * 0.325, size * 0.055, size * 0.068, -0.7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(size * 0.29, size * 0.3);
    ctx.quadraticCurveTo(size * 0.23, size * 0.23, size * 0.26, size * 0.16);
    ctx.stroke();
  }

  ctx.restore();
}

function drawChart(ctx, size, mode, palettes) {
  const c = palettes.chart;
  const left = size * 0.18;
  const right = size * 0.84;
  const top = size * 0.2;
  const bottom = size * 0.78;

  const points = [
    [0.2, 0.71],
    [0.28, 0.65],
    [0.35, 0.68],
    [0.43, 0.54],
    [0.51, 0.58],
    [0.59, 0.42],
    [0.67, 0.46],
    [0.75, 0.29],
    [0.83, 0.23],
  ].map(([px, py]) => [px * size, py * size]);

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (mode === 'fill') {
    // Area fill under rising price line
    ctx.fillStyle = c.area;
    ctx.beginPath();
    ctx.moveTo(points[0][0], bottom);
    for (const [x, y] of points) {
      ctx.lineTo(x, y);
    }
    ctx.lineTo(points[points.length - 1][0], bottom);
    ctx.closePath();
    ctx.fill();

    // Dotted gridlines
    ctx.strokeStyle = c.grid;
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 12]);
    for (let i = 1; i <= 3; i++) {
      const gy = bottom - ((bottom - top) * i) / 4;
      ctx.beginPath();
      ctx.moveTo(left + 8, gy);
      ctx.lineTo(right, gy);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // L-shaped axes
    ctx.strokeStyle = c.axis;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(left, top);
    ctx.lineTo(left, bottom);
    ctx.lineTo(right, bottom);
    ctx.stroke();

    // Thick rising polyline
    ctx.strokeStyle = c.line;
    ctx.lineWidth = 14;
    ctx.beginPath();
    points.forEach(([x, y], idx) => {
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // Amber dots on every 3rd point
    ctx.fillStyle = c.dot;
    points.forEach(([x, y], idx) => {
      if ((idx + 1) % 3 === 0 || idx === 0) {
        ctx.beginPath();
        ctx.arc(x, y, size * 0.022, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  } else {
    // Outline pass
    ctx.strokeStyle = c.axis;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(left, top);
    ctx.lineTo(left, bottom);
    ctx.lineTo(right, bottom);
    ctx.stroke();

    ctx.strokeStyle = c.line;
    ctx.lineWidth = 12;
    ctx.beginPath();
    points.forEach(([x, y], idx) => {
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    ctx.strokeStyle = c.dot;
    ctx.lineWidth = 8;
    points.forEach(([x, y], idx) => {
      if ((idx + 1) % 3 === 0 || idx === 0) {
        ctx.beginPath();
        ctx.arc(x, y, size * 0.024, 0, Math.PI * 2);
        ctx.stroke();
      }
    });
  }

  ctx.restore();
}

/**
 * Registry of morph shapes.
 * To add a new shape, append an entry with { id, label, draw(ctx, size, mode, palettes) }
 * and add its keyframe window in ParticleMorphCanvas.jsx.
 */
export const SHAPES = [
  { id: 'tomato', label: 'Tomato', draw: drawTomato },
  { id: 'carrot', label: 'Carrot', draw: drawCarrot },
  { id: 'chilli', label: 'Chilli', draw: drawChilli },
  { id: 'chart', label: 'Price Chart', draw: drawChart },
];

function collectPixels(ctx, size) {
  const { data } = ctx.getImageData(0, 0, size, size);
  const pixels = [];
  for (let y = 0; y < size; y += 2) {
    for (let x = 0; x < size; x += 2) {
      const idx = (y * size + x) * 4;
      const a = data[idx + 3];
      if (a > 40) {
        pixels.push(
          x / size - 0.5,
          y / size - 0.5,
          data[idx],
          data[idx + 1],
          data[idx + 2]
        );
      }
    }
  }
  return pixels;
}

/**
 * Samples `count` normalized points (~40% outline, ~60% filled interior)
 * for every shape in SHAPES using an offscreen 800x800 canvas.
 */
export function sampleAllShapes(count, theme = 'dark') {
  const canvas = document.createElement('canvas');
  canvas.width = SHAPE_CANVAS_SIZE;
  canvas.height = SHAPE_CANVAS_SIZE;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const palettes = getPalettes(theme);

  const outlineCount = Math.floor(count * 0.4);
  const fillCount = count - outlineCount;

  return SHAPES.map((shape, shapeIdx) => {
    const rand = createSeededRandom(1337 + shapeIdx * 97);

    // 1. Outline pass (~40%)
    ctx.clearRect(0, 0, SHAPE_CANVAS_SIZE, SHAPE_CANVAS_SIZE);
    shape.draw(ctx, SHAPE_CANVAS_SIZE, 'outline', palettes);
    const outlinePixels = collectPixels(ctx, SHAPE_CANVAS_SIZE);

    // 2. Fill pass (~60%)
    ctx.clearRect(0, 0, SHAPE_CANVAS_SIZE, SHAPE_CANVAS_SIZE);
    shape.draw(ctx, SHAPE_CANVAS_SIZE, 'fill', palettes);
    const fillPixels = collectPixels(ctx, SHAPE_CANVAS_SIZE);

    const nx = new Float32Array(count);
    const ny = new Float32Array(count);
    const r = new Float32Array(count);
    const g = new Float32Array(count);
    const b = new Float32Array(count);

    const outlineLen = outlinePixels.length / 5;
    const fillLen = fillPixels.length / 5;

    for (let i = 0; i < outlineCount; i++) {
      const pick = outlineLen > 0 ? Math.floor(rand() * outlineLen) * 5 : 0;
      const jitterX = (rand() - 0.5) * 0.004;
      const jitterY = (rand() - 0.5) * 0.004;
      nx[i] = (outlinePixels[pick] || 0) + jitterX;
      ny[i] = (outlinePixels[pick + 1] || 0) + jitterY;
      r[i] = outlinePixels[pick + 2] || 20;
      g[i] = outlinePixels[pick + 3] || 184;
      b[i] = outlinePixels[pick + 4] || 166;
    }

    for (let i = 0; i < fillCount; i++) {
      const dst = outlineCount + i;
      const pick = fillLen > 0 ? Math.floor(rand() * fillLen) * 5 : 0;
      const jitterX = (rand() - 0.5) * 0.004;
      const jitterY = (rand() - 0.5) * 0.004;
      nx[dst] = (fillPixels[pick] || 0) + jitterX;
      ny[dst] = (fillPixels[pick + 1] || 0) + jitterY;
      r[dst] = fillPixels[pick + 2] || 20;
      g[dst] = fillPixels[pick + 3] || 184;
      b[dst] = fillPixels[pick + 4] || 166;
    }

    // Shuffle so particle depths and morph delays are evenly spread across outline & fill
    for (let i = count - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      if (i === j) continue;
      let tmp = nx[i]; nx[i] = nx[j]; nx[j] = tmp;
      tmp = ny[i]; ny[i] = ny[j]; ny[j] = tmp;
      tmp = r[i]; r[i] = r[j]; r[j] = tmp;
      tmp = g[i]; g[i] = g[j]; g[j] = tmp;
      tmp = b[i]; b[i] = b[j]; b[j] = tmp;
    }

    return { id: shape.id, label: shape.label, nx, ny, r, g, b };
  });
}
