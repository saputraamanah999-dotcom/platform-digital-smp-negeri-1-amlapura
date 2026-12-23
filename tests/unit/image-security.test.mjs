import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isJpegMagic,
  detectForbiddenMagic,
  checkImageUpload,
  IMAGE_MAX_BYTES,
} from '../../api/_lib/imageSecurity.js';
import { isSafeSocialUrl } from '../../api/_lib/http.js';

// === Keamanan unggahan gambar (Prompt Update Fitur §6) ===

const jpg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(64, 0x11)]);
const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(64)]);
const gif = Buffer.concat([Buffer.from('GIF89a', 'ascii'), Buffer.alloc(64)]);
const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
const html = Buffer.from('<!DOCTYPE html><html><script>steal()</script></html>');
const php = Buffer.from('<?php system($_GET["c"]); ?>');
const zip = Buffer.from([0x50, 0x4b, 0x03, 0x04, ...Buffer.alloc(64)]);

test('isJpegMagic hanya menerima magic bytes FF D8 FF', () => {
  assert.equal(isJpegMagic(jpg), true);
  assert.equal(isJpegMagic(png), false);
  assert.equal(isJpegMagic(svg), false);
  assert.equal(isJpegMagic(Buffer.alloc(0)), false);
});

test('detectForbiddenMagic mengenali SVG, HTML, PHP, ZIP, PNG, GIF', () => {
  assert.equal(detectForbiddenMagic(svg), 'svg');
  assert.equal(detectForbiddenMagic(html), 'html');
  assert.equal(detectForbiddenMagic(png), 'png');
  assert.equal(detectForbiddenMagic(gif), 'gif');
  assert.equal(detectForbiddenMagic(zip), 'zip/office');
  assert.equal(detectForbiddenMagic(jpg), null);
});

test('checkImageUpload: JPG asli diterima tanpa data GPS metadata', () => {
  const v = checkImageUpload(jpg, { declaredMime: 'image/jpeg', fileName: 'logo.jpg' });
  assert.equal(v.ok, true);
});

test('checkImageUpload: .php yang diganti nama .jpg ditolak (isi diperiksa, bukan nama)', () => {
  const disguised = php;
  const v = checkImageUpload(disguised, { declaredMime: 'image/jpeg', fileName: 'foto-sempurna.jpg' });
  assert.equal(v.ok, false);
  assert.match(v.error, /ditolak|terdeteksi/);
});

test('checkImageUpload: PNG/SVG/HTML/ZIP ditolak dengan pesan jelas', () => {
  for (const buf of [png, svg, html, zip]) {
    const v = checkImageUpload(buf, { declaredMime: 'image/jpeg', fileName: 'x.jpg' });
    assert.equal(v.ok, false, `harus ditolak: ${detectForbiddenMagic(buf)}`);
  }
});

test('checkImageUpload: ukuran di atas 5 MB ditolak', () => {
  const big = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(IMAGE_MAX_BYTES + 1)]);
  const v = checkImageUpload(big, { declaredMime: 'image/jpeg', fileName: 'besar.jpg' });
  assert.equal(v.ok, false);
  assert.equal(v.code, 413);
});

test('checkImageUpload: ekstensi non-JPG ditolak untuk gambar', () => {
  const v = checkImageUpload(jpg, { declaredMime: 'image/jpeg', fileName: 'berkas.png' });
  assert.equal(v.ok, false);
  assert.match(v.error, /\.jpg|\.jpeg/);
});

test('checkImageUpload: MIME mismatch ditolak', () => {
  const v = checkImageUpload(jpg, { declaredMime: 'image/svg+xml', fileName: 'a.jpg' });
  assert.equal(v.ok, false);
});

// === Media sosial: hanya https, tidak ada javascript:/data: (Prompt §5) ===

test('isSafeSocialUrl hanya menerima https', () => {
  assert.equal(isSafeSocialUrl('https://instagram.com/smpn1amlapura'), true);
  assert.equal(isSafeSocialUrl('https://www.tiktok.com/@sekolah'), true);
  assert.equal(isSafeSocialUrl('http://instagram.com/x'), false);
  assert.equal(isSafeSocialUrl('javascript:alert(1)'), false);
  assert.equal(isSafeSocialUrl('data:text/html;base64,AAAA'), false);
  assert.equal(isSafeSocialUrl(''), false);
  assert.equal(isSafeSocialUrl('instagram.com/saja-path'), false);
});
