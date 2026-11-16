<script lang="ts">
  import { editable } from "../editable.presentation.ts";

  const machine = editable({ value: "Short text", placeholder: "Type a longer message…", autoResize: true });
</script>

<div class="w-fit max-w-full" {...machine.getRootProps()}>
  <div class="mb-1 flex items-center gap-2">
    <span class="i-lucide-align-left text-muted" aria-hidden="true"></span>
    <label class="transition-colors duration-fast ease-decelerate" {...machine.getLabelProps()}>Short text</label>
  </div>

  <div class="relative grid rounded-md border bg-surface-raised transition-shadow duration-fast ease-decelerate" {...machine.getAreaProps()}>
    <span class="col-start-1 row-start-1 block min-w-0 cursor-text px-2 py-1 type-body transition-colors duration-fast ease-decelerate hover:text-primary" {...machine.getPreviewProps()}>{machine.valueText}</span>
    <input show={machine.editing} class="bare col-start-1 row-start-1 min-w-0 bg-transparent px-2 py-1 outline-none transition-colors duration-fast ease-decelerate placeholder:text-muted" {...machine.getInputProps()} />
  </div>

  <p class="text-muted">Click to edit • The field grows as you type</p>
</div>

<style>
[data-part="preview"][data-state="edit"] {
  @apply invisible;
}
</style>
