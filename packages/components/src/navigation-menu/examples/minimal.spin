<script lang="ts">
import { navigationMenu } from "../navigation-menu.presentation.ts";

const machine = navigationMenu({
  items: [
    {
      value: "overview",
      label: "Overview",
      href: "#overview",
      summary: "Deploy #4821 running, 12 instances healthy, p99 at 180ms.",
    },
    {
      value: "activity",
      label: "Activity",
      href: "#activity",
      summary: "Tomas shipped v4.12.0. Priya widened traffic to 10%.",
    },
    {
      value: "settings",
      label: "Settings",
      href: "#settings",
      summary: "Regions, deploy permissions, and Roll back policy.",
    },
  ],
});
</script>

<nav class="relative inline-flex" {...machine.getRootProps()}>
  <ul class="row-list gap-1 rounded-full border bg-surface" {...machine.getListProps()}>
    <template for={machine.items} as={row} key={row.value}>
      <li class="relative" {...machine.getItemProps(row)}>
        <a
          class="bare inline-flex items-center gap-1 rounded-full px-3 py-1 text-muted no-underline transition-colors duration-fast ease-decelerate"
          {...machine.getLinkProps(row)}
        >
          <span>{row.label}</span>
        </a>

        <div
          class="absolute left-0 top-full z-dropdown mt-2 w-64 origin-top-left rounded-lg border bg-surface-raised p-3 shadow-md transition duration-fast ease-decelerate"
          {...machine.getItemContentProps(row)}
        >
          <div class="grid gap-1">
           <p>{row.label}</p>
           <p class="text-muted">{row.summary}</p>
          </div>
        </div>
      </li>
    </template>
  </ul>
</nav>

<style>
[data-part="link"][data-selected] {
  @apply bg-surface-raised shadow-sm;
}
</style>
