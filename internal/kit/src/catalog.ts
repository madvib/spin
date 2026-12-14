/** Shipped primitive fixtures and machine examples, keyed by kind and ID. */
import type { ClassDoc } from "@spinjs/primitives/fixtures";
import { ui } from "@spinjs/spinnaret/runtime";

/** Which registry a catalog entry came from. Keyed as `kind:id` everywhere. */
export type CatalogKind = "primitive" | "machine";

/** The route prefix every entry's hash and href are built under. */
const COMPONENT_ROUTE = "/components/";

/** One demonstrated example: its label, the mounted markup, and (for
 * machines) the authored `.spin` source a reader copies. */
export interface CatalogExample {
  readonly name: string;
  /** The machine example stem (`basic`), when the example is a `.spin` file. */
  readonly stem?: string;
  /** The markup mounted live: fixture markup for primitives, the machine's
   * registered element wrapped in the one mounted-example shape otherwise. */
  readonly html: string;
  /** The authored recipe, where one exists apart from the markup. */
  readonly source?: string;
  /** Mount glue a static example cannot carry, keyed by the example. */
  readonly onLoad?: string;
}

/** The fixture half of a primitive entry, structurally. */
export interface CatalogFixtureInput {
  readonly id: string;
  readonly note: string;
  readonly onLoad?: string;
  readonly classes?: readonly ClassDoc[];
  readonly rows: readonly { name: string; html: string; source?: string; onLoad?: string }[];
}

/** The contract half of a primitive entry, structurally. */
export interface CatalogContractInput {
  readonly name: string;
  readonly tags: readonly string[];
  readonly variants?: readonly string[];
  readonly component: readonly { path: string; type: string; value: string }[];
  readonly category?: string;
  readonly icon?: string;
}

/** One registry row for a machine, as `MACHINES` carries it. */
export interface CatalogMachineInput {
  readonly id: string;
  readonly exportName: string;
  readonly unified: string;
  readonly icon: string;
  readonly controller?: boolean;
}

/** One `.spin` example source. `html` is the authored source text; a
 * stems-only inventory (the Bun visual check) omits it. */
export interface CatalogMachineExampleInput {
  readonly stem: string;
  readonly html?: string;
}

/** One unified taxonomy group, as the shared table carries it. */
export interface CatalogUnifiedGroupInput {
  readonly id: string;
  readonly label: string;
  readonly members: readonly string[];
}

/** Everything the join reads, handed in by an app that can see it. */
export interface CatalogInputs {
  /** Primitive fixtures, keyed by id (`componentExamples`). */
  readonly fixtures: Readonly<Record<string, CatalogFixtureInput>>;
  /** Primitive contracts, keyed by name (`primitiveContracts`). */
  readonly contracts: Readonly<Record<string, CatalogContractInput>>;
  /** The machine registry (`MACHINES`). */
  readonly machines: readonly CatalogMachineInput[];
  /** Machine example sources by machine id
   * (`exampleSources()`, or filesystem stems where no glob runs). */
  readonly machineExamples: ReadonlyMap<string, readonly CatalogMachineExampleInput[]>;
  /** The unified groups (`UNIFIED_COMPONENT_GROUPS`): labels, order, and
   * the primitive filing. Machine filing comes from the registry row. */
  readonly unifiedGroups: readonly CatalogUnifiedGroupInput[];
  /** Mount glue for a machine example, keyed `machine/stem`. */
  readonly onLoadFor?: (machine: string, stem: string) => string | undefined;
  /** Legacy docs spellings that redirect to a primitive id
   * (`input`/`textarea` → `field`, `typography` → `prose`). */
  readonly docsAliases?: Readonly<Record<string, string>>;
}

/** One shipped page: a primitive fixture set or a machine's examples. */
export interface CatalogEntry {
  /** `primitive:<id>` or `machine:<id>` — the join key, distinct even when
   * a primitive and a machine share a bare id (`dialog`, `field-group`). */
  readonly key: string;
  readonly kind: CatalogKind;
  /** The bare id (`select`, `field-group`). */
  readonly id: string;
  /** The human title (`Field Group`, `Divider`). */
  readonly title: string;
  /** The contract sentence the examples demonstrate. */
  readonly note: string;
  /** The raw catalog glyph name (semantic for primitives, `i-lucide-*` for
   * machines); each app resolves it through its own brand map. */
  readonly icon?: string;
  /** The unified group this entry files under. */
  readonly groupId: string;
  readonly groupLabel: string;
  /** The reference app's hash route, without the leading `#`. */
  readonly referenceHash: string;
  /** The docs app's route. */
  readonly docsHref: string;
  /** Reader-facing slug for the Docs route. */
  readonly docsParam: string;
  /** Whether this entry's specimens stage floating panels and so leave
   * overflow visible. One policy for every surface. */
  readonly overlay: boolean;
  readonly examples: readonly CatalogExample[];
  /** The first example's mounted markup — a gallery thumbnail mounts this
   * same tree (inert), never a lookalike drawn by hand. */
  readonly thumbnailHtml: string;
  // Primitive contract data, when the entry is a primitive.
  readonly tags?: readonly string[];
  readonly variants?: readonly string[];
  readonly classes?: readonly ClassDoc[];
  readonly contractTokens?: readonly { path: string; type: string; value: string }[];
  /** The entry's `onLoad` glue (primitives), when one is declared. */
  readonly onLoad?: string;
  // Machine registry data, when the entry is a machine.
  /** The library export that carries this machine's factory contract. */
  readonly exportName?: string;
  /** A platform-backed controller def: no statechart, mount glue instead. */
  readonly controller?: boolean;
}

/** A unified group with its shipped entries, in rail order. */
export interface CatalogGroup {
  readonly id: string;
  readonly label: string;
  readonly entries: readonly CatalogEntry[];
}

/** The joined shipped catalog both apps render from. */
export interface ShippedCatalog {
  readonly entries: readonly CatalogEntry[];
  readonly primitives: readonly CatalogEntry[];
  readonly machines: readonly CatalogEntry[];
  readonly groups: readonly CatalogGroup[];
  /** Every entry by `kind:id`. */
  readonly byKey: Readonly<Record<string, CatalogEntry>>;
  /** The entry for a reader-facing Docs slug. */
  docsEntryFor(param: string): CatalogEntry | undefined;
  /** The legacy docs alias target for a param (`input` → `field`), if any. */
  docsAliasFor(param: string): string | undefined;
  /** The entry for a reference route segment: the bare primitive id, or
   * `component-<id>` for a machine. */
  referenceEntryFor(segment: string): CatalogEntry | undefined;
  /** The entry for a kind and bare id. */
  entryFor(kind: CatalogKind, id: string): CatalogEntry | undefined;
}

/**
 * Machines whose examples open floating panels, keyed by id. Their
 * specimens leave overflow visible, or the panel is cut at the stage's
 * edge. One list, staged the same way in the reference and the docs.
 */
export const OVERLAY_MACHINE_IDS: Readonly<Record<string, true>> = {
  "cascade-select": true,
  "color-picker": true,
  combobox: true,
  "date-input": true,
  "date-picker": true,
  "floating-panel": true,
  "hover-card": true,
  menu: true,
  "mode-picker": true,
  "navigation-menu": true,
  popover: true,
  select: true,
  "tags-input": true,
  "theme-picker": true,
  tooltip: true,
};

/** Titles the mechanical kebab-case derivation gets wrong, kept once. */
const TITLE_OVERRIDES: Readonly<Record<string, string>> = {
  fieldset: "Fieldset & legend",
  hide: "Visually hidden",
  hr: "Divider",
  kbd: "Keycap",
  toc: "Table of contents",
};

const NATIVE_NAMES: Readonly<Record<string, { slug: string; title: string }>> = {
  "field-group": { slug: "field-layout", title: "Field layout" },
};

/** The human title for a bare id: each word capitalized, overrides kept. */
function titleOf(id: string): string {
  const override = TITLE_OVERRIDES[id];
  if (override !== undefined) return override;
  return id
    .split("-")
    .map((word) => (word.length === 0 ? word : word[0]!.toUpperCase() + word.slice(1)))
    .join(" ");
}

/**
 * Where a primitive the unified table does not list files, by the contract
 * category it declares. The unified primitives list is the filing of
 * record; this is only the net under fixture ids it has not caught up
 * with, so a shipped fixture is never unfindable for a filing lag.
 */
const CATEGORY_GROUP: Readonly<Record<string, string>> = {
  actions: "actions-navigation",
  containers: "containers-layout",
  display: "display-media",
  feedback: "display-media",
  inputs: "inputs",
  typography: "typography-icons",
};

/** The one mounted-example shape: the machine's registered element, full
 * width in a centered column, so a mounted example has the same stage in
 * every app. */
export function mountedExampleHtml(machine: string, stem: string): string {
  const tag = `${machine}-${stem}`;
  return `<${tag} class="${ui({
    display: "flex",
    width: "full",
    minWidth: 0,
    flexDirection: "column",
    alignItems: "center",
  })}"></${tag}>`;
}


/**
 * Join the shipped sources into the one catalog both apps render.
 *
 * Throws — naming every offender — when the sources disagree about what
 * ships: a machine with examples but no registry row, a registry row with
 * no examples, a fixture with no contract, or an entry no unified group
 * files. Silence here is how a page disappears from one app.
 */
export function buildShippedCatalog(inputs: CatalogInputs): ShippedCatalog {
  const problems: string[] = [];
  const groupById = new Map(inputs.unifiedGroups.map((group) => [group.id, group]));

  const registryById = new Map(inputs.machines.map((machine) => [machine.id, machine]));
  for (const machine of inputs.machineExamples.keys()) {
    if (!registryById.has(machine)) {
      problems.push(`${machine}: examples ship but no MACHINES registry row`);
    }
  }
  for (const machine of inputs.machines) {
    const examples = inputs.machineExamples.get(machine.id);
    if (examples === undefined || examples.length === 0) {
      problems.push(`${machine.id}: registry row but no .spin examples`);
    }
    if (!groupById.has(machine.unified)) {
      problems.push(`${machine.id}: unified group "${machine.unified}" is not in the groups table`);
    }
  }

  // Primitive filing, resolved before entries are built: the unified
  // table's listing first, then the contract-category net.
  const listedGroupOf = new Map<string, string>();
  for (const group of inputs.unifiedGroups) {
    for (const member of group.members) {
      if (member.startsWith("component-")) continue;
      if (!listedGroupOf.has(member)) listedGroupOf.set(member, group.id);
    }
  }
  const primitiveGroupOf = (id: string): string | undefined => {
    const listed = listedGroupOf.get(id);
    if (listed !== undefined) return listed;
    const category = inputs.contracts[id]?.category;
    return category === undefined ? undefined : CATEGORY_GROUP[category];
  };

  const primitiveEntries: CatalogEntry[] = [];
  for (const fixture of Object.values(inputs.fixtures)) {
    const contract = inputs.contracts[fixture.id];
    if (contract === undefined) {
      problems.push(`${fixture.id}: fixture ships but no primitive contract`);
      continue;
    }
    const groupId = primitiveGroupOf(fixture.id);
    const group = groupId === undefined ? undefined : groupById.get(groupId);
    if (group === undefined) {
      problems.push(
        `${fixture.id}: fixture ships but no unified group files it` +
          (contract.category === undefined
            ? " (contract declares no category)"
            : ` (category "${contract.category}")`),
      );
      continue;
    }
    // The Dialog controller already renders the native element using this primitive.
    if (fixture.id === "dialog" && registryById.has("dialog")) continue;
    const native = registryById.has(fixture.id) ? NATIVE_NAMES[fixture.id] : undefined;
    const slug = native?.slug ?? fixture.id;
    primitiveEntries.push({
      key: `primitive:${fixture.id}`,
      kind: "primitive",
      id: fixture.id,
      title: native?.title ?? titleOf(fixture.id),
      note: fixture.note,
      ...(contract.icon !== undefined ? { icon: contract.icon } : {}),
      groupId: group.id,
      groupLabel: group.label,
      referenceHash: `${COMPONENT_ROUTE}${fixture.id}`,
      docsHref: `${COMPONENT_ROUTE}${slug}`,
      docsParam: slug,
      overlay: false,
      examples: fixture.rows.map((row) => ({
        name: row.name,
        html: row.html,
        ...(row.source !== undefined ? { source: row.source } : {}),
        ...(row.onLoad !== undefined || fixture.onLoad !== undefined
          ? { onLoad: row.onLoad ?? fixture.onLoad }
          : {}),
      })),
      thumbnailHtml: fixture.rows[0]?.html ?? "",
      tags: contract.tags,
      ...(contract.variants !== undefined ? { variants: contract.variants } : {}),
      ...(fixture.classes !== undefined ? { classes: fixture.classes } : {}),
      contractTokens: contract.component,
      ...(fixture.onLoad !== undefined ? { onLoad: fixture.onLoad } : {}),
    });
  }

  const machineEntries: CatalogEntry[] = [];
  for (const machine of inputs.machines) {
    // Named details cover exclusive disclosure in the gallery.
    if (machine.id === "accordion" && inputs.fixtures.details !== undefined) continue;
    const sources = inputs.machineExamples.get(machine.id) ?? [];
    const group = groupById.get(machine.unified);
    if (group === undefined) continue;
    const first = sources[0];
    machineEntries.push({
      key: `machine:${machine.id}`,
      kind: "machine",
      id: machine.id,
      title: titleOf(machine.id),
      note: "",
      icon: machine.icon,
      groupId: group.id,
      groupLabel: group.label,
      referenceHash: `${COMPONENT_ROUTE}component-${machine.id}`,
      docsHref: `${COMPONENT_ROUTE}${machine.id}`,
      docsParam: machine.id,
      overlay: OVERLAY_MACHINE_IDS[machine.id] === true,
      examples: sources.map((source) => {
        const onLoad = inputs.onLoadFor?.(machine.id, source.stem);
        return {
          name: titleOf(source.stem),
          stem: source.stem,
          html: mountedExampleHtml(machine.id, source.stem),
          ...(source.html !== undefined ? { source: source.html } : {}),
          ...(onLoad !== undefined ? { onLoad } : {}),
        };
      }),
      thumbnailHtml: first === undefined ? "" : mountedExampleHtml(machine.id, first.stem),
      exportName: machine.exportName,
      ...(machine.controller === true ? { controller: true } : {}),
    });
  }

  if (problems.length > 0) {
    throw new Error(
      `shipped catalog is incomplete:\n${problems.map((problem) => `  - ${problem}`).join("\n")}`,
    );
  }

  // Group order: the unified table's primitive listing, then net-filed
  // primitives in fixture order, then machines in registry order. A member
  // the table lists with no shipped fixture files nothing.
  const groups: CatalogGroup[] = inputs.unifiedGroups.map((group) => {
    const listed: CatalogEntry[] = [];
    for (const member of group.members) {
      if (member.startsWith("component-")) continue;
      const entry = primitiveEntries.find(
        (candidate) => candidate.id === member && candidate.groupId === group.id,
      );
      if (entry !== undefined) listed.push(entry);
    }
    const netFiled = primitiveEntries.filter(
      (entry) =>
        entry.groupId === group.id && !listed.includes(entry) && !listedGroupOf.has(entry.id),
    );
    const machines = machineEntries.filter((entry) => entry.groupId === group.id);
    return { id: group.id, label: group.label, entries: [...listed, ...netFiled, ...machines] };
  });

  const entries: readonly CatalogEntry[] = [...primitiveEntries, ...machineEntries];
  const byKey: Record<string, CatalogEntry> = Object.fromEntries(
    entries.map((entry) => [entry.key, entry]),
  );
  const byDocsParam = new Map<string, CatalogEntry>();
  const byReferenceSegment = new Map<string, CatalogEntry>();
  for (const entry of entries) {
    const previous = byDocsParam.get(entry.docsParam);
    if (previous !== undefined) {
      throw new Error(`${entry.docsHref} is claimed by ${previous.key} and ${entry.key}`);
    }
    byDocsParam.set(entry.docsParam, entry);
    byReferenceSegment.set(entry.referenceHash.slice(COMPONENT_ROUTE.length), entry);
  }
  const aliases = inputs.docsAliases ?? {};

  return {
    entries,
    primitives: primitiveEntries,
    machines: machineEntries,
    groups,
    byKey,
    docsEntryFor(param: string): CatalogEntry | undefined {
      return byDocsParam.get(param);
    },
    docsAliasFor(param: string): string | undefined {
      return aliases[param];
    },
    referenceEntryFor(segment: string): CatalogEntry | undefined {
      return byReferenceSegment.get(segment);
    },
    entryFor(kind: CatalogKind, id: string): CatalogEntry | undefined {
      return byKey[`${kind}:${id}`];
    },
  };
}
