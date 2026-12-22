const HEX_PATTERN = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;

export function normalizeHex(hex, fallback = '#000000') {
  const raw = typeof hex === 'string' ? hex.trim() : '';
  const match = raw.match(HEX_PATTERN);
  if (!match) return fallback;
  const body = match[1];
  if (body.length === 3) {
    return `#${body.split('').map((c) => c + c).join('')}`.toUpperCase();
  }
  return `#${body.toUpperCase()}`;
}

export function hexToRgb(hex) {
  const normalized = normalizeHex(hex);
  const value = parseInt(normalized.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

export function relativeLuminance(hex) {
  const [r, g, b] = hexToRgb(hex).map((channel) => {
    const c = channel / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return r * 0.2126 + g * 0.7152 + b * 0.0722;
}

export function getContrastRatio(fgHex, bgHex) {
  const l1 = relativeLuminance(fgHex);
  const l2 = relativeLuminance(bgHex);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

export function evaluateScannability(fgHex, bgHex) {
  const lFg = relativeLuminance(fgHex);
  const lBg = relativeLuminance(bgHex);
  const ratio = (Math.max(lFg, lBg) + 0.05) / (Math.min(lFg, lBg) + 0.05);

  if (lFg > lBg) {
    return { ok: false, ratio, reason: 'inverted', message: 'Use dark dots on a light background' };
  }
  if (ratio < 4.5) {
    return { ok: false, ratio, reason: 'low-contrast', message: 'Low contrast — harder to scan' };
  }
  return { ok: true, ratio, reason: 'ok', message: '' };
}
