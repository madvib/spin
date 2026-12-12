/**
 * Native oxc wiring for Node entries. Browser hosts (vent) install a wasm
 * parser through `setParseSync` instead — this module must never enter a
 * browser module graph.
 */
import { parseSync } from "oxc-parser";
import { setParseSync } from "./usage.ts";

/** Install the native oxc-parser as the usage-proofing parser. Idempotent. */
export function installNativeOxcParser(): void {
  setParseSync((filename, source) => parseSync(filename, source));
}
