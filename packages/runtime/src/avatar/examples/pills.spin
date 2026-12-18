<script lang="ts">
import { ui } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { avatar } from "@spinjs/spin/machines";

const face1 = avatar({
  label: "Jordan Doe",
  fallback: "JD",
  src: "https://i.pravatar.cc/80?img=1",
});
const face2 = avatar({
  label: "Sam Morgan",
  fallback: "SM",
  src: "https://i.pravatar.cc/80?img=2",
});
const face3 = avatar({
  label: "Alex Blair",
  fallback: "AB",
  src: "https://i.pravatar.cc/80?img=3",
});
const face4 = avatar({ label: "Kai Lee", fallback: "KL", src: "https://i.pravatar.cc/80?img=4" });
const face5 = avatar({
  label: "Jordan Doe",
  fallback: "JD",
  src: "https://i.pravatar.cc/80?img=5",
});
const face6 = avatar({
  label: "Sam Morgan",
  fallback: "SM",
  src: "https://i.pravatar.cc/80?img=6",
});
const face7 = avatar({
  label: "Alex Blair",
  fallback: "AB",
  src: "https://i.pravatar.cc/80?img=7",
});
const face8 = avatar({ label: "Kai Lee", fallback: "KL", src: "https://i.pravatar.cc/80?img=8" });
</script>


<div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "center", gap: tokens.spacing[4] })}>
  <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2], borderRadius: tokens.radius.full, borderWidth: tokens.border.width_2, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface, paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[1] })}>
    <div class={ui({ display: "flex" })}>
      <span {...face1.Root({ base: ui({ position: "relative", display: "grid", height: tokens.spacing[8], width: tokens.spacing[8], flexShrink: 0, placeItems: "center", overflow: "hidden", borderRadius: tokens.radius.full, backgroundColor: tokens.color.surface_sunken, textStyle: "caption-emphasized", color: tokens.color.text_muted }) })}>
        <img show={face1.src !== "" && face1.status !== "error"} draggable="false" {...face1.Image({ base: ui({ height: "full", width: "full", objectFit: "cover" }), visible: ui({ visibility: "visible" }), hidden: ui({ visibility: "invisible" }) })} />
        <span show={!face1.loaded} aria-hidden="true" {...face1.Fallback({ base: ui({ display: "grid", height: "full", width: "full", placeItems: "center" }), visible: ui({ visibility: "visible" }), hidden: ui({ visibility: "invisible" }) })}>JD</span>
      </span>
      <span {...face2.Root({ base: ui({ position: "relative", display: "grid", height: tokens.spacing[8], width: tokens.spacing[8], flexShrink: 0, placeItems: "center", overflow: "hidden", borderRadius: tokens.radius.full, backgroundColor: tokens.color.surface_sunken, textStyle: "caption-emphasized", color: tokens.color.text_muted }) })}>
        <img show={face2.src !== "" && face2.status !== "error"} draggable="false" {...face2.Image({ base: ui({ height: "full", width: "full", objectFit: "cover" }), visible: ui({ visibility: "visible" }), hidden: ui({ visibility: "invisible" }) })} />
        <span show={!face2.loaded} aria-hidden="true" {...face2.Fallback({ base: ui({ display: "grid", height: "full", width: "full", placeItems: "center" }), visible: ui({ visibility: "visible" }), hidden: ui({ visibility: "invisible" }) })}>SM</span>
      </span>
      <span {...face3.Root({ base: ui({ position: "relative", display: "grid", height: tokens.spacing[8], width: tokens.spacing[8], flexShrink: 0, placeItems: "center", overflow: "hidden", borderRadius: tokens.radius.full, backgroundColor: tokens.color.surface_sunken, textStyle: "caption-emphasized", color: tokens.color.text_muted }) })}>
        <img show={face3.src !== "" && face3.status !== "error"} draggable="false" {...face3.Image({ base: ui({ height: "full", width: "full", objectFit: "cover" }), visible: ui({ visibility: "visible" }), hidden: ui({ visibility: "invisible" }) })} />
        <span show={!face3.loaded} aria-hidden="true" {...face3.Fallback({ base: ui({ display: "grid", height: "full", width: "full", placeItems: "center" }), visible: ui({ visibility: "visible" }), hidden: ui({ visibility: "invisible" }) })}>AB</span>
      </span>
      <span {...face4.Root({ base: ui({ position: "relative", display: "grid", height: tokens.spacing[8], width: tokens.spacing[8], flexShrink: 0, placeItems: "center", overflow: "hidden", borderRadius: tokens.radius.full, backgroundColor: tokens.color.surface_sunken, textStyle: "caption-emphasized", color: tokens.color.text_muted }) })}>
        <img show={face4.src !== "" && face4.status !== "error"} draggable="false" {...face4.Image({ base: ui({ height: "full", width: "full", objectFit: "cover" }), visible: ui({ visibility: "visible" }), hidden: ui({ visibility: "invisible" }) })} />
        <span show={!face4.loaded} aria-hidden="true" {...face4.Fallback({ base: ui({ display: "grid", height: "full", width: "full", placeItems: "center" }), visible: ui({ visibility: "visible" }), hidden: ui({ visibility: "invisible" }) })}>KL</span>
      </span>
    </div>
    <span class={ui({ textStyle: "caption-emphasized", color: tokens.color.text_muted })}>+3</span>
  </div>
  <div class={ui({ display: "flex", alignItems: "center", gap: tokens.spacing[2], borderRadius: tokens.radius.full, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface, paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[1] })}>
    <div class={ui({ display: "flex" })}>
      <span {...face5.Root({ base: ui({ position: "relative", display: "grid", height: tokens.spacing[8], width: tokens.spacing[8], flexShrink: 0, placeItems: "center", overflow: "hidden", borderRadius: tokens.radius.full, backgroundColor: tokens.color.surface_sunken, textStyle: "caption-emphasized", color: tokens.color.text_muted }) })}>
        <img show={face5.src !== "" && face5.status !== "error"} draggable="false" {...face5.Image({ base: ui({ height: "full", width: "full", objectFit: "cover" }), visible: ui({ visibility: "visible" }), hidden: ui({ visibility: "invisible" }) })} />
        <span show={!face5.loaded} aria-hidden="true" {...face5.Fallback({ base: ui({ display: "grid", height: "full", width: "full", placeItems: "center" }), visible: ui({ visibility: "visible" }), hidden: ui({ visibility: "invisible" }) })}>JD</span>
      </span>
      <span {...face6.Root({ base: ui({ position: "relative", display: "grid", height: tokens.spacing[8], width: tokens.spacing[8], flexShrink: 0, placeItems: "center", overflow: "hidden", borderRadius: tokens.radius.full, backgroundColor: tokens.color.surface_sunken, textStyle: "caption-emphasized", color: tokens.color.text_muted }) })}>
        <img show={face6.src !== "" && face6.status !== "error"} draggable="false" {...face6.Image({ base: ui({ height: "full", width: "full", objectFit: "cover" }), visible: ui({ visibility: "visible" }), hidden: ui({ visibility: "invisible" }) })} />
        <span show={!face6.loaded} aria-hidden="true" {...face6.Fallback({ base: ui({ display: "grid", height: "full", width: "full", placeItems: "center" }), visible: ui({ visibility: "visible" }), hidden: ui({ visibility: "invisible" }) })}>SM</span>
      </span>
      <span {...face7.Root({ base: ui({ position: "relative", display: "grid", height: tokens.spacing[8], width: tokens.spacing[8], flexShrink: 0, placeItems: "center", overflow: "hidden", borderRadius: tokens.radius.full, backgroundColor: tokens.color.surface_sunken, textStyle: "caption-emphasized", color: tokens.color.text_muted }) })}>
        <img show={face7.src !== "" && face7.status !== "error"} draggable="false" {...face7.Image({ base: ui({ height: "full", width: "full", objectFit: "cover" }), visible: ui({ visibility: "visible" }), hidden: ui({ visibility: "invisible" }) })} />
        <span show={!face7.loaded} aria-hidden="true" {...face7.Fallback({ base: ui({ display: "grid", height: "full", width: "full", placeItems: "center" }), visible: ui({ visibility: "visible" }), hidden: ui({ visibility: "invisible" }) })}>AB</span>
      </span>
      <span {...face8.Root({ base: ui({ position: "relative", display: "grid", height: tokens.spacing[8], width: tokens.spacing[8], flexShrink: 0, placeItems: "center", overflow: "hidden", borderRadius: tokens.radius.full, backgroundColor: tokens.color.surface_sunken, textStyle: "caption-emphasized", color: tokens.color.text_muted }) })}>
        <img show={face8.src !== "" && face8.status !== "error"} draggable="false" {...face8.Image({ base: ui({ height: "full", width: "full", objectFit: "cover" }), visible: ui({ visibility: "visible" }), hidden: ui({ visibility: "invisible" }) })} />
        <span show={!face8.loaded} aria-hidden="true" {...face8.Fallback({ base: ui({ display: "grid", height: "full", width: "full", placeItems: "center" }), visible: ui({ visibility: "visible" }), hidden: ui({ visibility: "invisible" }) })}>KL</span>
      </span>
    </div>
    <span class={ui({ textStyle: "caption-emphasized", color: tokens.color.text_muted })}>+3</span>
  </div>
</div>