import { supabaseAdmin } from "@/integrations/supabase/client.server";

export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
export const USER_STORAGE_QUOTA_BYTES = 100 * 1024 * 1024; // 100 MB

export type AllowedMimeType = "application/pdf" | "image/png" | "image/jpeg" | "image/webp";

const ALLOWED_MIME_TYPES: ReadonlySet<AllowedMimeType> = new Set([
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
]);

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Validates file content by inspecting its signature instead of trusting its
 * extension or the browser-provided Content-Type header.
 */
export function verifyFileContentMagicBytes(buffer: Uint8Array): {
  valid: boolean;
  detectedMime?: AllowedMimeType;
  error?: string;
} {
  if (!buffer || buffer.length < 12) {
    return { valid: false, error: "File buffer is too small or empty" };
  }

  let detectedMime: AllowedMimeType | undefined;

  // PDF: %PDF-
  if (buffer[0] === 0x25 && buffer[1] === 0x50 && buffer[2] === 0x44 && buffer[3] === 0x46) {
    detectedMime = "application/pdf";
  // PNG signature
  } else if (
    buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47 &&
    buffer[4] === 0x0d && buffer[5] === 0x0a && buffer[6] === 0x1a && buffer[7] === 0x0a
  ) {
    detectedMime = "image/png";
  // JPEG signature
  } else if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    detectedMime = "image/jpeg";
  // WebP: RIFF....WEBP
  } else if (
    buffer[0] === 0x52 && buffer[1] === 0x49 && buffer[2] === 0x46 && buffer[3] === 0x46 &&
    buffer[8] === 0x57 && buffer[9] === 0x45 && buffer[10] === 0x42 && buffer[11] === 0x50
  ) {
    detectedMime = "image/webp";
  }

  if (!detectedMime || !ALLOWED_MIME_TYPES.has(detectedMime)) {
    return {
      valid: false,
      error: "Disallowed or unrecognized file content. Only PDF, PNG, JPG, and WEBP files are permitted.",
    };
  }

  return { valid: true, detectedMime };
}

/**
 * Calculates storage usage from every evidence row. Pagination avoids silently
 * undercounting users with more than the API's default page size.
 *
 * Throws on database errors: quota enforcement must fail closed, never treat a
 * failed usage query as zero usage.
 */
export async function getUserEvidenceStorageUsage(userId: string): Promise<number> {
  if (!UUID_PATTERN.test(userId)) {
    throw new Error("Invalid user identifier");
  }

  const pageSize = 500;
  let offset = 0;
  let total = 0;

  while (true) {
    const { data, error } = await (supabaseAdmin as any)
      .from("evidence")
      .select("file_size_bytes")
      .eq("user_id", userId)
      .range(offset, offset + pageSize - 1);

    if (error) {
      throw new Error("Unable to verify evidence storage quota");
    }

    const rows = data ?? [];
    for (const item of rows) {
      const size = Number(item.file_size_bytes);
      if (Number.isFinite(size) && size > 0) total += size;
    }

    if (rows.length < pageSize) break;
    offset += pageSize;
  }

  return total;
}

/**
 * Validates file upload preconditions: size, content signature, declared MIME
 * type, and the user's total evidence quota.
 */
export async function validateFileUpload(
  userId: string,
  buffer: Uint8Array,
  declaredMimeType?: string,
): Promise<{ valid: boolean; error?: string; mimeType?: AllowedMimeType }> {
  if (!UUID_PATTERN.test(userId)) {
    return { valid: false, error: "Invalid user identifier" };
  }

  if (!buffer || buffer.length === 0) {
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

  let currentUsage: number;
  try {
    currentUsage = await getUserEvidenceStorageUsage(userId);
  } catch {
    return {
      valid: false,
      error: "Unable to verify storage quota right now. Please try again later.",
    };
  }

  if (currentUsage + buffer.length > USER_STORAGE_QUOTA_BYTES) {
    return {
      valid: false,
      error: `Storage quota exceeded: 100 MB limit reached (${((currentUsage + buffer.length) / (1024 * 1024)).toFixed(1)} MB needed)`,
    };
  }

  return { valid: true, mimeType: magicCheck.detectedMime };
}

/**
 * Generates a temporary URL only for a file already registered in the
 * evidence table and owned by the authenticated user. The private service key
 * never grants a caller access based on a caller-supplied path alone.
 */
export async function generateSignedEvidenceUrl(
  userId: string,
  storagePath: string,
  expiresInSeconds: number = 3600,
): Promise<{ signedUrl: string | null; error?: string }> {
  if (!UUID_PATTERN.test(userId)) {
    return { signedUrl: null, error: "Invalid user identifier" };
  }

  const pathSegments = storagePath.split("/");
  if (
    pathSegments.length < 2 ||
    pathSegments[0] !== userId ||
    pathSegments.some((segment) => !segment || segment === "." || segment === ".." || segment.includes("\\"))
  ) {
    return { signedUrl: null, error: "Unauthorized access to evidence path" };
  }

  if (!Number.isInteger(expiresInSeconds) || expiresInSeconds < 60 || expiresInSeconds > 3600) {
    return { signedUrl: null, error: "Signed URL expiry must be between 60 and 3600 seconds" };
  }

  const { data: evidence, error: evidenceError } = await (supabaseAdmin as any)
    .from("evidence")
    .select("id")
    .eq("user_id", userId)
    .eq("storage_path_or_url", storagePath)
    .maybeSingle();

  if (evidenceError || !evidence) {
    return { signedUrl: null, error: "Evidence record not found or access denied" };
  }

  const { data, error } = await supabaseAdmin.storage
    .from("evidence")
    .createSignedUrl(storagePath, expiresInSeconds);

  if (error || !data?.signedUrl) {
    return { signedUrl: null, error: error?.message || "Failed to generate signed URL" };
  }

  return { signedUrl: data.signedUrl };
}
