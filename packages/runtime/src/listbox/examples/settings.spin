<script lang="ts">
import { icon } from "@spinjs/spinnaret/runtime";
import { insetShadow, ui } from "@spinjs/spin";
import { label, panel } from "@spinjs/spin/primitives";
import { tokens } from "@spinjs/theme/tokens";
import { listbox } from "@spinjs/spin/machines";

const list = listbox({
  items: [
    { value: "dark-theme", label: "Dark Theme", group: "Appearance" },
    { value: "system-theme", label: "System Theme", group: "Appearance" },
    { value: "light-theme", label: "Light Theme", group: "Appearance" },
    {
      value: "notifications",
      label: "Push Notifications",
      group: "Privacy",
    },
    { value: "privacy-mode", label: "Privacy Mode", group: "Privacy" },
    {
      value: "public-profile",
      label: "Public Profile",
      group: "Account",
    },
    { value: "two-factor", label: "Two-Factor Auth", group: "Security" },
    { value: "mobile-sync", label: "Mobile Sync", group: "Sync" },
  ],
  multiple: true,
  value: ["dark-theme", "notifications", "two-factor"],
});
</script>

<div {...list.Root({ base: ui({ width: tokens.spacing[64], maxWidth: "full" }) })}>
  <label
    {...list.Label({
      base: `${label()} ${ui({ display: "block", transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate })}`,
      disabled: ui({ opacity: 0.5, cursor: "not-allowed" }),
    })}>Settings Preferences</label>

  <span
    {...list.ValueText({
      base: ui({ display: "block", textStyle: "body", color: tokens.color.text_muted, transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
      empty: ui({ display: "none" }),
    })}
  >{list.valueAsString}</span>

  <div
    {...list.Content({ base: `${panel().root} ${ui({ maxHeight: tokens.spacing[60], overflowY: "auto" })}` })}
  >
    <template for={list.getBlocks()} as={block} key={block.id}>
      <div {...list.ItemGroup(block, { base: ui({ paddingBlock: tokens.spacing[1] }) })}>
        <span
          {...list.ItemGroupLabel(block, {
            base: ui({ display: "block", paddingInline: tokens.spacing[2], textStyle: "caption-emphasized", color: tokens.color.text_muted }),
          })}>{block.label}</span>
        <template for={list.getRows(block)} as={row} key={row.value}>
          <div
            {...list.Item(row, {
              base: ui({ position: "relative", display: "flex", cursor: "default", userSelect: "none", alignItems: "center", gap: tokens.spacing[2], borderRadius: tokens.radius.md, paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], textStyle: "label-regular", transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
              highlighted: ui({ backgroundColor: tokens.color.surface, boxShadow: insetShadow(2, 0, 0, 0, tokens.color.primary) }),
              selected: ui({ backgroundColor: tokens.color.selected, color: tokens.color.on_selected }),
              disabled: ui({ cursor: "not-allowed", opacity: 0.5 }),
            })}
          >
            <span
              {...list.ItemText(row, { base: ui({ minWidth: 0, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }) })}>{row.label}</span>
            <span
              aria-hidden="true"
              {...list.ItemIndicator(row, { base: ui({ flexShrink: 0, textStyle: "caption", color: tokens.color.primary }) })}
            ><span class={`${icon("check", { size: "sm" })} ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></span>
          </div>
        </template>
      </div>
    </template>
  </div>
</div>
