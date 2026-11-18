<script lang="ts">
import { signaturePad } from "../signature-pad.presentation.ts";

const s = signaturePad({});
</script>
<div {...s.Root({ base: "mx-auto w-full max-w-md rounded-lg border bg-surface-raised p-4 shadow-sm" })}>
  <div class="mb-3 border-b pb-3">
    <strong>Service Level Agreement</strong>
    <p
      class="text-muted">By signing below, you accept the enterprise platform terms and uptime guarantees.</p>
  </div>
  <label {...s.Label({ base: "mb-1 block" })}>Authorized Signature</label>
  <div {...s.Control({
    base: "relative h-40 w-full touch-none overflow-hidden rounded-lg border bg-surface select-none transition-colors duration-fast ease-decelerate",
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
      {...s.Guide({ base: "pointer-events-none absolute inset-0 flex items-center justify-center type-caption text-muted" })}>Draw signature to execute contract</span>
    <button show={!s.empty && !s.drawing}
      {...s.ClearTrigger("Clear signature", {
        base: "absolute right-2 top-2 ghost icon s-sm transition-colors duration-fast ease-decelerate",
      })}>Clear</button>
  </div>
  <input {...s.HiddenInput()} />
</div>
