<script lang="ts">
import { signaturePad } from "../signature-pad.presentation.ts";

const machine = signaturePad({});
</script>
<div class="w-full" {...machine.getRootProps()}>
  <label class="block"
    {...machine.getLabelProps()}>Sign below</label>
  <div
    class="relative h-60 w-full touch-none overflow-hidden rounded-lg border bg-surface select-none transition-colors duration-fast ease-decelerate"
    {...machine.getControlProps()}
  >
    <svg {...machine.getSegmentProps()}>
      <template for={machine.paths} as={row} key={row}>
        <path {...machine.getSegmentPathProps({ path: row })}></path>
      </template>
      <path show={machine.drawing}
        {...machine.getSegmentPathProps({ path: machine.currentPath })}></path>
    </svg>
    <span show={machine.empty && !machine.drawing}
      class="pointer-events-none absolute inset-0 flex items-center justify-center type-body text-muted"
      {...machine.getGuideProps()}>Sign here</span>
    <button show={!machine.empty && !machine.drawing}
      class="absolute right-2 top-2 ghost icon s-sm transition-colors duration-fast ease-decelerate"
      {...machine.getClearTriggerProps("Clear signature")}
    >Clear</button>
  </div>
  <input {...machine.getHiddenInputProps()} />
</div>

<div show={!machine.empty} class="mt-4 flex flex-col gap-2">
  <strong>Signature Preview</strong>
  <div class="relative h-24 w-full overflow-hidden rounded-lg border bg-surface-sunken">
    <svg {...machine.getPreviewProps()}>
      <template for={machine.paths} as={row} key={row}>
        <path {...machine.getSegmentPathProps({ path: row })}></path>
      </template>
    </svg>
  </div>
</div>

<style>
[data-part="control"][data-disabled] {
  @apply opacity-50;
}
</style>
