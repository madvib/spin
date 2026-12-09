<script lang="ts">
import { icon } from "spin/icons";
import { button } from "@spinjs/components/primitives";
import { pct, rem, ui } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
  import { floatingPanel } from "../floating-panel.presentation.ts";

  const s = floatingPanel({ defaultOpen: true, size: "{\"w\":360,\"h\":340}", minSize: "{\"w\":280,\"h\":260}", maxSize: "{\"w\":540,\"h\":480}" });
</script>

<div class={ui({ display: "grid", width: "full", justifyItems: "center", gap: tokens.spacing[2] })}>
  <button {...s.Trigger({ base: `${button({ size: "sm" })} ${ui({ width: "fit" })}` })}>Open chat</button>
  <div {...s.Positioner({
    base: ui({ position: "relative", width: "full" }),
    open: ui({ height: rem(23) }),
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
          <span class={ui({ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", textStyle: "label" })}>Customer Support</span>
        </div>
        <div class={ui({ display: "flex", flexShrink: 0, alignItems: "center", gap: tokens.spacing[1] })}><button {...s.StageTrigger({ stage: "minimized" }, { base: `${button({ tone: "ghost", size: "sm" })} ${ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1, color: tokens.color.text_muted, states: { hover: { backgroundColor: tokens.color.surface } } })}` })}><span class={`${icon("minus", { size: "sm" })} ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></button>
          <button {...s.StageTrigger({ stage: "maximized" }, { base: `${button({ tone: "ghost", size: "sm" })} ${ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1, color: tokens.color.text_muted, states: { hover: { backgroundColor: tokens.color.surface } } })}` })}><span class={`${icon("square", { size: "sm" })} ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></button>
          <button {...s.StageTrigger({ stage: "default" }, { base: `${button({ tone: "ghost", size: "sm" })} ${ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1, color: tokens.color.text_muted, states: { hover: { backgroundColor: tokens.color.surface } } })}` })}><span class={`${icon("copy", { size: "sm" })} ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></button>
          <button {...s.CloseTrigger({ base: `${button({ tone: "ghost", size: "sm" })} ${ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1, color: tokens.color.text_muted, states: { hover: { backgroundColor: tokens.color.surface } } })}` })}><span class={`${icon("close", { size: "sm" })} ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></button></div>
      </div>
      <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2], borderBottomWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, paddingInline: tokens.spacing[4], paddingBlock: tokens.spacing[2] })}>
          <span class={ui({ display: "flex", height: tokens.spacing[8], width: tokens.spacing[8], flexShrink: 0, alignItems: "center", justifyContent: "center", borderRadius: tokens.radius.full, backgroundColor: tokens.color.primary, textStyle: "caption-emphasized", color: tokens.color.on_primary })}>CS</span>
          <div class={ui({ minWidth: 0 })}><p>Customer Support</p><p class={ui({ color: tokens.color.semantic.success })}>Online</p></div>
        </div>
<div data-messages class={ui({ display: "grid", flex: 1, alignContent: "start", gap: tokens.spacing[2], overflowY: "auto", padding: tokens.spacing[4], textStyle: "body" })}>
        <div class={ui({ maxWidth: pct(80), borderRadius: tokens.radius.md, borderRadius: tokens.radius.sm, backgroundColor: tokens.color.surface, paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[2] })}>Hello! How can I help you today?</div>
        <div class={ui({ maxWidth: pct(80), justifySelf: "end", borderRadius: tokens.radius.md, borderRadius: tokens.radius.sm, backgroundColor: tokens.color.primary, paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[2], color: tokens.color.on_primary })}>Hi, I have a question about your product.</div>
        <div class={ui({ maxWidth: pct(80), borderRadius: tokens.radius.md, borderRadius: tokens.radius.sm, backgroundColor: tokens.color.surface, paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[2] })}>Happy to help! What would you like to know?</div>
      </div>
      <div class={ui({ display: "flex", gap: tokens.spacing[2], borderTopWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface, padding: tokens.spacing[3] })}>
        <input data-chat-input type="text" placeholder="Type a message…" class={`field-bare ${ui({ minWidth: 0, flex: 1, paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[2] })}`}>
        <button data-send class={`${button({ tone: "bare" })} ${ui({ display: "flex", height: tokens.spacing[8], maxHeight: tokens.spacing[8], minHeight: 0, width: tokens.spacing[8], alignItems: "center", justifyContent: "center", states: { hover: { backgroundColor: tokens.color.primary, color: tokens.color.on_primary } } })}`}><span class={`${icon("send", { size: "sm" })} ${ui({ textStyle: "code" })}`} aria-hidden="true"></span></button>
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


