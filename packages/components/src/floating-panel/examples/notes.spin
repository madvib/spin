<script lang="ts">
  import { floatingPanel } from "../floating-panel.presentation.ts";

  const s = floatingPanel({ defaultOpen: true, size: "{\"w\":540,\"h\":320}", minSize: "{\"w\":380,\"h\":240}", maxSize: "{\"w\":760,\"h\":480}" });
</script>

<div class="grid w-full justify-items-center gap-2">
  <button {...s.Trigger({ base: "s-sm w-fit" })}>Open notes</button>
  <div {...s.Positioner({
    base: "relative w-full",
    open: "h-[22rem]",
    closed: "hidden",
  })}>
    <div {...s.Content({
      base: "absolute left-0 top-0 flex flex-col overflow-hidden rounded-lg border bg-surface-raised shadow-lg",
      closed: "pointer-events-none invisible scale-95 opacity-0",
      minimized: "h-12 overflow-hidden",
      maximized: "h-full w-full",
    })}>
      <div {...s.DragTrigger({
        base: "flex items-center justify-between gap-2 border-b border p-3 cursor-grab",
        dragging: "cursor-grabbing",
      })}>
        <div class="flex min-w-0 items-center gap-2">
          <span class="i-lucide-grip-vertical shrink-0 type-code text-muted" aria-hidden="true"></span>
          <span class="truncate type-label">Notes</span>
        </div>
        <div class="flex shrink-0 items-center gap-1"><button {...s.StageTrigger({ stage: "minimized" }, { base: "ghost icon s-sm text-muted hover:bg-surface" })}><span class="i-lucide-minus type-caption" aria-hidden="true"></span></button>
          <button {...s.StageTrigger({ stage: "maximized" }, { base: "ghost icon s-sm text-muted hover:bg-surface" })}><span class="i-lucide-square type-caption" aria-hidden="true"></span></button>
          <button {...s.StageTrigger({ stage: "default" }, { base: "ghost icon s-sm text-muted hover:bg-surface" })}><span class="i-lucide-copy type-caption" aria-hidden="true"></span></button>
          <button {...s.CloseTrigger({ base: "ghost icon s-sm text-muted hover:bg-surface" })}><span class="i-lucide-x type-caption" aria-hidden="true"></span></button></div>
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
      <button {...s.ResizeTrigger("n", { base: "bare absolute inset-x-0 top-0 z-10 h-2 min-h-0 border-0 p-0 cursor-ns-resize" })} aria-hidden="true"></button>
      <button {...s.ResizeTrigger("s", { base: "bare absolute inset-x-0 bottom-0 z-10 h-2 min-h-0 border-0 p-0 cursor-ns-resize" })} aria-hidden="true"></button>
      <button {...s.ResizeTrigger("e", { base: "bare absolute inset-y-0 right-0 z-10 w-2 min-h-0 border-0 p-0 cursor-ew-resize" })} aria-hidden="true"></button>
      <button {...s.ResizeTrigger("w", { base: "bare absolute inset-y-0 left-0 z-10 w-2 min-h-0 border-0 p-0 cursor-ew-resize" })} aria-hidden="true"></button>
      <button {...s.ResizeTrigger("ne", { base: "bare absolute right-0 top-0 z-20 h-3 min-h-0 w-3 border-0 p-0 cursor-nesw-resize" })} aria-hidden="true"></button>
      <button {...s.ResizeTrigger("nw", { base: "bare absolute left-0 top-0 z-20 h-3 min-h-0 w-3 border-0 p-0 cursor-nwse-resize" })} aria-hidden="true"></button>
      <button {...s.ResizeTrigger("se", { base: "bare absolute right-0 bottom-0 z-20 flex h-4 min-h-0 w-4 items-end justify-end border-0 p-1 text-muted cursor-nwse-resize" })} aria-hidden="true"><span class="h-2 w-2 border-b-2 border-r-2 border-strong opacity-50"></span></button>
      <button {...s.ResizeTrigger("sw", { base: "bare absolute left-0 bottom-0 z-20 h-3 min-h-0 w-3 border-0 p-0 cursor-nesw-resize" })} aria-hidden="true"></button>
    </div>
  </div>
</div>


