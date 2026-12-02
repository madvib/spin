<script lang="ts">
import { toggleGroup } from "../toggle-group.presentation.ts";

const s = toggleGroup({
  items: [{ "value": "bold", "label": "Bold" }, {
    "value": "italic",
    "label": "Italic",
  }, { "value": "underline", "label": "Underline" }],
  multiple: true,
  defaultValue: ["bold"],
});
</script>

<div class="mx-auto flex w-full max-w-md justify-center">
  <div {...s.Root({ base: "inline-flex items-center gap-1 rounded-lg border bg-surface-raised p-2" })}>
    <template for={s.getItems()} as={row} key={row.value}>
      <button {...s.Item(row, {
        base: "bare rounded-md p-2 transition-all hover:bg-surface",
        on: "bg-surface shadow-sm",
        off: "text-muted",
      })}><span aria-hidden="true"><span show={row.value === "bold"} class="inline-block i-lucide-bold type-body"></span><span show={row.value === "italic"} class="inline-block i-lucide-italic type-body"></span><span show={row.value === "underline"} class="inline-block i-lucide-underline type-body"></span></span></button>
    </template>
  </div>
</div>
