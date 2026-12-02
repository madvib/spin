<script lang="ts">
import { signaturePad } from "../signature-pad.presentation.ts";

const s = signaturePad({});
</script>
<div {...s.Root({ base: "w-full" })}>
  <label {...s.Label({ base: "block" })}>Sign below</label>
  <div {...s.Control({
    base: "relative h-60 w-full touch-none overflow-hidden rounded-lg border bg-surface select-none transition-colors duration-fast ease-decelerate",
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
      {...s.Guide({ base: "pointer-events-none absolute inset-0 flex items-center justify-center type-body text-muted" })}>Sign here</span>
    <button show={!s.empty && !s.drawing}
      {...s.ClearTrigger("Clear signature", {
        base: "absolute right-2 top-2 ghost icon s-sm transition-colors duration-fast ease-decelerate",
      })}>Clear</button>
  </div>
  <input {...s.HiddenInput()} />
</div>

<div show={!s.empty} class="mt-4 flex flex-col gap-2">
  <strong>Signature Preview</strong>
  <div class="relative h-24 w-full overflow-hidden rounded-lg border bg-surface-sunken">
    <svg {...s.Preview()}>
      <template for={s.paths} as={row} key={row}>
        <path {...s.SegmentPath({ path: row })}></path>
      </template>
    </svg>
  </div>
</div>
