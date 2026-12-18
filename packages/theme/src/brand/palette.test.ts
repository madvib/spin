import { test } from "bun:test";
import { deepStrictEqual, match, ok } from "node:assert/strict";
import { baseDocument } from "../base-document.ts";
import { mergeThemeDocuments } from "../merge.ts";
import { validateTheme } from "../contract/validate-theme.ts";
import { seedPalette } from "./palette.ts";

test("a base-parented palette seeds every required role without a preset", () => {
  const seeded = seedPalette("base", { primary: "#1d4ed8" });
  deepStrictEqual(seeded.issues, []);
  ok(seeded.layer !== undefined);
  const document = mergeThemeDocuments(
    { $extends: "base" },
    mergeThemeDocuments(baseDocument, seeded.layer),
  );
  const report = validateTheme(document);
  deepStrictEqual(report.issues, []);
  deepStrictEqual(report.valid, true);
  deepStrictEqual(seeded.layer.modes, ["light", "dark"]);
});

test("a bare base document validates and the seeded layer carries its palette decisions", () => {
  deepStrictEqual(validateTheme({ $extends: "base" }).issues, []);
  const base = seedPalette("base", { primary: "#1f6feb", neutral: "#334155" });
  ok(base.layer !== undefined);
  const layerColor = base.layer["color"] as Record<string, unknown>;
  ok(layerColor["primary"] !== undefined);
  ok(layerColor["neutral"] !== undefined);
  const baseFull = mergeThemeDocuments(baseDocument, base.layer);
  const baseColor = baseFull["color"] as Record<string, unknown>;
  const primary = baseColor["primary"] as { $value?: string };
  deepStrictEqual(primary.$value, "#1f6feb");
});

test("an unknown parent names base among the choices", () => {
  const seeded = seedPalette("nordic", { primary: "#1d4ed8" });
  deepStrictEqual(seeded.layer, undefined);
  match(seeded.issues.join("; "), /base/);
});
