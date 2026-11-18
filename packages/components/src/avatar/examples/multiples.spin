<script lang="ts">
  import { avatar } from "../avatar.presentation.ts";

  const face1 = avatar({ label: "User One", fallback: "U1", src: "https://i.pravatar.cc/80?img=1" });
  const face2 = avatar({ label: "User Two", fallback: "U2", src: "https://i.pravatar.cc/80?img=2" });
  const face3 = avatar({ label: "User Three", fallback: "U3", src: "https://i.pravatar.cc/80?img=3" });
  const face4 = avatar({ label: "User Four", fallback: "U4", src: "https://i.pravatar.cc/80?img=4" });
</script>


<div class="flex items-center gap-4">
  <div class="flex flex-col items-center gap-2">
    <div class="relative">
      <span {...face1.Root({ base: "relative grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-full bg-surface-sunken type-lead text-muted" })}>
        <img show={face1.src !== "" && face1.status !== "error"} draggable="false" {...face1.Image({ base: "h-full w-full object-cover", visible: "visible", hidden: "invisible" })} />
        <span show={!face1.loaded} aria-hidden="true" {...face1.Fallback({ base: "grid h-full w-full place-items-center", visible: "visible", hidden: "invisible" })}>U1</span>
      </span>
      <span class="absolute bottom-0 right-0 h-5 w-5 rounded-full border-2 border-solid border-surface bg-semantic-success"></span>
    </div>
  </div>
  <div class="flex flex-col items-center gap-2">
    <div class="relative">
      <span {...face2.Root({ base: "relative grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-full bg-surface-sunken type-lead text-muted" })}>
        <img show={face2.src !== "" && face2.status !== "error"} draggable="false" {...face2.Image({ base: "h-full w-full object-cover", visible: "visible", hidden: "invisible" })} />
        <span show={!face2.loaded} aria-hidden="true" {...face2.Fallback({ base: "grid h-full w-full place-items-center", visible: "visible", hidden: "invisible" })}>U2</span>
      </span>
      <span class="absolute bottom-0 right-0 h-5 w-5 rounded-full border-2 border-solid border-surface bg-semantic-warning"></span>
    </div>
  </div>
  <div class="flex flex-col items-center gap-2">
    <div class="relative">
      <span {...face3.Root({ base: "relative grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-full bg-surface-sunken type-lead text-muted" })}>
        <img show={face3.src !== "" && face3.status !== "error"} draggable="false" {...face3.Image({ base: "h-full w-full object-cover", visible: "visible", hidden: "invisible" })} />
        <span show={!face3.loaded} aria-hidden="true" {...face3.Fallback({ base: "grid h-full w-full place-items-center", visible: "visible", hidden: "invisible" })}>U3</span>
      </span>
      <span class="absolute bottom-0 right-0 h-5 w-5 rounded-full border-2 border-solid border-surface bg-semantic-error"></span>
    </div>
  </div>
  <div class="flex flex-col items-center gap-2">
    <div class="relative">
      <span {...face4.Root({ base: "relative grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-full bg-surface-sunken type-lead text-muted" })}>
        <img show={face4.src !== "" && face4.status !== "error"} draggable="false" {...face4.Image({ base: "h-full w-full object-cover", visible: "visible", hidden: "invisible" })} />
        <span show={!face4.loaded} aria-hidden="true" {...face4.Fallback({ base: "grid h-full w-full place-items-center", visible: "visible", hidden: "invisible" })}>U4</span>
      </span>
      <span class="absolute bottom-0 right-0 h-5 w-5 rounded-full border-2 border-solid border-surface bg-surface-sunken"></span>
    </div>
  </div>
</div>