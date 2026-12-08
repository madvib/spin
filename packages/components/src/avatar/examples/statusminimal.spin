<script lang="ts">
import { neg, rem, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
  import { avatar } from "../avatar.presentation.ts";

  const machine = avatar({ label: "Avatar", fallback: "AB", src: "https://i.pravatar.cc/80?img=1" });
</script>


<div class={ui({ marginInline: "auto", display: "flex", width: "full", maxWidth: rem(20), justifyContent: "center" })}>
  <div class={ui({ position: "relative" })}>
    <span {...machine.Root({ base: ui({ position: "relative", display: "grid", height: tokens.spacing[16], width: tokens.spacing[16], flexShrink: 0, placeItems: "center", overflow: "hidden", borderRadius: tokens.radius.lg, backgroundColor: tokens.color.surface_sunken, textStyle: "lead", color: tokens.color.text_muted }) })}>
      <img show={machine.src !== "" && machine.status !== "error"} draggable="false" {...machine.Image({ base: ui({ height: "full", width: "full", objectFit: "cover" }), visible: ui({ visibility: "visible" }), hidden: ui({ visibility: "invisible" }) })} />
      <span show={!machine.loaded} aria-hidden="true" {...machine.Fallback({ base: ui({ display: "grid", height: "full", width: "full", placeItems: "center" }), visible: ui({ visibility: "visible" }), hidden: ui({ visibility: "invisible" }) })}>AB</span>
    </span>
    <span class={ui({ position: "absolute", top: neg(tokens.spacing[1]), right: neg(tokens.spacing[1]), height: tokens.spacing[4], width: tokens.spacing[4], borderRadius: tokens.radius.full, borderWidth: tokens.border.width_2, borderStyle: "solid", borderColor: tokens.color.border, borderStyle: "solid", borderColor: tokens.color.surface, backgroundColor: tokens.color.semantic.success })}></span>
  </div>
</div>