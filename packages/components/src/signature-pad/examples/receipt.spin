<script lang="ts">
import { signaturePad } from "../signature-pad.presentation.ts";

const s = signaturePad({});
</script>
<div {...s.Root({ base: "mx-auto w-full max-w-sm rounded-lg border bg-surface-raised p-4 shadow-sm" })}>
  <div
    class="mb-3 flex items-center justify-between border-b pb-3">
    <div>
      <span class="block type-caption text-muted">Merchant Receipt #4821</span>
      <span
        class="type-label">Cloud Compute — Annual</span>
    </div>
    <span class="type-code">$1,240.00</span>
  </div>
  <label {...s.Label({ base: "mb-1 block" })}>Cardholder Signature</label>
  <div {...s.Control({
    base: "relative h-36 w-full touch-none overflow-hidden rounded-lg border bg-surface select-none transition-colors duration-fast ease-decelerate",
    disabled: "opacity-50",
  })}>
    <svg {...s.Segment()}>
      <template for={s.paths} as={row} key={row}>
        <path {...s.SegmentPath({ path: row })}></path>
      </template>
      <path show={s.drawing}
        {...s.SegmentPath({ path: s.currentPath })}></path>
    </svg>
    <span show={s.empty && !s.drawing}
      {...s.Guide({ base: "pointer-events-none absolute inset-0 flex items-center justify-center type-caption text-muted" })}>Sign to authorize payment</span>
    <button show={!s.empty && !s.drawing}
      {...s.ClearTrigger("Clear signature", {
        base: "absolute right-2 top-2 ghost icon s-sm transition-colors duration-fast ease-decelerate",
      })}>Clear</button>
  </div>
  <input {...s.HiddenInput()} />
</div>
