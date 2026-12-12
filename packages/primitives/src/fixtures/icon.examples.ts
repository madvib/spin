import { badge, button, prose } from "@spinjs/primitives";
import { cx, icon, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
/**
 * Icon examples — the markup a consumer writes, beside the rule that
 * styles it.
 *
 * An icon's size is a token a theme decides, not a number someone wrote
 * down: the `sm`/`md`/`lg` steps spend `icon.sm`, `icon.md` and `icon.lg`
 * from the theme's `icon` group — dimensions a theme states in `em`, so a
 * size step scales with the control it sits in rather than pinning the
 * glyph to one absolute length. `md` is the default restated: the button's
 * slot already spends `icon.md`, so writing it changes nothing until a
 * theme says otherwise. Every call used here compiles against the recipes
 * engine; the emit test fails the suite if an example demonstrates what
 * the package cannot do.
 *
 * Comparison rows sit on one start-aligned axis at full width: a gallery
 * stage that centers its children centers the row's box, never the glyphs
 * inside their row. Inline use goes through `<prose>`, at the default `md`
 * step, so the glyph rides the sentence's own size and leading instead of
 * getting its own line.
 */
import type { ClassDoc, FixtureExample } from "./example.ts";

export type IconExample = FixtureExample;
export const ICON_CLASSES: readonly ClassDoc[] = [
  {
    name: 'icon("name")',
    kind: "Base",
    description: "One glyph by semantic name; the brand resolves style and art",
  },
  {
    name: 'size: "sm"',
    kind: "Variant",
    description: "Small icon step; font-size from the theme's icon.sm (em-scaled)",
  },
  {
    name: 'size: "md"',
    kind: "Variant",
    description: "Default icon step font-size from the theme's icon.md",
  },
  {
    name: 'size: "lg"',
    kind: "Variant",
    description: "Large icon step; font-size from the theme's icon.lg (em-scaled)",
  },
];

const ROW_CLS = `ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "start", gap: tokens.spacing[2], width: "full", textAlign: "start" })`;

const row = (inner: string): string =>
  `<div class="${ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "start", gap: tokens.spacing[2], width: "full", textAlign: "start" })}">
${inner}
        </div>`;

const rowSource = (inner: string): string => `<div class={${ROW_CLS}}>
${inner}
        </div>`;

export const iconFixtureNote =
  "Glyph sizes from the theme's icon ladder (icon.sm / icon.md / icon.lg, scaled in em against the text they sit in). Inline, the default step rides the sentence's own size; sm and lg are for controls, not prose.";

export const ICON_EXAMPLES: readonly IconExample[] = [
  {
    name: "Sizes",
    html: row(
      `          <i class="${icon("plus", { size: "sm" })}"></i>
          <i class="${icon("plus")}"></i>
          <i class="${icon("plus", { size: "lg" })}"></i>`,
    ),
    source: rowSource(
      `          <i class={icon("plus", { size: "sm" })}></i>
          <i class={icon("plus")}></i>
          <i class={icon("plus", { size: "lg" })}></i>`,
    ),
  },
  {
    name: "Sizes · at the size they read",
    html: row(
      `          <p class="${ui({ textStyle: "body", textAlign: "start" })}"><i class="${icon("plus", { size: "sm" })}"></i> Deploy</p>
          <p class="${ui({ textStyle: "body", textAlign: "start" })}"><i class="${icon("plus")}"></i> Deploy</p>
          <p class="${ui({ textStyle: "body", textAlign: "start" })}"><i class="${icon("plus", { size: "lg" })}"></i> Deploy</p>`,
    ),
    source: rowSource(
      `          <p class={ui({ textStyle: "body", textAlign: "start" })}><i class={icon("plus", { size: "sm" })}></i> Deploy</p>
          <p class={ui({ textStyle: "body", textAlign: "start" })}><i class={icon("plus")}></i> Deploy</p>
          <p class={ui({ textStyle: "body", textAlign: "start" })}><i class={icon("plus", { size: "lg" })}></i> Deploy</p>`,
    ),
  },
  {
    name: "In a button",
    html: row(
      `          <button class="${button({})}"><i class="${icon("plus", { size: "sm" })}"></i>Deploy</button>
          <button class="${button({})}"><i class="${icon("plus")}"></i>Deploy</button>
          <button class="${button({})}"><i class="${icon("plus", { size: "lg" })}"></i>Deploy</button>`,
    ),
    source: rowSource(
      `          <button class={button({})}><i class={icon("plus", { size: "sm" })}></i>Deploy</button>
          <button class={button({})}><i class={icon("plus")}"></i>Deploy</button>
          <button class={button({})}><i class={icon("plus", { size: "lg" })}></i>Deploy</button>`,
    ),
  },
  {
    name: "In a button · icon-only",
    html: row(
      `          <button class="${cx(button({}), ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1 }))}"><i class="${icon("plus", { size: "sm" })}"></i></button>
          <button class="${cx(button({}), ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1 }))}"><i class="${icon("plus")}"></i></button>
          <button class="${cx(button({}), ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1 }))}"><i class="${icon("plus", { size: "lg" })}"></i></button>`,
    ),
    source: rowSource(
      `          <button class={cx(button({}), ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1 }))}><i class={icon("plus", { size: "sm" })}></i></button>
          <button class={cx(button({}), ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1 }))}><i class={icon("plus")}"></i></button>
          <button class={cx(button({}), ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1 }))}><i class={icon("plus", { size: "lg" })}></i></button>`,
    ),
  },
  {
    name: "In a badge",
    html: row(
      `          <badge class="${badge({})}"><i class="${icon("bell", { size: "sm" })}"></i>3 alerts</badge>
          <badge class="${badge({})}"><i class="${icon("bell")}"></i>3 alerts</badge>
          <badge class="${badge({})}"><i class="${icon("bell", { size: "lg" })}"></i>3 alerts</badge>`,
    ),
    source: rowSource(
      `          <badge class={badge({})}><i class={icon("bell", { size: "sm" })}></i>3 alerts</badge>
          <badge class={badge({})}><i class={icon("bell")}></i>3 alerts</badge>
          <badge class={badge({})}><i class={icon("bell", { size: "lg" })}></i>3 alerts</badge>`,
    ),
  },
  {
    name: "In text",
    html:
      `<prose class="${prose({})}">
          <p class="${ui({ textStyle: "body" })}">The rollout reached eu-west-1 at 09:02 UTC and held steady through the first health check. Press <i class="${icon("plus")}"></i> to add another region before the canary fleet finishes, or <i class="${icon("close")}"></i> to take us-east-2 back out while it is still waiting.</p>
          <p class="${ui({ textStyle: "body" })}">Open <i class="${icon("compass")}"></i> for the regional status page, or <i class="${icon("search")}"></i> to find a deploy by service name. Either way, the same history stays on screen, so nothing decided in one view has to be re-read in the other.</p>
        </prose>`,
    source: `<prose class={prose({})}>
          <p class={ui({ textStyle: "body" })}>The rollout reached eu-west-1 at 09:02 UTC and held steady through the first health check. Press <i class={icon("plus")}></i> to add another region before the canary fleet finishes, or <i class={icon("close")}></i> to take us-east-2 back out while it is still waiting.</p>
          <p class={ui({ textStyle: "body" })}>Open <i class={icon("compass")}></i> for the regional status page, or <i class={icon("search")}></i> to find a deploy by service name. Either way, the same history stays on screen, so nothing decided in one view has to be re-read in the other.</p>
        </prose>`,
  },
];
