/** Token Reference: every group, role, and token renders from live theme data. */
import { createMemo, For } from "solid-js";
import type { JSX } from "solid-js";
import { A } from "@solidjs/router";
import { Chip, PageHeader, Section, languageDoc } from "@docs/ui/page-header.tsx";
import { PropList, type PropEntry } from "@docs/ui/prop-list.tsx";
import {
  elementGroups,
  elementTokens,
  FLOORS,
  groupTypes,
  namedTypeStyles,
  ROLES,
  schemaFacts,
  statedValue,
  tokenGroups,
  TYPES,
} from "../../../markdown/theme-docs.ts";
import {
  GROUP_DESCRIPTIONS,
  RESERVED_KEYS,
  ROLE_FAMILIES,
  TYPE_DESCRIPTIONS,
} from "./reference-data.ts";
import { cx, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";

const CARD_CLASS = ui({
  display: "flex",
  flexDirection: "column",
  borderRadius: tokens.radius.md,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.surface_raised,
});

export default function ThemesReference(): JSX.Element {
  const schema = schemaFacts();
  const requiredGroups = new Set(schema.requiredGroups);
  const groups = tokenGroups();
  const doc = createMemo(() => languageDoc() as Record<string, unknown>);

  const floorsByRole = new Map<string, (typeof FLOORS)[number][]>();
  for (const floor of FLOORS) {
    const list = floorsByRole.get(floor.fg) ?? [];
    list.push(floor);
    floorsByRole.set(floor.fg, list);
  }

  const groupEntries: readonly PropEntry[] = groups.map((group) => {
    const types = groupTypes(group);
    return {
      name: group,
      badge: requiredGroups.has(group) ? "required" : "optional",
      description: GROUP_DESCRIPTIONS[group] ?? `${group} token group.`,
      ...(types.length > 0 ? { detail: `$type: ${types.join(" | ")}` } : {}),
    };
  });

  const typeEntries: readonly PropEntry[] = TYPES.map((type) => ({
    name: type,
    description: TYPE_DESCRIPTIONS[type] ?? "Token value type.",
  }));

  const rolesFor = (family: (typeof ROLE_FAMILIES)[number]): readonly PropEntry[] =>
    ROLES.filter((role) => family.match(role.path)).map((role) => {
      const floors = floorsByRole.get(role.path) ?? [];
      const defaultValue = statedValue(doc(), role.path);
      return {
        name: role.path,
        badge: role.type,
        ...(defaultValue === undefined ? {} : { defaultValue }),
        description: role.doc,
        ...(floors.length === 0
          ? {}
          : {
              detail: `Contrast floor: ${floors
                .map((floor) => `${floor.min}:1 on ${floor.bg}`)
                .join(" · ")}`,
            }),
      };
    });

  const styles = createMemo(() => namedTypeStyles(doc()));
  const styleEntries = createMemo<readonly PropEntry[]>(() =>
    styles().map((style) => ({
      name: style.path,
      badge: "style",
      description: `${style.description} Use textStyle: "${style.name}".`,
    })),
  );

  const elements = createMemo(() => elementGroups(doc()));

  return (
    <main class={ui({ display: "flex", flexDirection: "column" })}>
      <PageHeader
        title="Token Reference"
        lede="Reference for theme groups, required roles, named type styles and per-element tokens."
      />

      <Section id="grammar" title="Document keys and token types">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          A Spin theme is a W3C DTCG JSON document. Any object with a{" "}
          <code class={ui({ textStyle: "code" })}>$value</code> property is a token leaf; any
          other object is a group. A token’s dotted path becomes its CSS custom property with
          dots replaced by hyphens (<code class={ui({ textStyle: "code" })}>color.surface-raised</code>{" "}
          → <code class={ui({ textStyle: "code" })}>--color-surface-raised</code>).
        </p>
        <PropList items={RESERVED_KEYS} />

        <h3 id="token-types" class={ui({ textStyle: "heading" })}>
          Supported $type values ({TYPES.length})
        </h3>
        <div
          class={ui({
            marginTop: tokens.spacing[3],
            display: "grid",
            gridTemplateColumns: { base: 1, sm: 2 },
            gap: tokens.spacing[2],
          })}
        >
          <For each={typeEntries}>
            {(entry) => (
              <div class={cx(CARD_CLASS, ui({ gap: tokens.spacing[1], padding: tokens.spacing[3] }))}>
                <span class={ui({ textStyle: "code" })}>{entry.name}</span>
                <span class={ui({ textStyle: "caption" })}>{entry.description}</span>
              </div>
            )}
          </For>
        </div>
      </Section>

      <Section id="groups" title="Core token groups">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          The shipped themes and schema define {groups.length} top-level token groups. The schema
          marks {schema.requiredGroups.length} required; the rest are optional or supplied by
          fallbacks:
        </p>
        <PropList items={groupEntries} />
      </Section>

      <Section id="roles" title="Required roles by family">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Every design language declares these {ROLES.length} required roles. Default values
          shown below are read from the active design language; a brand can override any of them.
        </p>
        <For each={ROLE_FAMILIES}>
          {(family) => (
            <div
              class={ui({
                marginTop: tokens.spacing[6],
                display: "flex",
                flexDirection: "column",
                gap: tokens.spacing[2],
              })}
            >
              <h3 id={family.id}>{family.title}</h3>
              <PropList items={rolesFor(family)} />
            </div>
          )}
        </For>
      </Section>

      <Section id="styles" title="Named type styles">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          Use <code>textStyle</code> to set the font family, size, weight, letter spacing and line
          height together. This list shows the {styles().length} styles in the active language.
          See them in context in the <A href="/docs/theme/long-form">long-form content guide</A>.
        </p>
        <PropList items={styleEntries()} />
      </Section>

      <Section id="element-tokens" title="Per-element token reference">
        <p class={ui({ maxWidth: tokens.prose.measure })}>
          These groups sit below the shared scales and tune one element or primitive. Element
          roles such as <code class={ui({ textStyle: "code" })}>element.h1.type</code> point at
          named type styles; component tokens such as{" "}
          <code class={ui({ textStyle: "code" })}>badge.edge</code> and{" "}
          <code class={ui({ textStyle: "code" })}>card.padding</code> adjust one control. Values
          come from the resolved design language and can be overridden in a brand’s{" "}
          <code class={ui({ textStyle: "code" })}>tokens.json</code>; see{" "}
          <A href="/docs/theme/customization#elements">Theme Files</A>.
        </p>
        <div
          class={ui({
            marginTop: tokens.spacing[3],
            display: "grid",
            gridTemplateColumns: { base: 1, md: 2 },
            gap: tokens.spacing[3],
          })}
        >
          <For each={elements()}>
            {(group) => (
              <div class={cx(CARD_CLASS, ui({ gap: tokens.spacing[2], padding: tokens.spacing[4] }))}>
                <div
                  class={ui({
                    display: "flex",
                    alignItems: "baseline",
                    justifyContent: "between",
                    gap: tokens.spacing[2],
                  })}
                >
                  <span class={ui({ textStyle: "code" })}>{group}</span>
                  <span class={ui({ textStyle: "caption" })}>
                    {elementTokens(group, doc()).length} tokens
                  </span>
                </div>
                <div class={ui({ display: "flex", flexWrap: "wrap", gap: tokens.spacing[1] })}>
                  <For each={elementTokens(group, doc())}>
                    {(token) => (
                      <Chip>
                        {token.path}: {token.type}
                      </Chip>
                    )}
                  </For>
                </div>
              </div>
            )}
          </For>
        </div>
      </Section>
    </main>
  );
}
