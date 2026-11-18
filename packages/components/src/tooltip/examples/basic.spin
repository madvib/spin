<script lang="ts">
import { tooltip } from "../tooltip.controller-def.ts";

const ctl = tooltip();
</script>

<button {...ctl.Trigger({ base: "secondary s-sm" })}>Hover me</button>

<tooltip {...ctl.Content({ base: "fixed m-0 max-w-[16rem]" })}>
  A plain hint on a short clock.
</tooltip>
