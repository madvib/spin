<script lang="ts">
import { toc } from "../toc.presentation.ts";

const machine = toc({
  items: [
    { value: "overview", label: "Overview", depth: 2 },
    { value: "installation", label: "Installation", depth: 2 },
    { value: "vite-plugin", label: "Vite plugin", depth: 3 },
    { value: "verification", label: "Verification", depth: 2 },
  ],
  defaultActiveIds: ["overview"],
});
</script>

<div {...machine.Root({ base: "mx-auto w-full max-w-[16rem]" })}>
  <nav {...machine.Nav({ base: "flex flex-col gap-2" })}>
    <h2 {...machine.Title({ base: "uppercase text-muted" })}>
      On this page
    </h2>
    <ul {...machine.List({ base: "list-none border-s border" })}>
      <template for={machine.items} as={row} key={row.value}>
        <li {...machine.Item(row)}>
          <a {...machine.Link(row, {
            base: "bare block border-s-2 py-1 ps-3 transition-colors duration-fast",
            deep: "ps-6",
            active: "border-primary text-primary",
          })}>{row.label}</a>
        </li>
      </template>
    </ul>
  </nav>
</div>
