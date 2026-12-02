<script lang="ts">
  import { avatar } from "../avatar.presentation.ts";

  const machine = avatar({ label: "Avatar", fallback: "VU", src: "https://i.pravatar.cc/80?img=1" });
</script>


<div class="mx-auto flex w-full max-w-[20rem] justify-center">
  <div class="relative">
    <span {...machine.Root({ base: "relative grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-full bg-surface-sunken type-lead text-muted" })}>
      <img show={machine.src !== "" && machine.status !== "error"} draggable="false" {...machine.Image({ base: "h-full w-full object-cover", visible: "visible", hidden: "invisible" })} />
      <span show={!machine.loaded} aria-hidden="true" {...machine.Fallback({ base: "grid h-full w-full place-items-center", visible: "visible", hidden: "invisible" })}>VU</span>
    </span>
    <span class="absolute bottom-0 right-0 grid h-6 w-6 place-items-center rounded-full border-2 border-solid border-surface bg-primary type-caption text-on-primary">
      <span class="i-lucide-check type-caption" aria-hidden="true"></span>
    </span>
  </div>
</div>