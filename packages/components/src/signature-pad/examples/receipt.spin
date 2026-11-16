<script lang="ts">
import { signaturePad } from "../signature-pad.presentation.ts";

const machine = signaturePad({});
</script>
<div
  class="mx-auto w-full max-w-sm rounded-lg border bg-surface-raised p-4 shadow-sm"
  {...machine.getRootProps()}>
  <div
    class="mb-3 flex items-center justify-between border-b pb-3">
    <div>
      <span class="block type-caption text-muted">Merchant Receipt #4821</span>
      <span
        class="type-label">Cloud Compute — Annual</span>
    </div>
    <span class="type-code">$1,240.00</span>
  </div>
  <label class="mb-1 block"
    {...machine.getLabelProps()}>Cardholder Signature</label>
  <div
    class="relative h-36 w-full touch-none overflow-hidden rounded-lg border bg-surface select-none transition-colors duration-fast ease-decelerate"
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
      {...machine.getGuideProps()}>Sign to authorize payment</span>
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
