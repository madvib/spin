<script lang="ts">
import { toast } from "../toast.presentation.ts";

const machine = toast({
 placement: "bottom",
});
</script>
<div class="mx-auto flex w-full max-w-[20rem] flex-col items-center gap-3">
 <button data-fire="" data-title="Update ready"
  data-description="Restart to apply." data-type="info" data-duration="8000"
  data-action="Restart"
  class="s-sm">Show toast</button>
 <div {...machine.Group({ base: "pointer-events-none fixed z-toast flex w-full flex-col" })}>
  <template for={machine.getToasts()} as={row} key={row.id}>
   <div {...machine.Toast(row, {
    base: "pointer-events-auto absolute max-w-[38rem] transition-all duration-fast ease-decelerate",
    bottom: "bottom-0",
    alignCenter: "inset-x-4 mx-auto",
   })}>
    <div
     class="flex items-start gap-3 rounded-lg border bg-surface-raised p-4 shadow-lg">
     <div class="min-w-0 flex-1">
      <div {...machine.Title(row, { base: "type-label" })}>{row.title}</div>
      <div {...machine.Description(row, { base: "type-body text-muted" })}>{row.description}</div>
      <button
       {...machine.ActionTrigger(row, { base: "secondary s-sm mt-2" })}>{row.action}</button>
     </div>
     <button
      {...machine.CloseTrigger(row, { base: "ghost icon s-sm" })}>X</button>
    </div>
   </div>
  </template>
 </div>
</div>
