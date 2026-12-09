<script lang="ts">
import { icon } from "spin/icons";
import { button } from "@spinjs/components/primitives";
import { rem, ui } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
  import { floatingPanel } from "../floating-panel.presentation.ts";

  const s = floatingPanel({ defaultOpen: true, size: "{\"w\":380,\"h\":340}", minSize: "{\"w\":300,\"h\":240}", maxSize: "{\"w\":580,\"h\":480}" });
</script>

<div class={ui({ display: "grid", width: "full", justifyItems: "center", gap: tokens.spacing[2] })}>
  <button {...s.Trigger({ base: `${button({ size: "sm" })} ${ui({ width: "fit" })}` })}>Open settings</button>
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
          <span class={ui({ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", textStyle: "label" })}>Preferences</span>
        </div>
        <div class={ui({ display: "flex", flexShrink: 0, alignItems: "center", gap: tokens.spacing[1] })}><button {...s.StageTrigger({ stage: "minimized" }, { base: `${button({ tone: "ghost", size: "sm" })} ${ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1, color: tokens.color.text_muted, states: { hover: { backgroundColor: tokens.color.surface } } })}` })}><span class={`${icon("minus", { size: "sm" })} ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></button>
          <button {...s.StageTrigger({ stage: "maximized" }, { base: `${button({ tone: "ghost", size: "sm" })} ${ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1, color: tokens.color.text_muted, states: { hover: { backgroundColor: tokens.color.surface } } })}` })}><span class={`${icon("square", { size: "sm" })} ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></button>
          <button {...s.StageTrigger({ stage: "default" }, { base: `${button({ tone: "ghost", size: "sm" })} ${ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1, color: tokens.color.text_muted, states: { hover: { backgroundColor: tokens.color.surface } } })}` })}><span class={`${icon("copy", { size: "sm" })} ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></button>
          <button {...s.CloseTrigger({ base: `${button({ tone: "ghost", size: "sm" })} ${ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1, color: tokens.color.text_muted, states: { hover: { backgroundColor: tokens.color.surface } } })}` })}><span class={`${icon("close", { size: "sm" })} ${ui({ textStyle: "caption" })}`} aria-hidden="true"></span></button></div>
      </div>
<div class={ui({ display: "grid", minHeight: 0, flex: 1, alignContent: "start", gap: tokens.spacing[5], overflowY: "auto", padding: tokens.spacing[4] })}>
        <div>
          <p class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] })}><span class={`${icon("palette", { size: "sm" })} ${ui({ textStyle: "code" })}`} aria-hidden="true"></span>Appearance</p>
          <div class={ui({ display: "grid", gap: tokens.spacing[3] })}>
            <div class={ui({ display: "flex", alignItems: "center", justifyContent: "between", gap: tokens.spacing[2] })}>
            <div><p>Dark Mode</p><p class={ui({ color: tokens.color.text_muted })}>Switch to dark theme</p></div>
            <input type="checkbox" role="switch" data-toggle="dark" aria-label="Dark Mode" />
          </div>
          </div>
        </div>
        <div>
          <p class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] })}><span class={`${icon("bell", { size: "sm" })} ${ui({ textStyle: "code" })}`} aria-hidden="true"></span>Notifications</p>
          <div class={ui({ display: "grid", gap: tokens.spacing[3] })}>
            <div class={ui({ display: "flex", alignItems: "center", justifyContent: "between", gap: tokens.spacing[2] })}>
            <div><p>Push Notifications</p><p class={ui({ color: tokens.color.text_muted })}>Receive notifications on your device</p></div>
            <input type="checkbox" role="switch" data-toggle="notifications" aria-label="Push Notifications" checked />
          </div>
          </div>
        </div>
        <div>
          <p class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] })}><span class={`${icon("shield", { size: "sm" })} ${ui({ textStyle: "code" })}`} aria-hidden="true"></span>Privacy & Security</p>
          <div class={ui({ display: "grid", gap: tokens.spacing[3] })}>
            <div class={ui({ display: "flex", alignItems: "center", justifyContent: "between", gap: tokens.spacing[2] })}>
            <div><p>Auto-save</p><p class={ui({ color: tokens.color.text_muted })}>Automatically save your work</p></div>
            <input type="checkbox" role="switch" data-toggle="autosave" aria-label="Auto-save" checked />
          </div>
            <button type="button" data-clear class={`${button({ tone: "bare" })} ${ui({ display: "grid", width: "full", justifyItems: "start", gap: tokens.spacing[1], borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface, padding: tokens.spacing[3], textAlign: "left", transitionProperty: "colors", states: { hover: { backgroundColor: tokens.color.surface_raised } } })}`}>
              <p class={ui({ textStyle: "body" })}>Clear Cache</p>
              <p class={ui({ textStyle: "body", color: tokens.color.text_muted })}>Free up storage space</p>
            </button>
            <p data-freed class={ui({ display: "none", color: tokens.color.semantic.success })}>Cache cleared — 1.2 GB freed.</p>
          </div>
        </div>
        <div>
          <p class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2] })}><span class={`${icon("info", { size: "sm" })} ${ui({ textStyle: "code" })}`} aria-hidden="true"></span>About</p>
          <div class={ui({ display: "grid", gap: tokens.spacing[2], textStyle: "caption" })}>
            <div class={ui({ display: "flex", justifyContent: "between" })}><span class={ui({ color: tokens.color.text_muted })}>Version</span><span>2.1.0</span></div>
            <div class={ui({ display: "flex", justifyContent: "between" })}><span class={ui({ color: tokens.color.text_muted })}>Storage Used</span><span data-storage>1.2 GB</span></div>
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


