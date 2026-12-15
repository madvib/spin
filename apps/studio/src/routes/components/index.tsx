/** The component gallery: every primitive and machine, grouped by purpose. */

import { createMemo, For, Match, Switch } from "solid-js";
import { A, useLocation } from "@solidjs/router";
import { COMPONENT_ICONS } from "@spinjs/runtime";
import { primitiveElements } from "@spinjs/primitives/catalog";
import { componentHref, componentScope, displayComponentName, type RpcComponent, unifiedComponentGroups } from "../../lib/primitives.ts";
import { library } from "../../lib/store.ts";
import { Marker } from "../../components/Concern.tsx";
import { WorkbenchShell } from "../../components/WorkbenchShell.tsx";
import { componentKind, ComponentNav } from "../components.tsx";
import { cx, em, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "studio-ui/tokens";

const ICONS: Readonly<Record<string, string>> = Object.fromEntries([
  ...primitiveElements().map((element) => [element.name, element.icon] as const),
  ...Object.entries(COMPONENT_ICONS).map(([name, icon]) => [`component-${name}`, icon] as const),
]);

const COLUMN = ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] });
const COLUMN_LG = ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[8] });
const ROW = ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] });
const MUTED = ui({ color: tokens.color.text_muted });

function provenance(component: RpcComponent | undefined): string {
  if (component?.kind === "spin") return component.source === "project" ? "project" : "spin";
  if (component?.origin === "custom") return "project primitive";
  if (component?.origin === "copied") return "copied";
  return "primitive";
}

export default function ComponentsIndex() {
  const location = useLocation();
  const scope = createMemo(() => componentScope(location.search));
  const inventory = createMemo(() => library(scope()));
  const groups = createMemo(() => {
    const all = inventory() ?? [];
    const byName = new Map(all.map((component) => [component.name, component] as const));
    return unifiedComponentGroups(all, componentKind(location.search), "", ICONS).map((group) => ({
      label: group.label,
      rows: group.rows.map((row) => ({
        ...row,
        component: byName.get(row.name),
      })),
    }));
  });

  return (
    <WorkbenchShell left={<ComponentNav />} leftTitle="Components" defaultRightOpen={false}>
      <div class={cx(COLUMN_LG, ui({ minWidth: 0 }))}>
        <header class={COLUMN}>
          <h1 class={ui({ textStyle: "display" })}>Components</h1>
          <p class={cx(MUTED, ui({ maxWidth: tokens.breakpoint.md }))}>
            {inventory()?.[0]?.disconnected === true
              ? "Curated demo specimens."
              : scope() === "project"
                ? "Primitives and .spin components adopted or authored by this design system."
                : "Shipped primitives and .spin recipes available to adopt."}
          </p>
        </header>
        <Switch
          fallback={
            <div class={COLUMN_LG}>
              <For each={groups()}>
                {(group) => (
                  <section class={COLUMN} aria-label={group.label}>
                    <h2 class={ROW}>
                      <Marker />
                      <span>{group.label}</span>
                    </h2>
                    <div
                      class={ui({
                        display: "grid",
                        gap: tokens.spacing[4],
                        gridTemplateColumns: { sm: 2, lg: 3 },
                      })}
                    >
                      <For each={group.rows}>
                        {(row) => (
                          <A
                            href={componentHref(row.name, scope())}
                            class={ui({
                              display: "flex",
                              flexDirection: "column",
                              gap: tokens.spacing[2],
                              borderRadius: tokens.radius.lg,
                              borderWidth: tokens.border.width,
                              borderStyle: "solid",
                              borderColor: tokens.color.border,
                              backgroundColor: tokens.color.surface_raised,
                              padding: tokens.spacing[4],
                              textDecorationLine: "none",
                              states: { hover: { borderColor: tokens.color.primary } },
                            })}
                          >
                            <span class={ROW}>
                              <i
                                class={cx(
                                  row.icon,
                                  ui({
                                    display: "inline-block",
                                    verticalAlign: em(-0.125),
                                    fontSize: tokens.icon.md,
                                    flexShrink: 0,
                                    color: tokens.color.primary,
                                  }),
                                )}
                                aria-hidden="true"
                              />
                              <strong class={ui({ textTransform: "capitalize" })}>
                                {displayComponentName(row.name)}
                              </strong>
                            </span>
                            <span
                              class={ui({
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "between",
                                textStyle: "caption",
                                color: tokens.color.text_muted,
                              })}
                            >
                              <span>{row.component?.examples?.rows.length ?? 0} examples</span>
                              <span>{provenance(row.component)}</span>
                            </span>
                          </A>
                        )}
                      </For>
                    </div>
                  </section>
                )}
              </For>
            </div>
          }
        >
          <Match when={inventory() === undefined}>
            <p class={MUTED}>loading…</p>
          </Match>
          <Match when={inventory()?.length === 0}>
            <p class={MUTED}>
              {scope() === "project" ? "No components adopted by this project." : "No library components available."}
            </p>
          </Match>
        </Switch>
      </div>
    </WorkbenchShell>
  );
}
