<script lang="ts">
import { icon } from "@spinjs/spinnaret/runtime";
import { insetShadow, ui } from "@spinjs/runtime";
import { label, panel } from "@spinjs/runtime/primitives";
import { tokens } from "@spinjs/theme/tokens";
import { listbox } from "@spinjs/runtime/listbox";

const s = listbox({
  items: [
    { "value": "react", "label": "React", "group": "Frontend Frameworks" },
    { "value": "vue", "label": "Vue", "group": "Frontend Frameworks" },
    { "value": "angular", "label": "Angular", "group": "Frontend Frameworks" },
    { "value": "svelte", "label": "Svelte", "group": "Frontend Frameworks" },
    { "value": "nodejs", "label": "Node.js", "group": "Backend" },
    { "value": "express", "label": "Express", "group": "Backend" },
    { "value": "fastapi", "label": "FastAPI", "group": "Backend" },
    { "value": "django", "label": "Django", "group": "Backend" },
    { "value": "postgresql", "label": "PostgreSQL", "group": "Databases" },
    { "value": "mongodb", "label": "MongoDB", "group": "Databases" },
    { "value": "redis", "label": "Redis", "group": "Databases" },
    { "value": "mysql", "label": "MySQL", "group": "Databases" },
  ],
});
</script>

<div {...s.Root({ base: ui({ width: tokens.spacing[64], maxWidth: "full" }) })}>
  <label
    {...s.Label({
      base: `${label()} ${ui({ display: "block", transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate })}`,
      disabled: ui({ opacity: 0.5, cursor: "not-allowed" }),
    })}>Technologies</label>

  <span
    {...s.ValueText({
      base: ui({ display: "block", textStyle: "body", color: tokens.color.text_muted, transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
      empty: ui({ display: "none" }),
    })}
  >{s.valueAsString}</span>

  <div
    {...s.Content({ base: `${panel().root} ${ui({ maxHeight: tokens.spacing[60], overflowY: "auto" })}` })}
  >
    <template for={s.getBlocks()} as={block} key={block.id}>
      <div {...s.ItemGroup(block, { base: ui({ paddingBlock: tokens.spacing[1] }) })}>
        <span
          {...s.ItemGroupLabel(block, {
            base: ui({ display: "block", paddingInline: tokens.spacing[2], textStyle: "caption-emphasized", color: tokens.color.text_muted }),
          })}>{block.label}</span>
        <template for={s.getRows(block)} as={row} key={row.value}>
          <div
            {...s.Item(row, {
              base: ui({ position: "relative", display: "flex", cursor: "default", userSelect: "none", alignItems: "center", gap: tokens.spacing[2], borderRadius: tokens.radius.md, paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], textStyle: "label-regular", transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
              highlighted: ui({ backgroundColor: tokens.color.surface, boxShadow: insetShadow(2, 0, 0, 0, tokens.color.primary) }),
              selected: ui({ backgroundColor: tokens.color.selected, color: tokens.color.on_selected }),
              disabled: ui({ cursor: "not-allowed", opacity: 0.5 }),
            })}
          >
            <span
              {...s.ItemText(row, { base: ui({ minWidth: 0, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }) })}>{row.label}</span>
            <span
              aria-hidden="true"
              {...s.ItemIndicator(row, { base: ui({ flexShrink: 0, textStyle: "caption", color: tokens.color.primary }) })}
            ><span class={`${icon("check", { size: "sm" })} ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></span>
          </div>
        </template>
      </div>
    </template>
  </div>
</div>
