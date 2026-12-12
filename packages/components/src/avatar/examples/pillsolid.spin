<script lang="ts">
import { ui } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
  import { avatar } from "../avatar.presentation.ts";

  const face1 = avatar({ label: "Jordan Doe", fallback: "JD", src: "https://i.pravatar.cc/80?img=1" });
  const face2 = avatar({ label: "Sam Morgan", fallback: "SM", src: "https://i.pravatar.cc/80?img=2" });
</script>


<div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2], borderRadius: tokens.radius.full, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[1] })}>
  <div class={ui({ display: "flex" })}>
    <span {...face1.Root({ base: ui({ position: "relative", display: "grid", height: tokens.spacing[8], width: tokens.spacing[8], flexShrink: 0, placeItems: "center", overflow: "hidden", borderRadius: tokens.radius.full, backgroundColor: tokens.color.surface_sunken, textStyle: "caption-emphasized", color: tokens.color.text_muted }) })}>
      <img show={face1.src !== "" && face1.status !== "error"} draggable="false" {...face1.Image({ base: ui({ height: "full", width: "full", objectFit: "cover" }), visible: ui({ visibility: "visible" }), hidden: ui({ visibility: "invisible" }) })} />
      <span show={!face1.loaded} aria-hidden="true" {...face1.Fallback({ base: ui({ display: "grid", height: "full", width: "full", placeItems: "center" }), visible: ui({ visibility: "visible" }), hidden: ui({ visibility: "invisible" }) })}>JD</span>
    </span>
    <span {...face2.Root({ base: ui({ position: "relative", display: "grid", height: tokens.spacing[8], width: tokens.spacing[8], flexShrink: 0, placeItems: "center", overflow: "hidden", borderRadius: tokens.radius.full, backgroundColor: tokens.color.surface_sunken, textStyle: "caption-emphasized", color: tokens.color.text_muted }) })}>
      <img show={face2.src !== "" && face2.status !== "error"} draggable="false" {...face2.Image({ base: ui({ height: "full", width: "full", objectFit: "cover" }), visible: ui({ visibility: "visible" }), hidden: ui({ visibility: "invisible" }) })} />
      <span show={!face2.loaded} aria-hidden="true" {...face2.Fallback({ base: ui({ display: "grid", height: "full", width: "full", placeItems: "center" }), visible: ui({ visibility: "visible" }), hidden: ui({ visibility: "invisible" }) })}>SM</span>
    </span>
  </div>
  <span class={ui({ textStyle: "caption-emphasized", color: tokens.color.text_muted })}>+3</span>
</div>