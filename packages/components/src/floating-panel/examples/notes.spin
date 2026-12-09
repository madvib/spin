<script lang="ts">
import { icon } from "spin/icons";
import { button } from "@spinjs/components/primitives";
import { rem, ui } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
  import { floatingPanel } from "../floating-panel.presentation.ts";

  const s = floatingPanel({ defaultOpen: true, size: "{\"w\":540,\"h\":320}", minSize: "{\"w\":380,\"h\":240}", maxSize: "{\"w\":760,\"h\":480}" });
</script>

<div class={ui({ display: "grid", width: "full", justifyItems: "center", gap: tokens.spacing[2] })}>
  <button {...s.Trigger({ base: `${button({ size: "sm" })} ${ui({ width: "fit" })}` })}>Open notes</button>
  <div {...s.Positioner({
    base: ui({ position: "relative", width: "full" }),
    open: ui({ height: rem(22) }),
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
          <span class={ui({ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", textStyle: "label" })}>Notes</span>
        </div>
        <div class={ui({ display: "flex", flexShrink: 0, alignItems: "center", gap: tokens.spacing[1] })}><button {...s.StageTrigger({ stage: "minimized" }, { base: `${button({ tone: "ghost", size: "sm" })} ${ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1, color: tokens.color.text_muted, states: { hover: { backgroundColor: tokens.color.surface } } })}` })}><span class={`${icon("minus", { size: "sm" })} ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></button>
          <button {...s.StageTrigger({ stage: "maximized" }, { base: `${button({ tone: "ghost", size: "sm" })} ${ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1, color: tokens.color.text_muted, states: { hover: { backgroundColor: tokens.color.surface } } })}` })}><span class={`${icon("square", { size: "sm" })} ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></button>
          <button {...s.StageTrigger({ stage: "default" }, { base: `${button({ tone: "ghost", size: "sm" })} ${ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1, color: tokens.color.text_muted, states: { hover: { backgroundColor: tokens.color.surface } } })}` })}><span class={`${icon("copy", { size: "sm" })} ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></button>
          <button {...s.CloseTrigger({ base: `${button({ tone: "ghost", size: "sm" })} ${ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1, color: tokens.color.text_muted, states: { hover: { backgroundColor: tokens.color.surface } } })}` })}><span class={`${icon("close", { size: "sm" })} ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></button></div>
      </div>
<div class={ui({ display: "grid", minHeight: 0, flex: 1, gridTemplateColumns: [rem(13), 1], overflow: "hidden" })}>
        <div class={ui({ display: "grid", minHeight: 0, alignContent: "start", gap: tokens.spacing[2], overflowY: "auto", borderRightWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface, padding: tokens.spacing[3] })}>
          <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2], borderRadius: tokens.radius.md, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[2], textStyle: "caption", color: tokens.color.text_muted })}><span class={`${icon("search", { size: "sm" })} ${ui({ textStyle: "code" })}`} aria-hidden="true"></span><span>Search notes…</span></div>
          <button type="button" data-new class={`${button({ tone: "primary", size: "sm" })} ${ui({ width: "full", justifyContent: "center" })}`}><span class={icon("plus", { size: "sm" })} aria-hidden="true"></span>New Note</button>
          <div data-notes class={ui({ display: "grid", alignContent: "start", gap: tokens.spacing[1] })}>
            <button type="button" data-note="0" class={`${button({ tone: "bare" })} ${ui({ display: "grid", justifyItems: "start", gap: tokens.spacing[1], whiteSpace: "normal", borderRadius: tokens.radius.md, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[3], textAlign: "left" })}`}>
              <span class={ui({ textStyle: "label" })}>Meeting Notes</span>
              <span class={ui({ textStyle: "caption", color: tokens.color.text_muted })}>Discussed project timeline and deliverables…</span>
              <span class={ui({ textStyle: "caption", color: tokens.color.text_muted })}>Today</span>
            </button>
            <button type="button" data-note="1" class={`${button({ tone: "bare" })} ${ui({ display: "grid", justifyItems: "start", gap: tokens.spacing[1], whiteSpace: "normal", padding: tokens.spacing[3], textAlign: "left", states: { hover: { backgroundColor: tokens.color.surface } } })}`}>
              <p class={ui({ textStyle: "body" })}>Ideas</p>
              <p class={ui({ textStyle: "body", color: tokens.color.text_muted })}>New feature ideas for the dashboard…</p>
              <p class={ui({ textStyle: "body", color: tokens.color.text_muted })}>Yesterday</p>
            </button>
            <button type="button" data-note="2" class={`${button({ tone: "bare" })} ${ui({ display: "grid", justifyItems: "start", gap: tokens.spacing[1], whiteSpace: "normal", padding: tokens.spacing[3], textAlign: "left", states: { hover: { backgroundColor: tokens.color.surface } } })}`}>
              <p class={ui({ textStyle: "body" })}>Shopping List</p>
              <p class={ui({ textStyle: "body", color: tokens.color.text_muted })}>Milk, Bread, Eggs, Coffee beans…</p>
              <p class={ui({ textStyle: "body", color: tokens.color.text_muted })}>2 days ago</p>
            </button>
          </div>
        </div>
<div class={ui({ display: "grid", minHeight: 0, alignContent: "start", gap: tokens.spacing[3], overflowY: "auto", padding: tokens.spacing[4] })}>
          <p class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2], color: tokens.color.text_muted })}><span class={`${icon("edit", { size: "sm" })} ${ui({ textStyle: "code" })}`} aria-hidden="true"></span><span data-edited>Last edited Today</span></p>
          <input data-title value="Meeting Notes" class={`field-bare ${ui({ width: "full", minWidth: 0, borderColor: "transparent", backgroundColor: "transparent", paddingBlock: tokens.spacing[1], textStyle: "body-emphasized", states: { hover: { borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border } }, states: { focus: { borderColor: tokens.color.primary } } })}`}>
          <textarea data-body rows="6" class={`field-bare ${ui({ minWidth: 0, width: "full", resize: "none", borderColor: "transparent", backgroundColor: "transparent", paddingBlock: tokens.spacing[1], states: { hover: { borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border } }, states: { focus: { borderColor: tokens.color.primary } } })}`}>Discussed project timeline and deliverables…</textarea>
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


