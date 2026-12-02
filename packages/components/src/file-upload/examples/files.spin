<script lang="ts">
  import { fileUpload } from "../file-upload.presentation.ts";

  const s = fileUpload({
    multiple: true,
    value: [
      { name: "architecture-spec.pdf", size: 245760, type: "application/pdf" },
      { name: "tokens.json", size: 18432, type: "application/json" },
    ],
  });
</script>

<div {...s.Root({ base: "w-full" })}>
  <div {...s.Dropzone({
    base: "flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-dashed bg-surface px-4 py-3 transition-colors duration-fast ease-decelerate",
    dragging: "border-primary bg-surface-raised",
  })}>
    <div class="flex items-center gap-2">
      <span class="i-lucide-paperclip text-muted" aria-hidden="true"></span>
      <span {...s.Label({ base: "type-label" })}>Attached Documents</span>
    </div>
    <span class="type-caption text-primary">Add files</span>
  </div>

  <input {...s.HiddenInput()} />

  <div {...s.ItemGroup({ base: "mt-2 flex flex-col gap-2" })}>
    <template for={s.getAcceptedRows()} as={row} key={row.value}>
      <div {...s.Item(row, { base: "flex items-center justify-between gap-2 rounded-md border bg-surface-raised px-3 py-2" })}>
        <span class="i-lucide-file-text shrink-0 text-primary" aria-hidden="true"></span>
        <span {...s.ItemName(row, { base: "min-w-0 flex-1 truncate type-body-emphasized" })}>{row.value}</span>
        <span class="shrink-0 type-caption text-muted tabular-nums">{s.getItemSizeText(row)}</span>
        <button {...s.ItemDeleteTrigger(row, { base: "ghost icon s-sm" })}>
          <span class="i-lucide-trash-2" aria-hidden="true"></span>
        </button>
      </div>
    </template>
  </div>
</div>
