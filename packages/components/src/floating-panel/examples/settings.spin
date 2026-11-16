<script lang="ts">
  import { floatingPanel } from "../floating-panel.presentation.ts";

  const machine = floatingPanel({ defaultOpen: true, size: "{\"w\":380,\"h\":340}", minSize: "{\"w\":300,\"h\":240}", maxSize: "{\"w\":580,\"h\":480}" });
</script>

<div class="grid w-full justify-items-center gap-2">
  <button class="s-sm w-fit" {...machine.getTriggerProps()}>Open settings</button>
  <div class="relative w-full" {...machine.getPositionerProps()}>
    <div class="absolute left-0 top-0 flex flex-col overflow-hidden rounded-lg border bg-surface-raised shadow-lg" {...machine.getContentProps()}>
      <div class="flex items-center justify-between gap-2 border-b border p-3 cursor-grab" {...machine.getDragTriggerProps()}>
        <div class="flex min-w-0 items-center gap-2">
          <span class="i-lucide-grip-vertical shrink-0 type-code text-muted" aria-hidden="true"></span>
          <span class="truncate type-label">Preferences</span>
        </div>
        <div class="flex shrink-0 items-center gap-1"><button class="ghost icon s-sm text-muted hover:bg-surface" {...machine.getStageTriggerProps({ stage: "minimized" })}><span class="i-lucide-minus type-caption" aria-hidden="true"></span></button>
          <button class="ghost icon s-sm text-muted hover:bg-surface" {...machine.getStageTriggerProps({ stage: "maximized" })}><span class="i-lucide-square type-caption" aria-hidden="true"></span></button>
          <button class="ghost icon s-sm text-muted hover:bg-surface" {...machine.getStageTriggerProps({ stage: "default" })}><span class="i-lucide-copy type-caption" aria-hidden="true"></span></button>
          <button class="ghost icon s-sm text-muted hover:bg-surface" {...machine.getCloseTriggerProps()}><span class="i-lucide-x type-caption" aria-hidden="true"></span></button></div>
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
  @apply h-[23rem];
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

