<script lang="ts">
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
import { menu } from "@spinjs/components/menu";

const s = menu({});
</script>

<div class={ui({ position: "relative", flexShrink: 0 })}>
  <button
    aria-label="Theme actions"
    data-testid="theme-menu"
    {...s.Trigger({ base: `button-bare ${ui({ display: "inline-flex", height: tokens.spacing[8], width: tokens.spacing[8], alignItems: "center", justifyContent: "center", borderRadius: tokens.radius.md, padding: 0, opacity: 0.7, transitionProperty: ["opacity"], states: { hover: { opacity: 1 } } })}` })}
  >
    <span class={`icon-md i-lucide-ellipsis-vertical ${ui({ display: "inline-block", height: tokens.spacing[4], width: tokens.spacing[4] })}`} aria-hidden="true"></span>
  </button>
  <div {...s.Positioner({ base: ui({ position: "absolute", right: 0, zIndex: tokens.z_index.dropdown, width: "max-content" }) })}>
    <div {...s.Content({ base: ui({ borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[1], boxShadow: tokens.shadow.lg }) })}>
      <template for={s.getBlocks()} as={block} key={block.id}>
        <div {...s.ItemGroup(block, { base: ui({ paddingBlock: tokens.spacing[1] }) })}>
          <template for={s.getRows(block)} as={row} key={row.value}>
            <div {...s.Item(row, { base: `button-bare ${ui({ position: "relative", display: "flex", alignItems: "center", gap: tokens.spacing[2], borderRadius: tokens.radius.md, paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], textStyle: "body", transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, cursor: "default", states: { hover: { backgroundColor: tokens.color.surface_sunken } } })}` })}>
              <span class={ui({ flexShrink: 0, color: tokens.color.text_muted })} aria-hidden="true"><span class={`icon-md i-lucide-copy ${ui({ display: "inline-block", height: tokens.spacing[4], width: tokens.spacing[4] })}`} aria-hidden="true" show={row.value === "duplicate"}></span><span class={`icon-md i-lucide-rotate-cw ${ui({ display: "inline-block", height: tokens.spacing[4], width: tokens.spacing[4] })}`} aria-hidden="true" show={row.value === "reload"}></span><span class={`icon-md i-lucide-sun ${ui({ display: "inline-block", height: tokens.spacing[4], width: tokens.spacing[4] })}`} aria-hidden="true" show={row.value === "add-light" || row.value === "remove-light"}></span><span class={`icon-md i-lucide-moon ${ui({ display: "inline-block", height: tokens.spacing[4], width: tokens.spacing[4] })}`} aria-hidden="true" show={row.value === "add-dark" || row.value === "remove-dark"}></span><span class={`icon-md i-lucide-eraser ${ui({ display: "inline-block", height: tokens.spacing[4], width: tokens.spacing[4] })}`} aria-hidden="true" show={row.value === "discard"}></span><span class={`icon-md i-lucide-trash ${ui({ display: "inline-block", height: tokens.spacing[4], width: tokens.spacing[4] })}`} aria-hidden="true" show={row.value === "delete"}></span></span>
              <span {...s.ItemText(row, { base: ui({ minWidth: 0, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }) })}>{row.label}</span>
              <span {...s.ItemShortcut(row, { base: ui({ flexShrink: 0, textStyle: "caption", color: tokens.color.text_muted }) })}>{row.shortcut}</span>
            </div>
          </template>
        </div>
        <hr {...s.Separator(block)} />
      </template>
    </div>
  </div>
</div>