<script lang="ts">
  import { avatar } from "../avatar.presentation.ts";

  const machine = avatar({ label: "Avatar", fallback: " " });
</script>


<div class="mx-auto flex w-full max-w-[20rem] justify-center">
  <span {...machine.Root({ base: "relative grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-full bg-surface-sunken text-muted" })}>
    <img show={machine.src !== "" && machine.status !== "error"} draggable="false" {...machine.Image({ base: "h-full w-full object-cover", visible: "visible", hidden: "invisible" })} />
    <span show={!machine.loaded} aria-hidden="true" {...machine.Fallback({ base: "grid h-full w-full place-items-center", visible: "visible", hidden: "invisible" })}>
      <span class="i-lucide-user type-lead" aria-hidden="true"></span>
    </span>
  </span>
</div>