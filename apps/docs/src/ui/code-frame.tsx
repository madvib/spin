/** Syntax-highlighted code block with header bar and copy control. */
import { icon } from "minimal-ui/icons";
import { createMemo, createSignal, For, onCleanup, Show } from "solid-js";
import type { JSX } from "solid-js";
import {
  annotateCalls, annotateHovers, annotateTokenPaths, callSummaries, CODE_INK, CodeTip,
  EXAMPLE_DESIGN_SYSTEM, formatExampleHtml, HOVERABLE_CLASS, hoverRangesFor, mode,
  palette, rewriteExampleImports, spacing, theme, tokenLookup, tokenizeCode, WebGlyph,
} from "@spinjs/kit";
import { CATALOG } from "../shell/catalog.ts";
import { cx, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";
import { button } from "minimal-ui/primitives";

const CALL_SUMMARIES = callSummaries(CATALOG.groups.flatMap((group) => group.entries));

const COPIED_MS = 1400;

const FRAME_CLASS = ui({
  position: "relative",
  maxWidth: "full",
  overflow: "hidden",
  borderRadius: tokens.radius.lg,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.surface,
  boxShadow: tokens.shadow.sm,
});
const HEADER_CLASS = ui({
  display: "flex",
  alignItems: "center",
  justifyContent: "between",
  gap: tokens.spacing[2],
  borderBottomWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.neutral[300],
  backgroundColor: tokens.color.surface_raised,
  paddingInline: tokens.spacing[3],
  paddingBlock: tokens.spacing[1],
});
const LABEL_CLASS = ui({
  display: "flex",
  alignItems: "center",
  gap: tokens.spacing[2],
  minWidth: 0,
  textStyle: "code",
  overflowWrap: "anywhere",
});
const MARK_CLASS = ui({
  flexShrink: 0,
  width: tokens.icon.sm,
  height: tokens.icon.sm,
  color: tokens.color.primary,
});
const COPY_CLASS = cx(
  button({ tone: "subtle", size: "xs" }),
  ui({
    display: "inline-flex",
    alignItems: "center",
    flexShrink: 0,
    gap: tokens.spacing[1],
    textStyle: "caption",
    color: tokens.color.text_muted,
    transitionProperty: "colors",
    transitionDuration: tokens.motion.duration.fast,
  }),
);
const CHECKED_ICON_CLASS = cx(icon("check", { size: "sm" }), ui({ color: tokens.color.primary }));
const PRE_CLASS = ui({
  maxWidth: "full",
  whiteSpace: "pre-wrap",
  overflowWrap: "anywhere",
  borderRadius: 0,
  borderWidth: 0,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.surface,
  padding: tokens.spacing[4],
  textStyle: "code",
});
const CODE_CLASS = ui({ textStyle: "code" });

export function CodeFrame(props: {
  readonly code: string;
  readonly verbatim?: boolean;
  readonly lang?: string;
  readonly title?: string;
  readonly copy?: boolean;
  readonly class?: string;
}): JSX.Element {
  const [copied, setCopied] = createSignal(false);
  let preEl: HTMLElement | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  onCleanup(() => clearTimeout(timer));

  const effectiveLang = () => {
    if (props.lang && props.lang.length > 0) return props.lang;
    const trimmed = props.code.trim();
    if (trimmed.startsWith("<")) return "html";
    if (trimmed.startsWith("{") || trimmed.startsWith("[")) return "json";
    if (trimmed.startsWith("npm ") || trimmed.startsWith("npx ") || trimmed.startsWith("bun ")) {
      return "bash";
    }
    return "ts";
  };

  const shown = () => {
    const raw = props.code.trim();
    if (props.verbatim) return raw;
    const lang = effectiveLang();
    const text = lang === "html" || lang === "spin" ? formatExampleHtml(raw) : raw;
    return rewriteExampleImports(text, EXAMPLE_DESIGN_SYSTEM);
  };
  const codeTokens = createMemo(() => tokenizeCode(shown(), effectiveLang()));
  const resolvedTokens = createMemo(() => tokenLookup(theme(), mode(), palette(), spacing()));
  const annotatedTokens = createMemo(() =>
    annotateCalls(
      annotateHovers(
        annotateTokenPaths(codeTokens(), resolvedTokens().values, resolvedTokens().accessors),
        hoverRangesFor(shown()),
      ),
      CALL_SUMMARIES,
    ),
  );

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(shown());
      setCopied(true);
      clearTimeout(timer);
      timer = setTimeout(() => setCopied(false), COPIED_MS);
    } catch {
      // Clipboard unavailable in restricted contexts.
    }
  };

  const showCopy = () => props.copy ?? true;
  const terminal = () => effectiveLang() === "bash";
  const headerLabel = () => props.title ?? (terminal() ? "Terminal" : effectiveLang());
  const spinFile = () => effectiveLang() === "spin" || props.title?.endsWith(".spin");

  return (
    <div class={cx(FRAME_CLASS, props.class)} role="group" aria-label={headerLabel()}>
      <div class={HEADER_CLASS}>
        <span class={LABEL_CLASS}>
          <Show when={spinFile()} fallback={
            <span
              class={cx(MARK_CLASS, terminal() ? icon("terminal", { size: "sm" }) : icon("file-code", { size: "sm" }))}
              aria-hidden="true"
            />
          }>
            <WebGlyph class={MARK_CLASS} />
          </Show>
          <span>{headerLabel()}</span>
        </span>
        <Show when={showCopy()}>
          <button
            type="button"
            onClick={onCopy}
            aria-label={props.title ? `Copy ${props.title}` : "Copy code snippet"}
            class={COPY_CLASS}
          >
            <span
              class={copied() ? CHECKED_ICON_CLASS : icon("copy", { size: "sm" })}
              aria-hidden="true"
            />
            <span>{copied() ? "Copied" : "Copy"}</span>
          </button>
        </Show>
      </div>
      <pre
        ref={(el) => {
          preEl = el;
        }}
        class={PRE_CLASS}
      >
        <code class={CODE_CLASS}>
          <For each={annotatedTokens()}>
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
  );
}

export function Code(props: {
  code: string;
  class?: string;
  lang?: "html" | "json" | "ts" | "bash" | "md" | "css" | "text";
  title?: string;
}): JSX.Element {
  return <CodeFrame code={props.code} class={props.class} lang={props.lang} title={props.title} />;
}
