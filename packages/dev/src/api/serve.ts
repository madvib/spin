/** Local daemon entry (`spin studio`): one process, one port, one root. */

import { createSpinApp } from "./index.ts";
import { startDaemon } from "@spinjs/server/daemon";

function flagValue(name: string): string | undefined {
  const index = process.argv.indexOf(name);
  return index === -1 ? undefined : process.argv[index + 1];
}

// Invariant: loopback by default — the daemon writes to disk, so a
// non-loopback `--host` must be a deliberate choice. `--port 0` lets the
// OS pick a free port; without `--port`, the daemon's own default applies.
const root = flagValue("--root") ?? process.cwd();
const port = flagValue("--port");
const hostname = flagValue("--host");
const daemon = await startDaemon({
  root,
  app: createSpinApp({ root, base: "/rpc" }),
  ...(port === undefined ? {} : { port: Number(port) }),
  ...(hostname === undefined ? {} : { hostname }),
});
console.log(`${daemon.url} — serving ${root}`);