<script lang="ts">
import { toast } from "@spinjs/components/toast";

const s = toast({
 placement: "bottom-start",
});
</script>

<div {...s.Group({ base: "pointer-events-none fixed bottom-0 left-0 z-toast flex w-full max-w-sm flex-col gap-2 px-4 pb-4" })}>
  <template for={s.getToasts()} as={row} key={row.id}>
    <div {...s.Toast(row, { base: "pointer-events-auto origin-bottom-left transition-all duration-fast ease-decelerate" })}>
      <div class="flex items-start gap-3 rounded-lg border bg-surface-raised p-3 shadow-lg">
        <div class="min-w-0 flex-1">
          <div {...s.Title(row, { base: "type-label" })}>{row.title}</div>
          <div {...s.Description(row, { base: "type-body text-muted" })}>{row.description}</div>
        </div>
        <button
          aria-label="Dismiss"
          {...s.CloseTrigger(row, { base: "bare shrink-0 cursor-pointer p-0 text-muted" })}
        ><span class="i-lucide-x icon-sm" aria-hidden="true"></span></button>
      </div>
    </div>
  </template>
</div>
