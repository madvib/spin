import { alert } from "@spinjs/primitives";
import { icon, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
/**
 * Alert examples — the markup a consumer writes, beside the rule that
 * styles it.
 *
 * `alert({ tone }).root` carries the surface; title, description, icon
 * and action are slots on the same call.
 * Every variant used here resolves against the preset's own catalog; the
 * self-resolution test fails the suite if an example demonstrates what the
 * package cannot do.
 */

import type { ClassDoc, FixtureExample } from "./example.ts";
import { sample } from "./sample-copy.ts";

export type AlertExample = FixtureExample;

export const ALERT_CLASSES: readonly ClassDoc[] = [
  {
    name: "alert({}).root",
    kind: "Base",
    description: "Surface with a strong edge in its tone",
  },
  {
    name: "alert({}).title",
    kind: "Slot",
    description: "The one line that says what happened",
  },
  {
    name: "alert({}).description",
    kind: "Slot",
    description: "The supporting sentence, in body text",
  },
  {
    name: "alert({}).icon",
    kind: "Slot",
    description: "A leading glyph, sized by the slot",
  },
  {
    name: "alert({}).action",
    kind: "Slot",
    description: "A trailing control, pinned to the end",
  },
  {
    name: 'role="status"',
    kind: "Element",
    description: "Advisory edge for notices that need no action",
  },
  {
    name: 'role="alert"',
    kind: "Element",
    description: "Heavier edge for failures that demand attention",
  },
  {
    name: 'tone: "…"',
    kind: "Variant",
    description: "Tone marks the edge; the surface stays the surface",
  },
  {
    name: 'style: "muted"',
    kind: "Variant",
    description: "Quieter tone that tints the surface instead",
  },
];

const row = (inner: string): string =>
  `<div class="${ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}">
${inner}
        </div>`;

export const alertFixtureNote =
  "A surface with a strong edge in its tone — the tone marks the alert, the surface stays the surface. `role=alert` takes a heavier edge than `role=status`.";

const line = (tone: string, role: string, text: string, source: boolean): string =>
  source
    ? `<div role="${role}" class={alert({ tone: "${tone}" }).root}><div class={alert({}).body}><p class={alert({}).description}>${text}</p></div></div>`
    : `<div role="${role}" class="${alert({ tone }).root}"><div class="${alert({}).body}"><p class="${alert({}).description}">${text}</p></div></div>`;

const mutedLine = (tone: string, role: string, text: string, source: boolean): string =>
  source
    ? `<div role="${role}" class={alert({ tone: "${tone}", style: "muted" }).root}><div class={alert({}).body}><p class={alert({}).description}>${text}</p></div></div>`
    : `<div role="${role}" class="${alert({ tone, style: "muted" }).root}"><div class="${alert({}).body}"><p class="${alert({}).description}">${text}</p></div></div>`;

const TONES: readonly (readonly [string, string, string])[] = [
  ["accent", "status", "Canary is at 10% of traffic"],
  ["success", "status", "Deploy #4821 finished in 4m 12s"],
  ["warning", "status", "p95 latency is 812 ms in eu-west-1"],
  ["danger", "alert", "Deploy #4820 failed 4 health checks"],
  ["primary", "status", "Maintenance window at 02:00 UTC"],
  ["secondary", "status", "v4.11.2 is ready to roll back to"],
  ["neutral", "status", "3 regions are running v4.12.0"],
];

export const ALERT_EXAMPLES: readonly AlertExample[] = [
  {
    name: "Tones",
    html: row(TONES.map(([tone, role, text]) => line(tone, role, text, false)).join("\n          ")),
    source: `<div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}>
          ${TONES.map(([tone, role, text]) => line(tone, role, text, true)).join("\n          ")}
        </div>`,
  },
  {
    name: "Muted tones",
    html: row(
      TONES.map(([tone, role, text]) => mutedLine(tone, role, text, false)).join("\n          "),
    ),
    source: `<div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}>
          ${TONES.map(([tone, role, text]) => mutedLine(tone, role, text, true)).join("\n          ")}
        </div>`,
  },
  {
    name: "Roles",
    html: row(
      `          <alert role="status" class="${alert({})}">The rollout is at 10% of traffic</alert>
          <alert role="alert" class="${alert({})}">checkout-api is returning 503</alert>`,
    ),
    source: `<div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}>
          <alert role="status" class={alert({})}>The rollout is at 10% of traffic</alert>
          <alert role="alert" class={alert({})}>checkout-api is returning 503</alert>
        </div>`,
  },
  {
    name: "Title and description",
    html: row(
      `          <div role="status" class="${alert({ tone: "accent" }).root}">
            <span class="${alert({}).icon}"><i class="${icon("info")}"></i></span>
            <div class="${alert({}).body}">
              <strong class="${alert({}).title}">${sample.note.title}</strong>
              <p class="${alert({}).description}">${sample.note.body}</p>
            </div>
          </div>`,
    ),
    source: `<div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}>
          <div role="status" class={alert({ tone: "accent" }).root}>
            <span class={alert({}).icon}><i class={icon("info")}></i></span>
            <div class={alert({}).body}>
              <strong class={alert({}).title}>Deploy #4821 is running</strong>
              <p class={alert({}).description}>Ten per cent of traffic is on v4.12.0 in eu-west-1. Health checks pass; the share grows in five minutes.</p>
            </div>
          </div>
        </div>`,
  },
];
