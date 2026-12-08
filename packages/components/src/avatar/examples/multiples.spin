<script lang="ts">
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
  import { avatar } from "../avatar.presentation.ts";

  const face1 = avatar({ label: "User One", fallback: "U1", src: "https://i.pravatar.cc/80?img=1" });
  const face2 = avatar({ label: "User Two", fallback: "U2", src: "https://i.pravatar.cc/80?img=2" });
  const face3 = avatar({ label: "User Three", fallback: "U3", src: "https://i.pravatar.cc/80?img=3" });
  const face4 = avatar({ label: "User Four", fallback: "U4", src: "https://i.pravatar.cc/80?img=4" });
</script>


<div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[4] })}>
  <div class={ui({ display: "flex", flexDirection: "column", alignItems: "center", gap: tokens.spacing[2] })}>
    <div class={ui({ position: "relative" })}>
      <span {...face1.Root({ base: ui({ position: "relative", display: "grid", height: tokens.spacing[16], width: tokens.spacing[16], flexShrink: 0, placeItems: "center", overflow: "hidden", borderRadius: tokens.radius.full, backgroundColor: tokens.color.surface_sunken, textStyle: "lead", color: tokens.color.text_muted }) })}>
        <img show={face1.src !== "" && face1.status !== "error"} draggable="false" {...face1.Image({ base: ui({ height: "full", width: "full", objectFit: "cover" }), visible: ui({ visibility: "visible" }), hidden: ui({ visibility: "invisible" }) })} />
        <span show={!face1.loaded} aria-hidden="true" {...face1.Fallback({ base: ui({ display: "grid", height: "full", width: "full", placeItems: "center" }), visible: ui({ visibility: "visible" }), hidden: ui({ visibility: "invisible" }) })}>U1</span>
      </span>
      <span class={ui({ position: "absolute", bottom: 0, right: 0, height: tokens.spacing[5], width: tokens.spacing[5], borderRadius: tokens.radius.full, borderWidth: tokens.border.width_2, borderStyle: "solid", borderColor: tokens.color.border, borderStyle: "solid", borderColor: tokens.color.surface, backgroundColor: tokens.color.semantic.success })}></span>
    </div>
  </div>
  <div class={ui({ display: "flex", flexDirection: "column", alignItems: "center", gap: tokens.spacing[2] })}>
    <div class={ui({ position: "relative" })}>
      <span {...face2.Root({ base: ui({ position: "relative", display: "grid", height: tokens.spacing[16], width: tokens.spacing[16], flexShrink: 0, placeItems: "center", overflow: "hidden", borderRadius: tokens.radius.full, backgroundColor: tokens.color.surface_sunken, textStyle: "lead", color: tokens.color.text_muted }) })}>
        <img show={face2.src !== "" && face2.status !== "error"} draggable="false" {...face2.Image({ base: ui({ height: "full", width: "full", objectFit: "cover" }), visible: ui({ visibility: "visible" }), hidden: ui({ visibility: "invisible" }) })} />
        <span show={!face2.loaded} aria-hidden="true" {...face2.Fallback({ base: ui({ display: "grid", height: "full", width: "full", placeItems: "center" }), visible: ui({ visibility: "visible" }), hidden: ui({ visibility: "invisible" }) })}>U2</span>
      </span>
      <span class={ui({ position: "absolute", bottom: 0, right: 0, height: tokens.spacing[5], width: tokens.spacing[5], borderRadius: tokens.radius.full, borderWidth: tokens.border.width_2, borderStyle: "solid", borderColor: tokens.color.border, borderStyle: "solid", borderColor: tokens.color.surface, backgroundColor: tokens.color.semantic.warning })}></span>
    </div>
  </div>
  <div class={ui({ display: "flex", flexDirection: "column", alignItems: "center", gap: tokens.spacing[2] })}>
    <div class={ui({ position: "relative" })}>
      <span {...face3.Root({ base: ui({ position: "relative", display: "grid", height: tokens.spacing[16], width: tokens.spacing[16], flexShrink: 0, placeItems: "center", overflow: "hidden", borderRadius: tokens.radius.full, backgroundColor: tokens.color.surface_sunken, textStyle: "lead", color: tokens.color.text_muted }) })}>
        <img show={face3.src !== "" && face3.status !== "error"} draggable="false" {...face3.Image({ base: ui({ height: "full", width: "full", objectFit: "cover" }), visible: ui({ visibility: "visible" }), hidden: ui({ visibility: "invisible" }) })} />
        <span show={!face3.loaded} aria-hidden="true" {...face3.Fallback({ base: ui({ display: "grid", height: "full", width: "full", placeItems: "center" }), visible: ui({ visibility: "visible" }), hidden: ui({ visibility: "invisible" }) })}>U3</span>
      </span>
      <span class={ui({ position: "absolute", bottom: 0, right: 0, height: tokens.spacing[5], width: tokens.spacing[5], borderRadius: tokens.radius.full, borderWidth: tokens.border.width_2, borderStyle: "solid", borderColor: tokens.color.border, borderStyle: "solid", borderColor: tokens.color.surface, backgroundColor: tokens.color.semantic.error })}></span>
    </div>
  </div>
  <div class={ui({ display: "flex", flexDirection: "column", alignItems: "center", gap: tokens.spacing[2] })}>
    <div class={ui({ position: "relative" })}>
      <span {...face4.Root({ base: ui({ position: "relative", display: "grid", height: tokens.spacing[16], width: tokens.spacing[16], flexShrink: 0, placeItems: "center", overflow: "hidden", borderRadius: tokens.radius.full, backgroundColor: tokens.color.surface_sunken, textStyle: "lead", color: tokens.color.text_muted }) })}>
        <img show={face4.src !== "" && face4.status !== "error"} draggable="false" {...face4.Image({ base: ui({ height: "full", width: "full", objectFit: "cover" }), visible: ui({ visibility: "visible" }), hidden: ui({ visibility: "invisible" }) })} />
        <span show={!face4.loaded} aria-hidden="true" {...face4.Fallback({ base: ui({ display: "grid", height: "full", width: "full", placeItems: "center" }), visible: ui({ visibility: "visible" }), hidden: ui({ visibility: "invisible" }) })}>U4</span>
      </span>
      <span class={ui({ position: "absolute", bottom: 0, right: 0, height: tokens.spacing[5], width: tokens.spacing[5], borderRadius: tokens.radius.full, borderWidth: tokens.border.width_2, borderStyle: "solid", borderColor: tokens.color.border, borderStyle: "solid", borderColor: tokens.color.surface, backgroundColor: tokens.color.surface_sunken })}></span>
    </div>
  </div>
</div>