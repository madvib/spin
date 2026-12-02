<script lang="ts">
  import { floatingPanel } from "../floating-panel.presentation.ts";

  const s = floatingPanel({ defaultOpen: true, size: "{\"w\":360,\"h\":340}", minSize: "{\"w\":280,\"h\":260}", maxSize: "{\"w\":540,\"h\":480}" });
</script>

<div class="grid w-full justify-items-center gap-2">
  <button {...s.Trigger({ base: "s-sm w-fit" })}>Open chat</button>
  <div {...s.Positioner({
    base: "relative w-full",
    open: "h-[23rem]",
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
          <span class="truncate type-label">Customer Support</span>
        </div>
        <div class="flex shrink-0 items-center gap-1"><button {...s.StageTrigger({ stage: "minimized" }, { base: "ghost icon s-sm text-muted hover:bg-surface" })}><span class="i-lucide-minus type-caption" aria-hidden="true"></span></button>
          <button {...s.StageTrigger({ stage: "maximized" }, { base: "ghost icon s-sm text-muted hover:bg-surface" })}><span class="i-lucide-square type-caption" aria-hidden="true"></span></button>
          <button {...s.StageTrigger({ stage: "default" }, { base: "ghost icon s-sm text-muted hover:bg-surface" })}><span class="i-lucide-copy type-caption" aria-hidden="true"></span></button>
          <button {...s.CloseTrigger({ base: "ghost icon s-sm text-muted hover:bg-surface" })}><span class="i-lucide-x type-caption" aria-hidden="true"></span></button></div>
      </div>
      <div class="flex items-center gap-2 border-b border px-4 py-2">
          <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary type-caption-emphasized text-on-primary">CS</span>
          <div class="min-w-0"><p>Customer Support</p><p class="text-semantic-success">Online</p></div>
        </div>
<div data-messages class="grid flex-1 content-start gap-2 overflow-y-auto p-4 type-body">
        <div class="max-w-[80%] rounded-md rounded-sm bg-surface px-3 py-2">Hello! How can I help you today?</div>
        <div class="max-w-[80%] justify-self-end rounded-md rounded-sm bg-primary px-3 py-2 text-on-primary">Hi, I have a question about your product.</div>
        <div class="max-w-[80%] rounded-md rounded-sm bg-surface px-3 py-2">Happy to help! What would you like to know?</div>
      </div>
      <div class="flex gap-2 border-t border bg-surface p-3">
        <input data-chat-input type="text" placeholder="Type a message…" class="bare min-w-0 flex-1 px-3 py-2">
        <button data-send class="bare flex h-8 max-h-8 min-h-0 w-8 items-center justify-center hover:bg-primary hover:text-on-primary"><span class="i-lucide-send type-code" aria-hidden="true"></span></button>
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


