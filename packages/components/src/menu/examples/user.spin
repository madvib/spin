<script lang="ts">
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
<div class="relative inline-block">
  <div {...s.ContextTrigger({ base: "relative" })}>
    <button
      {...s.Trigger({ base: "secondary s-sm inline-flex items-center gap-3" })}>
      <span aria-hidden="true"
        class="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-primary type-caption-emphasized text-on-primary">PR</span>
      <span class="truncate">Priya Raman</span>
      <span aria-hidden="true"
        {...s.TriggerIndicator({
          base: "type-caption text-muted transition-transform duration-fast ease-decelerate",
          open: "rotate-180",
        })}><span class="inline-block i-lucide-chevron-down type-caption" aria-hidden="true"></span></span>
    </button>
  </div>
  <div {...s.Positioner()}>
    <div {...s.Content({ base: "panel" })}>
      <div class="px-3 py-2 border-b">
        <div class="type-label">Priya Raman</div>
        <div class="type-caption text-muted">priya@lodestar.dev</div>
      </div>
      <template for={s.getBlocks()} as={block} key={block.id}>
        <div {...s.ItemGroup(block, { base: "py-1" })}>
          <span show={block.label !== null}
            {...s.ItemGroupLabel(block, { base: "block px-2 pb-1 type-caption-emphasized text-muted" })}>{block.label}</span>
          <template for={s.getRows(block)} as={row} key={row.value}>
            <div
              {...s.Item(row, {
                base: [
                  "bare relative flex items-center gap-2 rounded-md px-2 py-1 type-body transition-colors duration-fast cursor-default",
                  { "text-semantic-error": row.value === "logout" },
                ],
                disabled: "opacity-50",
              })}>
              <span class="shrink-0 type-caption text-muted"
                aria-hidden="true"><span class="inline-block i-lucide-circle-user-round type-caption" aria-hidden="true" show={row.value === "profile"}></span><span class="inline-block i-lucide-key-round type-caption" aria-hidden="true" show={row.value === "tokens"}></span><span class="inline-block i-lucide-credit-card type-caption" aria-hidden="true" show={row.value === "billing"}></span><span class="inline-block i-lucide-circle-question-mark type-caption" aria-hidden="true" show={row.value === "help"}></span><span class="inline-block i-lucide-log-out type-caption text-semantic-error" aria-hidden="true" show={row.value === "logout"}></span></span>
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
