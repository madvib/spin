<script lang="ts">
import { icon } from "spin/icons";
import { badge, button } from "@spinjs/components/primitives";
import { ui } from "@spinjs/components/styles";
import { tokens } from "spin/tokens";
import { navigationMenu } from "../navigation-menu.presentation.ts";

const s = navigationMenu({
  items: [
    {
      value: "deployments",
      label: "Deployments",
      href: "#deployments",
      badge: "#4821",
      description: "Deploy #4821 is running: 10% of traffic on v4.12.0 in eu-west-1.",
      cta: "Watch the rollout",
      ctaHref: "#deploy-4821",
    },
    {
      value: "services",
      label: "Services",
      href: "#services",
      badge: "12 healthy",
      description: "checkout-api runs 12 instances across 3 regions, all checks green.",
      cta: "Open checkout-api",
      ctaHref: "#checkout-api",
    },
    {
      value: "team",
      label: "Team",
      href: "#team",
      badge: "Priya",
      description: "Priya Raman ships platform. Tomas Berg wrote release v4.12.0.",
      cta: "See who is on call",
      ctaHref: "#on-call",
    },
  ],
});
</script>

<nav {...s.Root({ base: ui({ position: "relative", display: "flex", width: "full", alignItems: "center", justifyContent: "center" }) })}>
  <ul {...s.List({ base: ui({ display: "flex", alignItems: "center", listStyleType: "none", margin: 0, padding: 0, columnGap: tokens.spacing[1] }) })}>
    <template for={s.items} as={row} key={row.value}>
      <li {...s.Item(row, { base: ui({ position: "relative", marginBlockStart: 0 }) })}>
        <a {...s.Link(row, {
          base: `${button({ tone: "bare" })} ${ui({ display: "inline-flex", alignItems: "center", gap: tokens.spacing[1], borderRadius: tokens.radius.md, paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[1], textDecoration: "none", transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate, states: { hover: { backgroundColor: tokens.color.surface } } })}`,
          selected: ui({ backgroundColor: tokens.color.surface }),
        })}>
          <span>{row.label}</span>
          <span {...s.LinkIndicator(row, { base: `${icon("chevron-down", { size: "sm" })} ${ui({ textStyle: "caption", color: tokens.color.text_muted, transitionProperty: ["transform"], transitionDuration: tokens.motion.duration.fast })}`, selected: ui({ rotate: 180, color: tokens.color.primary }) })}></span>
        </a>

        <div {...s.ItemContent(row, {
          base: `panel ${ui({ position: "absolute", left: 0, top: "full", zIndex: tokens.z_index.dropdown, marginTop: tokens.spacing[1], width: tokens.spacing[64], transformOrigin: "top left", transitionProperty: "default", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate })}`,
        })}>
          <div class={ui({ display: "flex", alignItems: "center", justifyContent: "between", gap: tokens.spacing[2] })}>
            <span class={ui({ textStyle: "label" })}>{row.label}</span>
            <badge class={badge({ tone: "neutral" })}>{row.badge}</badge>
          </div>
          <p class={ui({ color: tokens.color.text_muted })}>{row.description}</p>
          <a
            class={`${button({ tone: "bare" })} ${ui({ marginTop: tokens.spacing[3], display: "inline-flex", alignItems: "center", gap: tokens.spacing[1], color: tokens.color.primary, textDecorationLine: "none", states: { hover: { textDecorationLine: "underline" } } })}`}
            href={row.ctaHref}
          >
            <span>{row.cta}</span>
            <span aria-hidden="true" class={`${icon("arrow-right", { size: "sm" })} ${ui({ textStyle: "caption" })}`}></span>
          </a>
        </div>
      </li>
    </template>
  </ul>
</nav>
