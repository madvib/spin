<script lang="ts">
import { signaturePad } from "../signature-pad.presentation.ts";

const machine = signaturePad({});
</script>
<div
  class="mx-auto w-full max-w-md rounded-lg border bg-surface-raised p-4 shadow-sm"
  {...machine.getRootProps()}>
  <div class="mb-3 border-b pb-3">
    <strong>Service Level Agreement</strong>
    <p
      class="text-muted">By signing below, you accept the enterprise platform terms and uptime guarantees.</p>
  </div>
  <label class="mb-1 block"
    {...machine.getLabelProps()}>Authorized Signature</label>
  <div
    class="relative h-40 w-full touch-none overflow-hidden rounded-lg border bg-surface select-none transition-colors duration-fast ease-decelerate"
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
      class="pointer-events-none absolute inset-0 flex items-center justify-center type-caption text-muted"
      {...machine.getGuideProps()}>Draw signature to execute contract</span>
    <button show={!machine.empty && !machine.drawing}
      class="absolute right-2 top-2 ghost icon s-sm transition-colors duration-fast ease-decelerate"
      {...machine.getClearTriggerProps("Clear signature")}
    >Clear</button>
  </div>
  <input {...machine.getHiddenInputProps()} />
</div>

<style>
[data-part="control"][data-disabled] {
  @apply opacity-50;
}
</style>
