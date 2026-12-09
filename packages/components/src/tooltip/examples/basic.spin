<script lang="ts">
import { button } from "@spinjs/components/primitives";
import { rem, ui } from "@spinjs/components/styles";
import { tooltip } from "../tooltip.controller-def.ts";

const ctl = tooltip();
</script>

<button {...ctl.Trigger({ base: button({ tone: "secondary", size: "sm" }) })}>Hover me</button>

<tooltip {...ctl.Content({ base: ui({ position: "fixed", margin: 0, maxWidth: rem(16) }) })}>
  A plain hint on a short clock.
</tooltip>
