import { createEffect, createSignal, onCleanup, Show, type JSX } from "solid-js";
import { rem, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";

const TIP_CLASS = ui({
  position: "fixed",
  zIndex: 60,
  pointerEvents: "none",
  maxWidth: rem(26),
  backgroundColor: tokens.color.surface_raised,
  color: tokens.color.text,
  borderWidth: tokens.border.width,
  borderStyle: "solid",
  borderColor: tokens.color.border,
  borderRadius: tokens.radius.md,
  boxShadow: tokens.shadow.lg,
  paddingBlock: tokens.spacing[2],
  paddingInline: tokens.spacing[3],
});

const HEAD_CLASS = ui({
  textStyle: "code",
  fontWeight: 600,
  whiteSpace: "pre-wrap",
  overflowWrap: "anywhere",
});
const BODY_CLASS = ui({
  textStyle: "caption",
  color: tokens.color.text_muted,
  whiteSpace: "pre-wrap",
  overflowWrap: "anywhere",
  borderTopWidth: tokens.border.width,
  borderTopStyle: "solid",
  borderTopColor: tokens.color.border,
  paddingTop: tokens.spacing[2],
  marginTop: tokens.spacing[2],
});

/**
 * One shared hover tip for a code block: delegates mouseover on the target
 * element, reads `data-hover` text from the annotated span, and flips above
 * or below the span. Replaces the native `title` popup on code surfaces.
 */
export function CodeTip(props: { readonly target: () => HTMLElement | undefined }): JSX.Element {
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
    const onOver = (event: MouseEvent): void => {
      const el = (event.target as HTMLElement).closest<HTMLElement>("[data-hover]");
      const hover = el?.dataset.hover;
      if (el === null || hover === undefined || hover === "") {
        hide();
        return;
      }
      if (anchor !== el) {
        anchor = el;
        setPos(null);
        setText(hover);
        requestAnimationFrame(place);
      }
    };
    target.addEventListener("mouseover", onOver);
    target.addEventListener("mouseleave", hide);
    target.addEventListener("mousedown", hide);
    window.addEventListener("scroll", hide, true);
    onCleanup(() => {
      target.removeEventListener("mouseover", onOver);
      target.removeEventListener("mouseleave", hide);
      target.removeEventListener("mousedown", hide);
      window.removeEventListener("scroll", hide, true);
    });
  });

  return (
    <Show when={text()}>
      {(value) => {
        const lines = value().split("\n");
        const head = lines[0] ?? "";
        const body = lines.slice(1).join("\n");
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
            <div class={HEAD_CLASS}>{head}</div>
            <Show when={body !== ""}>
              <div class={BODY_CLASS}>{body}</div>
            </Show>
          </div>
        );
      }}
    </Show>
  );
}
