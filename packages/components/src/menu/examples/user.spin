<script lang="ts">
import { icon } from "spin/icons";
import { button } from "@spinjs/components/primitives";
import { pct, ui } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
import { menu } from "../menu.presentation.ts";

const s = menu({
  items: [
    { value: "profile", label: "Profile" },
    { value: "tokens", label: "API tokens" },
    { value: "billing", label: "Billing" },
    { separator: true },
    { value: "help", label: "Help & Support" },
    { separator: true },
    { value: "logout", label: "Log out" },
  ],
});
</script>
<div class={ui({ position: "relative", display: "inline-block" })}>
  <div {...s.ContextTrigger({ base: ui({ position: "relative" }) })}>
    <button
      {...s.Trigger({ base: `${button({ tone: "secondary", size: "sm" })} ${ui({ display: "inline-flex", alignItems: "center", gap: tokens.spacing[3] })}` })}>
      <span aria-hidden="true"
        class={ui({ display: "grid", height: tokens.spacing[6], width: tokens.spacing[6], flexShrink: 0, placeItems: "center", borderRadius: tokens.radius.full, backgroundColor: tokens.color.primary, textStyle: "caption-emphasized", color: tokens.color.on_primary })}>PR</span>
      <span class={ui({ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" })}>Priya Raman</span>
      <span aria-hidden="true"
        {...s.TriggerIndicator({
          base: ui({ textStyle: "caption", color: tokens.color.text_muted, transitionProperty: ["transform"], transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
          open: ui({ rotate: 180 }),
        })}><span class={`${icon("chevron-down", { size: "sm" })} ${ui({ display: "inline-block", width: tokens.spacing[3], height: tokens.spacing[3], textStyle: "caption" })}`} aria-hidden="true"></span></span>
    </button>
  </div>
  <div {...s.Positioner()}>
    <div {...s.Content({ base: "panel" })}>
      <div class={ui({ paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[2], borderBottomWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border })}>
        <div class={ui({ textStyle: "label" })}>Priya Raman</div>
        <div class={ui({ textStyle: "caption", color: tokens.color.text_muted })}>priya@lodestar.dev</div>
      </div>
      <template for={s.getBlocks()} as={block} key={block.id}>
        <div {...s.ItemGroup(block, { base: ui({ paddingBlock: tokens.spacing[1] }) })}>
          <span show={block.label !== null}
            {...s.ItemGroupLabel(block, { base: ui({ display: "block", paddingInline: tokens.spacing[2], paddingBottom: tokens.spacing[1], textStyle: "caption-emphasized", color: tokens.color.text_muted }) })}>{block.label}</span>
          <template for={s.getRows(block)} as={row} key={row.value}>
            <div
              {...s.Item(row, {
                base: [
                  `${button({ tone: "bare" })} ${ui({ position: "relative", display: "flex", width: "full", alignItems: "center", gap: tokens.spacing[2], borderRadius: tokens.radius.md, paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], textStyle: "body", transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, cursor: "default" })}`,
                  { "text-semantic-error": row.value === "logout" },
                  row.value === "logout" ? ui({ color: tokens.color.semantic.error }) : "",
                ],
                disabled: ui({ opacity: 0.5 }),
              })}>
              <span class={ui({ flexShrink: 0, textStyle: "caption", color: tokens.color.text_muted })}
                aria-hidden="true"><span class={`${icon("circle-user-round", { size: "sm" })} ${ui({ display: "inline-block", width: tokens.spacing[3], height: tokens.spacing[3], textStyle: "caption" })}`} aria-hidden="true" show={row.value === "profile"}></span><span class={`${icon("key-round", { size: "sm" })} ${ui({ display: "inline-block", width: tokens.spacing[3], height: tokens.spacing[3], textStyle: "caption" })}`} aria-hidden="true" show={row.value === "tokens"}></span><span class={`${icon("credit-card", { size: "sm" })} ${ui({ display: "inline-block", width: tokens.spacing[3], height: tokens.spacing[3], textStyle: "caption" })}`} aria-hidden="true" show={row.value === "billing"}></span><span class={`${icon("circle-question-mark", { size: "sm" })} ${ui({ display: "inline-block", width: tokens.spacing[3], height: tokens.spacing[3], textStyle: "caption" })}`} aria-hidden="true" show={row.value === "help"}></span><span class={`${icon("log-out", { size: "sm" })} ${ui({ display: "inline-block", width: tokens.spacing[3], height: tokens.spacing[3], textStyle: "caption", color: tokens.color.semantic.error })}`} aria-hidden="true" show={row.value === "logout"}></span></span>
              <span {...s.ItemText(row, { base: ui({ minWidth: 0, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }) })}>{row.label}</span>
              <span {...s.ItemShortcut(row, { base: ui({ flexShrink: 0, textStyle: "caption", color: tokens.color.text_muted }) })}>{row.shortcut}</span>
              <span aria-hidden="true"
                {...s.ItemIndicator(row, {
                  base: ui({ flexShrink: 0, color: tokens.color.primary, transitionProperty: ["transform"], transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate, scale: 0.5, opacity: 0 }),
                  checked: ui({ scale: 1, opacity: 1 }),
                })}><span class={`${icon("check", { size: "sm" })} ${ui({ display: "inline-block", width: tokens.spacing[3], height: tokens.spacing[3], textStyle: "caption" })}`} aria-hidden="true"></span></span>
              <span aria-hidden="true"
                {...s.ItemSubmenuIndicator(row, {
                  base: ui({ flexShrink: 0, textStyle: "caption", color: tokens.color.text_muted, transitionProperty: ["transform"], transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
                  open: ui({ rotate: 90 }),
                })}><span class={`${icon("chevron-right", { size: "sm" })} ${ui({ display: "inline-block", width: tokens.spacing[3], height: tokens.spacing[3], textStyle: "caption" })}`} aria-hidden="true"></span></span>
              <div
                {...s.SubmenuContent(row, { base: `panel ${ui({ position: "absolute", insetInlineStart: pct(100), top: 0, marginInlineStart: tokens.spacing[2], minWidth: tokens.spacing[40] })}` })}
                show={s.openSubmenu === row.value}>
                <template for={s.getSubmenuBlocks(row)} as={sub} key={sub.id}>
                  <div {...s.ItemGroup(sub, { base: ui({ paddingBlock: tokens.spacing[1] }) })}>
                    <span show={sub.label !== null}
                      {...s.ItemGroupLabel(sub, { base: ui({ display: "block", paddingInline: tokens.spacing[2], paddingBottom: tokens.spacing[1], textStyle: "caption-emphasized", color: tokens.color.text_muted }) })}>{sub.label}</span>
                    <template for={s.getRows(sub)} as={child} key={child.value}>
                      <div
                        {...s.SubmenuItem(child, {
                          base: `${button({ tone: "bare" })} ${ui({ position: "relative", display: "flex", width: "full", alignItems: "center", gap: tokens.spacing[2], borderRadius: tokens.radius.md, paddingInline: tokens.spacing[2], paddingBlock: tokens.spacing[1], textStyle: "body", transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, cursor: "default" })}`,
                          disabled: ui({ opacity: 0.5 }),
                        })}>
                        <span {...s.ItemText(child, { base: ui({ minWidth: 0, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }) })}>{child.label}</span>
                        <span {...s.ItemShortcut(child, { base: ui({ flexShrink: 0, textStyle: "caption", color: tokens.color.text_muted }) })}>{child.shortcut}</span>
                        <span aria-hidden="true"
                          {...s.ItemIndicator(child, {
                            base: ui({ flexShrink: 0, color: tokens.color.primary, transitionProperty: ["transform"], transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate, scale: 0.5, opacity: 0 }),
                            checked: ui({ scale: 1, opacity: 1 }),
                          })}><span class={`${icon("check", { size: "sm" })} ${ui({ display: "inline-block", width: tokens.spacing[3], height: tokens.spacing[3], textStyle: "caption" })}`} aria-hidden="true"></span></span>
                      </div>
                    </template>
                  </div>
                  <hr show={sub.separator}
                    {...s.Separator(sub)} />
                </template>
              </div>
            </div>
          </template>
        </div>
        <hr show={block.separator}
          {...s.Separator(block)} />
      </template>
    </div>
  </div>
</div>
