<script lang="ts">
import { button } from "@spinjs/components/primitives";
import { ui } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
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

<nav {...s.Root({ base: ui({ position: "relative", display: "inline-flex" }) })}>
  <ul {...s.List({ base: ui({ display: "flex", alignItems: "center", listStyleType: "none", margin: 0, padding: 0, columnGap: tokens.spacing[1], borderRadius: tokens.radius.full, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface }) })}>
    <template for={s.items} as={row} key={row.value}>
      <li {...s.Item(row, { base: ui({ position: "relative", marginBlockStart: 0 }) })}>
        <a {...s.Link(row, {
          base: `${button({ tone: "bare" })} ${ui({ display: "inline-flex", alignItems: "center", gap: tokens.spacing[1], borderRadius: tokens.radius.full, paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[1], color: tokens.color.text_muted, textDecorationLine: "none", transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate })}`,
          selected: ui({ backgroundColor: tokens.color.surface_raised, boxShadow: tokens.shadow.sm }),
        })}>
          <span>{row.label}</span>
        </a>

        <div {...s.ItemContent(row, {
          base: ui({ position: "absolute", left: 0, top: "full", zIndex: tokens.z_index.dropdown, marginTop: tokens.spacing[2], width: tokens.spacing[64], transformOrigin: "top left", borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[3], boxShadow: tokens.shadow.md, transitionProperty: "default", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate }),
        })}>
          <div class={ui({ display: "grid", gap: tokens.spacing[1] })}>
           <p>{row.label}</p>
           <p class={ui({ color: tokens.color.text_muted })}>{row.summary}</p>
          </div>
        </div>
      </li>
    </template>
  </ul>
</nav>
