<script lang="ts">
import { badge } from "@spinjs/components/primitives";
import { neg, ui } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
  import { avatar } from "../avatar.presentation.ts";

  const face1 = avatar({ label: "Jordan Doe", fallback: "JD", src: "https://i.pravatar.cc/80?img=1" });
  const face2 = avatar({ label: "Alex Blair", fallback: "AB", src: "https://i.pravatar.cc/80?img=2" });
</script>


<div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[4] })}>
  <div class={ui({ position: "relative" })}>
    <span {...face1.Root({ base: ui({ position: "relative", display: "grid", height: tokens.spacing[16], width: tokens.spacing[16], flexShrink: 0, placeItems: "center", overflow: "hidden", borderRadius: tokens.radius.full, backgroundColor: tokens.color.surface_sunken, textStyle: "lead", color: tokens.color.text_muted }) })}>
      <img show={face1.src !== "" && face1.status !== "error"} draggable="false" {...face1.Image({ base: ui({ height: "full", width: "full", objectFit: "cover" }), visible: ui({ visibility: "visible" }), hidden: ui({ visibility: "invisible" }) })} />
      <span show={!face1.loaded} aria-hidden="true" {...face1.Fallback({ base: ui({ display: "grid", height: "full", width: "full", placeItems: "center" }), visible: ui({ visibility: "visible" }), hidden: ui({ visibility: "invisible" }) })}>JD</span>
    </span>
    <badge class={`${badge({ tone: "danger" })} ${ui({ position: "absolute", top: neg(tokens.spacing[1]), right: neg(tokens.spacing[1]), display: "grid", height: tokens.spacing[6], width: tokens.spacing[6], placeItems: "center" })}`}>6</badge>
  </div>
  <div class={ui({ position: "relative" })}>
    <span {...face2.Root({ base: ui({ position: "relative", display: "grid", height: tokens.spacing[16], width: tokens.spacing[16], flexShrink: 0, placeItems: "center", overflow: "hidden", borderRadius: tokens.radius.lg, backgroundColor: tokens.color.surface_sunken, textStyle: "lead", color: tokens.color.text_muted }) })}>
      <img show={face2.src !== "" && face2.status !== "error"} draggable="false" {...face2.Image({ base: ui({ height: "full", width: "full", objectFit: "cover" }), visible: ui({ visibility: "visible" }), hidden: ui({ visibility: "invisible" }) })} />
      <span show={!face2.loaded} aria-hidden="true" {...face2.Fallback({ base: ui({ display: "grid", height: "full", width: "full", placeItems: "center" }), visible: ui({ visibility: "visible" }), hidden: ui({ visibility: "invisible" }) })}>AB</span>
    </span>
    <badge class={`${badge({ tone: "danger" })} ${ui({ position: "absolute", top: neg(tokens.spacing[1]), right: neg(tokens.spacing[1]), display: "grid", height: tokens.spacing[6], width: tokens.spacing[6], placeItems: "center" })}`}>6</badge>
  </div>
</div>