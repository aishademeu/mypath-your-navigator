import test from "node:test";
import assert from "node:assert/strict";
import {
  MAX_FILE_SIZE_BYTES,
  verifyFileContentMagicBytes,
  validateFileSignatureAndSize,
} from "./storage-validation.js";

function crc32(bytes) {
  let crc = 0xffffffff;
  for (const value of bytes) {
    crc ^= value;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function uint32be(value) {
  return [(value >>> 24) & 255, (value >>> 16) & 255, (value >>> 8) & 255, value & 255];
}

function pngChunk(type, data) {
  const typeBytes = [...type].map((char) => char.charCodeAt(0));
  const payload = [...typeBytes, ...data];
  return [...uint32be(data.length), ...payload, ...uint32be(crc32(payload))];
}

function makePng() {
  const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  const ihdr = pngChunk("IHDR", [
    0, 0, 0, 1, 0, 0, 0, 1, 8, 2, 0, 0, 0,
  ]);
  const idat = pngChunk("IDAT", [0x78, 0x9c, 0x03, 0x00, 0x00, 0x00, 0x00, 0x01]);
  const iend = pngChunk("IEND", []);
  return new Uint8Array([...signature, ...ihdr, ...idat, ...iend]);
}

function makeJpeg() {
  return new Uint8Array([
    0xff, 0xd8,
    0xff, 0xc0, 0x00, 0x0b, 0x08, 0x00, 0x01, 0x00, 0x01, 0x01, 0x01, 0x11, 0x00,
    0xff, 0xda, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3f, 0x00,
    0x11, 0xff, 0xd9,
  ]);
}

function makeWebp() {
  return new Uint8Array([
    0x52, 0x49, 0x46, 0x46, 18, 0, 0, 0, 0x57, 0x45, 0x42, 0x50,
    0x56, 0x50, 0x38, 0x4c, 5, 0, 0, 0,
    0x2f, 0, 0, 0, 0, 0, // 5-byte VP8L payload plus RIFF padding byte
  ]);
}

const signatures = [
  ["application/pdf", new TextEncoder().encode("%PDF-1.7\n1 0 obj\n<< /Type /Catalog >>\nendobj\nstartxref\n0\n%%EOF\n")],
  ["image/png", makePng()],
  ["image/jpeg", makeJpeg()],
  ["image/webp", makeWebp()],
];

for (const [mime, bytes] of signatures) {
  test(`accepts structurally valid ${mime} container framing`, () => {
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

test("rejects PNG files with invalid CRCs, missing image data, or missing IEND", () => {
  const badCrc = makePng();
  badCrc[29] ^= 0xff;
  assert.equal(verifyFileContentMagicBytes(badCrc).valid, false);

  const noIend = makePng().slice(0, -12);
  assert.equal(verifyFileContentMagicBytes(noIend).valid, false);

  const noIdat = makePng();
  const ihdrLength = 25;
  const iendStart = noIdat.length - 12;
  const withoutIdat = new Uint8Array([
    ...noIdat.slice(0, 8 + ihdrLength),
    ...noIdat.slice(iendStart),
  ]);
  assert.equal(verifyFileContentMagicBytes(withoutIdat).valid, false);
});

test("rejects malformed PNG dimensions and chunk declarations", () => {
  const zeroWidth = makePng();
  zeroWidth.fill(0, 16, 20);
  assert.equal(verifyFileContentMagicBytes(zeroWidth).valid, false);

  const wrongChunkLength = makePng();
  wrongChunkLength[11] = 12;
  assert.equal(verifyFileContentMagicBytes(wrongChunkLength).valid, false);
});

test("rejects malformed JPEG segment lengths and files without a frame or scan", () => {
  const jpeg = makeJpeg();
  jpeg[5] = 0xff;
  assert.equal(verifyFileContentMagicBytes(jpeg).valid, false);

  assert.equal(verifyFileContentMagicBytes(new Uint8Array([0xff, 0xd8, 0xff, 0xd9])).valid, false);
  assert.equal(verifyFileContentMagicBytes(makeJpeg().slice(0, -2)).valid, false);
});

test("rejects malformed WebP RIFF sizes and unsupported image chunks", () => {
  const badRiffSize = makeWebp();
  badRiffSize[4] = 0xff;
  assert.equal(verifyFileContentMagicBytes(badRiffSize).valid, false);

  const unsupported = makeWebp();
  unsupported[12] = 0x4e;
  assert.equal(verifyFileContentMagicBytes(unsupported).valid, false);

  const missingImageChunk = new Uint8Array([
    0x52, 0x49, 0x46, 0x46, 22, 0, 0, 0, 0x57, 0x45, 0x42, 0x50,
    0x56, 0x50, 0x38, 0x58, 10, 0, 0, 0,
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
  ]);
  assert.equal(verifyFileContentMagicBytes(missingImageChunk).valid, false);
});

test("rejects unrecognized signatures and incomplete PDF trailers", () => {
  assert.equal(validateFileSignatureAndSize(new Uint8Array(16).fill(0x41), "application/pdf").valid, false);
  assert.equal(verifyFileContentMagicBytes(new TextEncoder().encode("%PDF-1.7\nbody only")).valid, false);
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

test("accepts only the exact owner/item/UUID-filename evidence path layout", async () => {
  const { isValidEvidenceStoragePath } = await import("./evidence-path-validation.js");
  const owner = "11111111-1111-4111-8111-111111111111";
  const item = "22222222-2222-4222-8222-222222222222";
  const filename = "33333333-3333-4333-8333-333333333333.pdf";

  assert.equal(isValidEvidenceStoragePath(owner, `${owner}/${item}/${filename}`), true);
  assert.equal(isValidEvidenceStoragePath(owner, `${owner}/${item}/${filename}`, item), true);
  assert.equal(isValidEvidenceStoragePath(owner, `${owner}/${item}/33333333-3333-4333-8333-333333333333.webp`), true);
  assert.equal(isValidEvidenceStoragePath(owner, `44444444-4444-4444-8444-444444444444/${item}/${filename}`), false);
  assert.equal(isValidEvidenceStoragePath(owner, `${owner}/${item}/${filename}`, "55555555-5555-4555-8555-555555555555"), false);
  assert.equal(isValidEvidenceStoragePath(owner, `${owner}/${item}/../${filename}`), false);
  assert.equal(isValidEvidenceStoragePath(owner, `${owner}/${item}/nested/${filename}`), false);
  assert.equal(isValidEvidenceStoragePath(owner, `${owner}/${item}/not-a-uuid.pdf`), false);
  assert.equal(isValidEvidenceStoragePath(owner, `${owner}/${item}/33333333-3333-4333-8333-333333333333.exe`), false);
  assert.equal(isValidEvidenceStoragePath("not-a-user-id", `${owner}/${item}/${filename}`), false);
});

test("evidence cleanup requires a confirmed missing row", async () => {
  const { shouldRemoveEvidenceObjectAfterLookup } = await import("./evidence-cleanup-policy.js");
  assert.equal(shouldRemoveEvidenceObjectAfterLookup(true, false), true);
  assert.equal(shouldRemoveEvidenceObjectAfterLookup(true, true), false);
  assert.equal(shouldRemoveEvidenceObjectAfterLookup(false, false), false);
  assert.equal(shouldRemoveEvidenceObjectAfterLookup(false, true), false);
});

test("evidence cleanup after RPC failure is limited to definitive quota rollback", async () => {
  const { shouldRemoveEvidenceObjectAfterRpcError } = await import("./evidence-cleanup-policy.js");
  assert.equal(shouldRemoveEvidenceObjectAfterRpcError("23514"), true);
  assert.equal(shouldRemoveEvidenceObjectAfterRpcError("23505"), false);
  assert.equal(shouldRemoveEvidenceObjectAfterRpcError("08006"), false);
  assert.equal(shouldRemoveEvidenceObjectAfterRpcError(undefined), false);
});
