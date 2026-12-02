export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;
export const USER_STORAGE_QUOTA_BYTES = 100 * 1024 * 1024;

/** @typedef {"application/pdf" | "image/png" | "image/jpeg" | "image/webp"} AllowedMimeType */

/**
 * @param {Uint8Array} buffer
 * @returns {{valid: boolean, detectedMime?: AllowedMimeType, error?: string}}
 */
export function verifyFileContentMagicBytes(buffer) {
  if (!(buffer instanceof Uint8Array) || buffer.length < 12) {
    return { valid: false, error: "File buffer is too small or empty" };
  }

  /** @type {AllowedMimeType | undefined} */
  let detectedMime;

  if (buffer[0] === 0x25 && buffer[1] === 0x50 && buffer[2] === 0x44 && buffer[3] === 0x46) {
    detectedMime = "application/pdf";
  } else if (
    buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47 &&
    buffer[4] === 0x0d && buffer[5] === 0x0a && buffer[6] === 0x1a && buffer[7] === 0x0a
  ) {
    detectedMime = "image/png";
  } else if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    detectedMime = "image/jpeg";
  } else if (
    buffer[0] === 0x52 && buffer[1] === 0x49 && buffer[2] === 0x46 && buffer[3] === 0x46 &&
    buffer[8] === 0x57 && buffer[9] === 0x45 && buffer[10] === 0x42 && buffer[11] === 0x50
  ) {
    detectedMime = "image/webp";
  }

  if (!detectedMime) {
    return {
      valid: false,
      error: "Disallowed or unrecognized file content. Only PDF, PNG, JPG, and WEBP files are permitted.",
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
