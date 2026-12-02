import { test } from "bun:test";
import assert from "node:assert/strict";
import { parseHTML } from "linkedom";
import { OVERLAY_SCRIPT } from "../src/overlay-client.ts";

/**
 * The overlay boots in a foreign document.
 *
 * The launcher is injected into whatever the user's dev server serves, so
 * it executes against that document at import time: an undeclared variable
 * is a ReferenceError that kills the host app's own hydration before it
 * starts. Booting it here, against a bare document, is the contract.
 */
test("the overlay boots without throwing and mounts its launcher", () => {
  const { document } = parseHTML("<!doctype html><html><body></body></html>");
  const sandbox: Record<string, unknown> = {
    document,
    window: {
      innerWidth: 1440,
      innerHeight: 900,
      location: { pathname: "/", search: "" },
      addEventListener: () => {},
    },
    location: { origin: "http://localhost:3000" },
    localStorage: { getItem: () => null, setItem: () => {} },
    fetch: async () => ({ ok: false, json: async () => ({}) }),
  };
  const run = new Function(
    ...Object.keys(sandbox),
    `${OVERLAY_SCRIPT.replace(/^export /m, "")}; return spinOverlay("/__spin/rpc");`,
  );
  run(...Object.values(sandbox));
  assert(
    document.querySelector("[data-spin-fab]") !== null,
    "the launcher mounts its button",
  );
  assert(
    document.querySelector("[data-spin-fab-menu]") !== null,
    "the launcher mounts its menu",
  );
});
