<script lang="ts">
import { icon } from "@spinjs/spinnaret/runtime";
import { badge, button, panel } from "@spinjs/spin/primitives";
import { ui } from "@spinjs/spin";
import { tokens } from "@spinjs/theme/tokens";
import { navigationMenu } from "@spinjs/spin/machines";

const nav = navigationMenu({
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

<nav {...nav.Root({ base: ui({ position: "relative", maxWidth: "full" }) })}>
  <ul {...nav.List({ base: ui({ display: "flex", flexWrap: "wrap", alignItems: "center", listStyleType: "none", margin: 0, padding: 0, gap: tokens.spacing[1] }) })}>
    <template for={nav.items} as={row} key={row.value}>
      <li {...nav.Item(row, { base: ui({ marginBlockStart: 0 }) })}>
        <a {...nav.Link(row, {
          base: `${button({ tone: "bare" })} ${ui({ display: "inline-flex", alignItems: "center", gap: tokens.spacing[1], borderRadius: tokens.radius.md, paddingInline: tokens.spacing[3], paddingBlock: tokens.spacing[1], textDecoration: "none", transitionProperty: "colors", transitionDuration: tokens.motion.duration.fast, transitionTimingFunction: tokens.motion.easing.decelerate, states: { hover: { backgroundColor: tokens.color.surface } } })}`,
          selected: ui({ backgroundColor: tokens.color.surface }),
        })}>
          <span>{row.label}</span>
          <span {...nav.LinkIndicator(row, { base: `${icon("chevron-down", { size: "sm" })} ${ui({ textStyle: "caption", color: tokens.color.text_muted, transitionProperty: ["transform"], transitionDuration: tokens.motion.duration.fast })}`, selected: ui({ rotate: 180, color: tokens.color.primary }) })}></span>
        </a>

        <div {...nav.ItemContent(row, {
          base: `${panel().root} ${ui({ position: "absolute", insetInlineStart: 0, top: "full", zIndex: tokens.z_index.dropdown, marginTop: tokens.spacing[1], width: tokens.spacing[60], maxWidth: "full", display: "grid", padding: tokens.spacing[3], gap: tokens.spacing[2] })}`,
        })}>
          <div class={ui({ display: "flex", alignItems: "center", justifyContent: "between", gap: tokens.spacing[2] })}>
            <span class={ui({ minWidth: 0, textStyle: "label", color: tokens.color.text })}>{row.label}</span>
            <badge class={`${badge({ tone: "neutral" })} ${ui({ flexShrink: 0 })}`}>{row.badge}</badge>
          </div>
          <p class={ui({ textStyle: "body-sm", color: tokens.color.text_muted })}>{row.description}</p>
          <a
            class={`${button({ tone: "bare" })} ${ui({ display: "inline-flex", alignItems: "center", gap: tokens.spacing[1], textStyle: "body-sm", lineHeight: tokens.font.leading.snug, color: tokens.color.primary, textDecorationLine: "none", states: { hover: { textDecorationLine: "underline" } } })}`}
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
