<script lang="ts">
import { toast } from "../toast.presentation.ts";

const machine = toast({
 placement: "bottom",
});
</script>
<div class="mx-auto flex w-full max-w-[20rem] flex-col items-center gap-2">
 <div class="flex flex-wrap justify-center gap-2">
  <button data-fire="" data-title="Done" data-description="It worked."
   data-type="success" data-duration="5000" data-action=""
   class="secondary s-sm">Success</button>
  <button data-fire="" data-title="Careful" data-description="Check this."
   data-type="warning" data-duration="5000" data-action=""
   class="secondary s-sm">Warning</button>
  <button data-fire="" data-title="Failed" data-description="Try again."
   data-type="error" data-duration="5000" data-action=""
   class="secondary s-sm">Error</button>
  <button data-fire="" data-title="FYI" data-description="Heads up."
   data-type="info" data-duration="5000" data-action=""
   class="secondary s-sm">Info</button>
 </div>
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
     </div>
     <button
      {...machine.CloseTrigger(row, { base: "ghost icon s-sm" })}>X</button>
    </div>
   </div>
  </template>
 </div>
</div>
