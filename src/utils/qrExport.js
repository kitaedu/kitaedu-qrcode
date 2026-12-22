import { createQrMatrix, drawQrToContext, drawRoundedRect, loadLogoDataUrl, loadLogoImage } from './qrEngine.js';

function getFrameMetrics(look) {
  const baseW = 320;
  const top = look === 'noir' ? 38 : 0;
  const bottom = look === 'pure' ? 0 : look === 'polaroid' ? 58 : 54;
  const pad = look === 'pure' ? 0 : 24;
  const baseH = baseW + top + bottom;
  const qrSize = baseW - pad * 2;
  return { baseW, baseH, top, bottom, pad, qrSize };
}

function escapeXml(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function renderFramedCanvas({ payload, look, caption, fgColor, bgColor, showLogo, targetWidth = 1024 }) {
  const matrix = createQrMatrix(payload);
  const logoImg = showLogo ? await loadLogoImage() : null;
  const { baseW, baseH, top, pad, qrSize } = getFrameMetrics(look);
  const scale = targetWidth / baseW;

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(baseW * scale);
  canvas.height = Math.round(baseH * scale);

  const ctx = canvas.getContext('2d');
  ctx.save();
  ctx.scale(scale, scale);

  const safeCaption = (caption || 'SCAN ME').trim() || 'SCAN ME';

  if (look === 'pure') {
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, baseW, baseH);
  } else if (look === 'kita') {
    drawRoundedRect(ctx, 0, 0, baseW, baseH, 28);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = 'rgba(24, 24, 27, 0.08)';
    ctx.lineWidth = 1;
    ctx.stroke();

    drawRoundedRect(ctx, 24, baseH - 46, baseW - 48, 32, 16);
    ctx.fillStyle = '#0099DC';
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 12px -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(safeCaption.toUpperCase(), baseW / 2, baseH - 30);
  } else if (look === 'polaroid') {
    drawRoundedRect(ctx, 0, 0, baseW, baseH, 16);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = 'rgba(24, 24, 27, 0.08)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = '#27272A';
    ctx.font = 'italic 600 16px "Iowan Old Style", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(safeCaption, baseW / 2, baseH - 29);
  } else if (look === 'noir') {
    drawRoundedRect(ctx, 0, 0, baseW, baseH, 28);
    ctx.fillStyle = '#18181B';
    ctx.fill();

    ctx.fillStyle = '#38BDF8';
    ctx.font = '700 10px -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('KITA EDU', baseW / 2, 24);

    drawRoundedRect(ctx, 24, baseH - 44, baseW - 48, 30, 15);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.fill();

    ctx.fillStyle = '#F4F4F5';
    ctx.font = '700 11px -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif';
    ctx.fillText(safeCaption.toUpperCase(), baseW / 2, baseH - 29);
  }

  // Render crisp QR into offscreen canvas at full target resolution
  const qrCanvas = document.createElement('canvas');
  const qrPx = Math.round(qrSize * scale);
  qrCanvas.width = qrPx;
  qrCanvas.height = qrPx;
  const qrCtx = qrCanvas.getContext('2d');
  drawQrToContext(qrCtx, {
    matrix,
    size: qrPx,
    fgColor,
    bgColor,
    showLogo,
    logoImg,
    progress: 1,
  });

  ctx.save();
  drawRoundedRect(ctx, pad, pad + top, qrSize, qrSize, look === 'pure' ? 0 : 14);
  ctx.clip();
  ctx.drawImage(qrCanvas, pad, pad + top, qrSize, qrSize);
  ctx.restore();
  ctx.restore();

  return canvas;
}

export async function exportFramedPng(options) {
  const px = options.targetWidth || 1024;
  const canvas = await renderFramedCanvas({ ...options, targetWidth: px });
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('Export failed');

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `kita-qr-${options.look}-${px}px.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function matrixToSvgPath(matrix, x0, y0, size) {
  const quiet = 4;
  const total = matrix.size + quiet * 2;
  const cell = size / total;
  const offset = cell * quiet;
  let d = '';

  for (let r = 0; r < matrix.size; r += 1) {
    const row = matrix.rows[r];
    let c = 0;
    while (c < matrix.size) {
      if (!row[c]) {
        c += 1;
        continue;
      }
      const start = c;
      while (c < matrix.size && row[c]) c += 1;
      const runLen = c - start;
      const rx = (x0 + offset + start * cell).toFixed(3);
      const ry = (y0 + offset + r * cell).toFixed(3);
      const rw = (runLen * cell).toFixed(3);
      const rh = cell.toFixed(3);
      d += `M${rx} ${ry}h${rw}v${rh}h-${rw}z`;
    }
  }
  return d;
}

export async function buildFramedSvgString({ payload, look, caption, fgColor, bgColor, showLogo }) {
  const matrix = createQrMatrix(payload);
  const logoDataUrl = showLogo ? await loadLogoDataUrl() : null;
  const { baseW, baseH, top, pad, qrSize } = getFrameMetrics(look);
  const safeCaption = escapeXml((caption || 'SCAN ME').trim() || 'SCAN ME');
  const qrPath = matrixToSvgPath(matrix, pad, pad + top, qrSize);
  const qrRadius = look === 'pure' ? 0 : 14;

  const frameMarkup = (() => {
    if (look === 'pure') {
      return `<rect x="0" y="0" width="${baseW}" height="${baseH}" fill="${escapeXml(bgColor)}" />`;
    }
    if (look === 'kita') {
      return [
        `<rect x="0.5" y="0.5" width="${baseW - 1}" height="${baseH - 1}" rx="28" fill="#FFFFFF" stroke="#18181B" stroke-opacity="0.08" />`,
        `<rect x="24" y="${baseH - 46}" width="${baseW - 48}" height="32" rx="16" fill="#0099DC" />`,
        `<text x="${baseW / 2}" y="${baseH - 30}" text-anchor="middle" dominant-baseline="central" font-family="-apple-system, BlinkMacSystemFont, Segoe UI, sans-serif" font-size="12" font-weight="700" letter-spacing="1.6" fill="#FFFFFF">${safeCaption.toUpperCase()}</text>`,
      ].join('');
    }
    if (look === 'polaroid') {
      return [
        `<rect x="0.5" y="0.5" width="${baseW - 1}" height="${baseH - 1}" rx="16" fill="#FFFFFF" stroke="#18181B" stroke-opacity="0.08" />`,
        `<text x="${baseW / 2}" y="${baseH - 29}" text-anchor="middle" dominant-baseline="central" font-family="Iowan Old Style, Georgia, serif" font-size="16" font-style="italic" font-weight="600" fill="#27272A">${safeCaption}</text>`,
      ].join('');
    }
    return [
      `<rect x="0" y="0" width="${baseW}" height="${baseH}" rx="28" fill="#18181B" />`,
      `<text x="${baseW / 2}" y="24" text-anchor="middle" dominant-baseline="central" font-family="-apple-system, BlinkMacSystemFont, Segoe UI, sans-serif" font-size="10" font-weight="700" letter-spacing="2" fill="#38BDF8">KITA EDU</text>`,
      `<rect x="24" y="${baseH - 44}" width="${baseW - 48}" height="30" rx="15" fill="#FFFFFF" fill-opacity="0.1" />`,
      `<text x="${baseW / 2}" y="${baseH - 29}" text-anchor="middle" dominant-baseline="central" font-family="-apple-system, BlinkMacSystemFont, Segoe UI, sans-serif" font-size="11" font-weight="700" letter-spacing="1.6" fill="#F4F4F5">${safeCaption.toUpperCase()}</text>`,
    ].join('');
  })();

  let logoMarkup = '';
  if (showLogo && logoDataUrl) {
    const boxSize = qrSize * 0.19;
    const bPad = Math.max(3, qrSize * 0.016);
    const iPad = Math.max(2, qrSize * 0.01);
    const cx = pad + qrSize / 2;
    const cy = pad + top + qrSize / 2;
    const bx = cx - boxSize / 2 - bPad;
    const by = cy - boxSize / 2 - bPad;
    const bw = boxSize + bPad * 2;
    const ix = cx - (boxSize - iPad * 2) / 2;
    const iy = cy - (boxSize - iPad * 2) / 2;
    const iw = boxSize - iPad * 2;

    logoMarkup = [
      `<rect x="${bx.toFixed(2)}" y="${by.toFixed(2)}" width="${bw.toFixed(2)}" height="${bw.toFixed(2)}" rx="${(qrSize * 0.04).toFixed(2)}" fill="#FFFFFF" stroke="#18181B" stroke-opacity="0.1" />`,
      `<image x="${ix.toFixed(2)}" y="${iy.toFixed(2)}" width="${iw.toFixed(2)}" height="${iw.toFixed(2)}" href="${logoDataUrl}" preserveAspectRatio="xMidYMid meet" />`,
    ].join('');
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${baseW}" height="${baseH}" viewBox="0 0 ${baseW} ${baseH}">
  <defs>
    <clipPath id="qrClip">
      <rect x="${pad}" y="${pad + top}" width="${qrSize}" height="${qrSize}" rx="${qrRadius}" />
    </clipPath>
  </defs>
  ${frameMarkup}
  <g clip-path="url(#qrClip)">
    <rect x="${pad}" y="${pad + top}" width="${qrSize}" height="${qrSize}" fill="${escapeXml(bgColor)}" />
    <path d="${qrPath}" fill="${escapeXml(fgColor)}" />
    ${logoMarkup}
  </g>
</svg>`;
}

export async function exportFramedSvg(options) {
  const svgString = await buildFramedSvgString(options);
  const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `kita-qr-${options.look}.svg`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function copyFramedImage(options) {
  if (!navigator.clipboard?.write || typeof ClipboardItem === 'undefined') {
    throw new Error('Clipboard image copy unavailable');
  }
  const canvas = await renderFramedCanvas({ ...options, targetWidth: 1024 });
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('Copy failed');
  await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
}
