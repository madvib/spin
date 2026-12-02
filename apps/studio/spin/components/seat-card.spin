<script lang="ts">
import { hoverCard } from "@spinjs/components/hover-card";

const card = hoverCard();
</script>

<span {...card.Root({ base: "inline-flex items-center" })}>
<span {...card.Trigger({ base: "inline-flex h-8 items-center justify-center px-2 text-muted transition-colors hover:bg-surface-sunken" })}>
  <slot name="badge"></slot>
</span>
<div {...card.Content({ base: "fixed z-dropdown m-0 w-max max-w-[20rem] rounded-lg border bg-surface-raised p-3 shadow-lg" })}>
  <slot name="card"></slot>
</div>
</span>
