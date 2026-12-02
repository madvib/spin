<script lang="ts">
import { toc } from "@spinjs/components/toc";

const s = toc({
  items: [],
  multiple: false,
});
</script>

<div {...s.Root({ base: "w-full" })}>
  <nav {...s.Nav({ base: "flex flex-col gap-2" })}>
    <span {...s.Title({ base: "flex items-center gap-2 type-overline uppercase text-muted" })}>
      <span class="i-lucide-align-left icon-sm shrink-0" aria-hidden="true"></span>
      <span>On this page</span>
    </span>
    <ul {...s.List({ base: "flex flex-col" })}>
      <template for={s.items} as={row} key={row.value}>
        <li {...s.Item(row)}>
          <a {...s.Link(row, {
            base: "bare block border-s-2 py-1 ps-3 type-caption text-muted transition-colors duration-fast hover:border-strong",
            deep: "ps-6",
            active: "border-primary text-primary",
          })}>{row.label}</a>
        </li>
      </template>
    </ul>
  </nav>
</div>

