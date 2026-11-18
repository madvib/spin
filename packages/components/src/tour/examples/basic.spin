<script lang="ts">
import { tour } from "../tour.presentation.ts";

const s = tour({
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
    {...s.StartTrigger({ base: "s-sm" })}>Start tour</button>
</div>
<div {...s.Root({ base: "contents" })}>
  <div
    show={s.active}
    {...s.Backdrop({ base: "pointer-events-none fixed inset-0 z-modal bg-surface-sunken opacity-70 transition-opacity duration-fast ease-decelerate" })}></div>

  <div
    show={s.active}
    {...s.Spotlight({ base: "pointer-events-none fixed z-modal rounded-lg ring-2 ring-primary transition-all duration-fast ease-decelerate" })}></div>

  <div
    {...s.Positioner({
      base: "fixed z-modal w-[min(20rem,90vw)] rounded-lg border bg-surface-raised p-3 shadow-lg transition-opacity duration-fast ease-decelerate",
      inactive: "pointer-events-none invisible opacity-0",
    })}>
    <div {...s.Content({ base: "flex flex-col gap-2" })}>
      <template for={s.getTextRows()} as={row} key={row.key}>
        <div class="flex items-center justify-between gap-2">
          <span {...s.Title({ base: "type-label" })}>{row.title}</span>
          <span {...s.ProgressText({ base: "type-caption text-muted tabular-nums" })}>{row.progress}</span>
        </div>
        <p {...s.Description({ base: "text-muted" })}>{row.description}</p>
      </template>
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-1">
          <button
            {...s.PrevTrigger({ base: "ghost s-sm" })}>Back</button>
          <button
            {...s.NextTrigger({ base: "s-sm" })}>Next</button>
        </div>
        <div class="flex items-center gap-1">
          <button
            {...s.SkipTrigger({ base: "ghost s-sm" })}>Skip</button>
          <button
            {...s.DismissTrigger({ base: "ghost icon s-sm" })}>
            <span class="i-lucide-x type-caption" aria-hidden="true"></span>
          </button>
        </div>
      </div>
    </div>
  </div>
</div>
