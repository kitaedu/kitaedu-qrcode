export const MAX_URL_LENGTH = 2048;

const SLUG_ALPHABET = '23456789abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ';
const SECRET_ALPHABET = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-_';

function hasControlChars(str) {
  for (let i = 0; i < str.length; i += 1) {
    const code = str.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) return true;
  }
  return false;
}

export function sanitizeHttpUrl(raw) {
  const value = typeof raw === 'string' ? raw.trim() : '';
  if (!value) {
    return { ok: false, url: '', error: 'Enter a URL' };
  }
  if (value.length > MAX_URL_LENGTH) {
    return { ok: false, url: '', error: `URL must be under ${MAX_URL_LENGTH} characters` };
  }
  if (hasControlChars(value)) {
    return { ok: false, url: '', error: 'URL contains invalid characters' };
  }
  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    return { ok: false, url: '', error: 'Enter a valid URL starting with https://' };
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { ok: false, url: '', error: 'Only http:// and https:// URLs are allowed' };
  }
  return { ok: true, url: parsed.toString(), error: '' };
}

export function isValidSlug(id) {
  return typeof id === 'string' && /^[a-zA-Z0-9_-]{4,64}$/.test(id);
}

function escapeWifiField(str) {
  return String(str ?? '').replace(/([\\;,:"])/g, '\\$1');
}

export function buildWifiPayload(ssid, password = '', encryption = 'WPA') {
  const cleanSsid = escapeWifiField(String(ssid ?? '').trim());
  const cleanPass = escapeWifiField(String(password ?? ''));
  const enc = encryption === 'WEP' ? 'WEP' : encryption === 'nopass' || !cleanPass ? 'nopass' : 'WPA';
  const passPart = enc === 'nopass' ? '' : `P:${cleanPass};`;
  return `WIFI:T:${enc};S:${cleanSsid};${passPart};`;
}

export function buildPhonePayload(phone) {
  const cleaned = String(phone ?? '').trim().replace(/[^\d+()\-*#,]/g, '');
  return `tel:${cleaned}`;
}

export function buildEmailPayload(email, subject = '') {
  const to = String(email ?? '').trim();
  const sub = String(subject ?? '').trim();
  if (!to) return 'mailto:';
  return sub ? `mailto:${to}?subject=${encodeURIComponent(sub)}` : `mailto:${to}`;
}

export function buildQrPayload({ mode, kind, url, wifiSsid, wifiPass, phone, email, emailSubject, text, activeDynamicUrl }) {
  if (mode === 'dynamic') {
    return activeDynamicUrl || url || 'https://kitaedu.com';
  }
  switch (kind) {
    case 'wifi':
      return buildWifiPayload(wifiSsid, wifiPass);
    case 'phone':
      return buildPhonePayload(phone);
    case 'email':
      return buildEmailPayload(email, emailSubject);
    case 'text':
      return String(text ?? '').trim() || 'KITA';
    case 'url':
    default:
      return String(url ?? '').trim() || 'https://kitaedu.com';
  }
}

function randomFromAlphabet(length, alphabet) {
  const bytes = new Uint8Array(length);
  globalThis.crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += alphabet[bytes[i] % alphabet.length];
  }
  return out;
}

export function generateSlug(length = 8) {
  return randomFromAlphabet(length, SLUG_ALPHABET);
}

export function generateEditSecret(length = 32) {
  return randomFromAlphabet(length, SECRET_ALPHABET);
}

export async function sha256Hex(input) {
  const data = new TextEncoder().encode(String(input));
  const hashBuffer = await globalThis.crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function buildDynamicShortUrl(id) {
  const base = `${window.location.origin}${window.location.pathname}`;
  const normalized = base.endsWith('/') ? base : `${base}/`;
  return `${normalized}#/r?id=${encodeURIComponent(id)}`;
}

export function getDisplayHost(rawUrl) {
  try {
    return new URL(rawUrl).hostname.replace(/^www\./, '');
  } catch {
    return rawUrl || 'Link';
  }
}
