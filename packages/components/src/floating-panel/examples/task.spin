<script lang="ts">
import { icon } from "spin/icons";
import { badge, button } from "@spinjs/components/primitives";
import { pct, rem, ui } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
  import { floatingPanel } from "../floating-panel.presentation.ts";

  const s = floatingPanel({ defaultOpen: true, size: "{\"w\":420,\"h\":350}", minSize: "{\"w\":320,\"h\":240}", maxSize: "{\"w\":640,\"h\":500}" });
</script>

<div class={ui({ display: "grid", width: "full", justifyItems: "center", gap: tokens.spacing[2] })}>
  <button {...s.Trigger({ base: `${button({ size: "sm" })} ${ui({ width: "fit" })}` })}>Open task</button>
  <div {...s.Positioner({
    base: ui({ position: "relative", width: "full" }),
    open: ui({ height: rem(24) }),
    closed: ui({ display: "none" }),
  })}>
    <div {...s.Content({
      base: ui({ position: "absolute", left: 0, top: 0, display: "flex", flexDirection: "column", overflow: "hidden", borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, boxShadow: tokens.shadow.lg }),
      closed: ui({ pointerEvents: "none", visibility: "invisible", scale: 0.95, opacity: 0 }),
      minimized: ui({ height: tokens.spacing[12], overflow: "hidden" }),
      maximized: ui({ height: "full", width: "full" }),
    })}>
      <div {...s.DragTrigger({
        base: ui({ display: "flex", alignItems: "center", justifyContent: "between", gap: tokens.spacing[2], borderBottomWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, padding: tokens.spacing[3], cursor: "grab" }),
        dragging: ui({ cursor: "grabbing" }),
      })}>
        <div class={ui({ display: "flex", minWidth: 0, alignItems: "center", gap: tokens.spacing[2] })}>
          <span class={`${icon("grip-vertical", { size: "sm" })} ${ui({ flexShrink: 0, textStyle: "code", color: tokens.color.text_muted })}`} aria-hidden="true"></span>
          <span class={ui({ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", textStyle: "label" })}>Task Inspector</span>
        </div>
        <div class={ui({ display: "flex", flexShrink: 0, alignItems: "center", gap: tokens.spacing[1] })}><button {...s.StageTrigger({ stage: "minimized" }, { base: `${button({ tone: "ghost", size: "sm" })} ${ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1, color: tokens.color.text_muted, states: { hover: { backgroundColor: tokens.color.surface } } })}` })}><span class={`${icon("minus", { size: "sm" })} ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></button>
          <button {...s.StageTrigger({ stage: "maximized" }, { base: `${button({ tone: "ghost", size: "sm" })} ${ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1, color: tokens.color.text_muted, states: { hover: { backgroundColor: tokens.color.surface } } })}` })}><span class={`${icon("square", { size: "sm" })} ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></button>
          <button {...s.StageTrigger({ stage: "default" }, { base: `${button({ tone: "ghost", size: "sm" })} ${ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1, color: tokens.color.text_muted, states: { hover: { backgroundColor: tokens.color.surface } } })}` })}><span class={`${icon("copy", { size: "sm" })} ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></button>
          <button {...s.CloseTrigger({ base: `${button({ tone: "ghost", size: "sm" })} ${ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1, color: tokens.color.text_muted, states: { hover: { backgroundColor: tokens.color.surface } } })}` })}><span class={`${icon("close", { size: "sm" })} ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></button></div>
      </div>
<div class={ui({ display: "grid", minHeight: 0, flex: 1, alignContent: "start", gap: tokens.spacing[4], overflowY: "auto", padding: tokens.spacing[4] })}>
        <div class={ui({ display: "grid", gap: tokens.spacing[2] })}>
          <p>Implement user authentication system</p>
          <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] })}>
            <badge class={badge({ tone: "warning" })}>In Progress</badge>
            <badge class={badge({ tone: "danger" })}>High</badge>
          </div>
          <p class={ui({ color: tokens.color.text_muted })}><code>TASK-123</code></p>
        </div>
        <div class={ui({ display: "grid", gap: tokens.spacing[1] })}>
          <p>Description</p>
          <p class={ui({ color: tokens.color.text_muted })}>Create a secure authentication system with email/password login, JWT tokens, and role-based access control.</p>
        </div>
        <div class={ui({ display: "grid", gridTemplateColumns: 2, gap: tokens.spacing[3] })}>
          <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] })}>
            <span class={`${icon("user", { size: "sm" })} ${ui({ textStyle: "code", color: tokens.color.text_muted })}`} aria-hidden="true"></span>
            <div><p class={ui({ color: tokens.color.text_muted })}>Assignee</p><p>Sarah Johnson</p></div>
          </div>
          <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] })}>
            <span class={`${icon("calendar", { size: "sm" })} ${ui({ textStyle: "code", color: tokens.color.text_muted })}`} aria-hidden="true"></span>
            <div><p class={ui({ color: tokens.color.text_muted })}>Due Date</p><p>2024-01-15</p></div>
          </div>
          <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] })}>
            <span class={`${icon("check-circle", { size: "sm" })} ${ui({ textStyle: "code", color: tokens.color.text_muted })}`} aria-hidden="true"></span>
            <div><p class={ui({ color: tokens.color.text_muted })}>Progress</p><p>3/7 subtasks</p></div>
          </div>
          <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] })}>
            <span class={`${icon("clock", { size: "sm" })} ${ui({ textStyle: "code", color: tokens.color.text_muted })}`} aria-hidden="true"></span>
            <div><p class={ui({ color: tokens.color.text_muted })}>Created</p><p>2024-01-08</p></div>
          </div>
        </div>
        <div class={ui({ display: "grid", gap: tokens.spacing[1] })}>
          <div class={ui({ display: "flex", justifyContent: "between", textStyle: "caption" })}><span class={ui({ color: tokens.color.text_muted })}>Progress</span><span>43%</span></div>
          <div class={ui({ height: tokens.spacing[2], overflow: "hidden", borderRadius: tokens.radius.full, backgroundColor: tokens.color.surface })}><div class={ui({ height: "full", width: pct(43), borderRadius: tokens.radius.full, backgroundColor: tokens.color.primary })}></div></div>
        </div>
        <div class={ui({ display: "grid", gap: tokens.spacing[2] })}>
          <p>Recent Comments</p>
          <div class={ui({ display: "grid", gap: tokens.spacing[1], borderLeftWidth: tokens.border.width_2, borderStyle: "solid", borderColor: tokens.color.border, paddingLeft: tokens.spacing[3] })}>
            <div class={ui({ display: "flex", alignItems: "start", justifyContent: "between", gap: tokens.spacing[2] })}><p>John Doe</p><span class={ui({ flexShrink: 0, textStyle: "caption", color: tokens.color.text_muted })}>2h ago</span></div>
            <p class={ui({ color: tokens.color.text_muted })}>Started working on the JWT implementation</p>
          </div>
          <div class={ui({ display: "grid", gap: tokens.spacing[1], borderLeftWidth: tokens.border.width_2, borderStyle: "solid", borderColor: tokens.color.border, paddingLeft: tokens.spacing[3] })}>
            <div class={ui({ display: "flex", alignItems: "start", justifyContent: "between", gap: tokens.spacing[2] })}><p>Sarah Johnson</p><span class={ui({ flexShrink: 0, textStyle: "caption", color: tokens.color.text_muted })}>4h ago</span></div>
            <p class={ui({ color: tokens.color.text_muted })}>Updated the database schema for user roles</p>
          </div>
        </div>
      </div>
      <button {...s.ResizeTrigger("n", { base: `${button({ tone: "bare" })} ${ui({ position: "absolute", insetInline: 0, top: 0, zIndex: 10, height: tokens.spacing[2], minHeight: 0, borderWidth: 0, borderStyle: "solid", borderColor: tokens.color.border, padding: 0, cursor: "ns-resize" })}` })} aria-hidden="true"></button>
      <button {...s.ResizeTrigger("s", { base: `${button({ tone: "bare" })} ${ui({ position: "absolute", insetInline: 0, bottom: 0, zIndex: 10, height: tokens.spacing[2], minHeight: 0, borderWidth: 0, borderStyle: "solid", borderColor: tokens.color.border, padding: 0, cursor: "ns-resize" })}` })} aria-hidden="true"></button>
      <button {...s.ResizeTrigger("e", { base: `${button({ tone: "bare" })} ${ui({ position: "absolute", insetBlock: 0, right: 0, zIndex: 10, width: tokens.spacing[2], minHeight: 0, borderWidth: 0, borderStyle: "solid", borderColor: tokens.color.border, padding: 0, cursor: "ew-resize" })}` })} aria-hidden="true"></button>
      <button {...s.ResizeTrigger("w", { base: `${button({ tone: "bare" })} ${ui({ position: "absolute", insetBlock: 0, left: 0, zIndex: 10, width: tokens.spacing[2], minHeight: 0, borderWidth: 0, borderStyle: "solid", borderColor: tokens.color.border, padding: 0, cursor: "ew-resize" })}` })} aria-hidden="true"></button>
      <button {...s.ResizeTrigger("ne", { base: `${button({ tone: "bare" })} ${ui({ position: "absolute", right: 0, top: 0, zIndex: 20, height: tokens.spacing[3], minHeight: 0, width: tokens.spacing[3], borderWidth: 0, borderStyle: "solid", borderColor: tokens.color.border, padding: 0, cursor: "nesw-resize" })}` })} aria-hidden="true"></button>
      <button {...s.ResizeTrigger("nw", { base: `${button({ tone: "bare" })} ${ui({ position: "absolute", left: 0, top: 0, zIndex: 20, height: tokens.spacing[3], minHeight: 0, width: tokens.spacing[3], borderWidth: 0, borderStyle: "solid", borderColor: tokens.color.border, padding: 0, cursor: "nwse-resize" })}` })} aria-hidden="true"></button>
      <button {...s.ResizeTrigger("se", { base: `${button({ tone: "bare" })} ${ui({ position: "absolute", right: 0, bottom: 0, zIndex: 20, display: "flex", height: tokens.spacing[4], minHeight: 0, width: tokens.spacing[4], alignItems: "end", justifyContent: "end", borderWidth: 0, borderStyle: "solid", borderColor: tokens.color.border, padding: tokens.spacing[1], color: tokens.color.text_muted, cursor: "nwse-resize" })}` })} aria-hidden="true"><span class={ui({ height: tokens.spacing[2], width: tokens.spacing[2], borderBottomWidth: tokens.border.width_2, borderStyle: "solid", borderColor: tokens.color.border, borderRightWidth: tokens.border.width_2, borderStyle: "solid", borderColor: tokens.color.border, borderColor: tokens.color.border_strong, opacity: 0.5 })}></span></button>
      <button {...s.ResizeTrigger("sw", { base: `${button({ tone: "bare" })} ${ui({ position: "absolute", left: 0, bottom: 0, zIndex: 20, height: tokens.spacing[3], minHeight: 0, width: tokens.spacing[3], borderWidth: 0, borderStyle: "solid", borderColor: tokens.color.border, padding: 0, cursor: "nesw-resize" })}` })} aria-hidden="true"></button>
    </div>
  </div>
</div>


