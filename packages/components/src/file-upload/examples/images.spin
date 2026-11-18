<script lang="ts">
  import { fileUpload } from "../file-upload.presentation.ts";

  const s = fileUpload({
    multiple: true,
    accept: "image/*",
    value: [
      { name: "hero-banner.png", size: 512000, type: "image/png" },
      { name: "avatar-preview.webp", size: 84200, type: "image/webp" },
    ],
  });
</script>

<div {...s.Root({ base: "w-full" })}>
  <div {...s.Dropzone({
    base: "flex cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed bg-surface px-4 py-5 text-center transition-colors duration-fast ease-decelerate",
    dragging: "border-primary bg-surface-raised",
  })}>
    <span class="i-lucide-image-plus icon-lg text-primary" aria-hidden="true"></span>
    <span {...s.Label({ base: "type-label" })}>Upload gallery images</span>
    <span class="type-caption text-muted">PNG, JPG, WEBP, or SVG</span>
  </div>

  <input {...s.HiddenInput()} />

  <div {...s.ItemGroup({ base: "mt-2 grid grid-cols-2 gap-2" })}>
    <template for={s.getAcceptedRows()} as={row} key={row.value}>
      <div {...s.Item(row, { base: "flex items-center justify-between gap-2 rounded-lg border bg-surface-raised p-2" })}>
        <span class="i-lucide-image shrink-0 text-primary" aria-hidden="true"></span>
        <div class="min-w-0 flex-1">
          <span {...s.ItemName(row, { base: "block truncate type-body-emphasized" })}>{row.value}</span>
          <span class="block type-caption text-muted tabular-nums">{s.getItemSizeText(row)}</span>
        </div>
        <button {...s.ItemDeleteTrigger(row, { base: "ghost icon s-sm" })}>
          <span class="i-lucide-x type-caption" aria-hidden="true"></span>
        </button>
      </div>
    </template>
  </div>
</div>
