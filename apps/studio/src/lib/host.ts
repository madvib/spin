import { hostApp } from "./client.ts";

/** Message the studio posts to its host frame to ask for a close. */
const CLOSE_MESSAGE = "spin:close";

/** Whether the studio is embedded in a host at all. */
export function embedded(): boolean {
  return hostApp !== null;
}

/** Ask the host to close the studio. */
export function closeStudio(): void {
  let targetOrigin = "*";
  if (hostApp !== null) {
    try {
      targetOrigin = new URL(hostApp).origin;
    } catch {
      // A relative host path names no origin; keep the wildcard.
    }
  }
  globalThis.parent.postMessage(CLOSE_MESSAGE, targetOrigin);
}
