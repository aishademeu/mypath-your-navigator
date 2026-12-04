export type AllowedMimeType = "application/pdf" | "image/png" | "image/jpeg" | "image/webp";
export const MAX_FILE_SIZE_BYTES: number;
export const USER_STORAGE_QUOTA_BYTES: number;
export function verifyFileContentMagicBytes(buffer: Uint8Array): {
  valid: boolean;
  detectedMime?: AllowedMimeType;
  error?: string;
};
export function validateFileSignatureAndSize(
  buffer: Uint8Array,
  declaredMimeType?: string,
): { valid: boolean; error?: string; mimeType?: AllowedMimeType };
export function isFileExtensionMatchingMimeType(storagePath: string, mimeType: string): boolean;
