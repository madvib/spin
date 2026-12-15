import { createMemo, createSignal, For, type JSX } from "solid-js";
import { A } from "@solidjs/router";
import { PageHeader, Section } from "@docs/ui/page-header.tsx";
import { ui } from "@spinjs/spinnaret/runtime";
import { field } from "minimal-ui/primitives";
import { tokens } from "minimal-ui/tokens";
import { propertyGroups } from "./property-groups.ts";

export default function Catalog(): JSX.Element {
  const [query, setQuery] = createSignal("");
  const filteredGroups = createMemo(() => {
    const term = query().trim().toLowerCase().replaceAll("-", "");
    if (term === "") return propertyGroups;
    return propertyGroups.flatMap((group) => {
      if (group.title.toLowerCase().includes(term)) return group;
      const properties = group.properties.filter((name) => name.toLowerCase().includes(term));
      return properties.length ? [{ ...group, properties }] : [];
    });
  });

  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader
        title="Utility Catalog"
        lede="Find a property to use in ui(). Search by CSS name, like background-color, or by its TypeScript spelling, backgroundColor."
      />
      <label class={ui({ display: "grid", gap: tokens.spacing[2], marginBottom: tokens.spacing[4] })}>
        Find a style property
        <input
          type="search"
          class={field()}
          value={query()}
          onInput={(event) => setQuery(event.currentTarget.value)}
          placeholder="Try gap, grid or background-color"
        />
      </label>
      <p class={ui({ maxWidth: tokens.prose.measure })}>
        For example, use <code>{'ui({ padding: tokens.spacing[3] })'}</code> to add space inside
        a container. Your editor suggests values for each property. See{" "}
        <A href="/docs/utilities/overview">Styling with ui()</A> for examples, or look up a
        value in the <A href="/docs/theme/reference">Token Reference</A>.
      </p>
      <For each={filteredGroups()} fallback={<p role="status">No matching properties. Try a shorter name or clear the search.</p>}>
        {(group) => (
          <Section id={group.id} title={group.title}>
            <p class={ui({ maxWidth: tokens.prose.measure, color: tokens.color.text_muted })}>{group.blurb}</p>
            <ul class={ui({ display: "flex", flexWrap: "wrap", gap: tokens.spacing[2], listStyleType: "none", padding: 0 })}>
              <For each={group.properties}>
                {(prop) => (
                  <li class={ui({ backgroundColor: tokens.color.surface_raised, borderRadius: tokens.radius.sm, paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1] })}>
                    <code class={ui({ textStyle: "code", overflowWrap: "anywhere" })}>{prop}</code>
                  </li>
                )}
              </For>
            </ul>
          </Section>
        )}
      </For>
    </main>
  );
}
