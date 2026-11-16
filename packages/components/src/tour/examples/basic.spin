<script lang="ts">
import { tour } from "../tour.presentation.ts";

const machine = tour({
  label: "Tour",
  steps:
    '[{"id":"welcome","target":"#tour-basic-target","title":"Welcome","description":"This button starts nothing, but the spotlight finds it."},{"id":"confirm","target":"#tour-basic-confirm","title":"Confirm","description":"The spotlight follows to the next target."},{"id":"done","title":"Done","description":"No target — the card stands alone."}]',
});
</script>

<div class="mx-auto flex w-full max-w-[20rem] flex-col items-center gap-4">
  <button id="tour-basic-target"
    class="secondary s-sm">Feature button</button>
  <button id="tour-basic-confirm"
    class="secondary s-sm">Confirm button</button>
  <button
    class="s-sm"
    {...machine.getStartTriggerProps()}>Start tour</button>
</div>
<div class="contents" {...machine.getRootProps()}>
  <div
    show={machine.active}
    class="pointer-events-none fixed inset-0 z-modal bg-surface-sunken opacity-70 transition-opacity duration-fast ease-decelerate"
    {...machine.getBackdropProps()}></div>

  <div
    show={machine.active}
    class="pointer-events-none fixed z-modal rounded-lg ring-2 ring-primary transition-all duration-fast ease-decelerate"
    {...machine.getSpotlightProps()}></div>

  <div
    class="fixed z-modal w-[min(20rem,90vw)] rounded-lg border bg-surface-raised p-3 shadow-lg transition-opacity duration-fast ease-decelerate"
    {...machine.getPositionerProps()}>
    <div class="flex flex-col gap-2" {...machine.getContentProps()}>
      <template for={machine.getTextRows()} as={row} key={row.key}>
        <div class="flex items-center justify-between gap-2">
          <span class="type-label"
            {...machine.getTitleProps()}>{row.title}</span>
          <span class="type-caption text-muted tabular-nums"
            {...machine.getProgressTextProps()}>{row.progress}</span>
        </div>
        <p class="text-muted"
          {...machine.getDescriptionProps()}>{row.description}</p>
      </template>
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-1">
          <button
            class="ghost s-sm"
            {...machine.getPrevTriggerProps()}>Back</button>
          <button
            class="s-sm"
            {...machine.getNextTriggerProps()}>Next</button>
        </div>
        <div class="flex items-center gap-1">
          <button
            class="ghost s-sm"
            {...machine.getSkipTriggerProps()}>Skip</button>
          <button
            class="ghost icon s-sm"
            {...machine.getDismissTriggerProps()}>
            <span class="i-lucide-x type-caption" aria-hidden="true"></span>
          </button>
        </div>
      </div>
    </div>
  </div>
</div>

<style>
[data-part="positioner"]:not([data-state="active"]) {
  @apply pointer-events-none invisible opacity-0;
}
</style>
