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
      tomato: { body: '#B83324', highlight: '#DF6D5B', stem: '#2F6B3F' },
      onion: { body: '#9C4A2F', ring: '#D9A441', root: '#8A5A12', tip: '#2F6B3F' },
      potato: { body: '#B8832A', shadow: '#6E4C14', highlight: '#E5BE74' },
      brinjal: { body: '#23395B', highlight: '#5A7399', stem: '#2F6B3F' },
      chilli: { body: '#A8321F', highlight: '#D86B58', stem: '#2F6B3F' },
      cabbage: { outer: '#2F6B3F', inner: '#4A8C5C', vein: '#A5C9AE' },
      chart: {
        axis: '#23395B',
        grid: '#D8D0BE',
        area: 'rgba(35, 57, 91, 0.1)',
        line: '#23395B',
        dot: '#B8832A',
      },
    };
  }

  return {
    tomato: { body: '#E57A6A', highlight: '#F2A99E', stem: '#6FBF8A' },
    onion: { body: '#D08A68', ring: '#E8B8A0', root: '#D9A441', tip: '#6FBF8A' },
    potato: { body: '#D9A441', shadow: '#8A641E', highlight: '#F0CB7D' },
    brinjal: { body: '#8FB0D9', highlight: '#BBD0EB', stem: '#6FBF8A' },
    chilli: { body: '#E57A6A', highlight: '#F3ABA0', stem: '#6FBF8A' },
    cabbage: { outer: '#6FBF8A', inner: '#95D4AA', vein: '#CBEAD5' },
    chart: {
      axis: '#8FB0D9',
      grid: '#363C3E',
      area: 'rgba(143, 176, 217, 0.1)',
      line: '#8FB0D9',
      dot: '#D9A441',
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
    ctx.fillStyle = c.body;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();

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

    ctx.strokeStyle = c.highlight;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx * 0.72, ry * 0.7, -0.35, Math.PI * 1.05, Math.PI * 1.48);
    ctx.stroke();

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

function drawOnion(ctx, size, mode, palettes) {
  const c = palettes.onion;
  const cx = size * 0.5;
  const cy = size * 0.57;

  const traceBulb = () => {
    ctx.beginPath();
    ctx.moveTo(cx, size * 0.22);
    ctx.bezierCurveTo(size * 0.58, size * 0.34, size * 0.78, size * 0.48, size * 0.75, cy + size * 0.06);
    ctx.bezierCurveTo(size * 0.72, size * 0.78, size * 0.58, size * 0.82, cx, size * 0.82);
    ctx.bezierCurveTo(size * 0.42, size * 0.82, size * 0.28, size * 0.78, size * 0.25, cy + size * 0.06);
    ctx.bezierCurveTo(size * 0.22, size * 0.48, size * 0.42, size * 0.34, cx, size * 0.22);
    ctx.closePath();
  };

  ctx.save();
  if (mode === 'fill') {
    ctx.fillStyle = c.body;
    traceBulb();
    ctx.fill();

    // Vertical onion ribs
    ctx.strokeStyle = c.ring;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    [-0.14, 0, 0.14].forEach((offset) => {
      ctx.beginPath();
      ctx.moveTo(cx + offset * size * 0.15, size * 0.27);
      ctx.quadraticCurveTo(
        cx + offset * size * 1.15,
        size * 0.56,
        cx + offset * size * 0.35,
        size * 0.8
      );
      ctx.stroke();
    });

    // Green sprout tip & root tuft
    ctx.strokeStyle = c.tip;
    ctx.lineWidth = size * 0.022;
    ctx.beginPath();
    ctx.moveTo(cx, size * 0.24);
    ctx.quadraticCurveTo(cx - size * 0.02, size * 0.16, cx + size * 0.02, size * 0.12);
    ctx.stroke();

    ctx.strokeStyle = c.root;
    ctx.lineWidth = 5;
    [-0.03, -0.01, 0.01, 0.03].forEach((rx) => {
      ctx.beginPath();
      ctx.moveTo(cx + rx * size, size * 0.82);
      ctx.lineTo(cx + rx * size * 1.6, size * 0.88);
      ctx.stroke();
    });
  } else {
    ctx.lineWidth = 10;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = c.body;
    traceBulb();
    ctx.stroke();

    ctx.strokeStyle = c.ring;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cx - size * 0.03, size * 0.28);
    ctx.quadraticCurveTo(cx - size * 0.15, size * 0.56, cx - size * 0.05, size * 0.79);
    ctx.stroke();

    ctx.strokeStyle = c.tip;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(cx, size * 0.24);
    ctx.lineTo(cx + size * 0.01, size * 0.13);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPotato(ctx, size, mode, palettes) {
  const c = palettes.potato;
  ctx.save();
  ctx.translate(size * 0.5, size * 0.52);
  ctx.rotate(-0.22);

  const traceBody = () => {
    ctx.beginPath();
    ctx.moveTo(-size * 0.29, -size * 0.04);
    ctx.bezierCurveTo(-size * 0.3, -size * 0.23, -size * 0.06, -size * 0.24, size * 0.12, -size * 0.19);
    ctx.bezierCurveTo(size * 0.31, -size * 0.14, size * 0.34, size * 0.07, size * 0.24, size * 0.18);
    ctx.bezierCurveTo(size * 0.11, size * 0.26, -size * 0.18, size * 0.24, -size * 0.28, size * 0.11);
    ctx.closePath();
  };

  if (mode === 'fill') {
    ctx.fillStyle = c.body;
    traceBody();
    ctx.fill();

    const grad = ctx.createRadialGradient(-size * 0.08, -size * 0.08, size * 0.02, -size * 0.05, -size * 0.05, size * 0.24);
    grad.addColorStop(0, c.highlight);
    grad.addColorStop(1, 'rgba(253, 230, 138, 0)');
    ctx.fillStyle = grad;
    traceBody();
    ctx.fill();

    // Potato "eyes" / dimples
    ctx.fillStyle = c.shadow;
    const eyes = [
      [-0.14, -0.06],
      [0.08, -0.08],
      [-0.04, 0.07],
      [0.16, 0.04],
      [-0.17, 0.05],
    ];
    eyes.forEach(([ex, ey]) => {
      ctx.beginPath();
      ctx.ellipse(ex * size, ey * size, size * 0.016, size * 0.01, 0.3, 0, Math.PI * 2);
      ctx.fill();
    });
  } else {
    ctx.lineWidth = 11;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = c.body;
    traceBody();
    ctx.stroke();

    ctx.strokeStyle = c.highlight;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(-size * 0.06, -size * 0.04, size * 0.14, Math.PI * 1.1, Math.PI * 1.65);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBrinjal(ctx, size, mode, palettes) {
  const c = palettes.brinjal;
  ctx.save();

  const traceBody = () => {
    ctx.beginPath();
    ctx.moveTo(size * 0.44, size * 0.27);
    ctx.bezierCurveTo(size * 0.58, size * 0.26, size * 0.67, size * 0.42, size * 0.69, size * 0.58);
    ctx.bezierCurveTo(size * 0.71, size * 0.75, size * 0.58, size * 0.85, size * 0.44, size * 0.82);
    ctx.bezierCurveTo(size * 0.3, size * 0.79, size * 0.29, size * 0.61, size * 0.34, size * 0.46);
    ctx.bezierCurveTo(size * 0.37, size * 0.36, size * 0.39, size * 0.28, size * 0.44, size * 0.27);
    ctx.closePath();
  };

  if (mode === 'fill') {
    ctx.fillStyle = c.body;
    traceBody();
    ctx.fill();

    // Glossy highlight arc
    ctx.strokeStyle = c.highlight;
    ctx.lineWidth = size * 0.022;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(size * 0.42, size * 0.42);
    ctx.quadraticCurveTo(size * 0.38, size * 0.58, size * 0.44, size * 0.72);
    ctx.stroke();

    // Green calyx + stem
    ctx.fillStyle = c.stem;
    ctx.beginPath();
    ctx.moveTo(size * 0.36, size * 0.33);
    ctx.quadraticCurveTo(size * 0.46, size * 0.21, size * 0.58, size * 0.32);
    ctx.lineTo(size * 0.53, size * 0.37);
    ctx.lineTo(size * 0.47, size * 0.33);
    ctx.lineTo(size * 0.41, size * 0.38);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = c.stem;
    ctx.lineWidth = size * 0.024;
    ctx.beginPath();
    ctx.moveTo(size * 0.46, size * 0.26);
    ctx.quadraticCurveTo(size * 0.45, size * 0.18, size * 0.5, size * 0.14);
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
    ctx.moveTo(size * 0.42, size * 0.42);
    ctx.quadraticCurveTo(size * 0.38, size * 0.58, size * 0.44, size * 0.72);
    ctx.stroke();

    ctx.strokeStyle = c.stem;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(size * 0.36, size * 0.33);
    ctx.quadraticCurveTo(size * 0.46, size * 0.21, size * 0.58, size * 0.32);
    ctx.moveTo(size * 0.46, size * 0.26);
    ctx.lineTo(size * 0.5, size * 0.14);
    ctx.stroke();
  }
  ctx.restore();
}

function drawChilli(ctx, size, mode, palettes) {
  const c = palettes.chilli;
  ctx.save();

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

    ctx.strokeStyle = c.highlight;
    ctx.lineWidth = size * 0.022;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(size * 0.4, size * 0.33);
    ctx.quadraticCurveTo(size * 0.54, size * 0.35, size * 0.59, size * 0.54);
    ctx.stroke();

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

function drawCabbage(ctx, size, mode, palettes) {
  const c = palettes.cabbage;
  const cx = size * 0.5;
  const cy = size * 0.52;
  const r = size * 0.29;

  ctx.save();
  if (mode === 'fill') {
    // Outer scalloped leaf head
    ctx.fillStyle = c.outer;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    // Inner lighter leaf layer
    ctx.fillStyle = c.inner;
    ctx.beginPath();
    ctx.ellipse(cx - size * 0.02, cy - size * 0.02, r * 0.74, r * 0.78, 0.35, 0, Math.PI * 2);
    ctx.fill();

    // Leaf veins / folds
    ctx.strokeStyle = c.vein;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const a = -0.5 + i * 1.45;
      ctx.beginPath();
      ctx.arc(cx, cy, r * (0.45 + (i % 2) * 0.25), a, a + 1.15);
      ctx.stroke();
    }
  } else {
    ctx.lineWidth = 10;
    ctx.strokeStyle = c.outer;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = c.vein;
    ctx.lineWidth = 7;
    for (let i = 0; i < 4; i++) {
      const a = -0.4 + i * 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.62, a, a + 0.95);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/**
 * Registry of morph shapes with illustrative sample-data chips.
 * To add a new shape, append an entry with { id, label, samplePrice, sampleDelta, up, draw }.
 */
export const SHAPES = [
  { id: 'tomato', label: 'Tomato', samplePrice: '₹32/kg', sampleDelta: '2.4%', up: true, draw: drawTomato },
  { id: 'onion', label: 'Onion', samplePrice: '₹28/kg', sampleDelta: '3.2%', up: true, draw: drawOnion },
  { id: 'potato', label: 'Potato', samplePrice: '₹22/kg', sampleDelta: '1.1%', up: false, draw: drawPotato },
  { id: 'brinjal', label: 'Brinjal', samplePrice: '₹36/kg', sampleDelta: '4.0%', up: true, draw: drawBrinjal },
  { id: 'chilli', label: 'Chilli', samplePrice: '₹64/kg', sampleDelta: '1.8%', up: true, draw: drawChilli },
  { id: 'cabbage', label: 'Cabbage', samplePrice: '₹19/kg', sampleDelta: '0.9%', up: false, draw: drawCabbage },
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

    ctx.clearRect(0, 0, SHAPE_CANVAS_SIZE, SHAPE_CANVAS_SIZE);
    shape.draw(ctx, SHAPE_CANVAS_SIZE, 'outline', palettes);
    const outlinePixels = collectPixels(ctx, SHAPE_CANVAS_SIZE);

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
