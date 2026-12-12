import { icon } from "spin/icons";
import { Show } from "solid-js";
import { linkedFor, setLinked } from "../../lib/lockstep.ts";

/**
 * Whether a group's values move together.
 *
 * Linked — the default — one row's track sets that row and every sibling by
 * the same ratio, because a scale is one decision rather than fourteen.
 * Unlinked, a step is wrong on its own and moves alone.
 */
import { cx, rem, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "spin/tokens";
import { button } from "spin/primitives";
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
export default function LinkToggle(props: { group: string; ratio?: string }) {
  const linked = () => linkedFor(props.group);
  return (
    <span class={ui({ display: "inline-flex", alignItems: "center" })}>
      <button
        type="button"
        class={cx(
          button({ tone: "secondary", size: "sm" }),
          ui({
            display: "flex",
            alignItems: "center",
            gap: tokens.spacing[2],
            flexShrink: 0,
            textStyle: "caption",
          }),
          !linked() && ui({ backgroundColor: "transparent", color: tokens.color.text_muted }),
          linked() && ui({ borderColor: tokens.color.primary }),
        )}
      >
        <span
          class={cx(
            linked() ? icon("link-2", { size: "sm" }) : icon("unlink", { size: "sm" }),
            ui({ display: "inline-block", flexShrink: 0 }),
          )}
          aria-hidden="true"
        />
        <span>{linked() ? "Linked" : "Unlinked"}</span>
        <Show when={linked() && props.ratio}>
          {(factor) => (
            <span class={ui({ textStyle: "code", color: tokens.color.primary })}>{factor()}</span>
          )}
        </Show>
      </button>
      <span class={cx(hintChip, ui({ insetInlineEnd: 0, insetInlineStart: "auto", translate: "none" }))}>
        {linked()
          ? "Linked: one step moves every step by the same ratio"
          : "Unlinked: each step moves alone"}
      </span>
    </span>
  );
}
