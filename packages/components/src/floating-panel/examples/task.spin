<script lang="ts">
  import { floatingPanel } from "../floating-panel.presentation.ts";

  const s = floatingPanel({ defaultOpen: true, size: "{\"w\":420,\"h\":350}", minSize: "{\"w\":320,\"h\":240}", maxSize: "{\"w\":640,\"h\":500}" });
</script>

<div class="grid w-full justify-items-center gap-2">
  <button {...s.Trigger({ base: "s-sm w-fit" })}>Open task</button>
  <div {...s.Positioner({
    base: "relative w-full",
    open: "h-[24rem]",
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
          <span class="truncate type-label">Task Inspector</span>
        </div>
        <div class="flex shrink-0 items-center gap-1"><button {...s.StageTrigger({ stage: "minimized" }, { base: "ghost icon s-sm text-muted hover:bg-surface" })}><span class="i-lucide-minus type-caption" aria-hidden="true"></span></button>
          <button {...s.StageTrigger({ stage: "maximized" }, { base: "ghost icon s-sm text-muted hover:bg-surface" })}><span class="i-lucide-square type-caption" aria-hidden="true"></span></button>
          <button {...s.StageTrigger({ stage: "default" }, { base: "ghost icon s-sm text-muted hover:bg-surface" })}><span class="i-lucide-copy type-caption" aria-hidden="true"></span></button>
          <button {...s.CloseTrigger({ base: "ghost icon s-sm text-muted hover:bg-surface" })}><span class="i-lucide-x type-caption" aria-hidden="true"></span></button></div>
      </div>
<div class="grid min-h-0 flex-1 content-start gap-4 overflow-y-auto p-4">
        <div class="grid gap-2">
          <p>Implement user authentication system</p>
          <div class="flex items-center gap-2">
            <badge class="badge-warning">In Progress</badge>
            <badge class="badge-danger">High</badge>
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


