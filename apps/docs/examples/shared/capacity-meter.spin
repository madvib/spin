<script lang="ts">
import { ui } from "@spinjs/runtime";
import { tokens } from "playground-ui/tokens";
import { capacity, meter } from "playground-ui/primitives";

const view = props({ label: "Quota", value: 0, tone: "ok" });
</script>

<div
  class={ui({
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacing[1],
  })}
>
  <div
    class={ui({
      display: "flex",
      alignItems: "center",
      justifyContent: "between",
      gap: tokens.spacing[2],
    })}
  >
    <span>{view.label}</span>
    <span class={capacity({ tone: view.tone })}>{view.value}%</span>
  </div>
  <meter
    class={meter()}
    value={view.value}
    min={0}
    max={100}
    low={75}
    high={90}
    optimum={50}
    aria-label={view.label}
  />
</div>
