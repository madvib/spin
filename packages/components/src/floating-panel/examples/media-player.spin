<script lang="ts">
  import { floatingPanel } from "../floating-panel.presentation.ts";

  const s = floatingPanel({ defaultOpen: true, size: "{\"w\":340,\"h\":280}", minSize: "{\"w\":280,\"h\":240}", maxSize: "{\"w\":520,\"h\":400}" });
</script>

<div class="grid w-full justify-items-center gap-2">
  <button {...s.Trigger({ base: "s-sm w-fit" })}>Open player</button>
  <div {...s.Positioner({
    base: "relative w-full",
    open: "h-[20rem]",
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
          <span class="truncate type-label">Media Player</span>
        </div>
        <div class="flex shrink-0 items-center gap-1"><button {...s.CloseTrigger({ base: "ghost icon s-sm text-muted hover:bg-surface" })}><span class="i-lucide-x type-caption" aria-hidden="true"></span></button></div>
      </div>
      <div class="grid flex-1 content-start gap-4 overflow-y-auto bg-surface-sunken p-4">
        <div class="flex items-center gap-3">
          <span class="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-secondary text-on-secondary shadow-lg"><span class="i-lucide-volume-2 type-lead" aria-hidden="true"></span></span>
          <div class="min-w-0 flex-1">
            <strong class="truncate type-label">Midnight Drive</strong>
            <p class="truncate text-muted">Neon Coast</p>
          </div>
          <button type="button" data-fav class="ghost icon s-sm text-semantic-error"><span class="i-lucide-heart icon-sm" aria-hidden="true"></span></button>
        </div>
        <div class="grid gap-1">
          <div class="h-1 overflow-hidden rounded-full bg-surface"><div data-progress class="h-full w-1/3 rounded-full bg-primary"></div></div>
          <div class="flex justify-between type-caption text-muted"><span data-elapsed>1:12</span><span>3:48</span></div>
        </div>
        <div class="flex items-center justify-center gap-4">
          <button type="button" class="ghost icon s-sm text-muted"><span class="i-lucide-shuffle type-code" aria-hidden="true"></span></button>
          <button type="button" class="ghost icon s-sm text-muted"><span class="i-lucide-skip-back icon-sm" aria-hidden="true"></span></button>
          <button type="button" data-play class="bare flex h-12 max-h-12 min-h-0 w-12 items-center justify-center rounded-full bg-surface-raised shadow-lg"><span class="i-lucide-play icon-md" aria-hidden="true"></span></button>
          <button type="button" class="ghost icon s-sm text-muted"><span class="i-lucide-skip-forward icon-sm" aria-hidden="true"></span></button>
          <button type="button" class="ghost icon s-sm text-muted"><span class="i-lucide-repeat type-code" aria-hidden="true"></span></button>
        </div>
        <div class="flex items-center gap-3">
          <span class="i-lucide-volume-2 type-code text-muted" aria-hidden="true"></span>
          <div class="h-1 flex-1 overflow-hidden rounded-full bg-surface"><div class="h-full w-3/4 rounded-full bg-primary"></div></div>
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


