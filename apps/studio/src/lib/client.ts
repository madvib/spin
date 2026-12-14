import { createSpinClient, type SpinClient } from "@spinjs/dev/api/client";
import { studioRpc } from "./mount.ts";

/** Query param naming the host app mount; must survive rail navigation. */
const HOST_APP_PARAM = "app";

/** The host app the studio was pointed at (`?app=`), read once at load. */
export const hostApp = typeof location === "undefined"
  ? null
  : new URLSearchParams(location.search).get(HOST_APP_PARAM);

/** RPC URL: the host app's mount when `?app=` named one, else this origin. */
function rpcUrl(): string {
  if (hostApp !== null) {
    return new URL(studioRpc("/"), new URL(hostApp)).toString();
  }
  // An opaque origin reports "null"; fall back to the page URL.
  const origin = location.origin === "null" ? location.href : location.origin;
  return new URL(studioRpc(location.pathname), origin).toString();
}

let instance: SpinClient | undefined;

/** The typed client, built once and shared. */
export async function spinClient(): Promise<SpinClient> {
  if (instance === undefined) instance = createSpinClient(rpcUrl());
  return instance;
}

/** `path` with `?app=` preserved, so navigation keeps naming the host app. */
export function hostPath(path: string): string {
  if (hostApp === null) return path;
  const sep = path.includes("?") ? "&" : "?";
  return `${path}${sep}${HOST_APP_PARAM}=${encodeURIComponent(hostApp)}`;
}

/** A client for another origin's mount. Uncached: the URL varies per call. */
export async function spinClientAt(url: string): Promise<SpinClient> {
  return createSpinClient(url);
}
