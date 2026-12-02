<script lang="ts">
  import { floatingPanel } from "../floating-panel.presentation.ts";

  const s = floatingPanel({ defaultOpen: true, size: "{\"w\":380,\"h\":340}", minSize: "{\"w\":300,\"h\":240}", maxSize: "{\"w\":580,\"h\":480}" });
</script>

<div class="grid w-full justify-items-center gap-2">
  <button {...s.Trigger({ base: "s-sm w-fit" })}>Open settings</button>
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
          <span class="truncate type-label">Preferences</span>
        </div>
        <div class="flex shrink-0 items-center gap-1"><button {...s.StageTrigger({ stage: "minimized" }, { base: "ghost icon s-sm text-muted hover:bg-surface" })}><span class="i-lucide-minus type-caption" aria-hidden="true"></span></button>
          <button {...s.StageTrigger({ stage: "maximized" }, { base: "ghost icon s-sm text-muted hover:bg-surface" })}><span class="i-lucide-square type-caption" aria-hidden="true"></span></button>
          <button {...s.StageTrigger({ stage: "default" }, { base: "ghost icon s-sm text-muted hover:bg-surface" })}><span class="i-lucide-copy type-caption" aria-hidden="true"></span></button>
          <button {...s.CloseTrigger({ base: "ghost icon s-sm text-muted hover:bg-surface" })}><span class="i-lucide-x type-caption" aria-hidden="true"></span></button></div>
      </div>
<div class="grid min-h-0 flex-1 content-start gap-5 overflow-y-auto p-4">
        <div>
          <p class="flex items-center gap-2"><span class="i-lucide-palette type-code" aria-hidden="true"></span>Appearance</p>
          <div class="grid gap-3">
            <div class="flex items-center justify-between gap-2">
            <div><p>Dark Mode</p><p class="text-muted">Switch to dark theme</p></div>
            <input type="checkbox" role="switch" data-toggle="dark" aria-label="Dark Mode" />
          </div>
          </div>
        </div>
        <div>
          <p class="flex items-center gap-2"><span class="i-lucide-bell type-code" aria-hidden="true"></span>Notifications</p>
          <div class="grid gap-3">
            <div class="flex items-center justify-between gap-2">
            <div><p>Push Notifications</p><p class="text-muted">Receive notifications on your device</p></div>
            <input type="checkbox" role="switch" data-toggle="notifications" aria-label="Push Notifications" checked />
          </div>
          </div>
        </div>
        <div>
          <p class="flex items-center gap-2"><span class="i-lucide-shield type-code" aria-hidden="true"></span>Privacy & Security</p>
          <div class="grid gap-3">
            <div class="flex items-center justify-between gap-2">
            <div><p>Auto-save</p><p class="text-muted">Automatically save your work</p></div>
            <input type="checkbox" role="switch" data-toggle="autosave" aria-label="Auto-save" checked />
          </div>
            <button type="button" data-clear class="bare grid w-full justify-items-start gap-1 rounded-lg border bg-surface p-3 text-left transition-colors hover:bg-surface-raised">
              <p>Clear Cache</p>
              <p class="text-muted">Free up storage space</p>
            </button>
            <p data-freed class="hidden text-semantic-success">Cache cleared — 1.2 GB freed.</p>
          </div>
        </div>
        <div>
          <p class="flex items-center gap-2"><span class="i-lucide-info type-code" aria-hidden="true"></span>About</p>
          <div class="grid gap-2 type-caption">
            <div class="flex justify-between"><span class="text-muted">Version</span><span>2.1.0</span></div>
            <div class="flex justify-between"><span class="text-muted">Storage Used</span><span data-storage>1.2 GB</span></div>
          </div>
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


