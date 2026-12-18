/**
 * One example, as a reader meets it: the specimen, the markup that produced
 * it, and the copy control for the markup.
 */
import { icon } from "@spinjs/spinnaret/runtime";
import { createMemo, createSignal, For, onCleanup, onMount, Show } from "solid-js";
import type { JSX } from "solid-js";
import {
  annotateCalls,
  annotateHovers,
  annotateTokenPaths,
  callSummaries,
  hoverRangesFor,
  type AnnotatedToken,
  type CodeToken,
  type HoverRange,
  type CodeTokenType,
  formatExampleHtml,
  formatSpecimenSource,
  tokenizeCode,
  rewriteExampleImports,
  tokenizeHtml,
} from "./code.ts";
import { CATALOG } from "./shipped-catalog.ts";
import { CodeTip } from "./code-tip.tsx";

const CALL_SUMMARIES = callSummaries(CATALOG.groups.flatMap((group) => group.entries));
import { mode, palette, spacing, theme } from "./theme-state.ts";
import { tokenLookup } from "./token-values.ts";
import { cx, rem, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";

export { CodeTip } from "./code-tip.tsx";

export const HOVERABLE_CLASS = ui({
  textDecoration: "underline dotted",
  cursor: "help",
});
export {
  formatSpecimenSource,
  annotateCalls,
  annotateHovers,
  annotateTokenPaths,
  callSummaries,
  hoverRangesFor,
  rewriteExampleImports,
  type AnnotatedToken,
  type CodeToken,
  type HoverRange,
  type CodeTokenType,
  formatExampleHtml,
  tokenizeCode,
  tokenizeHtml,
};

/** The word the copy control carries after it has copied. */
const COPIED_MS = 1200;

const CODE_PRIMARY = ui({ color: tokens.color.primary });
const CODE_LINK = ui({ color: tokens.color.link });
const CODE_SUCCESS = ui({ color: tokens.color.semantic.success });
const CODE_MUTED = ui({ color: tokens.color.text_muted });
const CODE_ACCENT = ui({ color: tokens.color.accent });

export const CODE_INK: Readonly<Record<CodeTokenType, string>> = {
  tag: CODE_PRIMARY,
  "tag-name": CODE_PRIMARY,
  attr: CODE_LINK,
  string: CODE_SUCCESS,
  comment: CODE_MUTED,
  punct: CODE_MUTED,
  text: CODE_MUTED,
  expr: CODE_LINK,
  keyword: CODE_PRIMARY,
  "code-string": CODE_SUCCESS,
  number: CODE_LINK,
  boolean: CODE_LINK,
  // Calls take the accent: in themes where primary and link are the same
  // blue (Material's indigos), a call still reads apart from tags, attrs
  // and keywords, which keep primary/link.
  function: CODE_ACCENT,
  type: CODE_LINK,
  property: CODE_MUTED,
  operator: CODE_MUTED,
  plain: CODE_MUTED,
};

const CODE_PRE = ui({
  marginBlock: 0,
  maxHeight: rem(22),
  maxWidth: "full",
  whiteSpace: "pre-wrap",
  overflowWrap: "break-word",
  overflowY: "auto",
  scrollbarWidth: "none",
  backgroundColor: tokens.color.surface,
  padding: tokens.spacing[4],
  textStyle: "code",
  color: tokens.color.text_muted,
});
const SPECIMEN_PANEL = ui({
  display: "flex",
  flexDirection: "column",
  alignItems: "stretch",
  justifyContent: "center",
  backgroundColor: tokens.color.surface,
  paddingInline: { base: tokens.spacing[6], sm: tokens.spacing[10] },
  paddingBlock: { base: tokens.spacing[8], sm: tokens.spacing[10] },
});
const SPECIMEN_PANEL_OVERLAY = ui({
  minHeight: tokens.spacing[24],
  display: "flex",
  flexDirection: "column",
  alignItems: "stretch",
  justifyContent: "center",
  overflow: "visible",
  backgroundColor: tokens.color.surface,
  paddingInline: { base: tokens.spacing[6], sm: tokens.spacing[10] },
  paddingBlock: { base: tokens.spacing[8], sm: tokens.spacing[10] },
});
export interface SpecimenProps {
  /** The example's name, as the row's heading reads it. */
  readonly name: string;
  /** The markup, exactly as a consumer writes it. */
  readonly html: string;
  /** The authored recipe, as the code view shows and the copy control copies.
   * The mounted tag upgrades in place; the recipe is what a consumer copies
   * into their project (or takes with `spin component copy`). */
  readonly source?: string;
  /** When set, the copy control is a menu carrying this CLI command beside the snippet. */
  readonly cliCommand?: string;
  /** Runs against the row after it mounts, for property-driven examples. */
  readonly onLoad?: string;
  /** A standalone compiled sheet; the parent app's component rules must not cascade into it. */
  readonly isolatedCss?: string;
  /** The view the row opens on. */
  readonly initial?: "component" | "code";
  /** Brand specifier prefix (`lantern-ui`) for rewriting shipped import specifiers in the code view. */
  readonly brandPrefix?: string;
  /** Live hover ranges for the displayed source (project-backed hosts); falls back to the shipped map when unset. */
  readonly hoverRanges?: () => readonly HoverRange[] | undefined;
  /** A rendered tree instead of the HTML, for a component-built preview. */
  readonly preview?: JSX.Element;
  /** Extra controls in the section header row. */
  readonly actions?: JSX.Element;
  /** A class on the inner stage host. */
  readonly stage?: string;
  /** Marks the inner stage host as a preview root. */
  readonly stagePreview?: boolean;
  /** Inline style on the inner stage host. */
  readonly stageStyle?: JSX.CSSProperties;
  /** A class on the outer specimen panel and code container. */
  readonly panelClass?: string;
  /** A class on the code view. */
  readonly codeClass?: string;
  /** The content floats above the card (menu, calendar, popover): let it overflow instead of clipping. */
  readonly overlay?: boolean;
}

export function StageHost(props: {
  readonly html: string;
  readonly onLoad?: string;
  readonly isolatedCss?: string;
  readonly class?: string;
  readonly style?: JSX.CSSProperties;
  readonly stagePreview?: boolean;
}): JSX.Element {
  let host!: HTMLDivElement;
  onMount(() => {
    let root: HTMLElement | ShadowRoot = host;
    if (props.isolatedCss !== undefined) {
      root = host.attachShadow({ mode: "open" });
      const css = host.ownerDocument.createElement("style");
      css.dataset.spinCompiledSpecimen = "";
      css.textContent = props.isolatedCss;
      root.prepend(css);
    }
    // Mount via a detached holder: picker specimens must not sync the host
    // document or storage (their machines read/write both at connect, which
    // fights the embedding app's own theme state). Detached elements have
    // not run connect reactions yet, so the attribute lands first.
    const holder = host.ownerDocument.createElement("div");
    holder.innerHTML = props.html;
    for (const el of holder.querySelectorAll("*")) {
      if (el.tagName.startsWith("MODE-PICKER") || el.tagName.startsWith("THEME-PICKER")) {
        el.setAttribute("syncdocument", "false");
        (el as unknown as Record<string, unknown>)["syncDocument"] = false;
      }
    }
    while (holder.firstChild !== null) root.appendChild(holder.firstChild);
    const script = props.onLoad;
    if (script === undefined) return;
    const scopedDocument = new Proxy(root, {
      get(target, key) {
        const hasOwn = key in target;
        const receiver = hasOwn ? target : document;
        const value = Reflect.get(receiver, key, receiver);
        return typeof value === "function" ? value.bind(receiver) : value;
      },
    });
    new Function("document", script)(scopedDocument);
  });
  return (
    <div
      ref={host}
      class={props.class}
      style={props.style}
      data-spin-preview={props.stagePreview === true ? "" : undefined}
    />
  );
}

/**
 * One specimen: a marked heading, a component/code switch, the stage, the
 * markup, and a copy control that belongs to the markup.
 */
export function Specimen(props: SpecimenProps): JSX.Element {
  let preEl: HTMLElement | undefined;
  const [view, setView] = createSignal<"component" | "code">(props.initial ?? "component");
  const [copied, setCopied] = createSignal(false);
  let timer: ReturnType<typeof setTimeout> | undefined;
  onCleanup(() => clearTimeout(timer));

  const showCode = () => view() === "code" && props.source !== undefined;
  const format = (source: string) => formatSpecimenSource(source, props.brandPrefix);
  const code = createMemo(() => {
    if (!showCode()) return;
    const displayed = format(props.source!);
    return { displayed, tokens: tokenizeHtml(displayed) };
  });
  const codeTokens = createMemo(() => {
    const source = code();
    if (!source) return [];
    const lookup = tokenLookup(theme(), mode(), palette(), spacing());
    return annotateCalls(
      annotateHovers(
        annotateTokenPaths(source.tokens, lookup.values, lookup.accessors),
        props.hoverRanges?.() ?? hoverRangesFor(source.displayed),
      ),
      CALL_SUMMARIES,
    );
  });

  const [menuOpen, setMenuOpen] = createSignal(false);
  let menuWrap: HTMLDivElement | undefined;
  onMount(() => {
    const onPointerDown = (event: PointerEvent): void => {
      if (menuOpen() && menuWrap !== undefined && !menuWrap.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    onCleanup(() => document.removeEventListener("pointerdown", onPointerDown));
  });
  const markCopied = (): void => {
    setCopied(true);
    clearTimeout(timer);
    timer = setTimeout(() => setCopied(false), COPIED_MS);
  };
  const copy = async () => {
    const source = props.source;
    if (source === undefined) return;
    try {
      await navigator.clipboard.writeText(code()?.displayed ?? format(source));
    } catch {
      return;
    }
    markCopied();
  };
  const copyCommand = async (): Promise<void> => {
    if (props.cliCommand === undefined) return;
    try {
      await navigator.clipboard.writeText(props.cliCommand);
    } catch {
      return;
    }
    setMenuOpen(false);
    markCopied();
  };
  const copySnippet = async (): Promise<void> => {
    setMenuOpen(false);
    await copy();
  };

  const viewButton = (label: string, value: "component" | "code") => (
    <button
      type="button"
      aria-pressed={view() === value}
      onClick={() => setView(value)}
      class={cx(
        ui({
          display: "inline-flex",
          height: tokens.spacing[6],
          alignItems: "center",
          justifyContent: "center",
          borderRadius: tokens.radius.sm,
          paddingInline: tokens.spacing[2],
          textStyle: "caption-emphasized",
          transitionProperty: "colors",
        }),
        view() === value
          ? ui({ backgroundColor: tokens.color.selected, color: tokens.color.on_selected })
          : ui({
              color: tokens.color.text_muted,
              states: { hover: { backgroundColor: tokens.color.surface_raised } },
            }),
      )}
    >
      {label}
    </button>
  );

  return (
    <section
      aria-label={props.name}
      class={cx(
        ui({
          marginBottom: tokens.spacing[4],
          borderRadius: tokens.radius.lg,
          borderWidth: tokens.border.width,
          borderStyle: "solid",
          borderColor: tokens.color.border,
          backgroundColor: tokens.color.surface_raised,
          boxShadow: tokens.shadow.sm,
        }),
        props.overlay === true ? ui({ overflow: "visible" }) : ui({ overflow: "hidden" }),
      )}
    >
      <div
        class={ui({
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "between",
          gap: tokens.spacing[3],
          borderBottomWidth: tokens.border.width,
          borderStyle: "solid",
          borderColor: tokens.color.border,
          backgroundColor: tokens.color.surface_raised,
          paddingInline: tokens.spacing[4],
          paddingBlock: tokens.spacing[2],
        })}
      >
        <span class={ui({ textStyle: "label" })}>{props.name}</span>
        <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] })}>
          {props.actions}
          <Show when={props.source !== undefined}>
          <div
            class={ui({
              display: "inline-flex",
              height: tokens.spacing[8],
              alignItems: "center",
              gap: tokens.spacing[1],
              borderRadius: tokens.radius.md,
              borderWidth: tokens.border.width,
              borderStyle: "solid",
              borderColor: tokens.color.border,
              backgroundColor: tokens.color.surface,
              padding: tokens.spacing[1],
            })}
            role="group"
            aria-label="view"
          >
            {viewButton("Preview", "component")}
            {viewButton("Code", "code")}
          </div>
          <div
            class={ui({ position: "relative" })}
            ref={menuWrap}
            onKeyDown={(event) => {
              if (event.key === "Escape") setMenuOpen(false);
            }}
          >
            <button
              type="button"
              onClick={() =>
                props.cliCommand === undefined ? void copy() : setMenuOpen(!menuOpen())
              }
              aria-label={`Copy the ${props.name} example`}
              aria-haspopup={props.cliCommand === undefined ? undefined : "menu"}
              aria-expanded={props.cliCommand === undefined ? undefined : menuOpen()}
              class={ui({
                display: "inline-flex",
                height: tokens.spacing[8],
                alignItems: "center",
                gap: tokens.spacing[1],
                borderRadius: tokens.radius.md,
                borderWidth: tokens.border.width,
                borderStyle: "solid",
                borderColor: tokens.color.border,
                backgroundColor: tokens.color.surface,
                paddingInline: tokens.spacing[2],
                textStyle: "caption",
                color: tokens.color.text_muted,
                transitionProperty: "colors",
                states: { hover: { backgroundColor: tokens.color.surface_raised } },
              })}
            >
              <i
                class={
                  copied()
                    ? cx(icon("check", { size: "sm" }), CODE_SUCCESS)
                    : icon("copy", { size: "sm" })
                }
                aria-hidden="true"
              />
              <span>{copied() ? "Copied" : "Copy"}</span>
              <Show when={props.cliCommand !== undefined}>
                <i class={icon("chevron-down", { size: "sm" })} aria-hidden="true" />
              </Show>
            </button>
            <Show when={props.cliCommand !== undefined && menuOpen()}>
              <div
                role="menu"
                aria-label={`Copy options for the ${props.name} example`}
                class={ui({
                  position: "absolute",
                  right: 0,
                  top: "full",
                  marginTop: tokens.spacing[1],
                  zIndex: 50,
                  minWidth: rem(15),
                  display: "flex",
                  flexDirection: "column",
                  gap: tokens.spacing[1],
                  borderRadius: tokens.radius.md,
                  borderWidth: tokens.border.width,
                  borderStyle: "solid",
                  borderColor: tokens.color.border,
                  backgroundColor: tokens.color.surface_raised,
                  boxShadow: tokens.shadow.lg,
                  padding: tokens.spacing[1],
                })}
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => void copySnippet()}
                  class={ui({
                    display: "flex",
                    alignItems: "center",
                    gap: tokens.spacing[2],
                    borderRadius: tokens.radius.sm,
                    paddingInline: tokens.spacing[2],
                    paddingBlock: tokens.spacing[1],
                    textStyle: "caption",
                    color: tokens.color.text,
                    textAlign: "left",
                    cursor: "pointer",
                    states: { hover: { backgroundColor: tokens.color.surface } },
                  })}
                >
                  <i class={icon("copy", { size: "sm" })} aria-hidden="true" />
                  Copy snippet
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => void copyCommand()}
                  class={ui({
                    display: "flex",
                    alignItems: "center",
                    gap: tokens.spacing[2],
                    borderRadius: tokens.radius.sm,
                    paddingInline: tokens.spacing[2],
                    paddingBlock: tokens.spacing[1],
                    textStyle: "caption",
                    color: tokens.color.text,
                    textAlign: "left",
                    cursor: "pointer",
                    states: { hover: { backgroundColor: tokens.color.surface } },
                  })}
                >
                  <i class={icon("terminal", { size: "sm" })} aria-hidden="true" />
                  Copy CLI command
                </button>
              </div>
            </Show>
          </div>
          </Show>
        </div>
      </div>
      <Show when={!showCode()}>
        <div
          class={cx(
            props.overlay === true ? SPECIMEN_PANEL_OVERLAY : SPECIMEN_PANEL,
            props.panelClass ?? "",
          )}
        >
          <Show
            when={props.preview}
            fallback={
              <StageHost
                html={props.html}
                onLoad={props.onLoad}
                isolatedCss={props.isolatedCss}
                class={cx(
                  ui({
                    marginInline: "auto",
                    display: "flex",
                    width: "full",
                    maxWidth: tokens.breakpoint.xl,
                    minWidth: 0,
                    flexDirection: "column",
                    alignItems: "stretch",
                  }),
                  props.stage ?? "",
                )}
                style={props.stageStyle}
                stagePreview={props.stagePreview}
              />
            }
          >
            {props.preview}
          </Show>
        </div>
      </Show>
      <Show when={showCode() ? props.source : undefined}>
        {(source) => (
          <div class={cx(ui({ position: "relative" }), props.panelClass ?? "")}>
            <pre
              ref={(el) => {
                preEl = el;
              }}
              class={cx(CODE_PRE, props.codeClass ?? "")}
            >
              <code>
                <For each={codeTokens()}>
                  {(token) => (
                    <span
                      class={cx(CODE_INK[token.type], token.title !== undefined ? HOVERABLE_CLASS : "")}
                      data-hover={token.title}
                      tabIndex={token.title === undefined ? undefined : 0}
                    >
                      {token.value}
                    </span>
                  )}
                </For>
              </code>
            </pre>
            <CodeTip target={() => preEl} ink={CODE_INK} />
          </div>
        )}
      </Show>
    </section>
  );
}
