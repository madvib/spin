/** One component: live specimens in the stage, its contract and tokens in the dock. */

import {
  createEffect,
  createMemo,
  createResource,
  createSignal,
  For,
  onCleanup,
  Show,
  type JSX,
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
  type RpcComponent,
  type RpcExample,
} from "../../lib/primitives.ts";
import {
  activeMode,
  activeThemeWritable,
  library,
  projectTopology,
  projectWritable,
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
import { WorkbenchShell, type WorkbenchTab } from "../../components/WorkbenchShell.tsx";
import { ComponentNav } from "../components.tsx";

const NARROW_COMPONENTS: Readonly<Record<string, true>> = {
  "component-mode-picker": true,
};

/** One specimen, or the markup that produced it: only one occupies the section. */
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
    NARROW_COMPONENTS[props.componentName] === true;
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
  const [contract] = createResource(
    () => params.name,
    (name) => primitivesContract(name),
  );
  const found = createMemo((): RpcComponent | undefined => {
    const raw = params.name ?? "";
    let needle = raw;
    try {
      needle = decodeURIComponent(raw);
    } catch {
      // Undecodable stays raw.
    }
    return library()?.find(
      (component) => component.name === needle || component.name === `component-${needle}`,
    );
  });
  const rows = () => found()?.examples?.rows ?? [];
  const upstream = () => projectTopology()?.designSystem?.name ?? "upstream";
  const originText = (component: RpcComponent): string =>
    component.source === "project" ? "project" : component.origin ?? "shipped";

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

  // Uno scans source text, but the library arrives from the daemon at runtime.
  createEffect(() => {
    registerMarkup(rows().map((row) => row.html).join("\n"));
  });
  onCleanup(() => registerMarkup(""));

  const declaredTokens = createMemo(() => contract()?.component ?? []);
  const parsedTree = createMemo(() => analyzeTheme(themeText()).tree);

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
    component: RpcComponent,
  ): readonly { name: string; kind: string; description: string }[] => {
    if (
      component.kind === "css" &&
      component.examples?.classes !== undefined &&
      component.examples.classes.length > 0
    ) {
      return component.examples.classes;
    }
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

  const tokensContent = (): JSX.Element => (
    <div class="stack-sm">
      <Show when={!activeThemeWritable()}>
        <div
          class="rounded-md border bg-surface-sunken p-2 type-caption text-muted"
          data-testid="upstream-readonly-notice"
        >
          Upstream tokens from {upstream()} are read-only here.
        </div>
      </Show>
      <Show
        when={declaredTokens().length > 0}
        fallback={
          <p class="text-muted">
            Inherits shared theme tokens — edit Color, Type, Spacing, or Style
            to restyle.
          </p>
        }
      >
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
                      <span class="truncate type-code">{entry.path}</span>
                    </div>
                    <div class="row-sm min-w-0 shrink-0 items-center justify-end gap-2">
                      <span class="type-code text-muted">
                        {entry.type} · falls back to {entry.value}
                      </span>
                      <Show
                        when={activeThemeWritable()}
                        fallback={<Badge tone="warning">read-only</Badge>}
                      >
                        <Badge tone="warning">not declared</Badge>
                        <button
                          type="button"
                          class="secondary s-sm min-h-0 cursor-pointer type-caption hover:border-primary"
                          onClick={() =>
                            createToken(
                              entry.path.split("."),
                              entry.type,
                              entry.value,
                            )
                          }
                        >
                          Create
                        </button>
                      </Show>
                    </div>
                  </div>
                }
              >
                {(currentRow) => (
                  <TokenRow
                    row={currentRow()}
                    onEdit={activeThemeWritable() ? editToken : () => false}
                    variable={currentRow().variable}
                    group={siblingsFor(entry.path)}
                  />
                )}
              </Show>
            );
          }}
        </For>
      </Show>
    </div>
  );

  const contractContent = (): JSX.Element => (
    <Show when={found()} keyed fallback={<p class="text-muted">Loading…</p>}>
      {(component) => (
        <div class="stack-sm">
          <Show when={component.kind === "spin" ? component.manifest : undefined}>
            {(manifest) => (
              <div class="stack-sm" aria-label="Machine contract">
                <span class="type-caption-emphasized">Machine API</span>
                <For
                  each={Object.entries(manifest()) as [string, readonly string[]][]}
                >
                  {([tier, names]) => (
                    <Show when={names.length > 0}>
                      <div class="stack-xs">
                        <span class="type-caption capitalize text-muted">{tier}</span>
                        <div class="flex flex-wrap gap-1">
                          <For each={names}>{(name) => <code>{name}</code>}</For>
                        </div>
                      </div>
                    </Show>
                  )}
                </For>
              </div>
            )}
          </Show>
          <Show when={classRowsFor(component).length > 0}>
            <div class="stack-sm">
              <span class="type-caption-emphasized">Classes & tags</span>
              <div
                class="max-w-full overflow-x-auto rounded-md border bg-surface text-left type-caption"
                aria-label="Classes and tags"
              >
                <table class="m-0 w-full border-collapse text-left">
                  <thead>
                    <tr class="border-b bg-surface-raised text-muted">
                      <th class="whitespace-nowrap">Class / Tag</th>
                      <th class="whitespace-nowrap">Type</th>
                      <th>Description</th>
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
                            {item.kind}
                          </td>
                          <td class="text-muted">{item.description}</td>
                        </tr>
                      )}
                    </For>
                  </tbody>
                </table>
              </div>
            </div>
          </Show>
        </div>
      )}
    </Show>
  );

  const sourceContent = (): JSX.Element => (
    <Show when={found()} keyed fallback={<p class="text-muted">Loading…</p>}>
      {(component) => (
        <div class="stack-sm">
          <div class="stack-xs">
            <div class="flex items-baseline justify-between gap-2 type-caption">
              <span class="text-muted">Kind</span>
              <span>
                {component.kind === "spin" ? ".spin Component" : "CSS Primitive"}
              </span>
            </div>
            <div class="flex items-baseline justify-between gap-2 type-caption">
              <span class="text-muted">Origin</span>
              <span>{originText(component)}</span>
            </div>
            <Show when={component.tags.length > 0}>
              <div class="stack-xs">
                <span class="type-caption text-muted">Custom element tags</span>
                <div class="flex flex-wrap gap-1">
                  <For each={component.tags}>{(tag) => <code>{tag}</code>}</For>
                </div>
              </div>
            </Show>
            <Show when={component.file !== undefined}>
              <div class="stack-xs">
                <span class="type-caption text-muted">File</span>
                <code class="break-all">{component.file}</code>
              </div>
            </Show>
          </div>
          <Show when={!projectWritable()}>
            <div class="rounded-md border bg-surface-sunken p-2 type-caption text-muted">
              Primitive CSS and shared components come from the upstream design
              system {upstream()}. Inspect their markup here; author overrides
              in the design system project.
            </div>
          </Show>
          <Show
            when={projectWritable() &&
              component.kind === "css" &&
              (component.origin === undefined || component.origin === "shipped")}
          >
            <button
              type="button"
              class="secondary s-sm min-h-0 cursor-pointer type-caption hover:border-primary"
              onClick={() => void copyCss(component.name)}
            >
              {copiedCss() ?? "copy css to project"}
            </button>
          </Show>
          <Show
            when={projectWritable() &&
              component.kind === "css" &&
              component.origin === "copied" &&
              component.updateAvailable === true}
          >
            <button
              type="button"
              class="primary s-sm min-h-0 cursor-pointer type-caption"
              onClick={() => void toggleDiff(component.name)}
            >
              {showDiff() ? "hide update" : "update available"}
            </button>
            <Show when={showDiff() && diffText() !== null}>
              <div class="stack-sm rounded-md border bg-surface-raised p-2">
                <strong class="type-label">Upstream diff</strong>
                <pre class="overflow-x-auto type-code text-muted">{diffText()}</pre>
                <button
                  type="button"
                  class="primary s-sm min-h-0 cursor-pointer type-caption"
                  onClick={() => void applyUpdate(component.name)}
                >
                  Apply upstream update
                </button>
              </div>
            </Show>
          </Show>
        </div>
      )}
    </Show>
  );

  const rightTabs = (): readonly WorkbenchTab[] => [
    {
      id: "tokens",
      label: "Tokens",
      icon: "i-lucide-sliders-horizontal",
      badge: declaredTokens().length > 0 ? declaredTokens().length : undefined,
      content: tokensContent,
    },
    {
      id: "contract",
      label: "Contract",
      icon: "i-lucide-code-2",
      content: contractContent,
    },
    {
      id: "source",
      label: "Source",
      icon: "i-lucide-file-code",
      content: sourceContent,
    },
  ];

  return (
    <WorkbenchShell
      left={<ComponentNav />}
      leftTitle="Components"
      showViewportBar={true}
      rightTabs={rightTabs()}
      rightTitle="Inspector"
    >
      <Show
        when={found()}
        keyed
        fallback={
          <div class="stack-sm">
            <h1 class="capitalize">{params.name}</h1>
            <p class="text-muted">
              <Show when={library() !== undefined} fallback="Loading…">
                No component named {params.name}.
              </Show>
            </p>
          </div>
        }
      >
        {(component) => (
          <div class="stack-lg min-w-0">
            <header class="stack-sm border-b pb-3">
              <div class="split flex-wrap">
                <h1 class="capitalize">
                  {displayComponentName(component.name)}
                </h1>
                <div class="row-sm flex-wrap">
                  <badge class="badge-primary shrink-0">
                    {component.kind === "spin" ? ".spin Component" : "CSS Primitive"}
                  </badge>
                  <badge class="badge-neutral shrink-0">
                    {originText(component)}
                  </badge>
                  <badge class="shrink-0">{rows().length} examples</badge>
                </div>
              </div>
              <p class="max-w-screen-md text-muted">
                {component.examples?.note ??
                  "Live examples, read from the component's own examples."}
              </p>
            </header>
            <For each={rows()}>
              {(row) => (
                <ExampleSection
                  row={row}
                  onLoad={component.examples?.onLoad}
                  componentName={component.name}
                  overlay={component.manifest?.parts.includes("positioner") === true}
                  allowCopy={projectWritable() && component.source !== "project"}
                  isProject={component.source === "project"}
                  tags={component.tags}
                />
              )}
            </For>
          </div>
        )}
      </Show>
    </WorkbenchShell>
  );
}
