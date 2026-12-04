import { supabaseAdmin } from "@/integrations/supabase/client.server";

import {
  MAX_FILE_SIZE_BYTES,
  USER_STORAGE_QUOTA_BYTES,
  verifyFileContentMagicBytes,
  validateFileSignatureAndSize,
  isFileExtensionMatchingMimeType,
  type AllowedMimeType,
} from "./storage-validation.js";

export { MAX_FILE_SIZE_BYTES, USER_STORAGE_QUOTA_BYTES, verifyFileContentMagicBytes, isFileExtensionMatchingMimeType };
export type { AllowedMimeType };

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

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

  const signatureCheck = validateFileSignatureAndSize(buffer, declaredMimeType);
  if (!signatureCheck.valid || !signatureCheck.mimeType) {
    return { valid: false, error: signatureCheck.error };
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

  return { valid: true, mimeType: signatureCheck.mimeType };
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
