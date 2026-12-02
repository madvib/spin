<script lang="ts">
  import { avatar } from "../avatar.presentation.ts";

  const face1 = avatar({ label: "Sam Morgan", fallback: "SM", src: "https://i.pravatar.cc/80?img=1" });
  const face2 = avatar({ label: "Alex Blair", fallback: "AB", src: "https://i.pravatar.cc/80?img=2" });
</script>


<div class="flex items-center gap-4">
  <div class="relative">
    <span {...face1.Root({ base: "relative grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-full bg-surface-sunken type-lead text-muted" })}>
      <img show={face1.src !== "" && face1.status !== "error"} draggable="false" {...face1.Image({ base: "h-full w-full object-cover", visible: "visible", hidden: "invisible" })} />
      <span show={!face1.loaded} aria-hidden="true" {...face1.Fallback({ base: "grid h-full w-full place-items-center", visible: "visible", hidden: "invisible" })}>SM</span>
    </span>
    <span class="absolute bottom-0 right-0 h-5 w-5 rounded-full border-2 border-solid border-surface bg-semantic-success"></span>
  </div>
  <div class="relative">
    <span {...face2.Root({ base: "relative grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-lg bg-surface-sunken type-lead text-muted" })}>
      <img show={face2.src !== "" && face2.status !== "error"} draggable="false" {...face2.Image({ base: "h-full w-full object-cover", visible: "visible", hidden: "invisible" })} />
      <span show={!face2.loaded} aria-hidden="true" {...face2.Fallback({ base: "grid h-full w-full place-items-center", visible: "visible", hidden: "invisible" })}>AB</span>
    </span>
    <span class="absolute -top-1 -right-1 h-4 w-4 rounded-full border-2 border-solid border-surface bg-semantic-success"></span>
  </div>
</div>