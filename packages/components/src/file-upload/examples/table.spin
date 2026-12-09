<script lang="ts">
import { icon } from "spin/icons";
import { button } from "@spinjs/components/primitives";
import { cx, ui } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
  import { fileUpload } from "../file-upload.presentation.ts";

  const s = fileUpload({
    multiple: true,
    value: [
      { name: "release-notes.md", size: 4200, type: "text/markdown" },
      { name: "bundle-stats.json", size: 128400, type: "application/json" },
      { name: "schema.sql", size: 15800, type: "application/sql" },
    ],
  });
</script>

<div {...s.Root({ base: ui({ width: "full" }) })}>
  <div class={ui({ marginBottom: tokens.spacing[2], display: "flex", alignItems: "center", justifyContent: "between" })}>
    <div {...s.Dropzone({
      base: ui({ display: "inline-flex", cursor: "pointer", alignItems: "center", gap: tokens.spacing[2], borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[1], textStyle: "label", states: { hover: { backgroundColor: tokens.color.surface } } }),
      dragging: ui({ borderColor: tokens.color.primary }),
    })}>
      <span class={`${icon("plus", { size: "sm" })} ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span>
      <span {...s.Label()}>Upload Artifacts</span>
    </div>
    <button {...s.ClearTrigger({ base: button({ tone: "secondary", size: "sm" }) })}>Clear all</button>
  </div>

  <input {...s.HiddenInput()} />

  <div {...s.ItemGroup({ base: ui({ overflow: "hidden", borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised }) })}>
    <template for={s.getAcceptedRows()} as={row} key={row.value}>
      <div {...s.Item(row, { base: ui({ display: "flex", alignItems: "center", justifyContent: "between", gap: tokens.spacing[3], borderBottomWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[2], states: { last: { borderBottomWidth: 0, borderStyle: "solid", borderColor: tokens.color.border } } }) })}>
        <span {...s.ItemName(row, { base: ui({ minWidth: 0, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", textStyle: "body-emphasized" }) })}>{row.value}</span>
        <span class={ui({ flexShrink: 0, textStyle: "code", color: tokens.color.text_muted, fontVariantNumeric: "tabular-nums" })}>{s.getItemSizeText(row)}</span>
        <button {...s.ItemDeleteTrigger(row, { base: cx(button({ tone: "ghost", size: "sm" }), ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1 })) })}>
          <span class={`${icon("close", { size: "sm" })} ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span>
        </button>
      </div>
    </template>
  </div>
</div>
