/**
 * Syntax-highlighted code block with a header bar (filename or language tag)
 * and an always-available copy control.
 */
import { icon } from "spin/icons";
import { createMemo, createSignal, For, onCleanup, Show } from "solid-js";
import type { JSX } from "solid-js";
import { CODE_INK, rewriteExampleImports, tokenizeCode } from "@spinjs/kit";
import { cx, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "spin/tokens";
import { button } from "spin/primitives";

const COPIED_MS = 1400;

export function CodeFrame(props: {
  readonly code: string;
  readonly lang?: string;
  readonly title?: string;
  readonly copy?: boolean;
  readonly class?: string;
}): JSX.Element {
  const [copied, setCopied] = createSignal(false);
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

  const shown = () => rewriteExampleImports(props.code.trim());
  const codeTokens = createMemo(() => tokenizeCode(shown(), effectiveLang()));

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
    <div
      class={cx(
        ui({
          maxWidth: "full",
          overflow: "hidden",
          borderRadius: tokens.radius.lg,
          borderWidth: tokens.border.width,
          borderStyle: "solid",
          borderColor: tokens.color.border,
          backgroundColor: tokens.color.surface,
          boxShadow: tokens.shadow.sm,
        }),
        props.class,
      )}
    >
      <div
        class={ui({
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
        })}
      >
        <span class={ui({ textStyle: "caption", color: tokens.color.text_muted })}>
          {headerLabel()}
        </span>
        <Show when={showCopy()}>
          <button
            type="button"
            onClick={onCopy}
            aria-label={props.title ? `Copy ${props.title}` : "Copy code snippet"}
            class={cx(
              button({ tone: "subtle", size: "xs" }),
              ui({
                display: "inline-flex",
                alignItems: "center",
                gap: tokens.spacing[1],
                textStyle: "code",
                color: tokens.color.text_muted,
                transitionProperty: "colors",
                transitionDuration: tokens.motion.duration.fast,
              }),
            )}
          >
            <span
              class={
                copied()
                  ? cx(icon("check", { size: "sm" }), ui({ color: tokens.color.primary }))
                  : icon("copy", { size: "sm" })
              }
              aria-hidden="true"
            />
            <span>{copied() ? "Copied" : "Copy"}</span>
          </button>
        </Show>
      </div>
      <pre
        class={ui({
          maxWidth: "full",
          whiteSpace: "pre-wrap",
          overflowWrap: "break-word",
          borderRadius: 0,
          borderWidth: 0,
          borderStyle: "solid",
          borderColor: tokens.color.border,
          backgroundColor: tokens.color.surface,
          padding: tokens.spacing[4],
          textStyle: "code",
        })}
      >
        <code class={ui({ textStyle: "code" })}>
          <For each={codeTokens()}>
            {(token) => <span class={CODE_INK[token.type]}>{token.value}</span>}
          </For>
        </code>
      </pre>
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
