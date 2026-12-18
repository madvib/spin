<script lang="ts">
import { icon } from "@spinjs/spinnaret/runtime";
import { button } from "@spinjs/spin/primitives";
import { cx, ui } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { fileUpload } from "@spinjs/spin/machines";

const upload = fileUpload({
  multiple: true,
  value: [
    { name: "architecture-spec.pdf", size: 245760, type: "application/pdf" },
    { name: "tokens.json", size: 18432, type: "application/json" },
  ],
});
</script>

<div {...upload.Root({ base: ui({ width: "full" }) })}>
  <div {...upload.Dropzone({
    base: cx(button({}), ui({ display: "flex", alignItems: "center", justifyContent: "between", gap: tokens.spacing[3], borderRadius: tokens.radius.lg, backgroundColor: tokens.color.surface, paddingInline: tokens.spacing[4], paddingBlock: tokens.spacing[3], transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate })),
    dragging: ui({ borderColor: tokens.color.primary, backgroundColor: tokens.color.surface_raised }),
  })}>
    <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] })}>
      <span class={`${icon("paperclip", { size: "sm" })} ${ui({ color: tokens.color.text_muted })}`} aria-hidden="true"></span>
      <span {...upload.Label({ base: ui({ textStyle: "label" }) })}>Attached Documents</span>
    </div>
    <span class={ui({ textStyle: "caption", color: tokens.color.primary })}>Add files</span>
  </div>

  <input {...upload.HiddenInput()} />

  <div {...upload.ItemGroup({ base: ui({ marginTop: tokens.spacing[2], display: "flex", flexDirection: "column", gap: tokens.spacing[2] }) })}>
    <template for={upload.getAcceptedRows()} as={row} key={row.value}>
      <div {...upload.Item(row, { base: ui({ display: "flex", alignItems: "center", justifyContent: "between", gap: tokens.spacing[2], borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[2] }) })}>
        <span class={`${icon("file-text", { size: "sm" })} ${ui({ flexShrink: 0, color: tokens.color.primary })}`} aria-hidden="true"></span>
        <span {...upload.ItemName(row, { base: ui({ minWidth: 0, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", textStyle: "body-emphasized" }) })}>{row.value}</span>
        <span class={ui({ flexShrink: 0, textStyle: "caption", color: tokens.color.text_muted, fontVariantNumeric: "tabular-nums" })}>{upload.getItemSizeText(row)}</span>
        <button {...upload.ItemDeleteTrigger(row, { base: cx(button({ tone: "ghost", size: "sm" }), ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1 })) })}>
          <span class={icon("trash", { size: "sm" })} aria-hidden="true"></span>
        </button>
      </div>
    </template>
  </div>
</div>
