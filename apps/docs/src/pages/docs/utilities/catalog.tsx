import { createMemo, createSignal, For, Show, type JSX } from "solid-js";
import { A } from "@solidjs/router";
import { PageHeader, Section } from "@docs/ui/page-header.tsx";
import { PropList, type PropEntry } from "@docs/ui/prop-list.tsx";
import { button, field } from "minimal-ui/primitives";
import { tokens } from "minimal-ui/tokens";
import { ui } from "@spinjs/spinnaret/runtime";
import {
  CATALOG_INTRO,
  normalizeCatalogQuery,
  PRIMITIVE_ONLY_NOTE,
  PROPERTY_NOTES,
  propertyGroups,
  RESPONSIVE_NOTE,
  STATE_KEYS,
  STYLE_CONTROLS,
  STYLE_CONTROLS_INTRO,
  type InlinePart,
  type PropertyGroup,
  type StyleControl,
} from "./property-groups.ts";

const INTRO_CLASS = ui({ maxWidth: tokens.prose.measure, marginBottom: tokens.spacing[4] });
const PROSE_CLASS = ui({ maxWidth: tokens.prose.measure });
const MUTED_PROSE_CLASS = ui({ maxWidth: tokens.prose.measure, color: tokens.color.text_muted });
const CHIP_LIST_CLASS = ui({
  display: "flex",
  flexWrap: "wrap",
  gap: tokens.spacing[2],
  listStyleType: "none",
  margin: 0,
  padding: 0,
});
const CHIP_CLASS = ui({
  display: "inline-flex",
  flexWrap: "wrap",
  alignItems: "baseline",
  gap: tokens.spacing[2],
  maxWidth: "100%",
  backgroundColor: tokens.color.surface_raised,
  borderRadius: tokens.radius.sm,
  paddingInline: tokens.spacing[2],
  paddingBlock: tokens.spacing[1],
});
const CODE_CLASS = ui({ textStyle: "code", overflowWrap: "anywhere" });
const NOTE_CLASS = ui({ textStyle: "caption", color: tokens.color.text_muted });

interface FilteredGroup {
  readonly group: PropertyGroup;
  readonly properties: readonly string[];
}

interface FilteredCatalog {
  readonly groups: readonly FilteredGroup[];
  readonly controls: boolean;
}

const TOTAL_PROPERTIES = propertyGroups.reduce((total, group) => total + group.properties.length, 0);
const CONTROL_TERMS = STYLE_CONTROLS.flatMap((control) => [control.name, ...control.keywords]).map(
  normalizeCatalogQuery,
);

function matchesControls(term: string): boolean {
  return CONTROL_TERMS.some((candidate) => candidate.includes(term));
}

function filterCatalog(rawQuery: string): FilteredCatalog {
  const term = normalizeCatalogQuery(rawQuery);
  if (term === "") {
    return {
      groups: propertyGroups.map((group) => ({ group, properties: group.properties })),
      controls: true,
    };
  }
  const groups = propertyGroups.flatMap((group) => {
    if (normalizeCatalogQuery(group.title).includes(term)) {
      return [{ group, properties: group.properties }];
    }
    const properties = group.properties.filter((property) =>
      normalizeCatalogQuery(property).includes(term)
    );
    return properties.length > 0 ? [{ group, properties }] : [];
  });
  return { groups, controls: matchesControls(term) };
}

function InlineParts(props: { readonly parts: readonly InlinePart[] }): JSX.Element {
  return (
    <For each={props.parts}>
      {(part) =>
        typeof part === "string"
          ? part
          : "code" in part
            ? <code>{part.code}</code>
            : <A href={part.href}>{part.label}</A>}
    </For>
  );
}

function PropertyChip(props: { readonly name: string }): JSX.Element {
  const note = () => PROPERTY_NOTES[props.name];
  return (
    <li class={CHIP_CLASS}>
      <code class={CODE_CLASS}>{props.name}</code>
      <Show when={note()}>
        {(parts) => (
          <span class={NOTE_CLASS}>
            <InlineParts parts={parts()} />
          </span>
        )}
      </Show>
    </li>
  );
}

function controlEntries(): readonly PropEntry[] {
  return STYLE_CONTROLS.map((control: StyleControl) => ({
    name: control.name,
    badge: "control",
    description: <InlineParts parts={control.description} />,
    detail: control.example,
  }));
}

export default function Catalog(): JSX.Element {
  const [query, setQuery] = createSignal("");
  const filtered = createMemo(() => filterCatalog(query()));
  const summary = createMemo(() => {
    const raw = query().trim();
    if (raw === "") {
      return `${TOTAL_PROPERTIES} CSS properties in ${propertyGroups.length} groups, plus ${STYLE_CONTROLS.length} style controls.`;
    }
    const result = filtered();
    const count = result.groups.reduce((total, entry) => total + entry.properties.length, 0);
    if (!result.controls && count === 0) {
      return "No matching properties or keys. Try a shorter name or a CSS spelling, such as background-color.";
    }
    const parts: string[] = [];
    if (result.controls) parts.push("Style controls");
    if (count > 0) parts.push(`${count} ${count === 1 ? "property" : "properties"}`);
    return `Matches for “${raw}”: ${parts.join(" and ")}.`;
  });

  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader
        title="Utility Catalog"
        lede="The properties and keys ui() accepts, grouped by what they affect. Search by CSS or TypeScript spelling."
      />
      <p class={INTRO_CLASS}>
        <InlineParts parts={CATALOG_INTRO} />
      </p>
      <div
        class={ui({
          display: "grid",
          gap: tokens.spacing[2],
          maxWidth: tokens.prose.measure,
          marginBottom: tokens.spacing[4],
        })}
      >
        <label class={ui({ display: "grid", gap: tokens.spacing[2] })}>
          Find a property or key
          <input
            type="search"
            class={field()}
            value={query()}
            onInput={(event) => setQuery(event.currentTarget.value)}
            placeholder="Try gap, background-color, textStyle or hover"
          />
        </label>
        <div
          class={ui({
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "between",
            gap: tokens.spacing[2],
          })}
        >
          <p
            role="status"
            class={ui({
              flex: 1,
              minWidth: 0,
              textStyle: "body-sm",
              color: tokens.color.text_muted,
            })}
          >
            {summary()}
          </p>
          <Show when={query().trim() !== ""}>
            <button
              type="button"
              class={button({ tone: "subtle", size: "xs" })}
              onClick={() => setQuery("")}
            >
              Clear search
            </button>
          </Show>
        </div>
      </div>

      <Show when={filtered().controls}>
        <Section id="controls" title="Style controls">
          <p class={MUTED_PROSE_CLASS}>
            <InlineParts parts={STYLE_CONTROLS_INTRO} />
          </p>
          <PropList items={controlEntries()} />
          <h3 id="state-keys" class={ui({ textStyle: "heading" })}>State keys</h3>
          <p class={PROSE_CLASS}>
            Put these keys under <code>states</code>. Each state accepts the same property names as
            the top level, plus <code>textStyle</code>.
          </p>
          <ul class={CHIP_LIST_CLASS}>
            <For each={STATE_KEYS}>
              {(key) => (
                <li class={CHIP_CLASS}>
                  <code class={CODE_CLASS}>{key}</code>
                </li>
              )}
            </For>
          </ul>
          <p class={PROSE_CLASS}>
            <InlineParts parts={RESPONSIVE_NOTE} />
          </p>
          <p class={PROSE_CLASS}>
            <InlineParts parts={PRIMITIVE_ONLY_NOTE} />
          </p>
        </Section>
      </Show>

      <For each={filtered().groups}>
        {(entry) => (
          <Section id={entry.group.id} title={entry.group.title}>
            <p class={MUTED_PROSE_CLASS}>
              <InlineParts parts={entry.group.blurb} />
            </p>
            <ul class={CHIP_LIST_CLASS}>
              <For each={entry.properties}>
                {(property) => <PropertyChip name={property} />}
              </For>
            </ul>
          </Section>
        )}
      </For>
    </main>
  );
}
