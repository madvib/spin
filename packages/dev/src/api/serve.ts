/** Local daemon entry (`spin studio`): one process, one port, one root. */

import { randomUUID } from "node:crypto";
import { join } from "node:path";
import { createSpinApp } from "./index.ts";
import { startDaemon } from "@spinjs/server/daemon";
import { bindOverlayFile, canonicalProjectRoot, isLoopbackHost, registerStudioSession } from "@spinjs/server";

function flagValue(name: string): string | undefined {
  const index = process.argv.indexOf(name);
  return index === -1 ? undefined : process.argv[index + 1];
}

// Invariant: loopback by default — the daemon writes to disk, so a
// non-loopback `--host` must be a deliberate choice. `--port 0` lets the
// OS pick a free port; without `--port`, the daemon's own default applies.
const root = canonicalProjectRoot(flagValue("--root") ?? process.cwd());
const port = flagValue("--port");
const hostname = flagValue("--host");
const sessionId = randomUUID();
await bindOverlayFile(join(root, "node_modules/.cache/spin/overlay.json"));
const daemon = await startDaemon({
  root,
  app: createSpinApp({ root, base: "/rpc", sessionId }),
  ...(port === undefined ? {} : { port: Number(port) }),
  ...(hostname === undefined ? {} : { hostname }),
});
const registration = isLoopbackHost(hostname ?? "127.0.0.1")
  ? await registerStudioSession({ sessionId, projectRoot: root, rpcUrl: daemon.url })
  : { published: false, reason: "non-loopback host", remove: async (): Promise<void> => {} };
console.log(`${daemon.url} — serving ${root}`);
if (!registration.published) {
  console.error(`Studio discovery disabled: ${registration.reason}. Use --url ${daemon.url}.`);
}
const stop = (): void => {
  void registration.remove().finally(() => {
    daemon.close();
    process.exit(0);
  });
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);