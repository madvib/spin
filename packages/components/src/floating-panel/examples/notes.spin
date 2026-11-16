<script lang="ts">
  import { floatingPanel } from "../floating-panel.presentation.ts";

  const machine = floatingPanel({ defaultOpen: true, size: "{\"w\":540,\"h\":320}", minSize: "{\"w\":380,\"h\":240}", maxSize: "{\"w\":760,\"h\":480}" });
</script>

<div class="grid w-full justify-items-center gap-2">
  <button class="s-sm w-fit" {...machine.getTriggerProps()}>Open notes</button>
  <div class="relative w-full" {...machine.getPositionerProps()}>
    <div class="absolute left-0 top-0 flex flex-col overflow-hidden rounded-lg border bg-surface-raised shadow-lg" {...machine.getContentProps()}>
      <div class="flex items-center justify-between gap-2 border-b border p-3 cursor-grab" {...machine.getDragTriggerProps()}>
        <div class="flex min-w-0 items-center gap-2">
          <span class="i-lucide-grip-vertical shrink-0 type-code text-muted" aria-hidden="true"></span>
          <span class="truncate type-label">Notes</span>
        </div>
        <div class="flex shrink-0 items-center gap-1"><button class="ghost icon s-sm text-muted hover:bg-surface" {...machine.getStageTriggerProps({ stage: "minimized" })}><span class="i-lucide-minus type-caption" aria-hidden="true"></span></button>
          <button class="ghost icon s-sm text-muted hover:bg-surface" {...machine.getStageTriggerProps({ stage: "maximized" })}><span class="i-lucide-square type-caption" aria-hidden="true"></span></button>
          <button class="ghost icon s-sm text-muted hover:bg-surface" {...machine.getStageTriggerProps({ stage: "default" })}><span class="i-lucide-copy type-caption" aria-hidden="true"></span></button>
          <button class="ghost icon s-sm text-muted hover:bg-surface" {...machine.getCloseTriggerProps()}><span class="i-lucide-x type-caption" aria-hidden="true"></span></button></div>
      </div>
<div class="grid min-h-0 flex-1 grid-cols-[13rem_1fr] overflow-hidden">
        <div class="grid min-h-0 content-start gap-2 overflow-y-auto border-r border bg-surface p-3">
          <div class="flex items-center gap-2 rounded-md border bg-surface-raised px-3 py-2 type-caption text-muted"><span class="i-lucide-search type-code" aria-hidden="true"></span><span>Search notes…</span></div>
          <button type="button" data-new class="primary s-sm w-full justify-center"><span class="i-lucide-plus icon-sm" aria-hidden="true"></span>New Note</button>
          <div data-notes class="grid content-start gap-1">
            <button type="button" data-note="0" class="bare grid justify-items-start gap-1 whitespace-normal rounded-md bg-surface-raised p-3 text-left">
              <span class="type-label">Meeting Notes</span>
              <span class="type-caption text-muted">Discussed project timeline and deliverables…</span>
              <span class="type-caption text-muted">Today</span>
            </button>
            <button type="button" data-note="1" class="bare grid justify-items-start gap-1 whitespace-normal p-3 text-left hover:bg-surface">
              <p>Ideas</p>
              <p class="text-muted">New feature ideas for the dashboard…</p>
              <p class="text-muted">Yesterday</p>
            </button>
            <button type="button" data-note="2" class="bare grid justify-items-start gap-1 whitespace-normal p-3 text-left hover:bg-surface">
              <p>Shopping List</p>
              <p class="text-muted">Milk, Bread, Eggs, Coffee beans…</p>
              <p class="text-muted">2 days ago</p>
            </button>
          </div>
        </div>
<div class="grid min-h-0 content-start gap-3 overflow-y-auto p-4">
          <p class="flex items-center gap-2 text-muted"><span class="i-lucide-pencil type-code" aria-hidden="true"></span><span data-edited>Last edited Today</span></p>
          <input data-title value="Meeting Notes" class="bare w-full min-w-0 border-transparent bg-transparent py-1 type-body-emphasized hover:border focus:border-primary">
          <textarea data-body rows="6" class="bare min-w-0 w-full resize-none border-transparent bg-transparent py-1 hover:border focus:border-primary">Discussed project timeline and deliverables…</textarea>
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
  @apply h-[22rem];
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

