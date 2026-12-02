<script lang="ts">
import { popover } from "../popover.controller-def.ts";

const ctl = popover();
</script>

<button {...ctl.Trigger({ base: "inline-flex items-center gap-2 secondary s-sm" })}>
  <span class="i-lucide-message-square icon-sm" aria-hidden="true"></span>
  Feedback
</button>

<popover {...ctl.Content({ base: "m-0 rounded-lg border bg-surface-raised p-4 shadow-lg position-area-bottom-span-right max-w-[20rem]" })}>
  <p>Send us feedback</p>
  <p class="text-muted">Tell us what you think.</p>
</popover>
