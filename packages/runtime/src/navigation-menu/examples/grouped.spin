<script lang="ts">
import { icon } from "@spinjs/spinnaret/runtime";
import { badge, button } from "@spinjs/spin/primitives";
import { ui } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { navigationMenu } from "@spinjs/spin/machines";

const nav = navigationMenu({
  items: [
    {
      value: "releases",
      label: "Releases",
      href: "#releases",
      category: "Ship it",
      badge: "Running",
      description:
        "Deploy #4821 promotes v4.12.0 by traffic: 10% first, then the rest while checks stay green.",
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
      description:
        "Every checkout-api instance passes checks in all 3 regions. Latency p99 holds at 180ms.",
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
      description:
        "Priya Raman owns platform deploys. Tomas Berg authored the release now rolling out.",
      primaryLabel: "On-call rotation",
      primaryHref: "#on-call",
      secondaryLabel: "Deploy permissions",
      secondaryHref: "#permissions",
    },
  ],
});
</script>

<nav {...nav.Root({ base: ui({ position: "relative", maxWidth: "full" }) })}>
  <ul {...nav.List({ base: ui({ display: "flex", flexWrap: "wrap", alignItems: "center", listStyleType: "none", margin: 0, padding: 0, gap: tokens.spacing[1], borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface }) })}>
    <template for={nav.items} as={row} key={row.value}>
      <li {...nav.Item(row, { base: ui({ marginBlockStart: 0 }) })}>
        <a {...nav.Link(row, {
          base: `${button({ tone: "bare" })} ${ui({ display: "inline-flex", alignItems: "center", gap: tokens.spacing[1], borderRadius: tokens.radius.md, paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[1], textDecorationLine: "none", transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate, states: { hover: { backgroundColor: tokens.color.surface_raised } } })}`,
          selected: ui({ backgroundColor: tokens.color.surface_raised, color: tokens.color.primary, boxShadow: tokens.shadow.sm }),
        })}>
          <span>{row.label}</span>
          <span {...nav.LinkIndicator(row, { base: `${icon("chevron-down", { size: "sm" })} ${ui({ textStyle: "caption", color: tokens.color.text_muted, transitionProperty: ["transform"], transitionDuration: tokens.motion.duration.fast })}`, selected: ui({ rotate: 180, color: tokens.color.primary }) })}></span>
        </a>

        <div {...nav.ItemContent(row, {
          base: ui({ position: "absolute", insetInlineStart: 0, top: "full", zIndex: tokens.z_index.dropdown, marginTop: tokens.spacing[2], width: tokens.spacing[60], maxWidth: "full", borderRadius: tokens.radius.lg, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, backgroundColor: tokens.color.surface_raised, padding: tokens.spacing[3], boxShadow: tokens.shadow.lg }),
        })}>
          <div class={ui({ display: "flex", alignItems: "center", justifyContent: "between", gap: tokens.spacing[2] })}>
            <span class={ui({ minWidth: 0, textStyle: "caption-emphasized", color: tokens.color.text_muted })}>{row.category}</span>
            <badge class={`${badge({ tone: "info" })} ${ui({ flexShrink: 0 })}`}>{row.badge}</badge>
          </div>
          <div class={ui({ display: "grid", gap: tokens.spacing[1], marginTop: tokens.spacing[2], borderTopWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border, paddingTop: tokens.spacing[2] })}>
           <div class={ui({ display: "grid", gap: tokens.spacing[1] })}>
            <p class={ui({ textStyle: "label", color: tokens.color.text })}>{row.label}</p>
            <p class={ui({ textStyle: "body-sm", color: tokens.color.text_muted })}>{row.description}</p>
           </div>
            <a
              class={`${button({ tone: "bare" })} ${ui({ display: "flex", alignItems: "center", justifyContent: "between", borderRadius: tokens.radius.md, paddingBlock: tokens.spacing[1], textStyle: "body-sm", lineHeight: tokens.font.leading.snug, textDecorationLine: "none", transitionProperty: "colors", states: { hover: { backgroundColor: tokens.color.surface } } })}`}
              href={row.primaryHref}
            >
              <span>{row.primaryLabel}</span>
              <span aria-hidden="true" class={`${icon("arrow-up-right", { size: "sm" })} ${ui({ textStyle: "caption", color: tokens.color.text_muted })}`}></span>
            </a>
            <a
              class={`${button({ tone: "bare" })} ${ui({ display: "flex", alignItems: "center", justifyContent: "between", borderRadius: tokens.radius.md, paddingBlock: tokens.spacing[1], textStyle: "body-sm", lineHeight: tokens.font.leading.snug, textDecorationLine: "none", transitionProperty: "colors", states: { hover: { backgroundColor: tokens.color.surface } } })}`}
              href={row.secondaryHref}
            >
              <span>{row.secondaryLabel}</span>
              <span aria-hidden="true" class={`${icon("arrow-up-right", { size: "sm" })} ${ui({ textStyle: "caption", color: tokens.color.text_muted })}`}></span>
            </a>
          </div>
        </div>
      </li>
    </template>
  </ul>
</nav>
