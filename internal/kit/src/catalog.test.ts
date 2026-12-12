import { describe, expect, test } from "bun:test";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { MACHINES, UNIFIED_COMPONENT_GROUPS } from "@spinjs/components";
import { primitiveContracts } from "@spinjs/primitives/contracts";
import { componentExamples } from "@spinjs/primitives/fixtures";
import { buildShippedCatalog, type CatalogInputs } from "./catalog.ts";

/**
 * The shipped example stems, read off disk the way a bundler glob would
 * see them — independently of the builder, so the join is checked against
 * the tree rather than against itself.
 */
function shippedMachineStems(): Map<string, readonly { stem: string }[]> {
  const dir = new URL("../../../packages/components/src/", import.meta.url).pathname;
  const out = new Map<string, { stem: string }[]>();
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    let files: string[] = [];
    try {
      files = readdirSync(join(dir, entry.name, "examples"));
    } catch {
      continue;
    }
    const stems = files
      .filter((file) => file.endsWith(".spin"))
      .map((file) => file.slice(0, -".spin".length))
      .sort();
    if (stems.length > 0) out.set(entry.name, stems.map((stem) => ({ stem })));
  }
  return out;
}

function shippedCatalog() {
  return buildShippedCatalog({
    fixtures: componentExamples,
    contracts: primitiveContracts,
    machines: MACHINES,
    machineExamples: shippedMachineStems(),
    unifiedGroups: UNIFIED_COMPONENT_GROUPS,
  });
}

describe("shipped catalog", () => {
  test("disclosure and dialog each have one reader-facing example surface", () => {
    const catalog = shippedCatalog();
    const controls = catalog.entries.filter(({ id }) => /^(accordion|details|dialog)$/.test(id));
    expect(controls.map(({ key, docsHref }) => [key, docsHref])).toEqual([
      ["primitive:details", "/components/details"],
      ["machine:dialog", "/components/dialog"],
    ]);
  });

  test("the fixtures the unified table does not list still file under a group", () => {
    const catalog = shippedCatalog();
    const groupOf = (id: string) =>
      catalog.groups.find((group) => group.entries.some((entry) => entry.id === id && entry.kind === "primitive"))
        ?.label;
    expect(groupOf("field-group")).toBe("Inputs");
    expect(groupOf("loader")).toBe("Display & Media");
    expect(groupOf("scroll-area")).toBe("Containers & Layout");
    expect(groupOf("hide")).toBe("Typography & Icons");
  });

  test("the public catalog links to interactive and native versions by distinct names", () => {
    const catalog = shippedCatalog();
    expect(catalog.entryFor("machine", "select")?.docsHref).toBe("/components/select");
    expect(catalog.docsEntryFor("dialog")?.key).toBe("machine:dialog");
    expect(catalog.docsEntryFor("switch")?.key).toBe("primitive:switch");
    expect(catalog.docsEntryFor("field-group")?.key).toBe("machine:field-group");
    expect(catalog.docsEntryFor("field-layout")?.key).toBe("primitive:field-group");
  });

  test("machine entries carry the registry export name and mount the registered element", () => {
    const catalog = shippedCatalog();
    expect(catalog.entryFor("machine", "cascade-select")?.exportName).toBe("cascade");
    const select = catalog.entryFor("machine", "select");
    expect(select?.examples[0]?.stem).toBe("basic");
    expect(select?.examples[0]?.html.startsWith("<select-basic class=")).toBe(true);
    expect(select?.overlay).toBe(true);
    expect(catalog.entryFor("primitive", "button")?.overlay).toBe(false);
  });

  test("a registry machine with no examples is refused by name, not dropped", () => {
    const inputs: CatalogInputs = {
      fixtures: {},
      contracts: {},
      machines: [
        { id: "orphan", exportName: "orphan", unified: "inputs", icon: "box" },
      ],
      machineExamples: new Map(),
      unifiedGroups: [{ id: "inputs", label: "Inputs", members: [] }],
    };
    expect(() => buildShippedCatalog(inputs)).toThrow("orphan: registry row but no .spin examples");
  });

  test("examples with no registry row are refused by name, not dropped", () => {
    const inputs: CatalogInputs = {
      fixtures: {},
      contracts: {},
      machines: [],
      machineExamples: new Map([["ghost", [{ stem: "basic" }]]]),
      unifiedGroups: [{ id: "inputs", label: "Inputs", members: [] }],
    };
    expect(() => buildShippedCatalog(inputs)).toThrow("ghost: examples ship but no MACHINES registry row");
  });
});
