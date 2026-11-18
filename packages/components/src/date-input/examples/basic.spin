<script lang="ts">
import { dateInput } from "../date-input.presentation.ts";

const s = dateInput({});
</script>

<div {...s.Root({ base: "w-fit max-w-full" })}>
  <label {...s.Label({
    base: "block transition-opacity duration-fast ease-decelerate",
    disabled: "opacity-50",
  })}>Date</label>
  <div {...s.Control({
    base: "flex h-7 items-center gap-1 rounded-md border bg-surface px-2 type-body shadow-sm transition-colors duration-fast ease-decelerate",
    focused: "ring-2 ring-border-strong",
    disabled: "cursor-not-allowed opacity-50",
  })}>
    <template for={s.getSegments()} as={row} key={row.index}>
      <span {...s.Segment(row.fieldIndex, {
        base: "rounded-sm px-1 tabular-nums outline-none transition-colors duration-fast ease-decelerate",
        placeholder: "text-muted",
        separator: "px-0 select-none text-muted",
        active: "bg-primary text-on-primary",
      })}>{row.text}</span>
    </template>
  </div>
  <input {...s.HiddenInput()} />
</div>
