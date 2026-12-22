import { getDb } from './firebase.js';
import {
  buildDynamicShortUrl,
  generateEditSecret,
  generateSlug,
  getDisplayHost,
  isValidSlug,
  sanitizeHttpUrl,
  sha256Hex,
} from '../utils/validators.js';

const COLLECTION = 'qr-codes';
const REQUEST_TIMEOUT_MS = 12000;

function withTimeout(promise, ms = REQUEST_TIMEOUT_MS, message = 'Connection timed out') {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(message)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

export async function createDynamicQr({ url, label }) {
  const check = sanitizeHttpUrl(url);
  if (!check.ok) {
    throw new Error(check.error);
  }

  const [{ doc, setDoc, serverTimestamp }, db] = await Promise.all([
    import('firebase/firestore'),
    getDb(),
  ]);

  const id = generateSlug(8);
  const editSecret = generateEditSecret(32);
  const editKeyHash = await sha256Hex(editSecret);
  const cleanLabel = (label || '').trim().slice(0, 80) || getDisplayHost(check.url);

  await withTimeout(
    setDoc(doc(db, COLLECTION, id), {
      url: check.url,
      type: 'dynamic',
      label: cleanLabel,
      editKeyHash,
      scanCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );

  return {
    id,
    label: cleanLabel,
    url: check.url,
    editSecret,
    shortUrl: buildDynamicShortUrl(id),
    scanCount: 0,
    createdAt: new Date().toISOString(),
  };
}

export async function fetchDynamicQr(id) {
  if (!isValidSlug(id)) {
    return null;
  }

  const [{ doc, getDoc }, db] = await Promise.all([
    import('firebase/firestore'),
    getDb(),
  ]);

  const snap = await withTimeout(getDoc(doc(db, COLLECTION, id)));
  if (!snap.exists()) return null;

  const data = snap.data();
  const check = sanitizeHttpUrl(data?.url);
  if (!check.ok) {
    return { id: snap.id, url: '', invalid: true, scanCount: Number(data?.scanCount || 0) };
  }

  return {
    id: snap.id,
    url: check.url,
    label: data?.label || '',
    scanCount: Number(data?.scanCount || 0),
    invalid: false,
  };
}

export async function incrementScanCount(id) {
  if (!isValidSlug(id)) return;
  try {
    const [{ doc, updateDoc, increment }, db] = await Promise.all([
      import('firebase/firestore'),
      getDb(),
    ]);
    await withTimeout(updateDoc(doc(db, COLLECTION, id), { scanCount: increment(1) }), 1500);
  } catch {
    // Non-blocking best-effort metric update
  }
}

export async function updateDynamicQrDestination({ id, editSecret, newUrl }) {
  if (!isValidSlug(id)) {
    throw new Error('Invalid link ID');
  }
  const check = sanitizeHttpUrl(newUrl);
  if (!check.ok) {
    throw new Error(check.error);
  }
  if (!editSecret) {
    throw new Error('Missing edit key');
  }

  const [{ doc, updateDoc, serverTimestamp }, db, editKeyHash] = await Promise.all([
    import('firebase/firestore'),
    getDb(),
    sha256Hex(editSecret),
  ]);

  await withTimeout(
    updateDoc(doc(db, COLLECTION, id), {
      url: check.url,
      editKeyHash,
      updatedAt: serverTimestamp(),
    })
  );

  return check.url;
}

export async function refreshScanCounts(ids) {
  const validIds = ids.filter(isValidSlug).slice(0, 25);
  if (validIds.length === 0) return {};

  const [{ doc, getDoc }, db] = await Promise.all([
    import('firebase/firestore'),
    getDb(),
  ]);

  const entries = await Promise.all(
    validIds.map(async (id) => {
      try {
        const snap = await withTimeout(getDoc(doc(db, COLLECTION, id)), 5000);
        if (!snap.exists()) return [id, null];
        const data = snap.data();
        return [id, { scanCount: Number(data?.scanCount || 0), url: data?.url || '' }];
      } catch {
        return [id, null];
      }
    })
  );

  const map = {};
  for (const [id, info] of entries) {
    if (info) map[id] = info;
  }
  return map;
}
