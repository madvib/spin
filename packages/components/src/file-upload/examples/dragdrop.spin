<script lang="ts">
  import { fileUpload } from "../file-upload.presentation.ts";

  const s = fileUpload({ multiple: true, maxFiles: 10 });
</script>

<div {...s.Root({ base: "w-full" })}>
  <div {...s.Dropzone({
    base: "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed bg-surface-raised px-6 py-8 text-center transition-colors duration-fast ease-decelerate",
    dragging: "border-primary bg-surface",
    focused: "ring-2 ring-border-strong",
    disabled: "cursor-not-allowed opacity-50",
  })}>
    <span class="i-lucide-folder-up icon-lg text-primary" aria-hidden="true"></span>
    <span {...s.Label({ base: "type-label" })}>Drag and drop project archives</span>
    <span class="type-caption text-muted">ZIP, TAR, or source bundles up to 10 files</span>
  </div>

  <input {...s.HiddenInput()} />

  <div {...s.ItemGroup({ base: "mt-3 flex flex-col gap-2" })}>
    <template for={s.getAcceptedRows()} as={row} key={row.value}>
      <div {...s.Item(row, { base: "flex items-center justify-between gap-2 rounded-md border bg-surface px-3 py-2" })}>
        <span class="i-lucide-file-archive shrink-0 text-muted" aria-hidden="true"></span>
        <span {...s.ItemName(row, { base: "min-w-0 flex-1 truncate type-body-emphasized" })}>{row.value}</span>
        <span class="shrink-0 type-caption text-muted tabular-nums">{s.getItemSizeText(row)}</span>
        <button {...s.ItemDeleteTrigger(row, { base: "ghost icon s-sm" })}>
          <span class="i-lucide-x type-caption" aria-hidden="true"></span>
        </button>
      </div>
    </template>
  </div>
</div>
