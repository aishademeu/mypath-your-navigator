export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;
export const USER_STORAGE_QUOTA_BYTES = 100 * 1024 * 1024;

/** @typedef {"application/pdf" | "image/png" | "image/jpeg" | "image/webp"} AllowedMimeType */

function readUint32BE(bytes, offset) {
  return (
    bytes[offset] * 0x1000000 +
    (bytes[offset + 1] << 16) +
    (bytes[offset + 2] << 8) +
    bytes[offset + 3]
  );
}

function readUint32LE(bytes, offset) {
  return (
    bytes[offset] +
    (bytes[offset + 1] << 8) +
    (bytes[offset + 2] << 16) +
    bytes[offset + 3] * 0x1000000
  );
}

function crc32(bytes, start, end) {
  let crc = 0xffffffff;
  for (let i = start; i < end; i += 1) {
    crc ^= bytes[i];
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function matchesAscii(bytes, offset, value) {
  for (let i = 0; i < value.length; i += 1) {
    if (bytes[offset + i] !== value.charCodeAt(i)) return false;
  }
  return true;
}

function verifyPdf(bytes) {
  if (
    !matchesAscii(bytes, 0, "%PDF-") ||
    (bytes[5] !== 0x31 && bytes[5] !== 0x32) ||
    bytes[6] !== 0x2e ||
    bytes[7] < 0x30 ||
    bytes[7] > 0x39
  ) return false;

  const tailStart = Math.max(0, bytes.length - 1024);
  const tail = new TextDecoder("latin1").decode(bytes.subarray(tailStart));
  const eofIndex = tail.lastIndexOf("%%EOF");
  const xrefIndex = tail.lastIndexOf("startxref");
  return eofIndex >= 0 && xrefIndex >= 0 && xrefIndex < eofIndex;
}

function verifyPng(bytes) {
  const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (bytes.length < 45 || !signature.every((value, index) => bytes[index] === value)) {
    return false;
  }

  let offset = 8;
  let chunkIndex = 0;
  let hasImageData = false;
  let hasEnd = false;

  while (offset + 12 <= bytes.length) {
    const length = readUint32BE(bytes, offset);
    const chunkEnd = offset + 12 + length;
    if (chunkEnd > bytes.length) return false;

    const typeOffset = offset + 4;
    const dataOffset = offset + 8;
    const crcOffset = dataOffset + length;
    const type = String.fromCharCode(
      bytes[typeOffset], bytes[typeOffset + 1], bytes[typeOffset + 2], bytes[typeOffset + 3],
    );

    if (readUint32BE(bytes, crcOffset) !== crc32(bytes, typeOffset, crcOffset)) {
      return false;
    }

    if (chunkIndex === 0) {
      if (type !== "IHDR" || length !== 13) return false;
      if (readUint32BE(bytes, dataOffset) === 0 || readUint32BE(bytes, dataOffset + 4) === 0) {
        return false;
      }
    } else if (type === "IHDR") {
      return false;
    }

    if (type === "IDAT") hasImageData = true;
    if (type === "IEND") {
      if (length !== 0 || !hasImageData || chunkEnd !== bytes.length) return false;
      hasEnd = true;
      break;
    }

    offset = chunkEnd;
    chunkIndex += 1;
  }

  return hasImageData && hasEnd;
}

function isJpegStartOfFrame(marker) {
  return (
    marker >= 0xc0 && marker <= 0xcf &&
    ![0xc4, 0xc8, 0xcc].includes(marker)
  );
}

function verifyJpeg(bytes) {
  if (bytes.length < 14 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return false;

  let offset = 2;
  let hasFrame = false;
  let hasScan = false;

  while (offset < bytes.length) {
    if (bytes[offset] !== 0xff) return false;
    while (offset < bytes.length && bytes[offset] === 0xff) offset += 1;
    if (offset >= bytes.length) return false;

    const marker = bytes[offset];
    offset += 1;

    if (marker === 0xd9) {
      return hasFrame && hasScan && offset === bytes.length;
    }
    if (marker === 0x00 || marker === 0xd8) return false;
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;

    if (offset + 2 > bytes.length) return false;
    const segmentLength = (bytes[offset] << 8) | bytes[offset + 1];
    if (segmentLength < 2 || offset + segmentLength > bytes.length) return false;

    if (isJpegStartOfFrame(marker)) {
      if (segmentLength < 8) return false;
      const height = (bytes[offset + 3] << 8) | bytes[offset + 4];
      const width = (bytes[offset + 5] << 8) | bytes[offset + 6];
      const components = bytes[offset + 7];
      if (width === 0 || height === 0 || components === 0) return false;
      hasFrame = true;
    }

    if (marker !== 0xda) {
      offset += segmentLength;
      continue;
    }

    if (segmentLength < 6) return false;
    hasScan = true;
    offset += segmentLength;

    // In entropy-coded data, FF00 is a stuffed byte and FFD0–FFD7 are restart
    // markers. Any other marker starts the next JPEG segment or ends the file.
    let foundMarker = false;
    while (offset < bytes.length) {
      if (bytes[offset] !== 0xff) {
        offset += 1;
        continue;
      }
      let markerOffset = offset;
      while (offset < bytes.length && bytes[offset] === 0xff) offset += 1;
      if (offset >= bytes.length) return false;
      const scanMarker = bytes[offset];
      if (scanMarker === 0x00 || (scanMarker >= 0xd0 && scanMarker <= 0xd7)) {
        offset += 1;
        continue;
      }
      offset = markerOffset;
      foundMarker = true;
      break;
    }
    if (!foundMarker) return false;
  }

  return false;
}

function verifyWebp(bytes) {
  if (
    bytes.length < 26 ||
    !matchesAscii(bytes, 0, "RIFF") ||
    !matchesAscii(bytes, 8, "WEBP") ||
    readUint32LE(bytes, 4) + 8 !== bytes.length
  ) return false;

  let offset = 12;
  let hasImageChunk = false;

  while (offset + 8 <= bytes.length) {
    const chunkSize = readUint32LE(bytes, offset + 4);
    const dataStart = offset + 8;
    const dataEnd = dataStart + chunkSize;
    const paddedEnd = dataEnd + (chunkSize & 1);
    if (paddedEnd > bytes.length) return false;

    if (matchesAscii(bytes, offset, "VP8 ")) {
      if (chunkSize < 10) return false;
      hasImageChunk = true;
    } else if (matchesAscii(bytes, offset, "VP8L")) {
      if (chunkSize < 5 || bytes[dataStart] !== 0x2f) return false;
      hasImageChunk = true;
    } else if (matchesAscii(bytes, offset, "VP8X")) {
      // VP8X is only an extended container header, not image data itself.
      if (chunkSize !== 10) return false;
    }

    offset = paddedEnd;
  }

  return hasImageChunk && offset === bytes.length;
}

/**
 * Performs format-specific container checks, including PNG chunk CRCs,
 * JPEG marker/segment framing, WebP RIFF chunk bounds, and PDF EOF markers.
 * This is not a full image/PDF decoder and is not malware scanning.
 * @param {Uint8Array} buffer
 * @returns {{valid: boolean, detectedMime?: AllowedMimeType, error?: string}}
 */
export function verifyFileContentMagicBytes(buffer) {
  if (!(buffer instanceof Uint8Array) || buffer.length < 12) {
    return { valid: false, error: "File buffer is too small or empty" };
  }

  /** @type {AllowedMimeType | undefined} */
  let detectedMime;

  if (verifyPdf(buffer)) detectedMime = "application/pdf";
  else if (verifyPng(buffer)) detectedMime = "image/png";
  else if (verifyJpeg(buffer)) detectedMime = "image/jpeg";
  else if (verifyWebp(buffer)) detectedMime = "image/webp";

  if (!detectedMime) {
    return {
      valid: false,
      error: "Disallowed, malformed, or unrecognized file content. Only PDF, PNG, JPG, and WEBP files are permitted.",
    };
  }

  return { valid: true, detectedMime };
}

/**
 * @param {Uint8Array} buffer
 * @param {string | undefined} declaredMimeType
 * @returns {{valid: boolean, error?: string, mimeType?: AllowedMimeType}}
 */
export function validateFileSignatureAndSize(buffer, declaredMimeType) {
  if (!(buffer instanceof Uint8Array) || buffer.length === 0) {
    return { valid: false, error: "File is empty" };
  }
  if (buffer.length > MAX_FILE_SIZE_BYTES) {
    return {
      valid: false,
      error: `File exceeds maximum allowed size of 10 MB (received ${(buffer.length / (1024 * 1024)).toFixed(2)} MB)`,
    };
  }
  const magicCheck = verifyFileContentMagicBytes(buffer);
  if (!magicCheck.valid || !magicCheck.detectedMime) {
    return { valid: false, error: magicCheck.error };
  }
  if (declaredMimeType && declaredMimeType !== magicCheck.detectedMime) {
    return {
      valid: false,
      error: `Declared content-type "${declaredMimeType}" does not match detected content "${magicCheck.detectedMime}"`,
    };
  }
  return { valid: true, mimeType: magicCheck.detectedMime };
}

/**
 * Ensures the server-generated object suffix agrees with the detected MIME
 * type before evidence metadata is registered.
 * @param {string} storagePath
 * @param {string} mimeType
 * @returns {boolean}
 */
export function isFileExtensionMatchingMimeType(storagePath, mimeType) {
  if (typeof storagePath !== "string") return false;
  const extensionByMime = {
    "application/pdf": ".pdf",
    "image/png": ".png",
    "image/jpeg": ".jpg",
    "image/webp": ".webp",
  };
  const expectedExtension = extensionByMime[mimeType];
  return Boolean(expectedExtension && storagePath.toLowerCase().endsWith(expectedExtension));
}
