import assert, { deepStrictEqual } from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "bun:test";
import { auditBrandIcons } from "./icons-audit.ts";

test("the audit reports usage, dead aliases, and mapping styles", async () => {
  const root = await mkdtemp(join(tmpdir(), "spin-icons-audit-"));
  try {
    await mkdir(join(root, "spin", "acme"), { recursive: true });
    await mkdir(join(root, "src"), { recursive: true });
    await writeFile(
      join(root, "spin", "acme", "icons.json"),
      JSON.stringify({
        $extends: "minimal",
        library: "tabler",
        icons: { close: "x", dusty: "lungs" },
      }),
    );
    await writeFile(
      join(root, "src", "a.ts"),
      'import { icon } from "spin/icons";\nexport const a = icon("close");\nexport const b = icon("mystery");\n',
    );
    const report = await auditBrandIcons(root);
    const [brand] = report.brands;
    assert.ok(brand !== undefined, "acme audits");
    deepStrictEqual(brand?.library, "tabler");
    assert.ok(brand?.used.includes("close"), "used names report");
    assert.ok(brand?.dead.includes("dusty"), "unused aliases report");
    assert.ok(brand?.unmapped.includes("mystery"), "unknown uses report");
    assert.ok((report.styles["tabler"] ?? []).includes("outline"), "mapping styles report");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
