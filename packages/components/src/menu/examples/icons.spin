<script lang="ts">
import { menu } from "../menu.presentation.ts";

const s = menu({
  items: [
    { "value": "deploy", "label": "Deploy now" },
    { "value": "logs", "label": "View logs" },
    { "value": "rollback", "label": "Roll back" },
    { "value": "copy", "label": "Copy deploy URL" },
    { "value": "pause", "label": "Pause rollout" },
    { "value": "delete", "label": "Delete deploy" },
  ],
});
</script>
<div class="relative inline-block">
  <div {...s.ContextTrigger({ base: "relative" })}>
    <button
      {...s.Trigger({ base: "secondary s-sm inline-flex items-center gap-2" })}>
      <span class="truncate">Deploy</span>
      <span aria-hidden="true"
        {...s.TriggerIndicator({
          base: "type-caption text-muted transition-transform duration-fast ease-decelerate",
          open: "rotate-180",
        })}><span class="inline-block i-lucide-chevron-down type-caption" aria-hidden="true"></span></span>
    </button>
  </div>
  <div {...s.Positioner()}>
    <div {...s.Content({ base: "panel" })}>
      <template for={s.getBlocks()} as={block} key={block.id}>
        <div {...s.ItemGroup(block, { base: "py-1" })}>
          <span show={block.label !== null}
            {...s.ItemGroupLabel(block, { base: "block px-2 pb-1 type-caption-emphasized text-muted" })}>{block.label}</span>
          <template for={s.getRows(block)} as={row} key={row.value}>
            <div
              {...s.Item(row, {
                base: "bare relative flex items-center gap-2 rounded-md px-2 py-1 type-body transition-colors duration-fast cursor-default",
                disabled: "opacity-50",
              })}>
              <span class="shrink-0 type-caption text-muted"
                aria-hidden="true"><span class="inline-block i-lucide-rocket type-caption" aria-hidden="true" show={row.value === "deploy"}></span><span class="inline-block i-lucide-scroll-text type-caption" aria-hidden="true" show={row.value === "logs"}></span><span class="inline-block i-lucide-undo-2 type-caption" aria-hidden="true" show={row.value === "rollback"}></span><span class="inline-block i-lucide-copy type-caption" aria-hidden="true" show={row.value === "copy"}></span><span class="inline-block i-lucide-pause type-caption" aria-hidden="true" show={row.value === "pause"}></span><span class="inline-block i-lucide-trash-2 type-caption" aria-hidden="true" show={row.value === "delete"}></span></span>
              <span {...s.ItemText(row, { base: "min-w-0 flex-1 truncate" })}>{row.label}</span>
              <span {...s.ItemShortcut(row, { base: "shrink-0 type-caption text-muted" })}>{row.shortcut}</span>
              <span aria-hidden="true"
                {...s.ItemIndicator(row, {
                  base: "shrink-0 text-primary transition-transform duration-fast ease-decelerate scale-50 opacity-0",
                  checked: "scale-100 opacity-100",
                })}><span class="inline-block i-lucide-check type-caption" aria-hidden="true"></span></span>
              <span aria-hidden="true"
                {...s.ItemSubmenuIndicator(row, {
                  base: "shrink-0 type-caption text-muted transition-transform duration-fast ease-decelerate",
                  open: "rotate-90",
                })}><span class="inline-block i-lucide-chevron-right type-caption" aria-hidden="true"></span></span>
              <div
                {...s.SubmenuContent(row, { base: "panel absolute start-full top-0 ms-2 min-w-40" })}
                show={s.openSubmenu === row.value}>
                <template for={s.getSubmenuBlocks(row)} as={sub} key={sub.id}>
                  <div {...s.ItemGroup(sub, { base: "py-1" })}>
                    <span show={sub.label !== null}
                      {...s.ItemGroupLabel(sub, { base: "block px-2 pb-1 type-caption-emphasized text-muted" })}>{sub.label}</span>
                    <template for={s.getRows(sub)} as={child} key={child.value}>
                      <div
                        {...s.SubmenuItem(child, {
                          base: "bare relative flex items-center gap-2 rounded-md px-2 py-1 type-body transition-colors duration-fast cursor-default",
                          disabled: "opacity-50",
                        })}>
                        <span {...s.ItemText(child, { base: "min-w-0 flex-1 truncate" })}>{child.label}</span>
                        <span {...s.ItemShortcut(child, { base: "shrink-0 type-caption text-muted" })}>{child.shortcut}</span>
                        <span aria-hidden="true"
                          {...s.ItemIndicator(child, {
                            base: "shrink-0 text-primary transition-transform duration-fast ease-decelerate scale-50 opacity-0",
                            checked: "scale-100 opacity-100",
                          })}><span class="inline-block i-lucide-check type-caption" aria-hidden="true"></span></span>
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
