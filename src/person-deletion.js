/** Offer provider reconciliation only for the specific unfinished-call conflict. */
export function canRecheckCalls(kind, error) {
  return kind === "patient" && error?.status === 409 &&
    error.message === "A call may still be in progress. Try again after it ends.";
}
