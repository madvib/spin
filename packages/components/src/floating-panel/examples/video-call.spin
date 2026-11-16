<script lang="ts">
  import { floatingPanel } from "../floating-panel.presentation.ts";

  const machine = floatingPanel({ defaultOpen: true, size: "{\"w\":380,\"h\":300}", minSize: "{\"w\":280,\"h\":240}", maxSize: "{\"w\":580,\"h\":440}" });
</script>

<div class="grid w-full justify-items-center gap-2">
  <button class="s-sm w-fit" {...machine.getTriggerProps()}>Open call</button>
  <div class="relative w-full" {...machine.getPositionerProps()}>
    <div class="absolute left-0 top-0 flex flex-col overflow-hidden rounded-lg border bg-surface-raised shadow-lg" {...machine.getContentProps()}>
<div class="flex items-center justify-between gap-2 bg-surface-sunken p-3 cursor-grab" {...machine.getDragTriggerProps()}>
        <div class="flex min-w-0 items-center gap-2">
          <span class="h-2 w-2 shrink-0 rounded-full bg-semantic-success" aria-hidden="true"></span>
          <span class="truncate type-label">Sarah Johnson</span>
          <span data-timer class="shrink-0 type-code text-muted">00:12:34</span>
        </div>
        <div class="flex shrink-0 items-center gap-1"><button class="ghost icon s-sm hover:bg-surface" {...machine.getStageTriggerProps({ stage: "minimized" })}><span class="i-lucide-minus type-caption" aria-hidden="true"></span></button>
          <button class="ghost icon s-sm hover:bg-surface" {...machine.getStageTriggerProps({ stage: "maximized" })}><span class="i-lucide-square type-caption" aria-hidden="true"></span></button>
          <button class="ghost icon s-sm hover:bg-surface" {...machine.getStageTriggerProps({ stage: "default" })}><span class="i-lucide-copy type-caption" aria-hidden="true"></span></button>
          <button class="ghost icon s-sm hover:bg-surface" {...machine.getCloseTriggerProps()}><span class="i-lucide-x type-caption" aria-hidden="true"></span></button></div>
      </div>
      <div class="relative min-h-0 flex-1 overflow-hidden bg-surface-sunken">
        <div class="absolute inset-0 flex items-center justify-center">
          <span class="flex h-[8rem] w-[8rem] items-center justify-center rounded-full bg-surface-raised"><span class="flex h-20 w-20 items-center justify-center rounded-full bg-surface"><span class="type-lead">SJ</span></span></span>
        </div>
        <badge class="absolute right-2 top-2 flex h-12 w-16 items-center justify-center" variant="neutral">You</badge>
        <badge class="absolute left-2 top-2 type-code" variant="neutral">12:41</badge>
        <div class="absolute inset-x-0 bottom-3 flex justify-center">
          <div class="flex items-center gap-3 rounded-full border bg-surface px-4 py-2">
            <button type="button" data-mute aria-pressed="false" class="secondary icon s-sm flex h-10 max-h-10 min-h-0 w-10 items-center justify-center"><span class="i-lucide-mic type-code" aria-hidden="true"></span></button>
            <button data-video aria-pressed="false" class="secondary icon s-sm flex h-10 max-h-10 min-h-0 w-10 items-center justify-center"><span class="i-lucide-video type-code" aria-hidden="true"></span></button>
            <button data-hangup class="danger icon s-sm flex h-10 max-h-10 min-h-0 w-10 items-center justify-center"><span class="i-lucide-phone-off type-code" aria-hidden="true"></span></button>
          </div>
        </div>
      </div>
      <button class="bare absolute inset-x-0 top-0 z-10 h-2 min-h-0 border-0 p-0 cursor-ns-resize" {...machine.getResizeTriggerProps("n")} aria-hidden="true"></button>
      <button class="bare absolute inset-x-0 bottom-0 z-10 h-2 min-h-0 border-0 p-0 cursor-ns-resize" {...machine.getResizeTriggerProps("s")} aria-hidden="true"></button>
      <button class="bare absolute inset-y-0 right-0 z-10 w-2 min-h-0 border-0 p-0 cursor-ew-resize" {...machine.getResizeTriggerProps("e")} aria-hidden="true"></button>
      <button class="bare absolute inset-y-0 left-0 z-10 w-2 min-h-0 border-0 p-0 cursor-ew-resize" {...machine.getResizeTriggerProps("w")} aria-hidden="true"></button>
      <button class="bare absolute right-0 top-0 z-20 h-3 min-h-0 w-3 border-0 p-0 cursor-nesw-resize" {...machine.getResizeTriggerProps("ne")} aria-hidden="true"></button>
      <button class="bare absolute left-0 top-0 z-20 h-3 min-h-0 w-3 border-0 p-0 cursor-nwse-resize" {...machine.getResizeTriggerProps("nw")} aria-hidden="true"></button>
      <button class="bare absolute right-0 bottom-0 z-20 flex h-4 min-h-0 w-4 items-end justify-end border-0 p-1 text-muted cursor-nwse-resize" {...machine.getResizeTriggerProps("se")} aria-hidden="true"><span class="h-2 w-2 border-b-2 border-r-2 border-strong opacity-50"></span></button>
      <button class="bare absolute left-0 bottom-0 z-20 h-3 min-h-0 w-3 border-0 p-0 cursor-nesw-resize" {...machine.getResizeTriggerProps("sw")} aria-hidden="true"></button>
    </div>
  </div>
</div>

<style>
[data-part="positioner"][data-state="open"] {
  @apply h-[21rem];
}

[data-part="positioner"][data-state="closed"] {
  @apply hidden;
}

[data-part="content"][data-state="closed"] {
  @apply pointer-events-none invisible scale-95 opacity-0;
}

[data-part="content"][data-stage="minimized"] {
  @apply h-12 overflow-hidden;
}

[data-part="content"][data-stage="maximized"] {
  @apply h-full w-full;
}

[data-part="drag"][data-dragging] {
  @apply cursor-grabbing;
}
</style>

