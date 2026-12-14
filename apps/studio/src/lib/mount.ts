/** Mount derived from the page path: one bundle serves plugin and daemon mounts. */
export function studioMount(pathname: string): string {
  const at = pathname.indexOf("/studio");
  if (at >= 0) return pathname.slice(0, at + 1);
  // The studio's own dev server serves it at the root, with the host app's
  // API mounted at the plugin's path.
  return "/__spin/";
}

/** The router's base: the mount without its trailing slash. */
export function studioBase(pathname: string): string {
  const at = pathname.indexOf("/studio");
  if (at < 0) return "";
  return `${pathname.slice(0, at)}/studio`;
}

/** The RPC endpoint beside the studio's mount. */
export function studioRpc(pathname: string): string {
  return `${studioMount(pathname)}rpc`;
}
