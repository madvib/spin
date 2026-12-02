<script lang="ts">
import { motionStage } from "../../src/machines/motion-stage/motion-stage.presentation.ts";

const s = motionStage({});
</script>

<div {...s.Root()}>
  <div class="split items-center border-b pb-3">
    <div {...s.Toolbar({ base: "row-sm items-center gap-2" })}>
      <button
        data-testid="motion-play"
        {...s.PlayTrigger({ base: "secondary s-sm row-sm whitespace-nowrap" })}
      >
        <span class="inline-block icon-sm i-lucide-play" show={s.state === "idle"}></span>
        <span class="inline-block icon-sm i-lucide-square" show={s.state !== "idle"}></span>
        <span>{s.running ? "Stop" : "Play"}</span>
      </button>
      <button
        data-testid="motion-loop"
        aria-label="Loop"
        {...s.LoopTrigger({ base: "secondary s-sm row-sm whitespace-nowrap" })}
      >
        <span class="inline-block icon-sm i-lucide-repeat"></span>
        <span>{s.loop ? "On" : "Off"}</span>
      </button>
      <button
        data-testid="motion-speed"
        aria-label="Playback speed"
        {...s.SpeedTrigger({ base: "secondary s-sm row-sm whitespace-nowrap" })}
      >
        <span>{s.speed}x</span>
      </button>
    </div>
  </div>
  <ul {...s.TrackList({ base: "flow-list divide-y" })}>
    <template for={s.getLanes()} as={lane} key={lane.id}>
      <li {...s.Lane(lane, { base: "stack-xs py-3" })}>
        <div class="split flex-wrap items-center gap-3">
          <div class="row-sm flex-wrap items-baseline gap-2">
            <code>{lane.path}</code>
            <span class="whitespace-nowrap type-code text-muted">{lane.utility}</span>
          </div>
          <slot name={lane.id}></slot>
        </div>
        <div
          data-spin-preview=""
          class="h-4 overflow-hidden rounded-sm bg-surface-sunken"
        >
          <div {...s.LaneBar(lane, { base: "h-full rounded-sm bg-primary" })}></div>
        </div>
      </li>
    </template>
  </ul>
</div>
