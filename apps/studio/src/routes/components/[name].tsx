/**
 * One component, read rather than described.
 *
 * This page replaces four hand-written pages that each spelled their own
 * markup: the studio's button page contained `<button class="secondary">
 * Cancel</button>` typed by hand while `button.examples.ts` was shipping the
 * same control as data. Nothing here is a copy — the label, the note, and the
 * markup all arrive from `primitives.list`, so a change to a component's
 * examples is a change this page renders. The component tokens come from
 * `primitives.contract`: what the manifest says the component starts at, so a
 * theme that has never spelled `button.shadow` meets the token HERE, on the
 * component that spends it, and can create it scaffolded as authored.
 *
 * The markup is set with `innerHTML` because it is sourced markup the studio
 * is asked to render, not markup it writes. The daemon is the only thing that
 * produces it, and the same markup is registered with it so the stylesheet is
 * generated for what is actually on screen.
 *
 * EVERY SECTION OWNS ITS SWITCH, and the switch sits in the section's own
 * header. A reader who wants the markup of the fourth example should not
 * have to scroll back up to a control that governs the whole page, and two
 * sections must be able to show different things at once — so the state
 * belongs to the section, not to the page. The copy is the same way round: it
 * belongs to the code it copies, so it is part of the code block and appears
 * only while that block is on screen.
 */

import {
  createEffect,
  createMemo,
  createResource,
  createSignal,
  For,
  onCleanup,
  Show,
} from "solid-js";
import { useParams } from "@solidjs/router";
import "@spinjs/components/examples";
import {
  copyComponentExample,
  displayComponentName,
  primitivesContract,
  type RpcExample,
} from "../../lib/primitives.ts";
import {
  activeMode,
  library,
  registerMarkup,
  themeText,
} from "../../lib/store.ts";
import { createToken, editToken, upsertToken } from "../../lib/editing.ts";
import { analyzeTheme } from "../../lib/theme.ts";
import {
  referenceTargets,
  styleGroups,
  tokenRowAt,
  typeTarget,
} from "../../lib/tokens.ts";
import { measure } from "../../lib/scale.ts";
import { Specimen } from "@spinjs/kit";
import TokenRow from "../../components/demos/TokenRow.tsx";
import StudioSelect from "../../components/StudioSelect.tsx";
import { Badge } from "../../components/Concern.tsx";

const NARROW_COMPONENTS = new Set([
  "component-mode-picker",
]);

const OVERLAY_COMPONENTS = new Set([
  "component-cascade-select",
  "component-color-picker",
  "component-combobox",
  "component-date-picker",
  "component-hover-card",
  "component-menu",
  "component-navigation-menu",
  "component-popover",
  "component-select",
  "component-tooltip",
]);
/**
 * One fixture: the specimen, or the markup that produced it.
 *
 * The two occupy the same place and only one of them is THERE: a section is
 * as tall as what it shows. The panel used to hold the room for both views,
 * so every specimen sat in a box with a hole under it as deep as the longest
 * block on the page. Switching views now changes the section's height, which
 * is what a section that shows one thing at a time does.
 */
function ExampleSection(props: {
  readonly row: RpcExample;
  readonly onLoad?: string;
  readonly componentName?: string;
}) {
  // The section's own view switch lives in the kit specimen: one row, one
  // switch, shared with the reference and docs pages. What stays here is
  // the studio's own: copying the example into the project, which is daemon
  // knowledge the kit must never carry.
  const [copiedFile, setCopiedFile] = createSignal<string | null>(null);
  const isNarrow = () =>
    !props.row.html.trimStart().startsWith("<header") &&
    props.componentName !== undefined &&
    NARROW_COMPONENTS.has(props.componentName);
  const isOverlay = () =>
    props.componentName !== undefined &&
    OVERLAY_COMPONENTS.has(props.componentName);
  const stageMeasure = () =>
    isNarrow() && !isOverlay()
      ? "mx-auto flex w-full max-w-md flex-col items-center"
      : "w-full";
  const overlayClass = () =>
    isOverlay() ? "flex flex-col items-stretch justify-start pt-2" : "";
  const copyExample = async (): Promise<void> => {
    if (props.componentName === undefined || props.row.stem === undefined) {
      return;
    }
    const result = await copyComponentExample(
      props.componentName,
      props.row.stem,
    );
    if (result.error === null && result.tag !== null) {
      setCopiedFile(`<${result.tag}>`);
    }
  };
  return (
    <Specimen
      name={props.row.name}
      html={props.row.mountHtml ?? props.row.html}
      source={props.row.html}
      onLoad={props.row.onLoad ?? props.onLoad}
      stage={`${stageMeasure()} ${overlayClass()}`.trim()} stagePreview={true}
      stageStyle={isOverlay() ? { "min-height": "14rem" } : undefined}
      overlay={isOverlay()}
      panelClass="w-full"
      actions={
        <Show when={props.row.stem !== undefined}>
          <button
            type="button"
            class="secondary s-sm min-h-0 cursor-pointer type-caption hover:border-primary"
            onClick={() => void copyExample()}
          >
            {copiedFile() ?? "copy to project"}
          </button>
        </Show>
      }
    />
  );
}

export default function ComponentPage() {
  const params = useParams();
  // The contract carries what the list does not: the component tokens this
  // component declares, as the manifest authors them.
  const [contract] = createResource(
    () => params.name,
    (name) => primitivesContract(name),
  );
  // A memo, not a const: the resource resolves after first render, and a
  // const would snapshot `undefined` and never move. The memo re-derives when
  // the list lands, and the early return below still narrows it.
  const found = createMemo(() =>
    library()?.find(
      (c) => c.name === params.name || c.name === `component-${params.name}`,
    )
  );
  const rows = () => found()?.examples?.rows ?? [];
  const [showApi, setShowApi] = createSignal(false);
  const [showClasses, setShowClasses] = createSignal(false);

  /**
   * Uno reads source text, which is how the chrome gets its CSS — but the
   * primitives here arrive from the daemon at runtime and are never written
   * in a file the scanner can see. Registering the rendered markup is what
   * makes the daemon generate for what is actually on screen. One route
   * writes at a time, so the markup goes back to nothing on unmount.
   */
  createEffect(() => {
    registerMarkup(rows().map((row) => row.html).join("\n"));
  });
  onCleanup(() => registerMarkup(""));
  /**
   * Each declared component token with the theme's own word for it, or
   * nothing where the theme is missing the path — which is the row that
   * offers creation, scaffolded from the manifest's own value. A ref
   * re-derives: an edit or a creation writes the document, and the row that
   * was a Create button comes back as the control that edits it.
   */
  const declaredTokens = createMemo(() => contract()?.component ?? []);
  const parsedTree = createMemo(() => analyzeTheme(themeText()).tree);

  const typeAliasPaths = createMemo(() => {
    const tree = parsedTree();
    const comp = found();
    if (tree === undefined || comp === undefined) return [];
    const prefix = `${comp.name}.`;
    return referenceTargets(tree).filter((path) => path.startsWith(prefix));
  });
  const rootTypePaths = createMemo(() =>
    typeAliasPaths().filter((path) => path.split(".").length <= 2)
  );
  const variantTypePaths = createMemo(() =>
    typeAliasPaths().filter((path) => path.split(".").length > 2)
  );
  const styleNames = createMemo(() => {
    const tree = parsedTree();
    return tree === undefined ? [] : styleGroups(tree).map((group) => group.name);
  });
  // A component token's slider ceiling is its FAMILY's — icon.sm beside
  // icon.md and icon.lg — so siblings share one track the way a scale's
  // steps do. Alone, the control takes headroom of its own. A family is
  // same-root and same-KIND: `icon.sm` is a length and `icon.md` a
  // length beside it, and letting one rule the other's ceiling
  // turned a hundredth of an em into a seventy-five-em track.
  const siblingsFor = (path: string): readonly string[] | undefined => {
    const tree = parsedTree();
    if (tree === undefined) return undefined;
    const root = path.split(".")[0];
    const own = tokenRowAt(tree, path, activeMode());
    const kind = own === undefined ? undefined : measure(own.value)?.kind;
    if (kind === undefined) return undefined;
    const values: string[] = [];
    for (const entry of declaredTokens()) {
      if (entry.path.split(".")[0] !== root) continue;
      const row = tokenRowAt(tree, entry.path, activeMode());
      if (row !== undefined && measure(row.value)?.kind === kind) {
        values.push(row.value);
      }
    }
    return values.length > 1 ? values : undefined;
  };

  const classRowsFor = (
    component: NonNullable<ReturnType<typeof found>>,
  ): readonly { name: string; kind: string; description: string }[] => {
    if (
      component.kind === "primitive" &&
      component.examples?.classes !== undefined &&
      component.examples.classes.length > 0
    ) {
      return component.examples.classes;
    }
    // No curated rows: list the tags and stop. Guessing Color/Style/Size
    // from variant names produced filler ("Style class for Details") that
    // reads as documentation but documents nothing.
    const label = displayComponentName(component.name);
    return component.tags
      .filter((tag) => {
        if (component.name === "button" && tag === "span") return false;
        if (
          component.name === "breadcrumbs" &&
          (tag === "a" || tag === "li")
        ) {
          return false;
        }
        return true;
      })
      .map((tag) => ({
        name: `<${tag}>`,
        kind: "Component",
        description:
          component.kind === "machine"
            ? `Custom element host for the ${label} component`
            : `Base HTML element styled by the ${label} primitive`,
      }));
  };
  return (
    <div class="min-h-0 min-w-0 flex-1 overflow-y-auto p-4">
      <Show
        when={found()}
        keyed
        fallback={
          <Show
            when={library() !== undefined}
            fallback={
              <div>
                <h1 class="capitalize">{params.name}</h1>
                <p class="text-muted">Loading…</p>
              </div>
            }
          >
            <p>
              No component named <code>{params.name}</code>.
            </p>
          </Show>
        }
      >
        {(component) => (
          <div>
            <header class="mb-4 flex flex-wrap items-start justify-between gap-4">
              <div class="min-w-0 stack-xs">
                <h1 class="capitalize">
                  {displayComponentName(component.name)}
                </h1>
                <Show
                  when={
                    component.kind !== "machine" &&
                    Boolean(component.examples?.note)
                  }
                >
                  <p class="max-w-screen-md text-muted">
                    {component.examples?.note}
                  </p>
                </Show>
              </div>
              <div class="flex shrink-0 items-center gap-2">
                <Show
                  when={component.kind === "machine" &&
                    component.manifest !== undefined}
                >
                  <button
                    type="button"
                    class={`bare min-h-0 cursor-pointer px-2 py-1 normal-case shadow-none hover:border-primary ${
                      showApi()
                        ? "border-transparent bg-primary text-on-primary"
                        : "border bg-surface-raised"
                    }`}
                    onClick={() => setShowApi((v) => !v)}
                  >
                    {showApi() ? "hide api" : "api"}
                  </button>
                </Show>
                <Show when={classRowsFor(component).length > 0}>
                  <button
                    type="button"
                    class={`bare min-h-0 cursor-pointer px-2 py-1 normal-case shadow-none hover:border-primary ${
                      showClasses()
                        ? "border-transparent bg-primary text-on-primary"
                        : "border bg-surface-raised"
                    }`}
                    onClick={() => setShowClasses((v) => !v)}
                  >
                    {showClasses() ? "hide" : "classes & tags"}
                  </button>
                </Show>
                <badge class="shrink-0">
                  {rows().length} examples
                </badge>
              </div>
            </header>

            <Show when={showClasses() && classRowsFor(component).length > 0}>
              <div
                data-studio-chrome=""
                class="mb-4 w-fit max-w-full overflow-x-auto rounded-md border bg-surface text-left type-caption"
                aria-label="Classes and tags"
              >
                <table class="m-0 w-full border-collapse text-left">
                  <thead>
                    <tr class="border-b bg-surface-raised text-muted">
                      <th class="whitespace-nowrap px-3 py-2">
                        Class / Tag
                      </th>
                      <th class="whitespace-nowrap px-3 py-2">
                        Type
                      </th>
                      <th class="px-3 py-2">
                        Description
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <For each={classRowsFor(component)}>
                      {(item) => (
                        <tr class="border-b last:border-b-0">
                          <td class="whitespace-nowrap type-code text-primary">
                            <code>{item.name}</code>
                          </td>
                          <td class="whitespace-nowrap type-caption text-muted">
                            <span class="inline-flex items-center rounded-sm border bg-surface-raised px-2 py-0 type-caption">
                              {item.kind}
                            </span>
                          </td>
                          <td class="text-muted">
                            {item.description}
                          </td>
                        </tr>
                      )}
                    </For>
                  </tbody>
                </table>
              </div>
            </Show>
            <Show
              when={showApi() &&
                component.kind === "machine" &&
                component.manifest !== undefined}
            >
              <div
                data-studio-chrome=""
                class="my-4 stack-sm rounded-md border bg-surface-raised p-4"
                aria-label="Machine contract"
              >
                <div class="flex items-center justify-between">
                  <h2>Machine API</h2>
                  <button
                    type="button"
                    class="bare p-0 text-muted"
                    onClick={() => setShowApi(false)}
                  >
                    close
                  </button>
                </div>
                <div class="stack-sm">
                  <For
                    each={Object.entries(component.manifest!) as [
                      string,
                      readonly string[],
                    ][]}
                  >
                    {([tier, names]) => (
                      <Show when={names.length > 0}>
                        <div class="flex flex-wrap items-baseline gap-2">
                          <span class="w-20 shrink-0 type-caption text-muted">
                            {tier}
                          </span>
                          <div class="flex flex-wrap gap-1">
                            <For each={names}>
                              {(name) => <code>{name}</code>}
                            </For>
                          </div>
                        </div>
                      </Show>
                    )}
                  </For>
                </div>
              </div>
            </Show>
            <Show when={declaredTokens().length > 0 || typeAliasPaths().length > 0}>
              <section data-studio-chrome="" class="my-4 stack-sm rounded-md border bg-surface-raised p-4" aria-label="Tokens">
                <h2>Tokens</h2>
                <p class="text-muted">
                  The tokens this component declares as its own — edited inline
                  while you interact with the specimens below, or created here
                  when the theme currently relies on the shared scale.
                </p>
                <div class="stack-sm">
                  <For each={rootTypePaths()}>
                    {(path) => {
                      const target = () => {
                        const tree = parsedTree();
                        return tree === undefined ? undefined : typeTarget(tree, path);
                      };
                      return (
                        <card class="min-h-12 flex-row flex-wrap items-center justify-between gap-4 px-3 py-2">
                          <div class="row-sm min-w-0">
                            <code class="truncate">{path}</code>
                          </div>
                          <div class="row-sm shrink-0 items-center gap-2">
                            <StudioSelect
                              label={`Style ${path} names`}
                              value={target() ?? ""}
                              items={styleNames().map((style) => ({ value: style, label: style }))}
                              onPick={(value) => {
                                if (value.trim() === "") return;
                                upsertToken(path.split("."), "typography", `{font.style.${value.trim()}}`, "base");
                              }}
                            />
                            <code>type-{target() ?? "—"}</code>
                          </div>
                        </card>
                      );
                    }}
                  </For>
                  <Show when={variantTypePaths().length > 0}>
                    <details class="p-3">
                      <summary class="cursor-pointer type-label">
                        Variant typography ({variantTypePaths().length})
                      </summary>
                      <div class="mt-3 grid gap-2 sm:grid-cols-2">
                        <For each={variantTypePaths()}>
                          {(path) => {
                            const target = () => {
                              const tree = parsedTree();
                              return tree === undefined ? undefined : typeTarget(tree, path);
                            };
                            return (
                              <div class="split rounded-md border bg-surface-raised px-3 py-2">
                                <code class="truncate">{path}</code>
                                <StudioSelect
                                  label={`Style ${path} names`}
                                  value={target() ?? ""}
                                  items={styleNames().map((style) => ({ value: style, label: style }))}
                                  onPick={(value) => {
                                    if (value.trim() === "") return;
                                    upsertToken(path.split("."), "typography", `{font.style.${value.trim()}}`, "base");
                                  }}
                                />
                              </div>
                            );
                          }}
                        </For>
                      </div>
                    </details>
                  </Show>
                  <For each={declaredTokens()}>
                    {(entry) => {
                      const row = createMemo(() => {
                        const tree = parsedTree();
                        return tree === undefined
                          ? undefined
                          : tokenRowAt(tree, entry.path, activeMode());
                      });
                      return (
                        <Show
                          when={row()}
                          fallback={
                            <card class="min-h-12 flex-row items-center justify-between gap-4 px-3 py-2">
                              <div class="row-sm min-w-0">
                                <span class="truncate type-code">
                                  {entry.path}
                                </span>
                              </div>
                              <div class="row-sm min-w-0 shrink-0 items-center justify-end gap-2">
                                <span class="type-code text-muted">
                                  {entry.type} · falls back to {entry.value}
                                </span>
                                <Badge tone="warning">not declared</Badge>
                                <button
                                  type="button"
                                  class="secondary s-sm min-h-0 cursor-pointer type-caption hover:border-primary"
                                  onClick={() =>
                                    createToken(
                                      entry.path.split("."),
                                      entry.type,
                                      entry.value,
                                    )}
                                >
                                  Create
                                </button>
                              </div>
                            </card>
                          }
                        >
                          {(currentRow) => (
                            <TokenRow
                              row={currentRow()}
                              onEdit={editToken}
                              variable={currentRow().variable}
                              group={siblingsFor(entry.path)}
                            />
                          )}
                        </Show>
                      );
                    }}
                  </For>
                </div>
              </section>
            </Show>

            <For each={rows()}>
              {(row) => (
                <ExampleSection
                  row={row}
                  onLoad={component.examples?.onLoad}
                  componentName={component.name}
                />
              )}
            </For>

          </div>
        )}
      </Show>
    </div>
  );
}
