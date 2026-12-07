const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const EVIDENCE_FILENAME_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\\.(pdf|png|jpg|webp)$/i;

/**
 * Evidence objects must use the exact server-generated layout:
 * owner UUID / portfolio item UUID / random UUID with an allowed extension.
 */
export function isValidEvidenceStoragePath(userId, storagePath, expectedItemId) {
  if (typeof userId !== "string" || !UUID_PATTERN.test(userId)) return false;
  if (typeof storagePath !== "string" || storagePath.length > 300) return false;

  const segments = storagePath.split("/");
  if (segments.length !== 3) return false;

  const [ownerId, itemId, filename] = segments;
  if (!UUID_PATTERN.test(itemId) || !EVIDENCE_FILENAME_PATTERN.test(filename)) return false;
  if (ownerId.toLowerCase() !== userId.toLowerCase()) return false;
  if (expectedItemId !== undefined) {
    if (typeof expectedItemId !== "string" || !UUID_PATTERN.test(expectedItemId)) return false;
    if (itemId.toLowerCase() !== expectedItemId.toLowerCase()) return false;
  }

  return true;
}
