import { alert, badge, details } from "@spinjs/primitives";
import { icon, mul, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
/**
 * Details examples — the markup a consumer writes, beside the rule that
 * styles it.
 *
 * A bare `<details>>` carries the base; the `open` attribute is the state.
 * There is no class to opt in and never was one — the tag is the opt-in.
 * Every class used here resolves against the preset's own catalog; the
 * self-resolution test fails the suite if an example demonstrates what the
 * package cannot do.
 */

import type { ClassDoc, FixtureExample } from "./example.ts";

export type DetailsExample = FixtureExample;

export const detailsFixtureNote =
  "A working disclosure on the native element: root carries the surface, content animates the reveal, and a stack sharing one name is an exclusive accordion with no JavaScript.";

export const DETAILS_CLASSES: readonly ClassDoc[] = [
  {
    name: "details().root",
    kind: "Base",
    description: "Disclosure container; block-width surface with its own border and radius",
  },
  {
    name: "details().content",
    kind: "Slot",
    description: "Grid-row wrapper that animates the reveal (0fr closed, 1fr open)",
  },
  {
    name: "details().inner",
    kind: "Slot",
    description: "Clipped, padded body inside the animated row",
  },
  {
    name: "<summary>",
    kind: "Element",
    description: "Full-bleed label row with pointer cursor and chevron indicator",
  },
  {
    name: "open",
    kind: "Element",
    description: "Reveals the body through the grid-row content wrapper, animated in every engine",
  },
  {
    name: 'name="…"',
    kind: "Element",
    description: "Groups disclosures into an exclusive accordion: opening one closes the others, no JavaScript",
  },
];

export const DETAILS_EXAMPLES: readonly DetailsExample[] = [
  {
    name: "With icon and badge",
    html: `          <details open class="${details().root}">
            <summary><i class="${icon("rocket")}" aria-hidden="true"></i>Deploy #4821<badge class="${badge({ tone: "success" })}">live</badge></summary><div class="${details().content}"><div class="${details().inner}"><p class="${ui({ textStyle: "body" })}">Rolled out at 09:14 UTC by Tomas Berg. 12 of 12 health checks passed in 48 seconds.</p></div></div></details>`,
    source: `          <details open class={details().root}>
            <summary><i class={icon("rocket")} aria-hidden="true"></i>Deploy #4821<badge class={badge({ tone: "success" })}>live</badge></summary><div class={details().content}><div class={details().inner}><p class={ui({ textStyle: "body" })}>Rolled out at 09:14 UTC by Tomas Berg. 12 of 12 health checks passed in 48 seconds.</p></div></div></details>`,
  },
  {
    name: "Warning body",
    html: `          <details class="${details().root}">
            <summary><i class="${icon("warning")}" aria-hidden="true"></i>Why did deploy #4820 fail?<badge class="${badge({ tone: "danger" })}">4 failed</badge></summary><div class="${details().content}"><div class="${details().inner}"><div role="alert" class="${alert({ tone: "danger" }).root}"><div class="${alert({}).body}"><p class="${alert({}).description}">The canary returned 503 on 4% of requests in us-east-2. The rollout stopped after 90 seconds.</p></div></div></div></div></details>`,
    source: `          <details class={details().root}>
            <summary><i class={icon("warning")} aria-hidden="true"></i>Why did deploy #4820 fail?<badge class={badge({ tone: "danger" })}>4 failed</badge></summary><div class={details().content}><div class={details().inner}><div role="alert" class={alert({ tone: "danger" }).root}><div class={alert({}).body}><p class={alert({}).description}>The canary returned 503 on 4% of requests in us-east-2. The rollout stopped after 90 seconds.</p></div></div></div></div></details>`,
  },
  {
    name: "Release train",
    html: `        <div class="${ui({ display: "flex", width: "full", flexDirection: "column", alignItems: "stretch", gap: tokens.spacing[2] })}">
          <details name="rollout" class="${details().root}">
            <summary><i class="${icon("check")}" aria-hidden="true"></i>Succeeded · v4.12.0<badge class="${badge({ tone: "success" })}">4m 12s</badge></summary><div class="${details().content}"><div class="${details().inner}"><p class="${ui({ textStyle: "body" })}">Tax calculator moved to its own service. 12 of 12 checks passed.</p></div></div></details>
          <details name="rollout" class="${details().root}">
            <summary><i class="${icon("close")}" aria-hidden="true"></i>Failed · v4.11.9<badge class="${badge({ tone: "danger" })}">rolled back</badge></summary><div class="${details().content}"><div class="${details().inner}"><p class="${ui({ textStyle: "body" })}">4 health checks failed in us-east-2. Traffic returned in 90 seconds.</p></div></div></details>
          <details name="rollout" class="${details().root}">
            <summary><i class="${icon("loader-circle")}" aria-hidden="true"></i>Running · v4.12.1<badge class="${badge({ tone: "warning" })}">40%</badge></summary><div class="${details().content}"><div class="${details().inner}"><ul class="${ui({ textStyle: "body", marginBlockStart: 0, marginBlockEnd: tokens.spacing[4], listStyleType: "disc", paddingInlineStart: mul(tokens.spacing[4], 1.5) })}">
              <li>Shift 10% of traffic to eu-west-1</li>
              <li>Hold for 5 minutes</li>
              <li>Promote to 100% or roll back</li>
            </ul></div></div></details>
        </div>`,
    source: `        <div class={ui({ display: "flex", width: "full", flexDirection: "column", alignItems: "stretch", gap: tokens.spacing[2] })}>
          <details name="rollout" class={details().root}>
            <summary><i class={icon("check")} aria-hidden="true"></i>Succeeded · v4.12.0<badge class={badge({ tone: "success" })}>4m 12s</badge></summary><div class={details().content}><div class={details().inner}><p class={ui({ textStyle: "body" })}>Tax calculator moved to its own service. 12 of 12 checks passed.</p></div></div></details>
          <details name="rollout" class={details().root}>
            <summary><i class={icon("close")} aria-hidden="true"></i>Failed · v4.11.9<badge class={badge({ tone: "danger" })}>rolled back</badge></summary><div class={details().content}><div class={details().inner}><p class={ui({ textStyle: "body" })}>4 health checks failed in us-east-2. Traffic returned in 90 seconds.</p></div></div></details>
          <details name="rollout" class={details().root}>
            <summary><i class={icon("loader-circle")} aria-hidden="true"></i>Running · v4.12.1<badge class={badge({ tone: "warning" })}>40%</badge></summary><div class={details().content}><div class={details().inner}><ul class={ui({ textStyle: "body", marginBlockStart: 0, marginBlockEnd: tokens.spacing[4], listStyleType: "disc", paddingInlineStart: mul(tokens.spacing[4], 1.5) })}>
              <li>Shift 10% of traffic to eu-west-1</li>
              <li>Hold for 5 minutes</li>
              <li>Promote to 100% or roll back</li>
            </ul></div></div></details>
        </div>`,
  },
  {
    name: "Code body",
    html: `          <details class="${details().root}">
            <summary><i class="${icon("code")}" aria-hidden="true"></i>Roll back from the CLI</summary><div class="${details().content}"><div class="${details().inner}"><pre><code class="${ui({ textStyle: "code" })}">spin release rollback --to v4.11.2 --region eu-west-1</code></pre></div></div></details>`,
    source: `          <details class={details().root}>
            <summary><i class={icon("code")} aria-hidden="true"></i>Roll back from the CLI</summary><div class={details().content}><div class={details().inner}><pre><code class={ui({ textStyle: "code" })}>spin release rollback --to v4.11.2 --region eu-west-1</code></pre></div></div></details>`,
  },
  {
    name: "Deploy log",
    html: `          <details open class="${details().root}">
            <summary><i class="${icon("list")}" aria-hidden="true"></i>Deploy #4821 · full log<badge class="${badge({})}">2 checks</badge></summary><div class="${details().content}"><div class="${details().inner}"><details class="${details().root}">
              <summary><i class="${icon("check")}" aria-hidden="true"></i>Health checks · 12 of 12 passed</summary><div class="${details().content}"><div class="${details().inner}"><p class="${ui({ textStyle: "body" })}">Slowest check: db-migrate at 11s. All others under 4s.</p></div></div></details>
            <details class="${details().root}">
              <summary><i class="${icon("activity")}" aria-hidden="true"></i>Canary · 0 errors in 5 minutes</summary><div class="${details().content}"><div class="${details().inner}"><p class="${ui({ textStyle: "body" })}">503 rate stayed at 0 across us-east-2 and eu-west-1.</p></div></div></details></div></div></details>`,
    source: `          <details open class={details().root}>
            <summary><i class={icon("list")} aria-hidden="true"></i>Deploy #4821 · full log<badge class={badge({})}>2 checks</badge></summary><div class={details().content}><div class={details().inner}><details class={details().root}>
              <summary><i class={icon("check")} aria-hidden="true"></i>Health checks · 12 of 12 passed</summary><div class={details().content}><div class={details().inner}><p class={ui({ textStyle: "body" })}>Slowest check: db-migrate at 11s. All others under 4s.</p></div></div></details>
            <details class={details().root}>
              <summary><i class={icon("activity")} aria-hidden="true"></i>Canary · 0 errors in 5 minutes</summary><div class={details().content}><div class={details().inner}><p class={ui({ textStyle: "body" })}>503 rate stayed at 0 across us-east-2 and eu-west-1.</p></div></div></details></div></div></details>`,
  },
];
