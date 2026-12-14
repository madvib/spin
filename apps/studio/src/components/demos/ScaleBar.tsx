import { createSignal, onCleanup } from "solid-js";
import { ui, v } from "@spinjs/spinnaret/runtime";
import { tokens } from "studio-ui/tokens";

function toRem(px: number): string {
  if (px <= 0) return "0";
  const raw = px / 16;
  const step = raw >= 0.5 ? 0.125 : 0.0625;
  const snapped = Number((Math.round(raw / step) * step).toFixed(4));
  return snapped <= 0 ? "0" : `${snapped}rem`;
}

/**
 * One spacing step as a bar: width reads the theme custom property when
 * idle, the proposed px while dragging; fill is the theme's acting colour.
 */
export default function ScaleBar(props: {
  fill: string | undefined;
  variable: string;
  px: number | undefined;
  maxPx?: number;
  onCommit: (rem: string) => void;
  onPreview?: (rem: string) => void;
  onCancel?: () => void;
}) {
  const [dragPx, setDragPx] = createSignal<number | undefined>(undefined);
  const shown = () => dragPx() ?? props.px ?? 0;
  const max = () => props.maxPx ?? 320;
  let startX = 0;
  let startPx = 0;

  let handle: HTMLElement | undefined;
  const clearDragHandlers = () => {
    if (handle) {
      handle.onpointermove = null;
      handle.onpointerup = null;
      handle.onpointercancel = null;
    }
  };
  // Unmount mid-drag must abandon the preview, not leak its paint.
  onCleanup(() => {
    if (dragPx() !== undefined) props.onCancel?.();
    clearDragHandlers();
  });

  const clampPx = (raw: number) => Math.min(Math.max(0, raw), max());
  const onPointerMove = (event: PointerEvent) => {
    if (dragPx() === undefined && Math.abs(event.clientX - startX) < 3) return;
    const px = clampPx(startPx + event.clientX - startX);
    setDragPx(px);
    props.onPreview?.(toRem(px));
  };
  const endDrag = (event: PointerEvent) => {
    (event.currentTarget as Element).releasePointerCapture?.(event.pointerId);
    clearDragHandlers();
    const final = dragPx();
    setDragPx(undefined);
    if (final !== undefined) props.onCommit(toRem(clampPx(final)));
  };

  return (
    <div
      class={ui({
        height: tokens.spacing[6],
        overflow: "hidden",
        borderRadius: tokens.radius.md,
        backgroundColor: tokens.color.surface_sunken,
      })}
    >
      <div
        class={ui({
          height: "full",
          borderRadius: tokens.radius.md,
          cursor: "col-resize",
          backgroundColor: v("--scalebar-fill", "transparent"),
          width: v("--scalebar-width", tokens.spacing[0]),
        })}
        style={{
          "--scalebar-fill": props.fill ?? "transparent",
          "--scalebar-width":
            dragPx() === undefined
              ? `var(${props.variable})`
              : `${Math.min(dragPx() ?? 0, max())}px`,
        }}
        onPointerDown={(event) => {
          startX = event.clientX;
          startPx = shown();
          handle = event.currentTarget;
          (event.currentTarget as Element).setPointerCapture?.(event.pointerId);
          event.currentTarget.onpointermove = onPointerMove;
          event.currentTarget.onpointerup = endDrag;
          event.currentTarget.onpointercancel = () => {
            clearDragHandlers();
            setDragPx(undefined);
            props.onCancel?.();
          };
        }}
      />
    </div>
  );
}
