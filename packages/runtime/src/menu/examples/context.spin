<script lang="ts">
import { icon } from "@spinjs/spinnaret/runtime";
import { panel } from "@spinjs/spin/primitives";
import { min, pct, rem, sub, ui, vw } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { menu } from "@spinjs/spin/machines";

const m = menu({
  items: [
    { value: "url", label: "Copy deploy URL" },
    { value: "logs", label: "View logs" },
    { value: "rollback", label: "Roll back" },
    { separator: true },
    { value: "delete", label: "Delete deploy", disabled: true },
    { separator: true },
    { value: "settings", label: "Deploy settings" },
  ],
});
</script>
<div class={ui({ position: "relative", display: "inline-block" })}>
  <div
    {...m.ContextTrigger({ base: ui({ display: "flex", alignItems: "center", justifyContent: "center", width: tokens.spacing[64], height: rem(8), borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[4], textAlign: "center", textStyle: "body", color: tokens.color.text_muted, cursor: "context-menu" }) })}>
    Deploy #4821 · v4.12.0 — right-click for actions
  </div>
  <div {...m.Positioner({ base: ui({ position: "absolute", zIndex: tokens.z_index.dropdown }) })}>
    <div {...m.Content({ base: `${panel().root} ${ui({ width: min(tokens.spacing[56], sub(vw(100), rem(2))) })}` })}>
      <template for={m.getBlocks()} as={block} key={block.id}>
        <div {...m.ItemGroup(block, { base: ui({ paddingBlock: tokens.spacing[1] }) })}>
          <span show={block.label !== null}
            {...m.ItemGroupLabel(block, { base: ui({ display: "block", paddingInline: tokens.spacing[2], paddingBottom: tokens.spacing[1], textStyle: "caption-emphasized", color: tokens.color.text_muted }) })}>{block.label}</span>
          <template for={m.getRows(block)} as={row} key={row.value}>
            <div
              {...m.Item(row, {
                base: [
                  ui({ position: "relative", display: "flex", width: "full", alignItems: "center", justifyContent: "start", textAlign: "start", gap: tokens.spacing[2], borderRadius: tokens.radius.md, paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], textStyle: "body", color: tokens.color.text, transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, cursor: "default" }),
                  row.value === "delete" ? ui({ color: tokens.color.semantic.error }) : "",
                ],
                highlighted: ui({ backgroundColor: tokens.color.surface }),
                disabled: ui({ opacity: 0.5 }),
              })}>
              <span {...m.ItemText(row, { base: ui({ minWidth: 0, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", textAlign: "start" }) })}>{row.label}</span>
              <span {...m.ItemShortcut(row, { base: ui({ flexShrink: 0, textStyle: "caption", color: tokens.color.text_muted }) })}>{row.shortcut}</span>
              <span aria-hidden="true" show={row.checked === true}
                {...m.ItemIndicator(row, {
                  base: ui({ flexShrink: 0, color: tokens.color.primary }),
                })}><span class={`${icon("check", { size: "sm" })} ${ui({ display: "inline-block", width: tokens.spacing[3], height: tokens.spacing[3], textStyle: "caption" })}`} aria-hidden="true"></span></span>
              <span aria-hidden="true"
                {...m.ItemSubmenuIndicator(row, {
                  base: ui({ flexShrink: 0, textStyle: "caption", color: tokens.color.text_muted, transitionProperty: ["transform"], transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
                  open: ui({ rotate: 90 }),
                })}><span class={`${icon("chevron-right", { size: "sm" })} ${ui({ display: "inline-block", width: tokens.spacing[3], height: tokens.spacing[3], textStyle: "caption" })}`} aria-hidden="true"></span></span>
              <div
                {...m.SubmenuContent(row, { base: `${panel().root} ${ui({ position: "absolute", zIndex: tokens.z_index.dropdown, insetInlineStart: pct(100), top: 0, marginInlineStart: tokens.spacing[2], minWidth: tokens.spacing[40], maxWidth: sub(vw(100), rem(2)) })}` })}
                show={m.openSubmenu === row.value}>
                <template for={m.getSubmenuBlocks(row)} as={sub} key={sub.id}>
                  <div {...m.ItemGroup(sub, { base: ui({ paddingBlock: tokens.spacing[1] }) })}>
                    <span show={sub.label !== null}
                      {...m.ItemGroupLabel(sub, { base: ui({ display: "block", paddingInline: tokens.spacing[2], paddingBottom: tokens.spacing[1], textStyle: "caption-emphasized", color: tokens.color.text_muted }) })}>{sub.label}</span>
                    <template for={m.getRows(sub)} as={child} key={child.value}>
                      <div
                        {...m.SubmenuItem(child, {
                          base: ui({ position: "relative", display: "flex", width: "full", alignItems: "center", justifyContent: "start", textAlign: "start", gap: tokens.spacing[2], borderRadius: tokens.radius.md, paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], textStyle: "body", color: tokens.color.text, transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, cursor: "default" }),
                          highlighted: ui({ backgroundColor: tokens.color.surface }),
                          disabled: ui({ opacity: 0.5 }),
                        })}>
                        <span {...m.ItemText(child, { base: ui({ minWidth: 0, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", textAlign: "start" }) })}>{child.label}</span>
                        <span {...m.ItemShortcut(child, { base: ui({ flexShrink: 0, textStyle: "caption", color: tokens.color.text_muted }) })}>{child.shortcut}</span>
                        <span aria-hidden="true" show={child.checked === true}
                          {...m.ItemIndicator(child, {
                            base: ui({ flexShrink: 0, color: tokens.color.primary }),
                          })}><span class={`${icon("check", { size: "sm" })} ${ui({ display: "inline-block", width: tokens.spacing[3], height: tokens.spacing[3], textStyle: "caption" })}`} aria-hidden="true"></span></span>
                      </div>
                    </template>
                  </div>
                  <hr show={sub.separator}
                    {...m.Separator(sub)} />
                </template>
              </div>
            </div>
          </template>
        </div>
        <hr show={block.separator}
          {...m.Separator(block)} />
      </template>
    </div>
  </div>
</div>
