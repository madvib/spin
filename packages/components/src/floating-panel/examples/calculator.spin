<script lang="ts">
  import { floatingPanel } from "../floating-panel.presentation.ts";

  const s = floatingPanel({ defaultOpen: true, size: "{\"w\":300,\"h\":380}", minSize: "{\"w\":260,\"h\":360}", maxSize: "{\"w\":480,\"h\":520}" });
</script>

<div class="grid w-full justify-items-center gap-2">
  <button {...s.Trigger({ base: "s-sm w-fit" })}>Open calculator</button>
  <div {...s.Positioner({
    base: "relative w-full",
    open: "h-[25rem]",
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
          <span class="truncate type-label">Calculator</span>
        </div>
        <div class="flex shrink-0 items-center gap-1"><button {...s.StageTrigger({ stage: "minimized" }, { base: "ghost icon s-sm text-muted hover:bg-surface" })}><span class="i-lucide-minus type-caption" aria-hidden="true"></span></button>
          <button {...s.StageTrigger({ stage: "maximized" }, { base: "ghost icon s-sm text-muted hover:bg-surface" })}><span class="i-lucide-square type-caption" aria-hidden="true"></span></button>
          <button {...s.StageTrigger({ stage: "default" }, { base: "ghost icon s-sm text-muted hover:bg-surface" })}><span class="i-lucide-copy type-caption" aria-hidden="true"></span></button>
          <button {...s.CloseTrigger({ base: "ghost icon s-sm text-muted hover:bg-surface" })}><span class="i-lucide-x type-caption" aria-hidden="true"></span></button></div>
      </div>
      <div class="grid flex-1 content-start gap-2 p-3">
        <output data-display class="rounded-md border bg-surface-sunken px-3 py-2 text-right type-title tabular-nums">0</output>
        <div class="grid grid-cols-4 gap-2">
          <button type="button" data-key="C" data-act="clear" class="danger flex h-10 min-h-0 items-center justify-center">C</button>
          <button type="button" data-key="±" data-act="negate" class="bare flex h-10 min-h-0 items-center justify-center rounded-md border bg-surface p-0 type-label hover:bg-surface-sunken">±</button>
          <button type="button" data-key="%" data-act="percent" class="bare flex h-10 min-h-0 items-center justify-center rounded-md border bg-surface p-0 type-label hover:bg-surface-sunken">%</button>
          <button type="button" data-key="÷" data-act="op" class="bare flex h-10 min-h-0 items-center justify-center rounded-md bg-primary p-0 type-label text-on-primary">÷</button>
          <button type="button" data-key="7" data-act="digit" class="bare flex h-10 min-h-0 items-center justify-center rounded-md border bg-surface p-0 type-label hover:bg-surface-sunken">7</button>
          <button type="button" data-key="8" data-act="digit" class="bare flex h-10 min-h-0 items-center justify-center rounded-md border bg-surface p-0 type-label hover:bg-surface-sunken">8</button>
          <button type="button" data-key="9" data-act="digit" class="bare flex h-10 min-h-0 items-center justify-center rounded-md border bg-surface p-0 type-label hover:bg-surface-sunken">9</button>
          <button type="button" data-key="×" data-act="op" class="bare flex h-10 min-h-0 items-center justify-center rounded-md bg-primary p-0 type-label text-on-primary">×</button>
          <button type="button" data-key="4" data-act="digit" class="bare flex h-10 min-h-0 items-center justify-center rounded-md border bg-surface p-0 type-label hover:bg-surface-sunken">4</button>
          <button type="button" data-key="5" data-act="digit" class="bare flex h-10 min-h-0 items-center justify-center rounded-md border bg-surface p-0 type-label hover:bg-surface-sunken">5</button>
          <button type="button" data-key="6" data-act="digit" class="bare flex h-10 min-h-0 items-center justify-center rounded-md border bg-surface p-0 type-label hover:bg-surface-sunken">6</button>
          <button type="button" data-key="−" data-act="op" class="bare flex h-10 min-h-0 items-center justify-center rounded-md bg-primary p-0 type-label text-on-primary">−</button>
          <button type="button" data-key="1" data-act="digit" class="bare flex h-10 min-h-0 items-center justify-center rounded-md border bg-surface p-0 type-label hover:bg-surface-sunken">1</button>
          <button type="button" data-key="2" data-act="digit" class="bare flex h-10 min-h-0 items-center justify-center rounded-md border bg-surface p-0 type-label hover:bg-surface-sunken">2</button>
          <button type="button" data-key="3" data-act="digit" class="bare flex h-10 min-h-0 items-center justify-center rounded-md border bg-surface p-0 type-label hover:bg-surface-sunken">3</button>
          <button type="button" data-key="+" data-act="op" class="bare flex h-10 min-h-0 items-center justify-center rounded-md bg-primary p-0 type-label text-on-primary">+</button>
          <button type="button" data-key="0" data-act="digit" class="bare col-span-2 flex h-10 min-h-0 items-center justify-center rounded-md border bg-surface p-0 type-label hover:bg-surface-sunken">0</button>
          <button type="button" data-key="." data-act="digit" class="bare flex h-10 min-h-0 items-center justify-center rounded-md border bg-surface p-0 type-label hover:bg-surface-sunken">.</button>
          <button type="button" data-key="=" data-act="eq" class="bare flex h-10 min-h-0 items-center justify-center rounded-md bg-primary p-0 type-label text-on-primary">=</button>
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

