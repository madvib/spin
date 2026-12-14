/**
 * The stdio entry point an editor launches (`spin lsp [--root <dir>]`).
 * Invariant: no config file — the project is the nearest ancestor holding
 * a `spin/` directory; a file outside any project falls back to the design
 * languages. `--root` only says where the server was started.
 */

import { createState, handleMessage } from "./server.ts";
import { fail, flagValue } from "../entrypoint.ts";
import { encodeFrame, readFrames } from "./protocol.ts";

const root = flagValue(process.argv.slice(2), "--root") ?? process.cwd();
const state = createState(root);

let shutdown = false;
process.stdin.on("end", () => process.exit(shutdown ? 0 : 1));

try {
  for await (const message of readFrames(process.stdin)) {
    const outgoing = await handleMessage(state, message);
    for (const reply of outgoing) {
      process.stdout.write(encodeFrame(reply));
    }
    if (message.method === "shutdown") shutdown = true;
    if (message.method === "exit") process.exit(shutdown ? 0 : 1);
  }
} catch (error) {
  fail(error);
}
