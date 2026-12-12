<script lang="ts">
import { icon } from "spin/icons";
import { cx, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
import { button } from "spin/primitives";
import { motionStage } from "../../src/machines/motion-stage/motion-stage.presentation.ts";
const s = motionStage({});
</script>

<div {...s.Root()}>
  <div class={ui({ display: "flex", alignItems: "center", justifyContent: "between", gap: tokens.spacing[4] })}>
    <div {...s.Toolbar({ base: ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] }) })}>
      <button
        data-testid="motion-play"
        {...s.PlayTrigger({ base: `${button({ tone: "secondary", size: "sm" })} ${ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2], whiteSpace: "nowrap" })}` })}>
      >
        <span class={cx(icon("play", { size: "sm" }), "inline-block")} show={s.state === "idle"}></span>
        <span class={cx(icon("square", { size: "sm" }), "inline-block")} show={s.state !== "idle"}></span>
        <span>{s.running ? "Stop" : "Play"}</span>
      </button>
      <button
        data-testid="motion-loop"
        aria-label="Loop"
        {...s.LoopTrigger({ base: `${button({ tone: "secondary", size: "sm" })} ${ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2], whiteSpace: "nowrap" })}` })}>
      >
        <span class={cx(icon("repeat", { size: "sm" }), "inline-block")}></span>
        <span>{s.loop ? "On" : "Off"}</span>
      </button>
      <button
        data-testid="motion-speed"
        aria-label="Playback speed"
        {...s.SpeedTrigger({ base: `${button({ tone: "secondary", size: "sm" })} ${ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2], whiteSpace: "nowrap" })}` })}>
      >
        <span>{s.speed}x</span>
      </button>
    </div>
  </div>
  <ul {...s.TrackList({ base: ui({ listStyleType: "none", margin: 0, padding: 0, gap: tokens.spacing[2] }) })}>
    <template for={s.getLanes()} as={lane} key={lane.id}>
      <li {...s.Lane(lane, { base: ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[1], paddingBlock: tokens.spacing[3] }) })}>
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
          <div {...s.LaneBar(lane, { base: ui({ height: "full", borderRadius: tokens.radius.sm, backgroundColor: tokens.color.primary }) })}></div>
        </div>
      </li>
    </template>
  </ul>
</div>
