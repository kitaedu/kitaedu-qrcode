import { isValidSlug, sanitizeHttpUrl } from './validators.js';

const STORAGE_KEY = 'kita_qr_links_v1';

export function loadSavedLinks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item) => item && isValidSlug(item.id) && typeof item.url === 'string');
  } catch {
    return [];
  }
}

export function saveLinks(links) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(links));
  } catch {
    // Ignore storage quota errors silently
  }
}

export function exportLinksBackup(links) {
  const payload = JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), links }, null, 2);
  const blob = new Blob([payload], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `kita-qr-links-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function parseLinksBackup(jsonText) {
  const parsed = JSON.parse(jsonText);
  const list = Array.isArray(parsed) ? parsed : parsed?.links;
  if (!Array.isArray(list)) {
    throw new Error('Invalid backup file');
  }
  const valid = [];
  for (const item of list) {
    if (!item || !isValidSlug(item.id)) continue;
    const urlCheck = sanitizeHttpUrl(item.url);
    if (!urlCheck.ok) continue;
    valid.push({
      id: item.id,
      label: typeof item.label === 'string' && item.label.trim() ? item.label.trim().slice(0, 80) : urlCheck.url,
      url: urlCheck.url,
      editSecret: typeof item.editSecret === 'string' ? item.editSecret : '',
      createdAt: typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString(),
      scanCount: Number.isFinite(item.scanCount) ? item.scanCount : 0,
    });
  }
  return valid;
}

export function mergeLinks(existing, incoming) {
  const byId = new Map();
  for (const item of existing) {
    byId.set(item.id, item);
  }
  for (const item of incoming) {
    const prev = byId.get(item.id);
    byId.set(item.id, prev ? { ...prev, ...item, editSecret: item.editSecret || prev.editSecret } : item);
  }
  return Array.from(byId.values()).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}
