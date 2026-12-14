<script lang="ts">
import { icon } from "@spinjs/spinnaret/runtime";
import { rem, ui } from "@spinjs/runtime";
import { tokens } from "@spinjs/theme/tokens";
  import { avatar } from "@spinjs/runtime/avatar";

  const machine = avatar({ label: "Avatar", fallback: " " });
</script>


<div class={ui({ marginInline: "auto", display: "flex", width: "full", maxWidth: rem(20), justifyContent: "center" })}>
  <span {...machine.Root({ base: ui({ position: "relative", display: "grid", height: tokens.spacing[16], width: tokens.spacing[16], flexShrink: 0, placeItems: "center", overflow: "hidden", borderRadius: tokens.radius.full, backgroundColor: tokens.color.surface_sunken, color: tokens.color.text_muted }) })}>
    <img show={machine.src !== "" && machine.status !== "error"} draggable="false" {...machine.Image({ base: ui({ height: "full", width: "full", objectFit: "cover" }), visible: ui({ visibility: "visible" }), hidden: ui({ visibility: "invisible" }) })} />
    <span show={!machine.loaded} aria-hidden="true" {...machine.Fallback({ base: ui({ display: "grid", height: "full", width: "full", placeItems: "center" }), visible: ui({ visibility: "visible" }), hidden: ui({ visibility: "invisible" }) })}>
      <span class={`${icon("user")} ${ui({ textStyle: "lead" })}`} aria-hidden="true"></span>
    </span>
  </span>
</div>