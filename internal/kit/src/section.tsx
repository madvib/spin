/**
 * The page furniture the apps share: a marked section, and a code block.
 *
 * The studio, the docs and the reference each grew their own copy of the same
 * two pieces — a heading with a bar in the acting colour and a note under it,
 * and a block of code with a copy control. They are one design decision, so
 * they live here once: a page that marks its sections differently from the
 * next page is a page that reads as a different product.
 */
import { icon } from "@spinjs/spinnaret/runtime";
import { createMemo, createSignal, For, onCleanup, Show } from "solid-js";
import { Dynamic } from "solid-js/web";
import type { JSX } from "solid-js";
import { CODE_INK, tokenizeCode, type CodeToken } from "./specimen.tsx";
import { cx, rem, ui } from "@spinjs/spinnaret/runtime";
import { button } from "@spinjs/runtime/primitives";
import { tokens } from "@spinjs/theme/tokens";
const hintChip = ui({
  visibility: "hidden",
  position: "absolute",
  zIndex: tokens.z_index.dropdown,
  textStyle: "caption",
  backgroundColor: tokens.color.surface_raised,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  borderRadius: tokens.radius.sm,
  paddingBlock: tokens.spacing[1],
  paddingInline: tokens.spacing[2],
  overflow: "hidden",
  color: tokens.color.text,
  width: "max-content",
  maxWidth: rem(16),
  insetInlineStart: 0,
  top: "full",
  states: {
    groupHover: { visibility: "visible" },
    groupFocus: { visibility: "visible" },
    popoverOpen: { visibility: "visible" },
  },
});

/**
 * The bar that marks a section: the acting colour and nothing else.
 */
export function Marker(props: { tone?: "primary" | "accent" }) {
  return (
    <span
      class={cx(
        ui({
          display: "block",
          height: tokens.spacing[1],
          width: tokens.spacing[4],
          flexShrink: 0,
          borderRadius: tokens.radius.full,
        }),
        props.tone === "accent"
          ? ui({ backgroundColor: tokens.color.accent, color: tokens.color.on_accent })
          : ui({ backgroundColor: tokens.color.primary, color: tokens.color.on_primary }),
      )}
      aria-hidden="true"
    />
  );
}

/**
 * A heading with its copyable anchor: the title links to `#id` and a `#`
 * affordance fades in on hover. One implementation for section headings
 * and markdown headings alike.
 */
export function HeadingLink(props: {
  readonly id?: string;
  readonly level?: 1 | 2 | 3 | 4 | 5 | 6;
  readonly marker?: boolean;
  readonly tone?: "primary" | "accent";
  readonly aside?: JSX.Element;
  readonly class?: string;
  readonly children: JSX.Element;
}): JSX.Element {
  const Tag = (() => `h${props.level ?? 2}`) as () => "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
  return (
    <Dynamic
      component={Tag()}
      id={props.id}
      class={cx(
        ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] }),
        props.class ?? "",
      )}
    >
      <Show when={props.marker === true}>
        <Marker tone={props.tone} />
      </Show>
      <Show when={props.id} fallback={<span class={ui({ minWidth: 0 })}>{props.children}</span>}>
        {(id) => (
          <a
            href={`#${id()}`}
            class={cx(
              "group",
              ui({
                display: "inline-flex",
                minWidth: 0,
                alignItems: "center",
                gap: tokens.spacing[2],
                textDecorationLine: "none",
                color: tokens.color.text,
              }),
            )}
          >
            <span class={ui({ minWidth: 0 })}>{props.children}</span>
            <span
              class={ui({
                textStyle: "code",
                color: tokens.color.text_muted,
                opacity: 0,
                transitionProperty: "opacity",
                transitionDuration: tokens.motion.duration.fast,
                states: { groupHover: { opacity: 1 } },
              })}
              aria-hidden="true"
            >
              #
            </span>
          </a>
        )}
      </Show>
      {props.aside}
    </Dynamic>
  );
}

/**
 * A section: a marked title, an optional fact and control on the right, an
 * optional line of copy, and the content under it.
 */
export function Section(props: {
  title: string;
  /** An anchor for in-page links. */
  id?: string;
  /** The fact the section carries: how many steps, how many curves. */
  fact?: string;
  /** One line: what the section is for. */
  note?: string;
  /** Hover text for the title's info mark: copy that explains, out of the way. */
  info?: string;
  /** The colour the section's family wears. */
  tone?: "primary" | "accent";
  /** A control that belongs to the section, on the right of its heading. */
  aside?: JSX.Element;
  /** Extra classes on the section — page rhythm, anchors, a measure. */
  class?: string;
  /** Whether the section's copy reads muted. The docs' prose does. */
  muted?: boolean;
  children: JSX.Element;
}) {
  return (
    <section
      class={cx(
        ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[4] }),
        props.class ?? "",
      )}
      id={props.id}
      aria-label={props.title}
    >
      <div
        class={ui({
          display: "flex",
          alignItems: "center",
          justifyContent: "between",
          gap: tokens.spacing[4],
        })}
      >
        <HeadingLink id={props.id} marker tone={props.tone}>
          {props.title}
        </HeadingLink>
          <Show when={props.info}>
            {(info) => (
              <span
                class={cx(
                  "group",
                  ui({ position: "relative", display: "inline-flex", alignItems: "center" }),
                )}
              >
                <button
                  type="button"
                  class={ui({
                    display: "inline-flex",
                    alignItems: "center",
                    color: tokens.color.text_muted,
                  })}
                  aria-label={info()}
                >
                  <span
                    class={cx(
                      icon("info"),
                      ui({ display: "inline-block", flexShrink: 0, textStyle: "code" }),
                    )}
                    aria-hidden="true"
                  />
                </button>
                <span
                  class={cx(
                    hintChip,
                    ui({
                      marginTop: tokens.spacing[1],
                      whiteSpace: "normal",
                    }),
                  )}
                >
                  {info()}
                </span>
              </span>
            )}
          </Show>
        <div
          class={ui({
            display: "flex",
            flexShrink: 0,
            alignItems: "center",
            gap: tokens.spacing[2],
          })}
        >
          <Show when={props.fact}>
            <span class={ui({ textStyle: "body", color: tokens.color.text_muted })}>
              {props.fact}
            </span>
          </Show>
          {props.aside}
        </div>
      </div>
      <Show when={props.note}>
        <p class={ui({ maxWidth: tokens.breakpoint.md, color: tokens.color.text_muted })}>
          {props.note}
        </p>
      </Show>
      <Show when={props.muted} fallback={props.children}>
        <div
          class={ui({
            display: "flex",
            flexDirection: "column",
            gap: tokens.spacing[4],
            color: tokens.color.text_muted,
          })}
        >
          {props.children}
        </div>
      </Show>
    </section>
  );
}

/** The copy control's word, while it holds the clipboard. */
const COPIED_MS = 1500;

/**
 * A block of code, with the optional copy control that belongs to it.
 *
 * The block's type is the prose primitive's (the mono face and the spacing);
 * the chrome here is the app's own surface. A `<pre>` outside a `.prose`
 * column carries no surface of its own, so a code view in a tool has to state
 * one — and every tool states the same one.
 */
export function CodeBlock(props: {
  code: string;
  /** The fenced block's language: ts, json, html, bash, or absent. */
  lang?: string;
  /** Extra classes on the block. */
  class?: string;
  /** Show the copy control. Off for a block that is not meant to be taken. */
  copy?: boolean;
  /** A name for the block, for the copy control's reader. */
  label?: string;
}) {
  const [copied, setCopied] = createSignal(false);
  let timer: ReturnType<typeof setTimeout> | undefined;
  onCleanup(() => clearTimeout(timer));
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(props.code);
      setCopied(true);
      clearTimeout(timer);
      timer = setTimeout(() => setCopied(false), COPIED_MS);
    } catch {
      // The clipboard is a permission, not a guarantee: no permission, no copy.
    }
  };
  const codeTokens = createMemo<readonly CodeToken[]>(() =>
    props.lang === undefined
      ? [{ type: "plain", value: props.code }]
      : tokenizeCode(props.code, props.lang),
  );
  return (
    <div class={ui({ position: "relative" })}>
      <pre
        class={cx(
          ui({
            overflowX: "auto",
            borderRadius: tokens.radius.md,
            borderWidth: tokens.border.width,
            borderStyle: "solid",
            borderColor: tokens.color.border,
            backgroundColor: tokens.color.surface,
            padding: tokens.spacing[4],
            textStyle: "code",
            color: tokens.color.text_muted,
          }),
          props.class ?? "",
        )}
      >
        <code>
          <For each={codeTokens()}>
            {(token) => <span class={CODE_INK[token.type]}>{token.value}</span>}
          </For>
        </code>
      </pre>
      <Show when={props.copy}>
        <button
          type="button"
          onClick={copy}
          class={cx(
            button({ tone: "secondary", size: "sm" }),
            ui({ position: "absolute", insetInlineEnd: tokens.spacing[2], top: tokens.spacing[2] }),
          )}
          aria-label={props.label === undefined ? "Copy this code" : `Copy ${props.label}`}
        >
          {copied() ? "copied" : "copy"}
        </button>
      </Show>
    </div>
  );
}
