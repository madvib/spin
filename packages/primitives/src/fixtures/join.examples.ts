import { button, field, join } from "@spinjs/primitives";
import { cx, icon, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
/**
 * Join examples — the markup a consumer writes, beside the rule that styles
 * it.
 *
 * Join is the class-entry spelling of the joined control: a `join`
 * container whose children each carry `join-item`. It owns geometry only —
 * the buttons, the field and the select keep the paints their own rules
 * give them. Every class used here resolves against the preset's own
 * catalog; the self-resolution test fails the suite if an example
 * demonstrates what the package cannot do.
 */
import type { ClassDoc, FixtureExample } from "./example.ts";

export type JoinExample = FixtureExample;

const row = (inner: string): string =>
  `<div class="${ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}">
${inner}
</div>`;

export const joinFixtureNote =
  "A join merges adjacent controls into one object: shared edges square off, the seam collapses to one border. Geometry only — each child keeps its own paint.";

export const JOIN_CLASSES: readonly ClassDoc[] = [
  {
    name: "join({}).root",
    kind: "Base",
    description: "Merged-controls container; inline-flex with children stretched to a shared height",
  },
  {
    name: "join().item",
    kind: "Slot",
    description: "Corner geometry only — squares the corners each child's own rule draws, never restyles paint",
  },
  {
    name: 'orientation: "vertical"',
    kind: "Variant",
    description: "Stacks items vertically; first/last rounding and the collapsed seam rotate with the axis",
  },
];

export const JOIN_EXAMPLES: readonly JoinExample[] = [
  {
    name: "Join · three buttons",
    html: row(
      `  <div class="${join().root}">
    <button class="${cx(button({}), join().item)}" type="button">Deploy</button>
    <button class="${cx(button({ tone: "secondary" }), join().item)}" type="button">Schedule</button>
    <button class="${cx(button({ tone: "secondary" }), join().item)}" type="button">Rollback</button>
  </div>`,
    ),
    source: `<div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}>
  <div class={join().root}>
    <button class={cx(button({}), join().item)} type="button">Deploy</button>
    <button class={cx(button({ tone: "secondary" }), join().item)} type="button">Schedule</button>
    <button class={cx(button({ tone: "secondary" }), join().item)} type="button">Rollback</button>
  </div>
</div>`,
  },
  {
    name: "Join · search and submit",
    html: row(
      `  <div class="${join().root}">
    <input class="${cx(field({}), join().item)}" type="search" placeholder="Search services" aria-label="Search services">
    <button class="${cx(button({}), join().item)}" type="submit">Search</button>
  </div>`,
    ),
    source: `<div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}>
  <div class={join().root}>
    <input class={cx(field({}), join().item)} type="search" placeholder="Search services" aria-label="Search services">
    <button class={cx(button({}), join().item)} type="submit">Search</button>
  </div>
</div>`,
  },
  {
    name: "Join · split action",
    html: row(
      `  <div class="${join().root}">
    <button class="${cx(button({}), join().item)}" type="button">Deploy v4.12.0</button>
    <button class="${cx(button({ tone: "secondary" }), ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1 }), join().item)}" type="button" aria-label="More deploy options"><i class="${icon("chevron-down")}"></i></button>
  </div>`,
    ),
    source: `<div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}>
  <div class={join().root}>
    <button class={cx(button({}), join().item)} type="button">Deploy v4.12.0</button>
    <button class={cx(button({ tone: "secondary" }), ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1 }), join().item)} type="button" aria-label="More deploy options"><i class={icon("chevron-down")}></i></button>
  </div>
</div>`,
  },
  {
    name: "Join · vertical",
    html: row(
      `  <div class="${join({ orientation: "vertical" }).root}">
    <button class="${cx(button({}), join({ orientation: "vertical" }).item)}" type="button">Deploy</button>
    <button class="${cx(button({ tone: "secondary" }), join({ orientation: "vertical" }).item)}" type="button">Schedule</button>
    <button class="${cx(button({ tone: "secondary" }), join({ orientation: "vertical" }).item)}" type="button">Rollback</button>
  </div>`,
    ),
    source: `<div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}>
  <div class={join({ orientation: "vertical" }).root}>
    <button class={cx(button({}), join({ orientation: "vertical" }).item)} type="button">Deploy</button>
    <button class={cx(button({ tone: "secondary" }), join({ orientation: "vertical" }).item)} type="button">Schedule</button>
    <button class={cx(button({ tone: "secondary" }), join({ orientation: "vertical" }).item)} type="button">Rollback</button>
  </div>
</div>`,
  },
  {
    name: "Join · beside a caption",
    html: `<div class="${ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}">
  <div class="${join().root}">
    <button class="${cx(button({}), join().item)}" type="button">Deploy</button>
    <button class="${cx(button({ tone: "secondary" }), join().item)}" type="button">Deploy and watch</button>
  </div>
  <span>The build log streams while the deploy runs.</span>
</div>`,
    source: `<div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}>
  <div class={join().root}>
    <button class={cx(button({}), join().item)} type="button">Deploy</button>
    <button class={cx(button({ tone: "secondary" }), join().item)} type="button">Deploy and watch</button>
  </div>
  <span>The build log streams while the deploy runs.</span>
</div>`,
  },
];
