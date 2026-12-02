<script lang="ts">
  import { avatar } from "../avatar.presentation.ts";

  const face1 = avatar({ label: "Jordan Doe", fallback: "JD", src: "https://i.pravatar.cc/80?img=1" });
  const face2 = avatar({ label: "Alex Blair", fallback: "AB", src: "https://i.pravatar.cc/80?img=2" });
</script>


<div class="flex items-center gap-4">
  <div class="relative">
    <span {...face1.Root({ base: "relative grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-full bg-surface-sunken type-lead text-muted" })}>
      <img show={face1.src !== "" && face1.status !== "error"} draggable="false" {...face1.Image({ base: "h-full w-full object-cover", visible: "visible", hidden: "invisible" })} />
      <span show={!face1.loaded} aria-hidden="true" {...face1.Fallback({ base: "grid h-full w-full place-items-center", visible: "visible", hidden: "invisible" })}>JD</span>
    </span>
    <badge class="badge-danger absolute -top-1 -right-1 grid h-6 w-6 place-items-center">6</badge>
  </div>
  <div class="relative">
    <span {...face2.Root({ base: "relative grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-lg bg-surface-sunken type-lead text-muted" })}>
      <img show={face2.src !== "" && face2.status !== "error"} draggable="false" {...face2.Image({ base: "h-full w-full object-cover", visible: "visible", hidden: "invisible" })} />
      <span show={!face2.loaded} aria-hidden="true" {...face2.Fallback({ base: "grid h-full w-full place-items-center", visible: "visible", hidden: "invisible" })}>AB</span>
    </span>
    <badge class="badge-danger absolute -top-1 -right-1 grid h-6 w-6 place-items-center">6</badge>
  </div>
</div>