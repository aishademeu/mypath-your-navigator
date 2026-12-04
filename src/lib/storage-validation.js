export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;
export const USER_STORAGE_QUOTA_BYTES = 100 * 1024 * 1024;

/** @typedef {"application/pdf" | "image/png" | "image/jpeg" | "image/webp"} AllowedMimeType */

/**
 * Checks format-specific headers and basic container bounds. This is not a
 * full document decoder or malware scan; it prevents trivial spoofed headers.
 * @param {Uint8Array} buffer
 * @returns {{valid: boolean, detectedMime?: AllowedMimeType, error?: string}}
 */
export function verifyFileContentMagicBytes(buffer) {
  if (!(buffer instanceof Uint8Array) || buffer.length < 12) {
    return { valid: false, error: "File buffer is too small or empty" };
  }

  /** @type {AllowedMimeType | undefined} */
  let detectedMime;

  // PDF header: %PDF- followed by a supported major/minor version.
  if (
    buffer[0] === 0x25 && buffer[1] === 0x50 && buffer[2] === 0x44 &&
    buffer[3] === 0x46 && buffer[4] === 0x2d &&
    (buffer[5] === 0x31 || buffer[5] === 0x32) &&
    buffer[6] === 0x2e && buffer[7] >= 0x30 && buffer[7] <= 0x39
  ) {
    detectedMime = "application/pdf";
  // PNG: signature plus a complete IHDR header with non-zero dimensions.
  } else if (
    buffer.length >= 33 &&
    buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e &&
    buffer[3] === 0x47 && buffer[4] === 0x0d && buffer[5] === 0x0a &&
    buffer[6] === 0x1a && buffer[7] === 0x0a &&
    buffer[8] === 0 && buffer[9] === 0 && buffer[10] === 0 && buffer[11] === 13 &&
    buffer[12] === 0x49 && buffer[13] === 0x48 && buffer[14] === 0x44 && buffer[15] === 0x52 &&
    (buffer[16] !== 0 || buffer[17] !== 0 || buffer[18] !== 0 || buffer[19] !== 0) &&
    (buffer[20] !== 0 || buffer[21] !== 0 || buffer[22] !== 0 || buffer[23] !== 0)
  ) {
    detectedMime = "image/png";
  // JPEG: SOI followed by a marker segment whose declared length fits the file.
  } else if (
    buffer[0] === 0xff && buffer[1] === 0xd8 &&
    buffer[2] === 0xff && buffer[3] !== 0x00 && buffer[3] !== 0xff &&
    buffer[3] !== 0xd8 && buffer[3] !== 0xd9 &&
    ((buffer[4] << 8) | buffer[5]) >= 2 &&
    ((buffer[4] << 8) | buffer[5]) <= buffer.length - 4
  ) {
    detectedMime = "image/jpeg";
  // WebP: RIFF size and first image chunk must fit within the supplied bytes.
  } else if (
    buffer[0] === 0x52 && buffer[1] === 0x49 && buffer[2] === 0x46 && buffer[3] === 0x46 &&
    buffer[8] === 0x57 && buffer[9] === 0x45 && buffer[10] === 0x42 && buffer[11] === 0x50 &&
    ((buffer[4] | (buffer[5] << 8) | (buffer[6] << 16) | (buffer[7] << 24)) >>> 0) + 8 <= buffer.length &&
    buffer.length >= 20 &&
    (
      (buffer[12] === 0x56 && buffer[13] === 0x50 && buffer[14] === 0x38 && (buffer[15] === 0x20 || buffer[15] === 0x4c || buffer[15] === 0x58))
    ) &&
    ((buffer[16] | (buffer[17] << 8) | (buffer[18] << 16) | (buffer[19] << 24)) >>> 0) <= buffer.length - 20 &&
    ((buffer[4] | (buffer[5] << 8) | (buffer[6] << 16) | (buffer[7] << 24)) >>> 0) >= 12 + ((buffer[16] | (buffer[17] << 8) | (buffer[18] << 16) | (buffer[19] << 24)) >>> 0)
  ) {
    detectedMime = "image/webp";
  }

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
