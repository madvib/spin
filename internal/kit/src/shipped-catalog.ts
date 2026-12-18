import { MACHINES, UNIFIED_COMPONENT_GROUPS } from "@spinjs/spin/machines";
import { exampleSources } from "../../../packages/runtime/src/examples.ts";
import { EXAMPLE_ONLOAD } from "@spinjs/dev/examples";
import { primitiveContracts } from "@spinjs/primitives/contracts";
import { componentExamples } from "@spinjs/primitives/fixtures";
import { buildShippedCatalog } from "./catalog.ts";

export const CATALOG = buildShippedCatalog({
  fixtures: componentExamples,
  contracts: primitiveContracts,
  machines: MACHINES,
  machineExamples: exampleSources(),
  unifiedGroups: UNIFIED_COMPONENT_GROUPS,
  onLoadFor: (machine, stem) => EXAMPLE_ONLOAD[`${machine}/${stem}`],
  docsAliases: { input: "field", textarea: "field", typography: "prose" },
});
