/**
 * The host's verbs the studio still needs.
 *
 * The FAB opens a full-viewport studio, so there is no drawer mode left to
 * branch on: the responsive shell owns every layout. What remains is the
 * fact of embedding, and the one verb that only a host can perform.
 */

const params = new URLSearchParams(
  typeof location === "undefined" ? "" : location.search,
);

/** Whether the studio is embedded in a host at all. */
export function embedded(): boolean {
  return params.get("app") !== null;
}

/** Ask the host to close the studio. */
export function closeStudio(): void {
  globalThis.parent.postMessage("spin:close", "*");
}
