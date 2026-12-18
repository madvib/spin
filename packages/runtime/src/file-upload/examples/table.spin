<script lang="ts">
import { icon } from "@spinjs/spinnaret/runtime";
import { button } from "@spinjs/spin/primitives";
import { cx, ui } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { fileUpload } from "@spinjs/spin/machines";

const upload = fileUpload({
  multiple: true,
  value: [
    { name: "release-notes.md", size: 4200, type: "text/markdown" },
    { name: "bundle-stats.json", size: 128400, type: "application/json" },
    { name: "schema.sql", size: 15800, type: "application/sql" },
  ],
});
</script>

<div {...upload.Root({ base: ui({ width: "full" }) })}>
  <div class={ui({ marginBottom: tokens.spacing[2], display: "flex", alignItems: "center", justifyContent: "between" })}>
    <div {...upload.Dropzone({
      base: cx(button({}), ui({ display: "inline-flex", borderRadius: tokens.radius.md, paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[1], states: { hover: { backgroundColor: tokens.color.surface } } })),
      dragging: ui({ borderColor: tokens.color.primary }),
    })}>
      <span class={`${icon("plus", { size: "sm" })} ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span>
      <span {...upload.Label()}>Upload Artifacts</span>
    </div>
    <button {...upload.ClearTrigger({ base: button({ tone: "secondary", size: "sm" }) })}>Clear all</button>
  </div>

  <input {...upload.HiddenInput()} />

  <div {...upload.ItemGroup({ base: ui({ overflow: "hidden", borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised }) })}>
    <template for={upload.getAcceptedRows()} as={row} key={row.value}>
      <div {...upload.Item(row, { base: ui({ display: "flex", alignItems: "center", justifyContent: "between", gap: tokens.spacing[3], borderBottomWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[2], states: { last: { borderBottomWidth: 0, borderStyle: "solid", borderColor: tokens.color.border } } }) })}>
        <span {...upload.ItemName(row, { base: ui({ minWidth: 0, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", textStyle: "body-emphasized" }) })}>{row.value}</span>
        <span class={ui({ flexShrink: 0, textStyle: "code", color: tokens.color.text_muted, fontVariantNumeric: "tabular-nums" })}>{upload.getItemSizeText(row)}</span>
        <button {...upload.ItemDeleteTrigger(row, { base: cx(button({ tone: "ghost", size: "sm" }), ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1 })) })}>
          <span class={`${icon("close", { size: "sm" })} ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span>
        </button>
      </div>
    </template>
  </div>
</div>
