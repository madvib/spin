<script lang="ts">
  import { avatar } from "../avatar.presentation.ts";

  const face1 = avatar({ label: "Jordan Doe", fallback: "JD", src: "https://i.pravatar.cc/80?img=1" });
  const face2 = avatar({ label: "Sam Morgan", fallback: "SM", src: "https://i.pravatar.cc/80?img=2" });
  const face3 = avatar({ label: "Alex Blair", fallback: "AB", src: "https://i.pravatar.cc/80?img=3" });
  const face4 = avatar({ label: "Kai Lee", fallback: "KL", src: "https://i.pravatar.cc/80?img=4" });
</script>


<div class="mx-auto flex w-full max-w-[20rem] justify-center">
  <div class="flex items-center gap-2 rounded-full border bg-surface px-4 py-2">
    <div class="flex">
      <span {...face1.Root({ base: "relative grid h-8 w-8 shrink-0 place-items-center overflow-hidden rounded-full bg-surface-sunken type-caption-emphasized text-muted" })}>
        <img show={face1.src !== "" && face1.status !== "error"} draggable="false" {...face1.Image({ base: "h-full w-full object-cover", visible: "visible", hidden: "invisible" })} />
        <span show={!face1.loaded} aria-hidden="true" {...face1.Fallback({ base: "grid h-full w-full place-items-center", visible: "visible", hidden: "invisible" })}>JD</span>
      </span>
      <span {...face2.Root({ base: "relative grid h-8 w-8 shrink-0 place-items-center overflow-hidden rounded-full bg-surface-sunken type-caption-emphasized text-muted" })}>
        <img show={face2.src !== "" && face2.status !== "error"} draggable="false" {...face2.Image({ base: "h-full w-full object-cover", visible: "visible", hidden: "invisible" })} />
        <span show={!face2.loaded} aria-hidden="true" {...face2.Fallback({ base: "grid h-full w-full place-items-center", visible: "visible", hidden: "invisible" })}>SM</span>
      </span>
      <span {...face3.Root({ base: "relative grid h-8 w-8 shrink-0 place-items-center overflow-hidden rounded-full bg-surface-sunken type-caption-emphasized text-muted" })}>
        <img show={face3.src !== "" && face3.status !== "error"} draggable="false" {...face3.Image({ base: "h-full w-full object-cover", visible: "visible", hidden: "invisible" })} />
        <span show={!face3.loaded} aria-hidden="true" {...face3.Fallback({ base: "grid h-full w-full place-items-center", visible: "visible", hidden: "invisible" })}>AB</span>
      </span>
      <span {...face4.Root({ base: "relative grid h-8 w-8 shrink-0 place-items-center overflow-hidden rounded-full bg-surface-sunken type-caption-emphasized text-muted" })}>
        <img show={face4.src !== "" && face4.status !== "error"} draggable="false" {...face4.Image({ base: "h-full w-full object-cover", visible: "visible", hidden: "invisible" })} />
        <span show={!face4.loaded} aria-hidden="true" {...face4.Fallback({ base: "grid h-full w-full place-items-center", visible: "visible", hidden: "invisible" })}>KL</span>
      </span>
    </div>
    <span class="type-label text-muted">Trusted by <span>80K+</span> developers.</span>
  </div>
</div>