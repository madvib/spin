<script lang="ts">
import { badge } from "@spinjs/components/primitives";
import { neg, rem, ui } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
  import { avatar } from "../avatar.presentation.ts";

  const machine = avatar({ label: "Avatar", fallback: "AB", src: "https://i.pravatar.cc/80?img=1" });
</script>


<div class={ui({ marginInline: "auto", display: "flex", width: "full", maxWidth: rem(20), justifyContent: "center" })}>
  <div class={ui({ position: "relative" })}>
    <span {...machine.Root({ base: ui({ position: "relative", display: "grid", height: tokens.spacing[16], width: tokens.spacing[16], flexShrink: 0, placeItems: "center", overflow: "hidden", borderRadius: tokens.radius.lg, backgroundColor: tokens.color.surface_sunken, textStyle: "lead", color: tokens.color.text_muted }) })}>
      <img show={machine.src !== "" && machine.status !== "error"} draggable="false" {...machine.Image({ base: ui({ height: "full", width: "full", objectFit: "cover" }), visible: ui({ visibility: "visible" }), hidden: ui({ visibility: "invisible" }) })} />
      <span show={!machine.loaded} aria-hidden="true" {...machine.Fallback({ base: ui({ display: "grid", height: "full", width: "full", placeItems: "center" }), visible: ui({ visibility: "visible" }), hidden: ui({ visibility: "invisible" }) })}>AB</span>
    </span>
    <badge class={`${badge({ tone: "danger" })} ${ui({ position: "absolute", top: neg(tokens.spacing[1]), right: neg(tokens.spacing[1]), display: "grid", height: tokens.spacing[6], width: tokens.spacing[6], placeItems: "center" })}`}>6</badge>
  </div>
</div>