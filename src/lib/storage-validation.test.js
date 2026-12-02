import test from "node:test";
import assert from "node:assert/strict";
import {
  MAX_FILE_SIZE_BYTES,
  verifyFileContentMagicBytes,
  validateFileSignatureAndSize,
} from "./storage-validation.js";

const signatures = [
  ["application/pdf", [0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37, 0x0a, 0x25, 0x25, 0x45]],
  ["image/png", [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]],
  ["image/jpeg", [0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46, 0x49, 0x46, 0, 1]],
  ["image/webp", [0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]],
];

for (const [mime, bytes] of signatures) {
  test(`accepts ${mime} signature`, () => {
    const buffer = new Uint8Array(bytes);
    assert.deepEqual(verifyFileContentMagicBytes(buffer), { valid: true, detectedMime: mime });
    assert.deepEqual(validateFileSignatureAndSize(buffer, mime), { valid: true, mimeType: mime });
  });
}

test("rejects empty and undersized content", () => {
  assert.equal(validateFileSignatureAndSize(new Uint8Array(), "application/pdf").valid, false);
  assert.equal(verifyFileContentMagicBytes(new Uint8Array([0x25, 0x50, 0x44, 0x46])).valid, false);
});

test("rejects unrecognized signature", () => {
  assert.equal(validateFileSignatureAndSize(new Uint8Array(16).fill(0x41), "application/pdf").valid, false);
});

test("rejects MIME mismatch", () => {
  const pdf = new Uint8Array(signatures[0][1]);
  const result = validateFileSignatureAndSize(pdf, "image/png");
  assert.equal(result.valid, false);
  assert.match(result.error, /does not match detected content/);
});

test("rejects files larger than the configured per-file limit", () => {
  const oversized = new Uint8Array(MAX_FILE_SIZE_BYTES + 1);
  oversized.set(signatures[0][1]);
  const result = validateFileSignatureAndSize(oversized, "application/pdf");
  assert.equal(result.valid, false);
  assert.match(result.error, /exceeds maximum allowed size/);
});
