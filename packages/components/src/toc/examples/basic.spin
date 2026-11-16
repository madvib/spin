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

<div class="mx-auto w-full max-w-[16rem]" {...machine.getRootProps()}>
  <nav class="flex flex-col gap-2" {...machine.getNavProps()}>
    <h2 class="uppercase text-muted" {...machine.getTitleProps()}>
      On this page
    </h2>
    <ul class="list-none border-s border" {...machine.getListProps()}>
      <template for={machine.items} as={row} key={row.value}>
        <li {...machine.getItemProps(row)}>
          <a
            class="bare block border-s-2 py-1 ps-3 transition-colors duration-fast"
            {...machine.getLinkProps(row)}
          >{row.label}</a>
        </li>
      </template>
    </ul>
  </nav>
</div>

<style>
[data-part="link"][data-deep] {
  @apply ps-6;
}

[data-part="link"][aria-current="location"] {
  @apply border-primary text-primary;
}
</style>
