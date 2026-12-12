/** One component: live specimens in the stage, its contract and tokens in the dock. */

import { icon } from "spin/icons";
import {
  createEffect,
  createMemo,
  createResource,
  createSignal,
  For,
  Show,
  type JSX,
} from "solid-js";
import { useLocation, useParams } from "@solidjs/router";
import "@spinjs/components/examples";
import {
  componentScope,
  copyComponentExample,
  copyPrimitiveCss,
  displayComponentName,
  primitivesContract,
  specimenCss,
  type RpcComponent,
  type RpcExample,
} from "../../lib/primitives.ts";
import { previewStageUrl } from "../../lib/preview.ts";
import {
  activeMode,
  activeName,
  activeThemeWritable,
  library,
  projectTopology,
  projectWritable,
  refetchLibrary,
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
import { cx, rem, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "spin/tokens";
import { badge, button, table } from "spin/primitives";

const NARROW_COMPONENTS: Readonly<Record<string, true>> = {
  "component-mode-picker": true,
};

/**
 * A project `.spin` specimen in the host's isolated preview stage: the
 * project's own dev pipeline registers the element and serves its real
 * stylesheet (theme, mode, overlay), so the specimen upgrades and
 * behaves live. Only theme and mode updates cross the frame boundary.
 */
function StageFrame(props: { readonly url: string; readonly tag: string }) {
  const url = new URL(props.url);
  url.searchParams.set("tag", props.tag);
  let frame: HTMLIFrameElement | undefined;
  const send = (): void => {
    const theme = activeName();
    const mode = activeMode();
    frame?.contentWindow?.postMessage({ type: "spin-preview-theme", theme, mode }, url.origin);
  };
  createEffect(send);
  return (
    <iframe
      ref={frame}
      src={url.href}
      onLoad={send}
      title="Project preview stage"
      class={cx(
        ui({
          width: "full",
          height: rem(30),
          borderWidth: tokens.border.width,
          borderStyle: "solid",
          borderColor: tokens.color.border,
          borderRadius: tokens.radius.md,
          backgroundColor: tokens.color.surface,
        }),
      )}
    />
  );
}

/** One specimen, or the markup that produced it: only one occupies the section. */
function ExampleSection(props: {
  readonly row: RpcExample;
  readonly onLoad?: string;
  readonly componentName?: string;
  readonly kind?: string;
  readonly disconnected?: boolean;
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
      ? ui({
          marginInline: "auto",
          display: "flex",
          width: "full",
          maxWidth: tokens.breakpoint.md,
          flexDirection: "column",
          alignItems: "center",
        })
      : ui({ width: "full" });
  const overlayClass = () =>
    isOverlay()
      ? ui({
          display: "flex",
          minHeight: tokens.spacing[56],
          flexDirection: "column",
          alignItems: "stretch",
          justifyContent: "start",
          paddingTop: tokens.spacing[2],
        })
      : "";
  const hostTag = () => props.tags?.[0];
  const projectSpin = () => props.kind === "spin" && props.isProject === true;
  const stageUrl = () => projectSpin() && props.disconnected !== true ? previewStageUrl() : undefined;
  const unmountedProject = () => projectSpin() && stageUrl() === undefined;
  const projectPrimitive = () => props.kind === "css" && props.isProject === true;
  const [specimen] = createResource(
    () => projectPrimitive() ? props.row : false,
    (row) => specimenCss(props.componentName, row.html, row.source),
  );
  const projectCss = () => {
    const output = specimen();
    return output?.mode === "project" && output.error === null && output.css !== ""
      ? output.css
      : undefined;
  };
  const issue = () => specimen.loading
    ? "Compiling the project’s specimen…"
    : specimen()?.error ?? "The project did not provide styles for this specimen.";
  const copyExample = async (): Promise<void> => {
    if (props.componentName === undefined || props.row.stem === undefined) {
      return;
    }
    const result = await copyComponentExample(props.componentName, props.row.stem);
    if (result.error === null && result.tag !== null) {
      setCopiedFile(`<${result.tag}>`);
    }
  };
  return (
    <Specimen
      name={props.row.name}
      html={props.row.mountHtml ?? props.row.html}
      source={props.kind === "spin" ? props.row.html : props.row.source}
      onLoad={props.row.onLoad ?? props.onLoad}
      isolatedCss={projectCss()}
      stage={`${stageMeasure()} ${overlayClass()}`.trim()}
      stagePreview={!unmountedProject()}
      preview={
        stageUrl() !== undefined && hostTag() !== undefined ? (
          <StageFrame url={stageUrl()!} tag={hostTag()!} />
        ) : unmountedProject() ? (
          <div
            data-spin-preview=""
            class={ui({
              display: "flex",
              flexDirection: "column",
              gap: tokens.spacing[1],
              width: "full",
              padding: tokens.spacing[2],
              textAlign: "center",
              textStyle: "caption",
              color: tokens.color.text_muted,
            })}
          >
            <div>
              Project component host <code class={ui({ textStyle: "code" })}>&lt;{hostTag()}&gt;</code>
            </div>
            <div>
              No live project stage in this session: the element is not registered here.
              Inspect its source in Code view, or open the studio from the project app.
            </div>
          </div>
        ) : projectPrimitive() && projectCss() === undefined ? (
          <p role="status" class={ui({ textStyle: "caption", color: tokens.color.text_muted })}>{issue()}</p>
        ) : undefined
      }
      overlay={isOverlay()}
      panelClass={ui({ width: "full" })}
      actions={
        <Show
          when={
            props.allowCopy !== false &&
            props.row.copyable !== false &&
            props.row.stem !== undefined
          }
        >
          <button
            type="button"
            class={cx(
              button({ tone: "secondary", size: "sm" }),
              ui({
                minHeight: 0,
                cursor: "pointer",
                textStyle: "caption",
                states: { hover: { borderColor: tokens.color.primary } },
              }),
            )}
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
  const location = useLocation();
  const scope = () => componentScope(location.search);
  const inventory = () => library(scope());
  const found = createMemo((): RpcComponent | undefined => {
    const raw = params.name ?? "";
    let needle = raw;
    try {
      needle = decodeURIComponent(raw);
    } catch {
      // Undecodable stays raw.
    }
    return inventory()?.find((component) => component.name === needle);
  });
  const [contract] = createResource(found, (component) => primitivesContract(component.name, {
    scope: component.source === "project" ? "project" : "library",
    ...(component.file === undefined || component.source !== "project" ? {} : { file: component.file }),
  }));
  const rows = () => found()?.examples?.rows ?? [];
  const upstream = () => projectTopology()?.designSystem?.name ?? "upstream";
  const originText = (component: RpcComponent): string => {
    if (component.disconnected === true) return "demo · disconnected";
    if (component.source === "project") {
      if (component.origin === "copied") return "project · override";
      if (component.origin === "custom") return "project · custom";
      if (component.origin === "shipped") return "project · adopted";
      return "project";
    }
    return "library";
  };

  const [copiedCss, setCopiedCss] = createSignal<string | null>(null);
  const copyCss = async (name: string): Promise<void> => {
    const res = await copyPrimitiveCss(name);
    if (res.error === null && res.file !== null) {
      setCopiedCss(res.file);
      refetchLibrary();
    }
  };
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
        if (component.name === "breadcrumbs" && (tag === "a" || tag === "li")) {
          return false;
        }
        return true;
      })
      .map((tag) => ({
        name: `<${tag}>`,
        kind: "Base",
        description:
          component.kind === "spin"
            ? component.source === "project"
              ? `Project .spin component host for ${label}`
              : `Custom element host for the ${label} component`
            : `Base HTML element styled by the ${label} primitive`,
      }));
  };

  const tokensContent = (): JSX.Element => (
    <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}>
      <Show when={!activeThemeWritable()}>
        <div
          class={ui({
            borderRadius: tokens.radius.md,
            borderWidth: tokens.border.width,
            borderStyle: "solid",
            borderColor: tokens.color.border,
            backgroundColor: tokens.color.surface_sunken,
            padding: tokens.spacing[2],
            textStyle: "caption",
            color: tokens.color.text_muted,
          })}
          data-testid="upstream-readonly-notice"
        >
          Upstream tokens from {upstream()} are read-only here.
        </div>
      </Show>
      <Show
        when={declaredTokens().length > 0}
        fallback={
          <p class={ui({ color: tokens.color.text_muted })}>
            Inherits shared theme tokens — edit Color, Type, Spacing, or Style to restyle.
          </p>
        }
      >
        <For each={declaredTokens()}>
          {(entry) => {
            const row = createMemo(() => {
              const tree = parsedTree();
              return tree === undefined ? undefined : tokenRowAt(tree, entry.path, activeMode());
            });
            return (
              <Show
                when={row()}
                fallback={
                  <div
                    class={ui({
                      display: "flex",
                      minHeight: tokens.spacing[12],
                      flexWrap: "wrap",
                      alignItems: "center",
                      justifyContent: "between",
                      gap: tokens.spacing[4],
                      borderRadius: tokens.radius.surface,
                      borderWidth: tokens.border.width,
                      borderStyle: "solid",
                      borderColor: tokens.color.border,
                      backgroundColor: tokens.color.surface,
                      paddingInline: tokens.spacing[3],
                      paddingBlock: tokens.spacing[2],
                    })}
                  >
                    <div
                      class={ui({
                        display: "flex",
                        alignItems: "center",
                        gap: tokens.spacing[2],
                        minWidth: 0,
                      })}
                    >
                      <span
                        class={ui({
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                          textStyle: "code",
                        })}
                      >
                        {entry.path}
                      </span>
                    </div>
                    <div
                      class={ui({
                        display: "flex",
                        alignItems: "center",
                        gap: tokens.spacing[2],
                        minWidth: 0,
                        flexShrink: 0,
                        justifyContent: "end",
                      })}
                    >
                      <span class={ui({ textStyle: "code", color: tokens.color.text_muted })}>
                        {entry.type} · falls back to {entry.value}
                      </span>
                      <Show
                        when={activeThemeWritable()}
                        fallback={<Badge tone="warning">read-only</Badge>}
                      >
                        <Badge tone="warning">not declared</Badge>
                        <button
                          type="button"
                          class={cx(
                            button({ tone: "secondary", size: "sm" }),
                            ui({
                              minHeight: 0,
                              cursor: "pointer",
                              textStyle: "caption",
                              states: { hover: { borderColor: tokens.color.primary } },
                            }),
                          )}
                          onClick={() =>
                            createToken(entry.path.split("."), entry.type, entry.value)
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
    <Show
      when={found()}
      keyed
      fallback={<p class={ui({ color: tokens.color.text_muted })}>Loading…</p>}
    >
      {(component) => (
        <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}>
          <Show when={component.kind === "spin" ? component.manifest : undefined}>
            {(manifest) => (
              <div
                class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}
                aria-label="Machine contract"
              >
                <span class={ui({ textStyle: "caption-emphasized" })}>Machine API</span>
                <For each={Object.entries(manifest()) as [string, readonly string[]][]}>
                  {([tier, names]) => (
                    <Show when={names.length > 0}>
                      <div
                        class={ui({
                          display: "flex",
                          flexDirection: "column",
                          gap: tokens.spacing[1],
                        })}
                      >
                        <span
                          class={ui({
                            textStyle: "caption",
                            textTransform: "capitalize",
                            color: tokens.color.text_muted,
                          })}
                        >
                          {tier}
                        </span>
                        <div
                          class={ui({ display: "flex", flexWrap: "wrap", gap: tokens.spacing[1] })}
                        >
                          <For each={names}>{(name) => <code class={ui({ textStyle: "code" })}>{name}</code>}</For>
                        </div>
                      </div>
                    </Show>
                  )}
                </For>
              </div>
            )}
          </Show>
          <Show when={classRowsFor(component).length > 0}>
            <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}>
              <span class={ui({ textStyle: "caption-emphasized" })}>Classes & tags</span>
              <div
                class={ui({
                  maxWidth: "full",
                  overflowX: "auto",
                  borderRadius: tokens.radius.md,
                  borderWidth: tokens.border.width,
                  borderStyle: "solid",
                  borderColor: tokens.color.border,
                  backgroundColor: tokens.color.surface,
                  textAlign: "left",
                  textStyle: "caption",
                })}
                aria-label="Classes and tags"
              >
                <table
                  class={cx(
                    table({}),
                    ui({
                      margin: 0,
                      width: "full",
                      borderCollapse: "collapse",
                      textAlign: "left",
                    }),
                  )}
                >
                  <thead>
                    <tr
                      class={ui({
                        borderBottomWidth: tokens.border.width,
                        borderStyle: "solid",
                        borderColor: tokens.color.border,
                        backgroundColor: tokens.color.surface_raised,
                        color: tokens.color.text_muted,
                      })}
                    >
                      <th class={ui({ whiteSpace: "nowrap" })}>Class / Tag</th>
                      <th class={ui({ whiteSpace: "nowrap" })}>Type</th>
                      <th>Description</th>
                    </tr>
                  </thead>
                  <tbody>
                    <For each={classRowsFor(component)}>
                      {(item) => (
                        <tr
                          class={ui({
                            borderBottomWidth: tokens.border.width,
                            borderStyle: "solid",
                            borderColor: tokens.color.border,
                            states: {
                              last: {
                                borderBottomWidth: 0,
                                borderStyle: "solid",
                                borderColor: tokens.color.border,
                              },
                            },
                          })}
                        >
                          <td
                            class={ui({
                              whiteSpace: "nowrap",
                              textStyle: "code",
                              color: tokens.color.primary,
                            })}
                          >
                            <code class={ui({ textStyle: "code" })}>{item.name}</code>
                          </td>
                          <td
                            class={ui({
                              whiteSpace: "nowrap",
                              textStyle: "caption",
                              color: tokens.color.text_muted,
                            })}
                          >
                            {item.kind}
                          </td>
                          <td class={ui({ color: tokens.color.text_muted })}>{item.description}</td>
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
    <Show
      when={found()}
      keyed
      fallback={<p class={ui({ color: tokens.color.text_muted })}>Loading…</p>}
    >
      {(component) => (
        <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}>
          <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[1] })}>
            <div
              class={ui({
                display: "flex",
                alignItems: "baseline",
                justifyContent: "between",
                gap: tokens.spacing[2],
                textStyle: "caption",
              })}
            >
              <span class={ui({ color: tokens.color.text_muted })}>Kind</span>
              <span>{component.kind === "spin" ? ".spin Component" : "CSS Primitive"}</span>
            </div>
            <div
              class={ui({
                display: "flex",
                alignItems: "baseline",
                justifyContent: "between",
                gap: tokens.spacing[2],
                textStyle: "caption",
              })}
            >
              <span class={ui({ color: tokens.color.text_muted })}>Origin</span>
              <span>{originText(component)}</span>
            </div>
            <Show when={component.tags.length > 0}>
              <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[1] })}>
                <span class={ui({ textStyle: "caption", color: tokens.color.text_muted })}>
                  Custom element tags
                </span>
                <div class={ui({ display: "flex", flexWrap: "wrap", gap: tokens.spacing[1] })}>
                  <For each={component.tags}>{(tag) => <code class={ui({ textStyle: "code" })}>{tag}</code>}</For>
                </div>
              </div>
            </Show>
            <Show when={component.file !== undefined}>
              <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[1] })}>
                <span class={ui({ textStyle: "caption", color: tokens.color.text_muted })}>
                  File
                </span>
                <code class={ui({ wordBreak: "break-all" })}>{component.file}</code>
              </div>
            </Show>
          </div>
          <Show when={!projectWritable()}>
            <div
              class={ui({
                borderRadius: tokens.radius.md,
                borderWidth: tokens.border.width,
                borderStyle: "solid",
                borderColor: tokens.color.border,
                backgroundColor: tokens.color.surface_sunken,
                padding: tokens.spacing[2],
                textStyle: "caption",
                color: tokens.color.text_muted,
              })}
            >
              Primitive CSS and shared components come from the upstream design system {upstream()}.
              Inspect their markup here; author overrides in the design system project.
            </div>
          </Show>
          <Show
            when={
              projectWritable() &&
              component.kind === "css" &&
              (component.origin === undefined || component.origin === "shipped")
            }
          >
            <button
              type="button"
              class={cx(
                button({ tone: "secondary", size: "sm" }),
                ui({
                  minHeight: 0,
                  cursor: "pointer",
                  textStyle: "caption",
                  states: { hover: { borderColor: tokens.color.primary } },
                }),
              )}
              onClick={() => void copyCss(component.name)}
            >
              {copiedCss() ?? "copy css to project"}
            </button>
          </Show>
        </div>
      )}
    </Show>
  );

  const rightTabs = (): readonly WorkbenchTab[] => [
    {
      id: "tokens",
      label: "Tokens",
      icon: icon("sliders-horizontal"),
      badge: declaredTokens().length > 0 ? declaredTokens().length : undefined,
      content: tokensContent,
    },
    {
      id: "contract",
      label: "Contract",
      icon: icon("code"),
      content: contractContent,
    },
    {
      id: "source",
      label: "Source",
      icon: icon("file-code"),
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
          <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}>
            <h1 class={ui({ textTransform: "capitalize" })}>{params.name}</h1>
            <p class={ui({ color: tokens.color.text_muted })}>
              <Show when={inventory() !== undefined} fallback="Loading…">
                No component named {params.name}.
              </Show>
            </p>
          </div>
        }
      >
        {(component) => (
          <div
            class={ui({
              display: "flex",
              flexDirection: "column",
              gap: tokens.spacing[8],
              minWidth: 0,
            })}
          >
            <header
              class={ui({
                display: "flex",
                flexDirection: "column",
                gap: tokens.spacing[2],
                borderBottomWidth: tokens.border.width,
                borderStyle: "solid",
                borderColor: tokens.color.border,
                paddingBottom: tokens.spacing[3],
              })}
            >
              <div
                class={ui({
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "between",
                  gap: tokens.spacing[4],
                  flexWrap: "wrap",
                })}
              >
                <h1 class={ui({ textTransform: "capitalize" })}>
                  {displayComponentName(component.name)}
                </h1>
                <div
                  class={ui({
                    display: "flex",
                    alignItems: "center",
                    gap: tokens.spacing[2],
                    flexWrap: "wrap",
                  })}
                >
                  <badge class={cx(badge({ tone: "primary" }), ui({ flexShrink: 0 }))}>
                    {component.kind === "spin" ? ".spin Component" : "CSS Primitive"}
                  </badge>
                  <badge class={cx(badge({ tone: "neutral" }), ui({ flexShrink: 0 }))}>
                    {originText(component)}
                  </badge>
                  <badge class={ui({ flexShrink: 0 })}>{rows().length} examples</badge>
                </div>
              </div>
              <p class={ui({ maxWidth: tokens.breakpoint.md, color: tokens.color.text_muted })}>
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
                  kind={component.kind}
                  disconnected={component.disconnected}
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
