<script lang="ts">
  import { floatingPanel } from "../floating-panel.presentation.ts";

  const machine = floatingPanel({ defaultOpen: true, size: "{\"w\":420,\"h\":350}", minSize: "{\"w\":320,\"h\":240}", maxSize: "{\"w\":640,\"h\":500}" });
</script>

<div class="grid w-full justify-items-center gap-2">
  <button class="s-sm w-fit" {...machine.getTriggerProps()}>Open task</button>
  <div class="relative w-full" {...machine.getPositionerProps()}>
    <div class="absolute left-0 top-0 flex flex-col overflow-hidden rounded-lg border bg-surface-raised shadow-lg" {...machine.getContentProps()}>
      <div class="flex items-center justify-between gap-2 border-b border p-3 cursor-grab" {...machine.getDragTriggerProps()}>
        <div class="flex min-w-0 items-center gap-2">
          <span class="i-lucide-grip-vertical shrink-0 type-code text-muted" aria-hidden="true"></span>
          <span class="truncate type-label">Task Inspector</span>
        </div>
        <div class="flex shrink-0 items-center gap-1"><button class="ghost icon s-sm text-muted hover:bg-surface" {...machine.getStageTriggerProps({ stage: "minimized" })}><span class="i-lucide-minus type-caption" aria-hidden="true"></span></button>
          <button class="ghost icon s-sm text-muted hover:bg-surface" {...machine.getStageTriggerProps({ stage: "maximized" })}><span class="i-lucide-square type-caption" aria-hidden="true"></span></button>
          <button class="ghost icon s-sm text-muted hover:bg-surface" {...machine.getStageTriggerProps({ stage: "default" })}><span class="i-lucide-copy type-caption" aria-hidden="true"></span></button>
          <button class="ghost icon s-sm text-muted hover:bg-surface" {...machine.getCloseTriggerProps()}><span class="i-lucide-x type-caption" aria-hidden="true"></span></button></div>
      </div>
<div class="grid min-h-0 flex-1 content-start gap-4 overflow-y-auto p-4">
        <div class="grid gap-2">
          <p>Implement user authentication system</p>
          <div class="flex items-center gap-2">
            <badge variant="warning">In Progress</badge>
            <badge variant="danger">High</badge>
          </div>
          <p class="text-muted"><code>TASK-123</code></p>
        </div>
        <div class="grid gap-1">
          <p>Description</p>
          <p class="text-muted">Create a secure authentication system with email/password login, JWT tokens, and role-based access control.</p>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div class="flex items-center gap-2">
            <span class="i-lucide-user type-code text-muted" aria-hidden="true"></span>
            <div><p class="text-muted">Assignee</p><p>Sarah Johnson</p></div>
          </div>
          <div class="flex items-center gap-2">
            <span class="i-lucide-calendar type-code text-muted" aria-hidden="true"></span>
            <div><p class="text-muted">Due Date</p><p>2024-01-15</p></div>
          </div>
          <div class="flex items-center gap-2">
            <span class="i-lucide-circle-check type-code text-muted" aria-hidden="true"></span>
            <div><p class="text-muted">Progress</p><p>3/7 subtasks</p></div>
          </div>
          <div class="flex items-center gap-2">
            <span class="i-lucide-clock type-code text-muted" aria-hidden="true"></span>
            <div><p class="text-muted">Created</p><p>2024-01-08</p></div>
          </div>
        </div>
        <div class="grid gap-1">
          <div class="flex justify-between type-caption"><span class="text-muted">Progress</span><span>43%</span></div>
          <div class="h-2 overflow-hidden rounded-full bg-surface"><div class="h-full w-[43%] rounded-full bg-primary"></div></div>
        </div>
        <div class="grid gap-2">
          <p>Recent Comments</p>
          <div class="grid gap-1 border-l-2 pl-3">
            <div class="flex items-start justify-between gap-2"><p>John Doe</p><span class="shrink-0 type-caption text-muted">2h ago</span></div>
            <p class="text-muted">Started working on the JWT implementation</p>
          </div>
          <div class="grid gap-1 border-l-2 pl-3">
            <div class="flex items-start justify-between gap-2"><p>Sarah Johnson</p><span class="shrink-0 type-caption text-muted">4h ago</span></div>
            <p class="text-muted">Updated the database schema for user roles</p>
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
  @apply h-[24rem];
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

