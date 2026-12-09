/** The component gallery: every primitive and machine, grouped by purpose. */

import { createEffect, createMemo, createSignal, For, Match, Switch } from "solid-js";
import { A, useLocation } from "@solidjs/router";
import { COMPONENT_ICONS } from "@spinjs/components";
import { primitiveElements } from "@spinjs/primitives/catalog";
import { displayComponentName, unifiedComponentGroups } from "../../lib/primitives.ts";
import { library } from "../../lib/store.ts";
import { Marker } from "../../components/Concern.tsx";
import { WorkbenchShell } from "../../components/WorkbenchShell.tsx";
import { ComponentNav } from "../components.tsx";
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";

const ICONS: Readonly<Record<string, string>> = Object.fromEntries([
  ...primitiveElements().map((element) => [element.name, element.icon] as const),
  ...Object.entries(COMPONENT_ICONS).map(([name, icon]) => [`component-${name}`, icon] as const),
]);

const FILTERS: ReadonlyArray<{
  readonly value: "all" | "css" | "spin";
  readonly label: string;
}> = [
  { value: "all", label: "All" },
  { value: "css", label: "CSS Primitives" },
  { value: "spin", label: ".spin Components" },
];

const PILL =
  "bare inline-flex h-7 items-center rounded-full px-3 type-caption text-muted transition-colors hover:bg-surface aria-pressed:bg-surface-sunken aria-pressed:text-primary";

function parseKind(search: string): "all" | "css" | "spin" {
  const kind = new URLSearchParams(search).get("kind");
  if (kind === "css" || kind === "primitive") return "css";
  if (kind === "spin" || kind === "machine") return "spin";
  return "all";
}

export default function ComponentsIndex() {
  const location = useLocation();
  const [kind, setKind] = createSignal<"all" | "css" | "spin">(parseKind(location.search));
  createEffect(() => setKind(parseKind(location.search)));

  const pickKind = (next: "all" | "css" | "spin"): void => {
    setKind(next);
    const url = new URL(window.location.href);
    if (next === "all") url.searchParams.delete("kind");
    else url.searchParams.set("kind", next);
    window.history.replaceState(null, "", url);
  };

  const groups = createMemo(() => {
    const all = library() ?? [];
    const byName = new Map(all.map((component) => [component.name, component] as const));
    return unifiedComponentGroups(all, kind(), "", ICONS).map((group) => ({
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
            Every CSS primitive and .spin component in the library. Pick one to inspect its
            variants, specimens, and tokens.
          </p>
        </header>
        <div
          class={ui({
            display: "flex",
            alignItems: "center",
            gap: tokens.spacing[2],
            flexWrap: "wrap",
          })}
          role="group"
          aria-label="Component kind"
        >
          <For each={FILTERS}>
            {(filter) => (
              <button
                type="button"
                class={PILL}
                aria-pressed={kind() === filter.value}
                onClick={() => pickKind(filter.value)}
              >
                {filter.label}
              </button>
            )}
          </For>
        </div>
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
                            href={`/components/${encodeURIComponent(row.name)}`}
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
                                class={`${row.icon} icon-md shrink-0 text-primary`}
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
                                      ? row.component.updateAvailable
                                        ? "update"
                                        : "copied"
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
          <Match when={library() === undefined}>
            <p class={ui({ color: tokens.color.text_muted })}>loading…</p>
          </Match>
          <Match when={(library() ?? []).length === 0}>
            <p class={ui({ color: tokens.color.text_muted })}>No components. Is the API running?</p>
          </Match>
        </Switch>
      </div>
    </WorkbenchShell>
  );
}
