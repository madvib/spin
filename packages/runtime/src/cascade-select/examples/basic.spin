<script lang="ts">
import { icon } from "@spinjs/spinnaret/runtime";
import { button, label, panel } from "@spinjs/spin/primitives";
import { outset, rem, sub, ui, vw } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { cascade } from "@spinjs/spin/machines";

const casc = cascade({
  collection:
    '[{"value":"asia","label":"Asia","children":[{"value":"india","label":"India"},{"value":"japan","label":"Japan"}]},{"value":"europe","label":"Europe","children":[{"value":"france","label":"France"},{"value":"germany","label":"Germany"}]}]',
});
</script>
<div {...casc.Root({ base: ui({ position: "relative", width: tokens.spacing[64], maxWidth: "full" }) })}>
  <label
    {...casc.Label({
      base: `${label()} ${ui({ display: "block", transitionProperty: ["opacity"], transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate })}`,
      disabled: ui({ opacity: 0.5 }),
    })}>Region</label>

  <div {...casc.Control({ base: ui({ display: "flex", alignItems: "center", gap: tokens.spacing[1] }) })}>
    <button
      {...casc.Trigger({
        base: `${button({ tone: "bare" })} ${ui({ display: "flex", height: tokens.spacing[8], minWidth: 0, flex: 1, alignItems: "center", gap: tokens.spacing[2], borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.field, paddingInline: tokens.spacing[3], textStyle: "label", transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate, states: { hover: { borderColor: tokens.color.border_strong } } })}`,
        open: ui({ borderColor: tokens.color.border_strong, backgroundColor: tokens.color.surface_raised }),
        focused: ui({ boxShadow: outset(0, 0, 0, 2, tokens.color.border_strong) }),
        disabled: ui({ opacity: 0.5, cursor: "not-allowed" }),
      })}
    >
      <span {...casc.ValueText({ base: ui({ minWidth: 0, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", textAlign: "left" }) })}>
        <span class={ui({ color: tokens.color.text_muted })} hidden={casc.value.length > 0}>Select region…</span>
        <template for={casc.getValueTextRows()} as={row} key={row.value}>
          <span>{row.value}</span>
        </template>
      </span>
      <span
        aria-hidden="true"
        {...casc.Indicator({
          base: ui({ flexShrink: 0, color: tokens.color.text_muted, transitionProperty: ["transform"], transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
          open: ui({ rotate: 180 }),
        })}
      ><span class={icon("chevron-down", { size: "sm" })} aria-hidden="true"></span></span>
    </button>
    <button
      aria-hidden="true"
      tabindex="-1"
      hidden={casc.value.length === 0}
      {...casc.ClearTrigger({
        base: `${button({ tone: "ghost", size: "sm" })} ${ui({ minWidth: tokens.height.control, minHeight: tokens.spacing[6], paddingInline: 0, aspectRatio: 1, display: "flex", height: tokens.spacing[6], width: tokens.spacing[6], flexShrink: 0, alignItems: "center", justifyContent: "center", color: tokens.color.text_muted, states: { hover: { backgroundColor: tokens.color.surface } } })}`,
      })}
    ><span class={icon("close", { size: "sm" })} aria-hidden="true"></span></button>
  </div>

  <div
    {...casc.Positioner({
      base: ui({ position: "absolute", zIndex: tokens.z_index.dropdown, insetInline: 0, top: "full", marginTop: tokens.spacing[1], transformOrigin: "top left", transitionProperty: "default", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
      closed: ui({ pointerEvents: "none", visibility: "invisible", scale: 0.95, opacity: 0 }),
    })}
  >
    <div
      {...casc.Content({ base: `${panel().root} ${ui({ display: "flex", width: "max-content", maxWidth: sub(vw(100), rem(2)), gap: tokens.spacing[1], overflowX: "auto" })}` })}
    >
      <template for={casc.getLevels()} as={level} key={level.key}>
        <div
          {...casc.List(level, {
            base: `${panel().list} ${ui({ maxHeight: tokens.spacing[56], width: tokens.spacing[40], overflowY: "auto", overscrollBehavior: "contain" })}`,
          })}
        >
          <template for={casc.getItems(level)} as={row} key={row.key}>
            <div
              {...casc.Item(row, {
                base: ui({ display: "flex", cursor: "default", alignItems: "center", gap: tokens.spacing[2], borderRadius: tokens.radius.md, paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], textStyle: "body", transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
              })}
            >
              <span {...casc.ItemText(row, { base: ui({ minWidth: 0, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }) })}>{row.label}</span>
              <span
                aria-hidden="true"
                class={ui({ flexShrink: 0, color: tokens.color.text_muted })}
                hidden={!row.hasChildren}
              ><span class={`${icon("chevron-right", { size: "sm" })} ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></span>
              <span
                aria-hidden="true"
                {...casc.ItemIndicator(row, { base: ui({ flexShrink: 0, color: tokens.color.primary }) })}
              ><span class={`${icon("check", { size: "sm" })} ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></span>
            </div>
          </template>
        </div>
      </template>
    </div>

  </div>

  <input {...casc.HiddenInput()} />
</div>
