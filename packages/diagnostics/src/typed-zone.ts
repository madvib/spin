/** Typed host-zone findings in the same path the compiler and LSP share. */
import { installNativeOxcParser } from "@spinjs/spinnaret/node-parser";
import { typedZoneViolations } from "@spinjs/spinnaret";
import type { Diagnostic } from "./engine.ts";
import { projectUtilitiesPolicy, resolveFileZone } from "./zone.ts";
import { judgedRoot, rootOf } from "./provider.ts";

installNativeOxcParser();

const TYPED_SOURCE = /\.(?:tsx?|jsx?|mjs|cjs)$/i;

export function typedZoneFindings(file: string, code: string): Diagnostic[] {
  if (!TYPED_SOURCE.test(file)) return [];
  const root = rootOf(file) ?? judgedRoot(file);
  const policy = projectUtilitiesPolicy(root);
  if (policy === "*") return [];
  if (resolveFileZone(root, file) !== "host") return [];
  let violations;
  try {
    violations = typedZoneViolations(code, file, policy);
  } catch {
    return [];
  }
  return violations.map((violation) => ({
    file,
    line: violation.line,
    column: violation.column,
    ruleId: "spin/closed-vocabulary",
    messageId: "zone",
    message: violation.message,
    remedy: violation.fix,
    severity: "error",
  }));
}
