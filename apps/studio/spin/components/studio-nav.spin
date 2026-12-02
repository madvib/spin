<script lang="ts">
import { menu } from "@spinjs/components/menu";

const s = menu({});
</script>

<div class="relative min-w-0 shrink">
  <button
    aria-label="Navigate"
    data-testid="studio-nav"
    {...s.Trigger({ base: "bare inline-flex h-8 w-full min-w-0 items-center gap-1 rounded-md px-2 text-muted transition-colors hover:bg-surface" })}
  >
    <slot name="title"></slot>
    <span {...s.TriggerIndicator({
      base: "inline-block shrink-0 type-caption text-muted transition-transform duration-fast ease-decelerate",
      open: "rotate-180",
    })}><span class="inline-block icon-sm i-lucide-chevron-down" aria-hidden="true"></span></span>
  </button>
  <div {...s.Positioner({ base: "absolute left-0 z-dropdown" })}>
    <div {...s.Content({ base: "w-prose max-w-full rounded-lg border bg-surface-raised p-3 shadow-lg" })}>
      <slot name="cards"></slot>
    </div>
  </div>
</div>
