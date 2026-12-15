/** Syntax-highlighted code block with header bar and copy control. */
import { icon } from "minimal-ui/icons";
import { createMemo, createSignal, For, onCleanup, Show } from "solid-js";
import type { JSX } from "solid-js";
import { annotateCalls, annotateHovers, annotateTokenPaths, callSummaries, CODE_INK, CodeTip, formatExampleHtml, HOVERABLE_CLASS, hoverRangesFor, mode, rewriteExampleImports, theme, tokenizeCode } from "@spinjs/kit";
import { CATALOG } from "../shell/catalog.ts";

const CALL_SUMMARIES = callSummaries(CATALOG.groups.flatMap((group) => group.entries));
import { designLanguages, isDesignLanguage, parseTokens, resolveTheme } from "@spinjs/theme";
import { cx, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "minimal-ui/tokens";
import { button } from "minimal-ui/primitives";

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
  borderColor: tokens.color.border,
  backgroundColor: tokens.color.surface_raised,
  paddingInline: tokens.spacing[3],
  paddingBlock: tokens.spacing[1],
});
const LABEL_CLASS = ui({ textStyle: "caption", color: tokens.color.text_muted });
const COPY_CLASS = cx(
  button({ tone: "subtle", size: "xs" }),
  ui({
    position: "absolute",
    right: tokens.spacing[2],
    bottom: tokens.spacing[2],
    display: "inline-flex",
    alignItems: "center",
    gap: tokens.spacing[1],
    borderRadius: tokens.radius.md,
    borderWidth: tokens.border.width,
    borderStyle: "solid",
    borderColor: tokens.color.border,
    backgroundColor: tokens.color.surface_raised,
    boxShadow: tokens.shadow.sm,
    textStyle: "code",
    color: tokens.color.text_muted,
    transitionProperty: "colors",
    transitionDuration: tokens.motion.duration.fast,
  }),
);
const CHECKED_ICON_CLASS = cx(icon("check", { size: "sm" }), ui({ color: tokens.color.primary }));
const PRE_CLASS = ui({
  maxWidth: "full",
  whiteSpace: "pre",
  overflowX: "auto",
  scrollbarWidth: "none",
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
    const lang = effectiveLang();
    const text = lang === "html" || lang === "spin" ? formatExampleHtml(raw) : raw;
    return rewriteExampleImports(text, "minimal-ui");
  };
  const codeTokens = createMemo(() => tokenizeCode(shown(), effectiveLang()));
  const resolvedValues = createMemo(() => {
    const name = theme();
    const doc = isDesignLanguage(name) ? designLanguages[name] : designLanguages.minimal;
    return resolveTheme(doc, mode()).values;
  });
  const annotatedTokens = createMemo(() =>
    annotateCalls(
      annotateHovers(annotateTokenPaths(codeTokens(), resolvedValues()), hoverRangesFor(shown())),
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
  const headerLabel = () => props.title ?? effectiveLang();

  return (
    <div class={cx(FRAME_CLASS, props.class)}>
      <div class={HEADER_CLASS}>
        <span class={LABEL_CLASS}>{headerLabel()}</span>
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
              <span class={cx(CODE_INK[token.type], token.title !== undefined ? HOVERABLE_CLASS : "")} data-hover={token.title}>
                {token.value}
              </span>
            )}
          </For>
        </code>
      </pre>
      <CodeTip target={() => preEl} ink={CODE_INK} />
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
