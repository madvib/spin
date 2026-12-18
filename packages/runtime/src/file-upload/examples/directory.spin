<script lang="ts">
import { icon } from "@spinjs/spinnaret/runtime";
import { button } from "@spinjs/spin/primitives";
import { cx, outset, ui } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { fileUpload } from "@spinjs/spin/machines";

const upload = fileUpload({ maxFiles: 100, directory: true });
</script>

<div {...upload.Root({ base: ui({ width: "full" }) })}>
  <div {...upload.Dropzone({
    base: cx(button({}), ui({ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: tokens.spacing[1], borderRadius: tokens.radius.lg, backgroundColor: tokens.color.surface, paddingInline: tokens.spacing[4], paddingBlock: tokens.spacing[6], textAlign: "center", transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate })),
    dragging: ui({ borderColor: tokens.color.primary, backgroundColor: tokens.color.surface_raised }),
    focused: ui({ boxShadow: outset(0, 0, 0, 2, tokens.color.border_strong) }),
    disabled: ui({ cursor: "not-allowed", opacity: 0.5 }),
  })}>
    <span class={`${icon("upload", { size: "sm" })} ${ui({ color: tokens.color.text_muted })}`} aria-hidden="true"></span>
    <span {...upload.Label({ base: ui({ textStyle: "label" }) })}>Upload directory</span>
    <span class={ui({ textStyle: "caption", color: tokens.color.text_muted })}>All files and subdirectories will be included</span>
  </div>

  <input {...upload.HiddenInput()} />

  <div {...upload.ItemGroup({ base: ui({ marginTop: tokens.spacing[2], display: "flex", flexDirection: "column", gap: tokens.spacing[1] }) })}>
    <template for={upload.getAcceptedRows()} as={row} key={row.value}>
      <div {...upload.Item(row, { base: ui({ display: "flex", alignItems: "center", justifyContent: "between", gap: tokens.spacing[2], borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1] }) })}>
        <span {...upload.ItemName(row, { base: ui({ minWidth: 0, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", textStyle: "body" }) })}>{upload.getItemPathText(row) ?? row.value}</span>
        <span class={ui({ flexShrink: 0, textStyle: "caption", color: tokens.color.text_muted, fontVariantNumeric: "tabular-nums" })}>{upload.getItemSizeText(row)}</span>
        <button {...upload.ItemDeleteTrigger(row, { base: `${button({ tone: "ghost", size: "sm" })} ${ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1, flexShrink: 0 })}` })}>
          <span class={`${icon("close", { size: "sm" })} ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span>
        </button>
      </div>
    </template>
  </div>

  <div class={ui({ marginTop: tokens.spacing[1], display: "flex", justifyContent: "end" })}>
    <button {...upload.ClearTrigger({ base: button({ tone: "ghost", size: "sm" }) })}>Clear</button>
  </div>
</div>
