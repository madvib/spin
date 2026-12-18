import { createEffect, createSignal, For, onCleanup, Show, type JSX } from "solid-js";
import { cx, rem, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
import { tokenizeCode, type CodeTokenType } from "./code.ts";

const TIP_CLASS = ui({
  position: "fixed",
  zIndex: 60,
  pointerEvents: "none",
  maxWidth: rem(32),
  maxHeight: rem(34),
  overflowY: "auto",
  backgroundColor: tokens.color.surface_raised,
  color: tokens.color.text,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  borderRadius: tokens.radius.lg,
  boxShadow: tokens.shadow.lg,
  padding: tokens.spacing[3],
});

const SIG_CLASS = ui({
  textStyle: "code",
  backgroundColor: tokens.color.surface,
  borderRadius: tokens.radius.md,
  paddingBlock: tokens.spacing[2],
  paddingInline: tokens.spacing[3],
  whiteSpace: "pre-wrap",
  overflowWrap: "anywhere",
});

const DOCS_CLASS = ui({
  display: "flex",
  flexDirection: "column",
  gap: tokens.spacing[2],
  color: tokens.color.text_muted,
  textStyle: "body",
});

const HEADING_CLASS = ui({ textStyle: "label", color: tokens.color.text });
const BOLD_CLASS = ui({ fontWeight: 600, color: tokens.color.text });
const CODE_CHIP_CLASS = ui({
  textStyle: "code",
  backgroundColor: tokens.color.surface,
  borderRadius: tokens.radius.sm,
  paddingInline: tokens.spacing[1],
});
const LINK_CLASS = ui({ color: tokens.color.primary, textDecoration: "underline" });
const LIST_ROW_CLASS = ui({
  display: "flex",
  gap: tokens.spacing[2],
  alignItems: "flex-start",
});

const INLINE_SPLIT = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;

function renderInline(text: string): JSX.Element[] {
  const out: JSX.Element[] = [];
  let key = 0;
  for (const part of text.split(INLINE_SPLIT)) {
    if (part === "") continue;
    key += 1;
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      out.push(
        <span class={BOLD_CLASS} data-key={key}>
          {part.slice(2, -2)}
        </span>,
      );
    } else if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      out.push(
        <span class={CODE_CHIP_CLASS} data-key={key}>
          {part.slice(1, -1)}
        </span>,
      );
    } else if (part.startsWith("[")) {
      const close = part.indexOf("](");
      const label = close === -1 ? part : part.slice(1, close);
      out.push(
        <span class={LINK_CLASS} data-key={key}>
          {label}
        </span>,
      );
    } else {
      out.push(<span data-key={key}>{part}</span>);
    }
  }
  return out;
}

function renderDocsBlock(block: string, key: number): JSX.Element {
  const heading = /^#{1,6}\s+(.*)$/.exec(block.trim());
  if (heading !== null) {
    return (
      <div class={HEADING_CLASS} data-key={key}>
        {heading[1]}
      </div>
    );
  }
  const lines = block.split("\n").filter((line) => line.trim() !== "");
  if (lines.length > 0 && lines.every((line) => /^\s*[-*]\s+/.test(line))) {
    return (
      <div class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[1] })} data-key={key}>
        <For each={lines}>
          {(line) => (
            <span class={LIST_ROW_CLASS}>
              <span aria-hidden="true">•</span>
              <span>{renderInline(line.replace(/^\s*[-*]\s+/, ""))}</span>
            </span>
          )}
        </For>
      </div>
    );
  }
  return (
    <p class={ui({ margin: 0 })} data-key={key}>
      {renderInline(lines.join(" "))}
    </p>
  );
}

/**
 * One shared hover tip for a code block: delegates mouseover on the target
 * element, reads `data-hover` text from the annotated span, and flips above
 * or below the span. The hover text is `signature\n\ndocs` (markdown-lite
 * docs, rendered here); signature is re-tokenized for ink colors.
 */
export function CodeTip(props: {
  readonly target: () => HTMLElement | undefined;
  readonly ink: Readonly<Record<CodeTokenType, string>>;
}): JSX.Element {
  const [text, setText] = createSignal<string | null>(null);
  const [pos, setPos] = createSignal<{ left: number; top: number } | null>(null);
  let tip: HTMLDivElement | undefined;
  let anchor: HTMLElement | undefined;

  const hide = (): void => {
    anchor = undefined;
    setText(null);
    setPos(null);
  };

  const place = (): void => {
    if (anchor === undefined || tip === undefined) return;
    const rect = anchor.getBoundingClientRect();
    const width = tip.offsetWidth;
    const height = tip.offsetHeight;
    const left = Math.min(
      Math.max(rect.left + rect.width / 2 - width / 2, 8),
      Math.max(8, window.innerWidth - width - 8),
    );
    const above = rect.top - height - 8;
    setPos({ left, top: above >= 8 ? above : rect.bottom + 8 });
  };

  createEffect(() => {
    const target = props.target();
    if (target === undefined) return;
    const reveal = (eventTarget: EventTarget | null): void => {
      const el = eventTarget instanceof Element
        ? eventTarget.closest<HTMLElement>("[data-hover]")
        : null;
      const hover = el?.dataset.hover;
      if (el === null || hover === undefined || hover === "") {
        hide();
        return;
      }
      if (anchor !== el) {
        anchor = el;
        setPos(null);
        requestAnimationFrame(place);
      }
      setText(hover);
    };
    const onOver = (event: MouseEvent): void => reveal(event.target);
    const onFocus = (event: FocusEvent): void => reveal(event.target);
    const onFocusOut = (event: FocusEvent): void => {
      const next = event.relatedTarget;
      if (next instanceof Node && target.contains(next)) return;
      hide();
    };
    target.addEventListener("mouseover", onOver);
    target.addEventListener("mouseleave", hide);
    target.addEventListener("mousedown", hide);
    target.addEventListener("focusin", onFocus);
    target.addEventListener("focusout", onFocusOut);
    window.addEventListener("scroll", hide, true);
    onCleanup(() => {
      target.removeEventListener("mouseover", onOver);
      target.removeEventListener("mouseleave", hide);
      target.removeEventListener("mousedown", hide);
      target.removeEventListener("focusin", onFocus);
      target.removeEventListener("focusout", onFocusOut);
      window.removeEventListener("scroll", hide, true);
    });
  });

  return (
    <Show when={text()} keyed>
      {(value) => {
        const cut = value.indexOf("\n\n");
        const sig = cut === -1 ? value : value.slice(0, cut);
        const docs = cut === -1 ? "" : value.slice(cut + 2).trim();
        const blocks = docs === "" ? [] : docs.split(/\n\n+/).filter((b) => b.trim() !== "");
        const tokenValue =
          cut === -1 && !sig.includes("(") ? /^([\w.\[\]-]+) = (.+)$/.exec(sig.trim()) : null;
        const registrySummary = cut === -1 && tokenValue === null && /^[\w$]+ — /.test(sig.trim());
        if (registrySummary) {
          return (
            <div
              ref={(el) => {
                tip = el;
              }}
              role="tooltip"
              class={TIP_CLASS}
              style={{
                left: `${pos()?.left ?? 0}px`,
                top: `${pos()?.top ?? 0}px`,
                opacity: pos() === null ? "0" : "1",
              }}
            >
              <div class={DOCS_CLASS}>
                <p class={ui({ margin: 0 })}>{sig.trim()}</p>
              </div>
            </div>
          );
        }
        if (tokenValue !== null) {
          const path = tokenValue[1]!;
          const resolved = tokenValue[2]!;
          const isHex = /^#[\da-f]{3,8}$/i.test(resolved);
          return (
            <div
              ref={(el) => {
                tip = el;
              }}
              role="tooltip"
              class={TIP_CLASS}
              style={{
                left: `${pos()?.left ?? 0}px`,
                top: `${pos()?.top ?? 0}px`,
                opacity: pos() === null ? "0" : "1",
              }}
            >
              <div
                class={ui({
                  display: "flex",
                  alignItems: "center",
                  gap: tokens.spacing[2],
                  textStyle: "code",
                })}
              >
                <Show when={isHex}>
                  <span
                    class={ui({
                      width: tokens.spacing[4],
                      height: tokens.spacing[4],
                      flexShrink: 0,
                      borderRadius: tokens.radius.sm,
                      borderWidth: tokens.border.width,
                      borderStyle: "solid",
                      borderColor: tokens.color.border,
                    })}
                    style={{ background: resolved }}
                  />
                </Show>
                <span>{path}</span>
                <span class={ui({ color: tokens.color.text_muted })}>= {resolved}</span>
              </div>
            </div>
          );
        }
        return (
          <div
            ref={(el) => {
              tip = el;
            }}
            role="tooltip"
            class={TIP_CLASS}
            style={{
              left: `${pos()?.left ?? 0}px`,
              top: `${pos()?.top ?? 0}px`,
              opacity: pos() === null ? "0" : "1",
            }}
          >
            <div class={SIG_CLASS}>
              <For each={tokenizeCode(sig, "ts")}>
                {(token) => <span class={props.ink[token.type]}>{token.value}</span>}
              </For>
            </div>
            <Show when={blocks.length > 0}>
              <div class={cx(DOCS_CLASS, ui({ marginTop: tokens.spacing[3] }))}>
                <For each={blocks}>{(block, index) => renderDocsBlock(block, index())}</For>
              </div>
            </Show>
          </div>
        );
      }}
    </Show>
  );
}
