/** The component gallery: every primitive and machine, grouped by purpose. */

import { createMemo, For, Match, Switch } from "solid-js";
import { A, useLocation } from "@solidjs/router";
import { COMPONENT_ICONS } from "@spinjs/components";
import { primitiveElements } from "@spinjs/primitives/catalog";
import { componentHref, componentScope, displayComponentName, unifiedComponentGroups } from "../../lib/primitives.ts";
import { library } from "../../lib/store.ts";
import { Marker } from "../../components/Concern.tsx";
import { WorkbenchShell } from "../../components/WorkbenchShell.tsx";
import { componentKind, ComponentNav } from "../components.tsx";
import { cx, em, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "spin/tokens";

const ICONS: Readonly<Record<string, string>> = Object.fromEntries([
  ...primitiveElements().map((element) => [element.name, element.icon] as const),
  ...Object.entries(COMPONENT_ICONS).map(([name, icon]) => [`component-${name}`, icon] as const),
]);

export default function ComponentsIndex() {
  const location = useLocation();
  const scope = () => componentScope(location.search);
  const inventory = () => library(scope());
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
      <div
        class={ui({
          display: "flex",
          flexDirection: "column",
          gap: tokens.spacing[8],
          minWidth: 0,
        })}
      >
        <header class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}>
          <h1 class={ui({ textStyle: "display" })}>Components</h1>
          <p class={ui({ maxWidth: tokens.breakpoint.md, color: tokens.color.text_muted })}>
            {inventory()?.[0]?.disconnected === true
              ? "Curated demo specimens."
              : scope() === "project"
                ? "Primitives and .spin components adopted or authored by this design system."
                : "Shipped primitives and .spin recipes available to adopt."}
          </p>
        </header>
        <Switch
          fallback={
            <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[8] })}>
              <For each={groups()}>
                {(group) => (
                  <section
                    class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}
                    aria-label={group.label}
                  >
                    <h2
                      class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] })}
                    >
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
                            <span
                              class={ui({
                                display: "flex",
                                alignItems: "center",
                                gap: tokens.spacing[2],
                              })}
                            >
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
                              <span>
                                {row.component?.kind === "spin"
                                  ? row.component.source === "project"
                                    ? "project"
                                    : "spin"
                                  : row.component?.origin === "custom"
                                    ? "project css"
                                    : row.component?.origin === "copied"
                                      ? "copied"
                                      : "css"}
                              </span>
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
            <p class={ui({ color: tokens.color.text_muted })}>loading…</p>
          </Match>
          <Match when={inventory()?.length === 0}>
            <p class={ui({ color: tokens.color.text_muted })}>
              {scope() === "project" ? "No components adopted by this project." : "No library components available."}
            </p>
          </Match>
        </Switch>
      </div>
    </WorkbenchShell>
  );
}
