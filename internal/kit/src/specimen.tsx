/**
 * One example, as a reader meets it: the specimen, the markup that produced
 * it, and the copy control for the markup.
 */
import { icon } from "spin/icons";
import { createMemo, createSignal, For, onCleanup, onMount, Show } from "solid-js";
import type { JSX } from "solid-js";
import {
  CODE_INK,
  type CodeToken,
  type CodeTokenType,
  formatExampleHtml,
  tokenizeCode,
  rewriteExampleImports,
  tokenizeHtml,
} from "./code.ts";
import { cx, rem, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";

export {
  rewriteExampleImports,
  CODE_INK,
  type CodeToken,
  type CodeTokenType,
  formatExampleHtml,
  tokenizeCode,
  tokenizeHtml,
};

/** The word the copy control carries after it has copied. */
const COPIED_MS = 1200;

const CODE_PRE = ui({
  maxHeight: rem(22),
  maxWidth: "full",
  whiteSpace: "pre",
  overflowY: "auto",
  overflowX: "auto",
  backgroundColor: tokens.color.surface,
  padding: tokens.spacing[4],
  textStyle: "code",
  color: tokens.color.text_muted,
});
const SPECIMEN_PANEL = ui({
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  backgroundColor: tokens.color.surface,
  paddingInline: { base: tokens.spacing[6], sm: tokens.spacing[10] },
  paddingBlock: { base: tokens.spacing[8], sm: tokens.spacing[10] },
});
const SPECIMEN_PANEL_OVERLAY = ui({
  minHeight: tokens.spacing[24],
  display: "flex",
  alignItems: "center",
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
  /** Runs against the row after it mounts, for property-driven examples. */
  readonly onLoad?: string;
  /** The view the row opens on. */
  readonly initial?: "component" | "code";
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

function StageHost(props: {
  readonly html: string;
  readonly onLoad?: string;
  readonly class?: string;
  readonly style?: JSX.CSSProperties;
  readonly stagePreview?: boolean;
}): JSX.Element {
  let host!: HTMLDivElement;
  onMount(() => {
    const script = props.onLoad;
    if (script === undefined) return;
    const scopedDocument = new Proxy(host, {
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
      innerHTML={props.html}
    />
  );
}

/**
 * One specimen: a marked heading, a component/code switch, the stage, the
 * markup, and a copy control that belongs to the markup.
 */
export function Specimen(props: SpecimenProps): JSX.Element {
  const [view, setView] = createSignal<"component" | "code">(props.initial ?? "component");
  const [copied, setCopied] = createSignal(false);
  let timer: number | undefined;
  onCleanup(() => clearTimeout(timer));

  const formatted = createMemo(() =>
    rewriteExampleImports(formatExampleHtml(props.source ?? props.html)),
  );
  const codeTokens = createMemo(() => tokenizeHtml(formatted()));

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(formatted());
    } catch {
      return;
    }
    setCopied(true);
    clearTimeout(timer);
    timer = setTimeout(() => setCopied(false), COPIED_MS) as unknown as number;
  };

  return (
    <section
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
            <button
              type="button"
              aria-pressed={view() === "component"}
              onClick={() => setView("component")}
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
                view() === "component"
                  ? ui({ backgroundColor: tokens.color.primary, color: tokens.color.on_primary })
                  : ui({
                      color: tokens.color.text_muted,
                      states: { hover: { backgroundColor: tokens.color.surface_raised } },
                    }),
              )}
            >
              Preview
            </button>
            <button
              type="button"
              aria-pressed={view() === "code"}
              onClick={() => setView("code")}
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
                view() === "code"
                  ? ui({ backgroundColor: tokens.color.primary, color: tokens.color.on_primary })
                  : ui({
                      color: tokens.color.text_muted,
                      states: { hover: { backgroundColor: tokens.color.surface_raised } },
                    }),
              )}
            >
              Code
            </button>
          </div>
          <button
            type="button"
            onClick={copy}
            aria-label={`Copy the ${props.name} example`}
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
                copied() ? cx(icon("check", { size: "sm" }), "text-semantic-success") : icon("copy", { size: "sm" })
              }
              aria-hidden="true"
            />
            <span>{copied() ? "Copied" : "Copy"}</span>
          </button>
        </div>
      </div>
      <Show when={view() === "component"}>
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
                class={cx(
                  ui({
                    marginInline: "auto",
                    display: "flex",
                    width: "full",
                    maxWidth: tokens.breakpoint.xl,
                    minWidth: 0,
                    flexDirection: "column",
                    alignItems: "center",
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
      <Show when={view() === "code"}>
        <div class={cx(ui({ position: "relative" }), props.panelClass ?? "")}>
          <pre class={cx(CODE_PRE, props.codeClass ?? "")}>
            <code>
              <For each={codeTokens()}>
                {(token) => <span class={CODE_INK[token.type]}>{token.value}</span>}
              </For>
            </code>
          </pre>
        </div>
      </Show>
    </section>
  );
}
