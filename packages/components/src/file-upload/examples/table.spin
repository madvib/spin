<script lang="ts">
  import { fileUpload } from "../file-upload.presentation.ts";

  const s = fileUpload({
    multiple: true,
    value: [
      { name: "release-notes.md", size: 4200, type: "text/markdown" },
      { name: "bundle-stats.json", size: 128400, type: "application/json" },
      { name: "schema.sql", size: 15800, type: "application/sql" },
    ],
  });
</script>

<div {...s.Root({ base: "w-full" })}>
  <div class="mb-2 flex items-center justify-between">
    <div {...s.Dropzone({
      base: "inline-flex cursor-pointer items-center gap-2 rounded-md border bg-surface-raised px-3 py-1 type-label hover:bg-surface",
      dragging: "border-primary",
    })}>
      <span class="i-lucide-plus type-caption" aria-hidden="true"></span>
      <span {...s.Label()}>Upload Artifacts</span>
    </div>
    <button {...s.ClearTrigger({ base: "secondary s-sm" })}>Clear all</button>
  </div>

  <input {...s.HiddenInput()} />

  <div {...s.ItemGroup({ base: "overflow-hidden rounded-lg border bg-surface-raised" })}>
    <template for={s.getAcceptedRows()} as={row} key={row.value}>
      <div {...s.Item(row, { base: "flex items-center justify-between gap-3 border-b px-3 py-2 last:border-b-0" })}>
        <span {...s.ItemName(row, { base: "min-w-0 flex-1 truncate type-body-emphasized" })}>{row.value}</span>
        <span class="shrink-0 type-code text-muted tabular-nums">{s.getItemSizeText(row)}</span>
        <button {...s.ItemDeleteTrigger(row, { base: "ghost icon s-sm" })}>
          <span class="i-lucide-x type-caption" aria-hidden="true"></span>
        </button>
      </div>
    </template>
  </div>
</div>
