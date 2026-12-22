import QRCode from 'qrcode';

export const LOOKS = [
  { id: 'kita', label: 'KITA', defaultFg: '#006299', defaultBg: '#FFFFFF' },
  { id: 'polaroid', label: 'Polaroid', defaultFg: '#18181B', defaultBg: '#FFFFFF' },
  { id: 'noir', label: 'Dark', defaultFg: '#18181B', defaultBg: '#FFFFFF' },
  { id: 'pure', label: 'Minimal', defaultFg: '#18181B', defaultBg: '#FFFFFF' },
];

export const COLOR_PRESETS = [
  { fg: '#18181B', bg: '#FFFFFF' },
  { fg: '#006299', bg: '#FFFFFF' },
  { fg: '#0F172A', bg: '#F0F9FF' },
  { fg: '#14532D', bg: '#FFFFFF' },
  { fg: '#7C2D12', bg: '#FFFBF5' },
];

export const LOGO_URL = `${import.meta.env.BASE_URL}logo.png`;

let cachedLogoImgPromise = null;
let cachedLogoDataUrlPromise = null;

export function loadLogoImage() {
  if (!cachedLogoImgPromise) {
    cachedLogoImgPromise = new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = LOGO_URL;
    });
  }
  return cachedLogoImgPromise;
}

export function loadLogoDataUrl() {
  if (!cachedLogoDataUrlPromise) {
    cachedLogoDataUrlPromise = (async () => {
      try {
        const res = await fetch(LOGO_URL);
        if (!res.ok) return null;
        const blob = await res.blob();
        return await new Promise((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : null);
          reader.onerror = () => resolve(null);
          reader.readAsDataURL(blob);
        });
      } catch {
        return null;
      }
    })();
  }
  return cachedLogoDataUrlPromise;
}

export function createQrMatrix(value) {
  const safeValue = String(value || '').trim() || 'https://kitaedu.com';
  const qr = QRCode.create(safeValue, { errorCorrectionLevel: 'H' });
  const size = qr.modules.size;
  const rows = [];
  for (let r = 0; r < size; r += 1) {
    const row = new Uint8Array(size);
    for (let c = 0; c < size; c += 1) {
      row[c] = qr.modules.get(r, c) ? 1 : 0;
    }
    rows.push(row);
  }
  return { size, rows };
}

function drawRoundedRect(ctx, x, y, w, h, radius) {
  if (typeof ctx.roundRect === 'function') {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.closePath();
    return;
  }
  const r = Math.min(radius, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export { drawRoundedRect };

export function drawLogoBadge(ctx, size, logoImg, scale = 1) {
  if (!logoImg || scale <= 0.01) return;
  const boxSize = size * 0.19;
  const cx = size / 2;
  const cy = size / 2;
  const pad = Math.max(3, size * 0.016);
  const innerPad = Math.max(2, size * 0.01);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.translate(-cx, -cy);

  const lx = (size - boxSize) / 2;
  const ly = (size - boxSize) / 2;

  drawRoundedRect(ctx, lx - pad, ly - pad, boxSize + pad * 2, boxSize + pad * 2, Math.round(size * 0.04));
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = 'rgba(24, 24, 27, 0.1)';
  ctx.lineWidth = Math.max(1, size * 0.004);
  ctx.stroke();

  const drawArea = boxSize - innerPad * 2;
  const aspect = logoImg.naturalWidth && logoImg.naturalHeight ? logoImg.naturalWidth / logoImg.naturalHeight : 1;
  let dw = drawArea;
  let dh = drawArea;
  if (aspect > 1) {
    dh = drawArea / aspect;
  } else {
    dw = drawArea * aspect;
  }
  ctx.drawImage(logoImg, cx - dw / 2, cy - dh / 2, dw, dh);
  ctx.restore();
}

export function drawQrToContext(ctx, { matrix, size, fgColor, bgColor, showLogo, logoImg, progress = 1 }) {
  const quietModules = 4;
  const totalModules = matrix.size + quietModules * 2;
  const cell = size / totalModules;
  const offset = cell * quietModules;
  const maxDiag = Math.max(1, (matrix.size - 1) * 2);

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = fgColor;

  const isAnimating = progress < 1;

  for (let r = 0; r < matrix.size; r += 1) {
    const row = matrix.rows[r];
    for (let c = 0; c < matrix.size; c += 1) {
      if (!row[c]) continue;
      const x = offset + c * cell;
      const y = offset + r * cell;

      if (!isAnimating) {
        // Slight overlap prevents sub-pixel hairline gaps on scaled displays
        ctx.fillRect(x, y, cell + 0.35, cell + 0.35);
      } else {
        const delay = ((r + c) / maxDiag) * 0.55;
        const local = Math.max(0, Math.min(1, (progress - delay) / 0.45));
        const scale = local === 1 ? 1 : 1 - Math.pow(1 - local, 3);
        if (scale > 0.02) {
          const w = cell * scale;
          const shift = (cell - w) / 2;
          ctx.fillRect(x + shift, y + shift, w + 0.25, w + 0.25);
        }
      }
    }
  }

  if (showLogo && logoImg) {
    const logoProgress = !isAnimating ? 1 : Math.max(0, Math.min(1, (progress - 0.32) / 0.68));
    const easedLogo = logoProgress === 1 ? 1 : 1 - Math.pow(1 - logoProgress, 3);
    drawLogoBadge(ctx, size, logoImg, easedLogo);
  }
}

export function renderWaveQr(canvas, options, rafRef) {
  const { size, animate = false } = options;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(size * dpr);
  canvas.height = Math.round(size * dpr);
  canvas.style.width = `${size}px`;
  canvas.style.height = `${size}px`;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const reducedMotion = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const shouldAnimate = animate && !reducedMotion;

  const drawFrame = (progress) => {
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawQrToContext(ctx, { ...options, progress });
    ctx.restore();
  };

  if (rafRef?.current) {
    cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
  }

  if (!shouldAnimate) {
    drawFrame(1);
    return;
  }

  const start = performance.now();
  const duration = 360;

  const tick = (now) => {
    const progress = Math.min(1, (now - start) / duration);
    drawFrame(progress);
    if (progress < 1 && rafRef) {
      rafRef.current = requestAnimationFrame(tick);
    } else if (rafRef) {
      rafRef.current = null;
    }
  };

  if (rafRef) {
    rafRef.current = requestAnimationFrame(tick);
  } else {
    requestAnimationFrame(tick);
  }
}
