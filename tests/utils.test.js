import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_URL_LENGTH,
  buildEmailPayload,
  buildPhonePayload,
  buildWifiPayload,
  generateEditSecret,
  generateSlug,
  isValidSlug,
  sanitizeHttpUrl,
  sha256Hex,
} from '../src/utils/validators.js';
import { evaluateScannability, getContrastRatio, normalizeHex } from '../src/utils/contrast.js';
import { mergeLinks, parseLinksBackup } from '../src/utils/storage.js';

test('sanitizeHttpUrl allows valid http and https URLs', () => {
  const httpsRes = sanitizeHttpUrl('  https://kitaedu.com/summer  ');
  assert.equal(httpsRes.ok, true);
  assert.equal(httpsRes.url, 'https://kitaedu.com/summer');

  const httpRes = sanitizeHttpUrl('http://example.com');
  assert.equal(httpRes.ok, true);
  assert.equal(httpRes.url, 'http://example.com/');
});

test('sanitizeHttpUrl blocks unsafe protocols, empty, malformed, and oversized URLs', () => {
  assert.equal(sanitizeHttpUrl('').ok, false);
  assert.equal(sanitizeHttpUrl('javascript:alert(1)').ok, false);
  assert.equal(sanitizeHttpUrl('data:text/html,<script>alert(1)</script>').ok, false);
  assert.equal(sanitizeHttpUrl('vbscript:msgbox(1)').ok, false);
  assert.equal(sanitizeHttpUrl('file:///etc/passwd').ok, false);
  assert.equal(sanitizeHttpUrl('not-a-url').ok, false);
  assert.equal(sanitizeHttpUrl(`https://kitaedu.com/${'a'.repeat(MAX_URL_LENGTH)}`).ok, false);
});

test('QR payload encoders format and escape properly', () => {
  assert.equal(buildWifiPayload('KITA;Art:2026', 'pass\\123'), 'WIFI:T:WPA;S:KITA\\;Art\\:2026;P:pass\\\\123;;');
  assert.equal(buildWifiPayload('OpenRoom', ''), 'WIFI:T:nopass;S:OpenRoom;;');
  assert.equal(buildPhonePayload('+84 901 234 567'), 'tel:+84901234567');
  assert.equal(buildEmailPayload('info@kitaedu.com', 'Class Info'), 'mailto:info@kitaedu.com?subject=Class%20Info');
  assert.equal(buildEmailPayload('info@kitaedu.com', ''), 'mailto:info@kitaedu.com');
});

test('slug, editSecret, and SHA-256 helpers work deterministically', async () => {
  const slug = generateSlug(8);
  assert.equal(slug.length, 8);
  assert.equal(isValidSlug(slug), true);
  assert.equal(isValidSlug('../bad'), false);

  const secret = generateEditSecret(32);
  assert.equal(secret.length, 32);

  const h1 = await sha256Hex('abc');
  const h2 = await sha256Hex('abc');
  assert.equal(h1, h2);
  assert.match(h1, /^[a-f0-9]{64}$/);
});

test('contrast checker flags low contrast and inverted color pairs', () => {
  assert.equal(normalizeHex('#abc'), '#AABBCC');
  assert.ok(getContrastRatio('#18181B', '#FFFFFF') > 15);

  const good = evaluateScannability('#006299', '#FFFFFF');
  assert.equal(good.ok, true);

  const low = evaluateScannability('#CBD5E1', '#F8FAFC');
  assert.equal(low.ok, false);
  assert.equal(low.reason, 'low-contrast');

  const inverted = evaluateScannability('#FFFFFF', '#18181B');
  assert.equal(inverted.ok, false);
  assert.equal(inverted.reason, 'inverted');
});

test('storage backup parser filters invalid URLs and merges links safely', () => {
  const parsed = parseLinksBackup(
    JSON.stringify({
      links: [
        { id: 'abc12345', label: 'Valid', url: 'https://kitaedu.com', editSecret: 'sec1', scanCount: 5 },
        { id: 'bad12345', label: 'Unsafe', url: 'javascript:alert(1)' },
        { id: '../evil', label: 'BadID', url: 'https://kitaedu.com' },
      ],
    })
  );
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].id, 'abc12345');

  const merged = mergeLinks(
    [{ id: 'abc12345', label: 'Old', url: 'https://kitaedu.com', editSecret: 'keep', createdAt: '2026-01-01T00:00:00Z' }],
    [{ id: 'abc12345', label: 'New', url: 'https://kitaedu.com/new', editSecret: '', createdAt: '2026-01-02T00:00:00Z' }]
  );
  assert.equal(merged.length, 1);
  assert.equal(merged[0].url, 'https://kitaedu.com/new');
  assert.equal(merged[0].editSecret, 'keep');
});
