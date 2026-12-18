/**
 * The stdio entry point an MCP client launches. Invariant: the daemon
 * address resolves `--url`/`--root`, then `SPIN_URL`/`SPIN_DAEMON_URL`,
 * else the local project root in-process — no background server required.
 */

import { resolveMcpClient } from "./resolve.ts";
import { fail, flagValue } from "../entrypoint.ts";
import { StdioServerTransport } from "@modelcontextprotocol/server/stdio";
import { createSpinMcpServer } from "./server.ts";

try {
  const argv = process.argv.slice(2);
  const url = flagValue(argv, "--url");
  const root = flagValue(argv, "--root");
  const server = await createSpinMcpServer(() =>
    resolveMcpClient({
      ...(url === undefined ? {} : { url }),
      ...(root === undefined ? {} : { root }),
    }),
  );
  await server.connect(new StdioServerTransport());
} catch (error) {
  fail(error);
}
