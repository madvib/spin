import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { PRIMITIVE_SOURCES } from "./primitive-sources.ts";
import { PRIMITIVE_REGISTRY } from "./primitives/registry.gen.ts";

const SRC_DIR = fileURLToPath(new URL("./primitives/", import.meta.url));

function definitionFiles(): { stem: string; source: string }[] {
  return readdirSync(SRC_DIR)
    .filter((name) => name.endsWith(".primitive.ts"))
    .sort()
    .map((file) => ({
      stem: file.slice(0, -".primitive.ts".length),
      source: readFileSync(join(SRC_DIR, file), "utf8"),
    }));
}

describe("generated primitive tables", () => {
  test("vendored sources match the definition files on disk", () => {
    const files = definitionFiles();
    expect(Object.keys(PRIMITIVE_SOURCES).sort()).toEqual(files.map((f) => f.stem).sort());
    for (const file of files) {
      expect(PRIMITIVE_SOURCES[file.stem]).toBe(file.source);
    }
  });

  test("registry entries name every definition file", () => {
    const files = definitionFiles();
    expect(PRIMITIVE_REGISTRY.map((entry) => entry.name)).toEqual(files.map((f) => f.stem));
    expect(PRIMITIVE_REGISTRY.find((entry) => entry.name === "switch")?.exportName).toBe(
      "switchInput",
    );
  });
});
