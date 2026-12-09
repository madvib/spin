<script lang="ts">
import { icon } from "spin/icons";
import { button } from "@spinjs/components/primitives";
import { cx, outset, ui } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
  import { fileUpload } from "../file-upload.presentation.ts";

  const s = fileUpload({ multiple: true, maxFiles: 10 });
</script>

<div {...s.Root({ base: ui({ width: "full" }) })}>
  <div {...s.Dropzone({
    base: ui({ display: "flex", cursor: "pointer", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2], borderRadius: tokens.radius.lg, borderWidth: tokens.border.width_2, borderStyle: "solid", borderColor: tokens.color.border, borderStyle: "dashed", backgroundColor: tokens.color.surface_raised, paddingInline: tokens.spacing[6], paddingBlock: tokens.spacing[8], textAlign: "center", transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
    dragging: ui({ borderColor: tokens.color.primary, backgroundColor: tokens.color.surface }),
    focused: ui({ boxShadow: outset(0, 0, 0, 2, tokens.color.border_strong) }),
    disabled: ui({ cursor: "not-allowed", opacity: 0.5 }),
  })}>
    <span class={`${cx(icon("folder-up", { size: "sm" }), "icon-lg")} ${ui({ color: tokens.color.primary })}`} aria-hidden="true"></span>
    <span {...s.Label({ base: ui({ textStyle: "label" }) })}>Drag and drop project archives</span>
    <span class={ui({ textStyle: "caption", color: tokens.color.text_muted })}>ZIP, TAR, or source bundles up to 10 files</span>
  </div>

  <input {...s.HiddenInput()} />

  <div {...s.ItemGroup({ base: ui({ marginTop: tokens.spacing[3], display: "flex", flexDirection: "column", gap: tokens.spacing[2] }) })}>
    <template for={s.getAcceptedRows()} as={row} key={row.value}>
      <div {...s.Item(row, { base: ui({ display: "flex", alignItems: "center", justifyContent: "between", gap: tokens.spacing[2], borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface, paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[2] }) })}>
        <span class={`${icon("file-archive", { size: "sm" })} ${ui({ flexShrink: 0, color: tokens.color.text_muted })}`} aria-hidden="true"></span>
        <span {...s.ItemName(row, { base: ui({ minWidth: 0, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", textStyle: "body-emphasized" }) })}>{row.value}</span>
        <span class={ui({ flexShrink: 0, textStyle: "caption", color: tokens.color.text_muted, fontVariantNumeric: "tabular-nums" })}>{s.getItemSizeText(row)}</span>
        <button {...s.ItemDeleteTrigger(row, { base: cx(button({ tone: "ghost", size: "sm" }), ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1 })) })}>
          <span class={`${icon("close", { size: "sm" })} ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span>
        </button>
      </div>
    </template>
  </div>
</div>
