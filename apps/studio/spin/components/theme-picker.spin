<script lang="ts">
import { icon } from "studio-ui/icons";
import { ui } from "@spinjs/spinnaret/runtime";
import { button } from "@spinjs/primitives";
import { tokens } from "studio-ui/tokens";
import { themePicker } from "@spinjs/spin/machines";

const themes = themePicker({ syncDocument: false });
</script>

<div {...themes.Root({ base: ui({ position: "relative", display: "inline-flex", flexShrink: 0, alignItems: "center" }) })}>
  <button
    data-testid="theme-picker"
    {...themes.Trigger({ base: `${button({ tone: "bare" })} ${ui({ display: "inline-flex", height: tokens.spacing[8], flexShrink: 0, alignItems: "center", gap: tokens.spacing[2], borderWidth: 0, borderStyle: "solid", borderColor: "transparent", paddingInline: tokens.spacing[3], backgroundColor: "transparent", textStyle: "caption", color: tokens.color.text_muted, transitionProperty: "colors", states: { hover: { backgroundColor: tokens.color.surface_sunken } } })}` })}
  >
    <span data-swatch-theme={themes.value} {...themes.TriggerSwatch({ base: ui({ display: "inline-flex", height: tokens.spacing[4], alignItems: "center" }) })}>
      <span class={ui({ height: tokens.spacing[4], width: tokens.spacing[4], borderRadius: tokens.radius.sm, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.primary })}></span>
    </span>
    <span {...themes.TriggerLabel({ base: ui({ maxWidth: tokens.spacing[36], overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", textStyle: "caption" }) })}>{themes.value}</span>
    <span {...themes.TriggerIndicator({ base: ui({ display: "inline-flex", flexShrink: 0, alignItems: "center", color: tokens.color.text_muted }) })}><span class={`${icon("chevron-down", { size: "sm" })} ${ui({ display: "inline-block" })}`} aria-hidden="true"></span></span>
  </button>
  <div {...themes.Positioner({ base: ui({ position: "absolute", zIndex: tokens.z_index.dropdown }) })}>
    <div
      data-testid="theme-list"
      {...themes.Content({ base: ui({ minWidth: tokens.spacing[40], borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[1], boxShadow: tokens.shadow.lg }) })}
    >
      <div {...themes.List()}>
        <template for={themes.getItems()} as={row} key={row.value}>
          <div
            role="option"
            data-theme-option={row.value}
            {...themes.Item(row, {
              base: `${button({ tone: "bare" })} ${ui({ display: "flex", width: "full", cursor: "default", alignItems: "center", gap: tokens.spacing[2], borderRadius: tokens.radius.md, paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], textStyle: "body", transitionProperty: "colors", states: { hover: { backgroundColor: tokens.color.surface_sunken } } })}`,
              selected: ui({ backgroundColor: tokens.color.surface_sunken, color: tokens.color.primary }),
            })}
          >
            <span data-swatch-theme={row.value} {...themes.ItemSwatch(row, { base: ui({ display: "inline-flex", height: tokens.spacing[4], alignItems: "center", gap: tokens.spacing[1] }) })}>
              <span class={ui({ height: tokens.spacing[2], width: tokens.spacing[2], flexShrink: 0, borderRadius: tokens.radius.full, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface })}></span>
              <span class={ui({ height: tokens.spacing[2], width: tokens.spacing[2], flexShrink: 0, borderRadius: tokens.radius.full, backgroundColor: tokens.color.primary })}></span>
              <span class={ui({ height: tokens.spacing[2], width: tokens.spacing[2], flexShrink: 0, borderRadius: tokens.radius.full, backgroundColor: tokens.color.secondary })}></span>
            </span>
            <span {...themes.ItemLabel(row, { base: ui({ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }) })}>{row.label}</span>
            <span class={`${icon("sun", { size: "sm" })} ${ui({ display: "inline-block", flexShrink: 0, color: tokens.color.text_muted })}`} show={themes.getItemState(row).dualMode}></span>
            <span show={themes.getItemState(row).selected} {...themes.ItemIndicator(row, { base: `${icon("check", { size: "sm" })} ${ui({ display: "inline-block", flexShrink: 0, color: tokens.color.primary })}` })}></span>
          </div>
        </template>
      </div>
    </div>
  </div>
</div>
