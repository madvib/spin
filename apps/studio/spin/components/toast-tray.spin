<script lang="ts">
import { icon } from "studio-ui/icons";
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "studio-ui/tokens";
import { button } from "studio-ui/primitives";
import { toast } from "@spinjs/spin/machines";

export const notify = toast({
  placement: "bottom-start",
});
</script>

<div {...notify.Group({ base: ui({ pointerEvents: "none", position: "fixed", bottom: 0, left: 0, zIndex: tokens.z_index.toast, display: "flex", width: "full", maxWidth: tokens.breakpoint.sm, flexDirection: "column", gap: tokens.spacing[2], paddingInline: tokens.spacing[4], paddingBottom: tokens.spacing[4] }) })}>
  <template for={notify.getToasts()} as={row} key={row.id}>
    <div {...notify.Toast(row, { base: ui({ pointerEvents: "auto", transformOrigin: "bottom left", transitionProperty: "all", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }) })}>
      <div class={ui({ display: "flex", alignItems: "start", gap: tokens.spacing[3], borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[3], boxShadow: tokens.shadow.lg })}>
        <div class={ui({ minWidth: 0, flex: 1 })}>
          <div {...notify.Title(row, { base: ui({ textStyle: "label" }) })}>{row.title}</div>
          <div {...notify.Description(row, { base: ui({ textStyle: "body", color: tokens.color.text_muted }) })}>{row.description}</div>
        </div>
        <button
          aria-label="Dismiss"
          {...notify.CloseTrigger(row, { base: `${button({ tone: "bare" })} ${ui({ flexShrink: 0, cursor: "pointer", padding: 0, color: tokens.color.text_muted })}` })}
        ><span class={icon("close", { size: "sm" })} aria-hidden="true"></span></button>
      </div>
    </div>
  </template>
</div>
