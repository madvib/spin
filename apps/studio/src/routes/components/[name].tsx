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
  copyPrimitiveCss,
  diffPrimitiveCss,
  displayComponentName,
  primitivesContract,
  updatePrimitiveCss,
  type RpcExample,
} from "../../lib/primitives.ts";
import {
  activeMode,
  library,
  refetchLibrary,
  registerMarkup,
  themeText,
} from "../../lib/store.ts";
import { createToken, editToken } from "../../lib/editing.ts";
import { analyzeTheme } from "../../lib/theme.ts";
import { tokenRowAt } from "../../lib/tokens.ts";
import { measure } from "../../lib/scale.ts";
import { Specimen } from "@spinjs/kit";
import TokenRow from "../../components/demos/TokenRow.tsx";
import { Badge } from "../../components/Concern.tsx";

const NARROW_COMPONENTS = new Set([
  "component-mode-picker",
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
  readonly overlay?: boolean;
  readonly isProject?: boolean;
  readonly tags?: readonly string[];
  readonly allowCopy?: boolean;
}) {
  const [copiedFile, setCopiedFile] = createSignal<string | null>(null);
  const isNarrow = () =>
    !props.row.html.trimStart().startsWith("<header") &&
    props.componentName !== undefined &&
    NARROW_COMPONENTS.has(props.componentName);
  const isOverlay = () => props.overlay === true;
  const stageMeasure = () =>
    isNarrow() && !isOverlay()
      ? "mx-auto flex w-full max-w-md flex-col items-center"
      : "w-full";
  const overlayClass = () =>
    isOverlay() ? "flex min-h-56 flex-col items-stretch justify-start pt-2" : "";
  const hostTag = () => props.tags?.[0];
  const unmountedProject = () =>
    props.isProject === true &&
    hostTag() !== undefined &&
    typeof customElements !== "undefined" &&
    customElements.get(hostTag()!) === undefined;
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
      stage={`${stageMeasure()} ${overlayClass()}`.trim()}
      stagePreview={!unmountedProject()}
      preview={
        unmountedProject() ? (
          <div data-spin-preview="" class="stack-xs w-full p-2 text-center type-caption text-muted">
            <div>Project component host <code>&lt;{hostTag()}&gt;</code></div>
            <div>Mounted in the project app; inspect source in Code view.</div>
          </div>
        ) : undefined
      }
      overlay={isOverlay()}
      panelClass="w-full"
      actions={
        <Show when={props.allowCopy !== false && props.row.copyable !== false && props.row.stem !== undefined}>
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
  const found = createMemo(() => {
    const raw = params.name ?? "";
    let needle = raw;
    try {
      needle = decodeURIComponent(raw);
    } catch {
      // Undecodable stays raw.
    }
    return library()?.find(
      (c) => c.name === needle || c.name === `component-${needle}`,
    );
  });
  const rows = () => found()?.examples?.rows ?? [];
  const [copiedStarter, setCopiedStarter] = createSignal<string | null>(null);
  const copyStarter = async (name: string): Promise<void> => {
    const result = await copyComponentExample(name);
    if (result.error === null && result.tag !== null) {
      setCopiedStarter(`<${result.tag}>`);
    }
  };
  const [showApi, setShowApi] = createSignal(false);
  const [showClasses, setShowClasses] = createSignal(false);
  const [copiedCss, setCopiedCss] = createSignal<string | null>(null);
  const [diffText, setDiffText] = createSignal<string | null>(null);
  const [showDiff, setShowDiff] = createSignal(false);

  const copyCss = async (name: string): Promise<void> => {
    const res = await copyPrimitiveCss(name);
    if (res.error === null && res.file !== null) {
      setCopiedCss(res.file);
      refetchLibrary();
    }
  };
  const toggleDiff = async (name: string): Promise<void> => {
    if (showDiff()) {
      setShowDiff(false);
      return;
    }
    const res = await diffPrimitiveCss(name);
    if (res.error === null) {
      setDiffText(res.diff === "" ? "Matches upstream." : res.diff);
      setShowDiff(true);
    }
  };
  const applyUpdate = async (name: string): Promise<void> => {
    const res = await updatePrimitiveCss(name);
    if (res.error === null) {
      setShowDiff(false);
      setDiffText(null);
      refetchLibrary();
    }
  };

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
      component.kind === "css" &&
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
          component.kind === "spin"
            ? component.source === "project"
              ? `Project .spin component host for ${label}`
              : `Custom element host for the ${label} component`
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
                <Show when={Boolean(component.examples?.note)}>
                  <p class="max-w-screen-md text-muted">
                    {component.examples?.note}
                  </p>
                </Show>
              </div>
              <div class="flex shrink-0 items-center gap-2">
                <Show when={component.copyTarget !== undefined}>
                  <button
                    type="button"
                    class="primary s-sm min-h-0 cursor-pointer type-caption"
                    onClick={() => void copyStarter(component.name)}
                  >
                    {copiedStarter() ?? `copy ${component.copyTarget}.spin`}
                  </button>
                </Show>
                <Show when={component.kind === "css" && (component.origin === undefined || component.origin === "shipped")}>
                  <button
                    type="button"
                    class="secondary s-sm min-h-0 cursor-pointer type-caption hover:border-primary"
                    onClick={() => void copyCss(component.name)}
                  >
                    {copiedCss() ?? "copy css to project"}
                  </button>
                </Show>
                <Show when={component.kind === "css" && component.origin === "copied"}>
                  <badge class="badge-neutral shrink-0">
                    {component.file ?? "copied"}
                  </badge>
                </Show>
                <Show when={component.kind === "css" && component.origin === "custom"}>
                  <badge class="badge-accent shrink-0">
                    {component.file ?? "project css"}
                  </badge>
                </Show>
                <Show when={component.kind === "css" && component.origin === "copied" && component.updateAvailable === true}>
                  <button
                    type="button"
                    class="primary s-sm min-h-0 cursor-pointer type-caption"
                    onClick={() => void toggleDiff(component.name)}
                  >
                    {showDiff() ? "hide update" : "update available"}
                  </button>
                </Show>
                <Show
                  when={component.kind === "spin" &&
                    component.manifest !== undefined &&
                    Object.values(component.manifest).some((arr) => arr.length > 0)}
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
            <Show when={showDiff() && diffText() !== null}>
              <div
                data-studio-chrome=""
                class="mb-4 stack-sm rounded-md border bg-surface-raised p-4"
              >
                <div class="flex items-center justify-between gap-2">
                  <strong class="type-label">Upstream diff</strong>
                  <button
                    type="button"
                    class="primary s-sm min-h-0 cursor-pointer type-caption"
                    onClick={() => void applyUpdate(component.name)}
                  >
                    Apply upstream update
                  </button>
                </div>
                <pre class="overflow-x-auto type-code text-muted">{diffText()}</pre>
              </div>
            </Show>

            <Show when={showClasses() && classRowsFor(component).length > 0}>
              <div
                data-studio-chrome=""
                class="mb-4 w-fit max-w-full overflow-x-auto rounded-md border bg-surface text-left type-caption"
                aria-label="Classes and tags"
              >
                <table class="m-0 w-full border-collapse text-left">
                  <thead>
                    <tr class="border-b bg-surface-raised text-muted">
                      <th class="whitespace-nowrap">
                        Class / Tag
                      </th>
                      <th class="whitespace-nowrap">
                        Type
                      </th>
                      <th>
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
                component.kind === "spin" &&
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
            <Show when={declaredTokens().length > 0}>
              <section data-studio-chrome="" class="my-4 stack-sm rounded-md border bg-surface-raised p-4" aria-label="Tokens">
                <h2>Tokens</h2>
                <p class="text-muted">
                  The tokens this component declares as its own — edited inline
                  while you interact with the specimens below, or created here
                  when the theme currently relies on the shared scale.
                </p>
                <div class="stack-sm">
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
                            <div class="flex min-h-12 flex-wrap items-center justify-between gap-4 rounded-surface border bg-surface px-3 py-2">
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
                            </div>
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
                  overlay={component.manifest?.parts.includes("positioner") === true}
                  allowCopy={component.source !== "project" && component.copyTarget === undefined}
                  isProject={component.source === "project"}
                  tags={component.tags}
                />
              )}
            </For>

          </div>
        )}
      </Show>
    </div>
  );
}
