<script lang="ts">
import { icon } from "studio-ui/icons";
import { cx, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "studio-ui/tokens";
import { button } from "studio-ui/primitives";
import { motionStage } from "../machines/motion-stage/motion-stage.machine.ts";
const m = motionStage({});
</script>

<div {...m.Root()}>
  <div class={ui({ display: "flex", alignItems: "center", justifyContent: "between", gap: tokens.spacing[4] })}>
    <div {...m.Toolbar({ base: ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] }) })}>
      <button
        data-testid="motion-play"
        {...m.PlayTrigger({ base: `${button({ tone: "secondary", size: "sm" })} ${ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2], whiteSpace: "nowrap" })}` })}>
      >
        <span class={cx(icon("play", { size: "sm" }), "inline-block")} show={m.state === "idle"}></span>
        <span class={cx(icon("square", { size: "sm" }), "inline-block")} show={m.state !== "idle"}></span>
        <span>{m.running ? "Stop" : "Play"}</span>
      </button>
      <button
        data-testid="motion-loop"
        aria-label="Loop"
        {...m.LoopTrigger({ base: `${button({ tone: "secondary", size: "sm" })} ${ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2], whiteSpace: "nowrap" })}` })}>
      >
        <span class={cx(icon("repeat", { size: "sm" }), "inline-block")}></span>
        <span>{m.loop ? "On" : "Off"}</span>
      </button>
      <button
        data-testid="motion-speed"
        aria-label="Playback speed"
        {...m.SpeedTrigger({ base: `${button({ tone: "secondary", size: "sm" })} ${ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2], whiteSpace: "nowrap" })}` })}>
      >
        <span>{m.speed}x</span>
      </button>
    </div>
  </div>
  <ul {...m.TrackList({ base: ui({ listStyleType: "none", margin: 0, padding: 0, gap: tokens.spacing[2] }) })}>
    <template for={m.getLanes()} as={lane} key={lane.id}>
      <li {...m.Lane(lane, { base: ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[1], paddingBlock: tokens.spacing[3] }) })}>
        <div class={ui({ display: "flex", alignItems: "center", justifyContent: "between", gap: tokens.spacing[4], flexWrap: "wrap" })}>
          <div class={ui({ display: "flex", alignItems: "baseline", gap: tokens.spacing[2], flexWrap: "wrap" })}>
            <code>{lane.path}</code>
            <span class={ui({ whiteSpace: "nowrap", textStyle: "code", color: tokens.color.text_muted })}>{lane.utility}</span>
          </div>
          <slot name={lane.id}></slot>
        </div>
        <div
          data-spin-preview=""
          class={ui({ height: tokens.spacing[4], overflow: "hidden", borderRadius: tokens.radius.sm, backgroundColor: tokens.color.surface_sunken })}
        >
          <div {...m.LaneBar(lane, { base: ui({ height: "full", borderRadius: tokens.radius.sm, backgroundColor: tokens.color.primary }) })}></div>
        </div>
      </li>
    </template>
  </ul>
</div>
