/**
 * Conservative cleanup rules for evidence Storage objects.
 * Unknown database outcomes must preserve the object to avoid breaking a row
 * that may already have committed.
 */
export function shouldRemoveEvidenceObjectAfterLookup(lookupSucceeded, existingRecordFound) {
  return lookupSucceeded === true && existingRecordFound === false;
}

export function shouldRemoveEvidenceObjectAfterRpcError(errorCode) {
  // 23514 is the known quota CHECK-constraint rejection, which rolls back the RPC.
  return errorCode === "23514";
}
