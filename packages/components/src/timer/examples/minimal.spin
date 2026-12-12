<script lang="ts">
import { ch, rem, ui } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
import { timer } from "../timer.presentation.ts";

const machine = timer({
 startMs: "300000",
 countdown: true,
 autoStart: true,
});
</script>
<div {...machine.Root({ base: ui({ marginInline: "auto", width: "full", maxWidth: rem(20) }) })}>
 <div {...machine.Area({ base: ui({ textAlign: "center" }) })}>
  <div class={ui({ display: "inline-flex", alignItems: "center", textStyle: "title", fontVariantNumeric: "tabular-nums" })}>
   <template for={machine.getUnits()} as={unit} key={unit.type}>
    <div class={ui({ display: "flex", alignItems: "center" })}
     show={unit.type === "minutes" || unit.type === "seconds"}>
     <div {...machine.Item({ type: unit.type }, {
       base: ui({ display: "flex", flexDirection: "column", alignItems: "center" }),
       hidden: ui({ display: "none" }),
       visible: ui({ display: "flex" }),
     })}>
      <span {...machine.ItemValue({ type: unit.type }, { base: ui({ minWidth: ch(2), textAlign: "center" }) })}>{machine.formattedTime[unit.type]}</span>
     </div><span aria-hidden="true" {...machine.Separator({ after: unit.type, last: unit.last }, {
       base: ui({ color: tokens.color.text_muted }),
       hidden: ui({ display: "none" }),
       last: ui({ display: "none" }),
     })}>:</span>
    </div>
   </template>
  </div>
 </div>
</div>
