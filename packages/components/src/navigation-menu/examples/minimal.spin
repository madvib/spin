<script lang="ts">
import { navigationMenu } from "../navigation-menu.presentation.ts";

const s = navigationMenu({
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

<nav {...s.Root({ base: "relative inline-flex" })}>
  <ul {...s.List({ base: "row-list gap-1 rounded-full border bg-surface" })}>
    <template for={s.items} as={row} key={row.value}>
      <li {...s.Item(row, { base: "relative" })}>
        <a {...s.Link(row, {
          base: "bare inline-flex items-center gap-1 rounded-full px-3 py-1 text-muted no-underline transition-colors duration-fast ease-decelerate",
          selected: "bg-surface-raised shadow-sm",
        })}>
          <span>{row.label}</span>
        </a>

        <div {...s.ItemContent(row, {
          base: "absolute left-0 top-full z-dropdown mt-2 w-64 origin-top-left rounded-lg border bg-surface-raised p-3 shadow-md transition duration-fast ease-decelerate",
        })}>
          <div class="grid gap-1">
           <p>{row.label}</p>
           <p class="text-muted">{row.summary}</p>
          </div>
        </div>
      </li>
    </template>
  </ul>
</nav>
