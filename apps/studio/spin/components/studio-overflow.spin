<script lang="ts">
import { icon } from "studio-ui/icons";
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
import { button } from "studio-ui/primitives";
import { menu } from "@spinjs/runtime/menu";

const s = menu({});
</script>

<div class={ui({ position: "relative", flexShrink: 0 })}>
  <button
    aria-label="Studio options"
    data-testid="studio-overflow"
    {...s.Trigger({ base: `${button({ tone: "bare" })} ${ui({ display: "inline-flex", height: tokens.spacing[8], width: tokens.spacing[8], flexShrink: 0, alignItems: "center", justifyContent: "center", borderRadius: tokens.radius.md, padding: 0, color: tokens.color.text_muted, states: { hover: { backgroundColor: tokens.color.surface } } })}` })}
  >
    <span class={`${icon("ellipsis-vertical")} ${ui({ display: "inline-block" })}`} aria-hidden="true"></span>
  </button>
  <div {...s.Positioner({ base: ui({ position: "absolute", right: 0, zIndex: tokens.z_index.dropdown, width: "max-content" }) })}>
    <div {...s.Content({ base: ui({ borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[1], boxShadow: tokens.shadow.lg }) })}>
      <template for={s.getBlocks()} as={block} key={block.id}>
        <div {...s.ItemGroup(block, { base: ui({ paddingBlock: tokens.spacing[1] }) })}>
          <span show={block.label !== null} {...s.ItemGroupLabel(block, { base: ui({ display: "block", paddingInline: tokens.spacing[2], paddingBottom: tokens.spacing[1], textStyle: "caption-emphasized", color: tokens.color.text_muted }) })}>{block.label}</span>
          <template for={s.getRows(block)} as={row} key={row.value}>
            <div {...s.Item(row, { base: `${button({ tone: "bare" })} ${ui({ position: "relative", display: "flex", alignItems: "center", gap: tokens.spacing[2], borderRadius: tokens.radius.md, paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], textStyle: "body", transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, cursor: "default", states: { hover: { backgroundColor: tokens.color.surface_sunken } } })}` })}>
              <span {...s.ItemText(row, { base: ui({ minWidth: 0, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }) })}>{row.label}</span>
            </div>
          </template>
        </div>
        <hr show={block.separator} {...s.Separator(block)} />
      </template>
    </div>
  </div>
</div>
