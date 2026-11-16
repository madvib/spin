<script lang="ts">
import { navigationMenu } from "../navigation-menu.presentation.ts";

const machine = navigationMenu({
  items: [
    {
      value: "releases",
      label: "Releases",
      href: "#releases",
      category: "Ship it",
      badge: "Running",
      description: "Deploy #4821 promotes v4.12.0 by traffic: 10% first, then the rest while checks stay green.",
      primaryLabel: "Rolling back a release",
      primaryHref: "#rollback",
      secondaryLabel: "Release history",
      secondaryHref: "#history",
    },
    {
      value: "health",
      label: "Health",
      href: "#health",
      category: "Stay green",
      badge: "12/12",
      description: "Every checkout-api instance passes checks in all 3 regions. Latency p99 holds at 180ms.",
      primaryLabel: "Latency dashboards",
      primaryHref: "#latency",
      secondaryLabel: "Incident log",
      secondaryHref: "#incidents",
    },
    {
      value: "people",
      label: "People",
      href: "#people",
      category: "Who ships",
      badge: "Priya",
      description: "Priya Raman owns platform deploys. Tomas Berg authored the release now rolling out.",
      primaryLabel: "On-call rotation",
      primaryHref: "#on-call",
      secondaryLabel: "Deploy permissions",
      secondaryHref: "#permissions",
    },
  ],
});
</script>

<nav class="relative inline-flex" {...machine.getRootProps()}>
  <ul class="row-list gap-1 rounded-lg border bg-surface" {...machine.getListProps()}>
    <template for={machine.items} as={row} key={row.value}>
      <li class="relative" {...machine.getItemProps(row)}>
        <a
          class="bare inline-flex items-center gap-1 rounded-md px-3 py-1 no-underline transition-colors duration-fast ease-decelerate hover:bg-surface-raised"
          {...machine.getLinkProps(row)}
        >
          <span>{row.label}</span>
          <span
            aria-hidden="true"
            class="i-lucide-chevron-down type-caption text-muted transition-transform duration-fast"
          ></span>
        </a>

        <div
          class="absolute left-0 top-full z-dropdown mt-2 w-64 origin-top-left rounded-lg border bg-surface-raised p-4 shadow-lg transition duration-fast ease-decelerate"
          {...machine.getItemContentProps(row)}
        >
          <div class="flex items-center justify-between gap-2">
            <span class="uppercase text-muted">{row.category}</span>
            <badge variant="info">{row.badge}</badge>
          </div>
          <div class="grid gap-2 border-t pt-2">
           <div class="grid gap-1">
            <p>{row.label}</p>
            <p class="text-muted">{row.description}</p>
           </div>
            <a
              class="bare flex items-center justify-between rounded-md px-2 py-1 type-body no-underline transition-colors hover:bg-surface"
              href={row.primaryHref}
            >
              <span>{row.primaryLabel}</span>
              <span aria-hidden="true" class="i-lucide-arrow-up-right type-caption text-muted"></span>
            </a>
            <a
              class="bare flex items-center justify-between rounded-md px-2 py-1 type-body no-underline transition-colors hover:bg-surface"
              href={row.secondaryHref}
            >
              <span>{row.secondaryLabel}</span>
              <span aria-hidden="true" class="i-lucide-arrow-up-right type-caption text-muted"></span>
            </a>
          </div>
        </div>
      </li>
    </template>
  </ul>
</nav>

<style>
[data-part="link"][data-selected] {
  @apply bg-surface-raised text-primary shadow-sm;
}

[data-part="link"][data-selected] > [aria-hidden="true"] {
  @apply rotate-180 text-primary;
}
</style>
