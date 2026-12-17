import { createSpinClient, type SpinClient } from "@spinjs/dev/api/client";
import { studioRpc } from "./mount.ts";

/** Query param naming the host app mount; must survive rail navigation. */
const HOST_APP_PARAM = "app";

/** The host app the studio was pointed at (`?app=`), read once at load. */
export const hostApp = typeof location === "undefined"
  ? null
  : new URLSearchParams(location.search).get(HOST_APP_PARAM);

/** RPC URL: the host app's mount when `?app=` named one, else this origin. */
export function rpcUrl(): string {
  const origin = location.origin === "null" ? new URL(location.href).origin : location.origin;
  if (hostApp !== null) {
    const app = new URL(hostApp);
    if (app.origin === origin) {
      return new URL(studioRpc(location.pathname), origin).toString();
    }
    return new URL(studioRpc("/"), app).toString();
  }
  // An opaque origin reports "null"; fall back to the page URL.
  return new URL(studioRpc(location.pathname), origin).toString();
}

/** Persistent Studio presence stream beside the RPC mount. */
export function presenceUrl(): string {
  return rpcUrl().replace(/\/rpc$/, "/presence");
}

let instance: SpinClient | undefined;

/** Absolute base URL where the host's content-hashed assets (spin-fonts) live. */
export function assetBaseUrl(): string {
  if (hostApp !== null) {
    const app = new URL(hostApp.endsWith("/") ? hostApp : `${hostApp}/`);
    return new URL(app.pathname, app.origin).href;
  }
  const origin = location.origin === "null" ? new URL(location.href).origin : location.origin;
  return `${origin}/`;
}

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

