import test from "node:test";
import assert from "node:assert/strict";
import {
  MAX_FILE_SIZE_BYTES,
  verifyFileContentMagicBytes,
  validateFileSignatureAndSize,
} from "./storage-validation.js";

function makePng() {
  return new Uint8Array([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52,
    0, 0, 0, 1, 0, 0, 0, 1, 8, 2, 0, 0, 0,
    0, 0, 0, 0,
  ]);
}

function makeJpeg() {
  return new Uint8Array([
    0xff, 0xd8, 0xff, 0xe0, 0, 16,
    0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0,
  ]);
}

function makeWebp() {
  return new Uint8Array([
    0x52, 0x49, 0x46, 0x46, 22, 0, 0, 0, 0x57, 0x45, 0x42, 0x50,
    0x56, 0x50, 0x38, 0x58, 10, 0, 0, 0,
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
  ]);
}

const signatures = [
  ["application/pdf", new TextEncoder().encode("%PDF-1.7\n%MyPath test\n")],
  ["image/png", makePng()],
  ["image/jpeg", makeJpeg()],
  ["image/webp", makeWebp()],
];

for (const [mime, bytes] of signatures) {
  test(`accepts structurally plausible ${mime} header`, () => {
    const buffer = new Uint8Array(bytes);
    assert.deepEqual(verifyFileContentMagicBytes(buffer), { valid: true, detectedMime: mime });
    assert.deepEqual(validateFileSignatureAndSize(buffer, mime), { valid: true, mimeType: mime });
  });
}

test("rejects empty, undersized, and truncated headers", () => {
  assert.equal(validateFileSignatureAndSize(new Uint8Array(), "application/pdf").valid, false);
  assert.equal(verifyFileContentMagicBytes(new Uint8Array([0x25, 0x50, 0x44, 0x46])).valid, false);
  assert.equal(verifyFileContentMagicBytes(new TextEncoder().encode("%PDF-1.7")).valid, false);
  assert.equal(verifyFileContentMagicBytes(makePng().slice(0, 20)).valid, false);
});

test("rejects malformed PNG dimensions and IHDR declarations", () => {
  const zeroWidth = makePng();
  zeroWidth.fill(0, 16, 20);
  assert.equal(verifyFileContentMagicBytes(zeroWidth).valid, false);

  const wrongChunkLength = makePng();
  wrongChunkLength[11] = 12;
  assert.equal(verifyFileContentMagicBytes(wrongChunkLength).valid, false);
});

test("rejects malformed JPEG segment lengths", () => {
  const jpeg = makeJpeg();
  jpeg[5] = 0xff;
  assert.equal(verifyFileContentMagicBytes(jpeg).valid, false);
});

test("rejects truncated or unsupported WebP chunks", () => {
  const webp = makeWebp();
  webp[4] = 0xff;
  assert.equal(verifyFileContentMagicBytes(webp).valid, false);

  const unsupported = makeWebp();
  unsupported[12] = 0x4e;
  assert.equal(verifyFileContentMagicBytes(unsupported).valid, false);

  const inconsistentRiffSize = makeWebp();
  inconsistentRiffSize[4] = 12;
  assert.equal(verifyFileContentMagicBytes(inconsistentRiffSize).valid, false);
});

test("rejects unrecognized signature", () => {
  assert.equal(validateFileSignatureAndSize(new Uint8Array(16).fill(0x41), "application/pdf").valid, false);
});

test("requires storage extension to match detected MIME type", async () => {
  const { isFileExtensionMatchingMimeType } = await import("./storage-validation.js");
  assert.equal(isFileExtensionMatchingMimeType("user/item/file.pdf", "application/pdf"), true);
  assert.equal(isFileExtensionMatchingMimeType("user/item/file.jpg", "image/jpeg"), true);
  assert.equal(isFileExtensionMatchingMimeType("user/item/file.pdf", "image/png"), false);
  assert.equal(isFileExtensionMatchingMimeType("user/item/file.png", "image/jpeg"), false);
  assert.equal(isFileExtensionMatchingMimeType("user/item/file.exe", "application/pdf"), false);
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
