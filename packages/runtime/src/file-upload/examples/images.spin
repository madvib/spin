<script lang="ts">
import { icon } from "@spinjs/spinnaret/runtime";
import { button } from "@spinjs/spin/primitives";
import { cx, ui } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { fileUpload } from "@spinjs/spin/machines";

const upload = fileUpload({
  multiple: true,
  accept: "image/*",
  value: [
    { name: "hero-banner.png", size: 512000, type: "image/png" },
    { name: "avatar-preview.webp", size: 84200, type: "image/webp" },
  ],
});
</script>

<div {...upload.Root({ base: ui({ width: "full" }) })}>
  <div {...upload.Dropzone({
    base: cx(button({}), ui({ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: tokens.spacing[1], borderRadius: tokens.radius.lg, backgroundColor: tokens.color.surface, paddingInline: tokens.spacing[4], paddingBlock: tokens.spacing[5], textAlign: "center", transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate })),
    dragging: ui({ borderColor: tokens.color.primary, backgroundColor: tokens.color.surface_raised }),
  })}>
    <span class={`${icon("image-plus", { size: "lg" })} ${ui({ color: tokens.color.primary })}`} aria-hidden="true"></span>
    <span {...upload.Label({ base: ui({ textStyle: "label" }) })}>Upload gallery images</span>
    <span class={ui({ textStyle: "caption", color: tokens.color.text_muted })}>PNG, JPG, WEBP, or SVG</span>
  </div>

  <input {...upload.HiddenInput()} />

  <div {...upload.ItemGroup({ base: ui({ marginTop: tokens.spacing[2], display: "grid", gridTemplateColumns: 2, gap: tokens.spacing[2] }) })}>
    <template for={upload.getAcceptedRows()} as={row} key={row.value}>
      <div {...upload.Item(row, { base: ui({ display: "flex", alignItems: "center", justifyContent: "between", gap: tokens.spacing[2], borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[2] }) })}>
        <span class={`${icon("image", { size: "sm" })} ${ui({ flexShrink: 0, color: tokens.color.primary })}`} aria-hidden="true"></span>
        <div class={ui({ minWidth: 0, flex: 1 })}>
          <span {...upload.ItemName(row, { base: ui({ display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", textStyle: "body-emphasized" }) })}>{row.value}</span>
          <span class={ui({ display: "block", textStyle: "caption", color: tokens.color.text_muted, fontVariantNumeric: "tabular-nums" })}>{upload.getItemSizeText(row)}</span>
        </div>
        <button {...upload.ItemDeleteTrigger(row, { base: cx(button({ tone: "ghost", size: "sm" }), ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1 })) })}>
          <span class={`${icon("close", { size: "sm" })} ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span>
        </button>
      </div>
    </template>
  </div>
</div>
