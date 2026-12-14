/**
 * The stdio entry point an MCP client launches. Invariant: the daemon
 * address resolves `--url`/`--root`, then `SPIN_URL`/`SPIN_DAEMON_URL`,
 * else the local project root in-process — no background server required.
 */

import { resolveSpinClient } from "../api/index.ts";
import { fail, flagValue } from "../entrypoint.ts";
import { StdioServerTransport } from "@modelcontextprotocol/server/stdio";
import { createSpinMcpServer } from "./server.ts";

try {
  const argv = process.argv.slice(2);
  const server = await createSpinMcpServer(
    resolveSpinClient({ url: flagValue(argv, "--url"), root: flagValue(argv, "--root") }),
  );
  await server.connect(new StdioServerTransport());
} catch (error) {
  fail(error);
}
