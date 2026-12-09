<script lang="ts">
import { icon } from "spin/icons";
import { button } from "@spinjs/components/primitives";
import { cx, ui } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
  import { fileUpload } from "../file-upload.presentation.ts";

  const s = fileUpload({
    multiple: true,
    value: [
      { name: "architecture-spec.pdf", size: 245760, type: "application/pdf" },
      { name: "tokens.json", size: 18432, type: "application/json" },
    ],
  });
</script>

<div {...s.Root({ base: ui({ width: "full" }) })}>
  <div {...s.Dropzone({
    base: ui({ display: "flex", cursor: "pointer", alignItems: "center", justifyContent: "between", gap: tokens.spacing[3], borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, borderStyle: "dashed", backgroundColor: tokens.color.surface, paddingInline: tokens.spacing[4], paddingBlock: tokens.spacing[3], transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
    dragging: ui({ borderColor: tokens.color.primary, backgroundColor: tokens.color.surface_raised }),
  })}>
    <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] })}>
      <span class={`${icon("paperclip", { size: "sm" })} ${ui({ color: tokens.color.text_muted })}`} aria-hidden="true"></span>
      <span {...s.Label({ base: ui({ textStyle: "label" }) })}>Attached Documents</span>
    </div>
    <span class={ui({ textStyle: "caption", color: tokens.color.primary })}>Add files</span>
  </div>

  <input {...s.HiddenInput()} />

  <div {...s.ItemGroup({ base: ui({ marginTop: tokens.spacing[2], display: "flex", flexDirection: "column", gap: tokens.spacing[2] }) })}>
    <template for={s.getAcceptedRows()} as={row} key={row.value}>
      <div {...s.Item(row, { base: ui({ display: "flex", alignItems: "center", justifyContent: "between", gap: tokens.spacing[2], borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[2] }) })}>
        <span class={`${icon("file-text", { size: "sm" })} ${ui({ flexShrink: 0, color: tokens.color.primary })}`} aria-hidden="true"></span>
        <span {...s.ItemName(row, { base: ui({ minWidth: 0, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", textStyle: "body-emphasized" }) })}>{row.value}</span>
        <span class={ui({ flexShrink: 0, textStyle: "caption", color: tokens.color.text_muted, fontVariantNumeric: "tabular-nums" })}>{s.getItemSizeText(row)}</span>
        <button {...s.ItemDeleteTrigger(row, { base: cx(button({ tone: "ghost", size: "sm" }), ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1 })) })}>
          <span class={icon("trash", { size: "sm" })} aria-hidden="true"></span>
        </button>
      </div>
    </template>
  </div>
</div>
