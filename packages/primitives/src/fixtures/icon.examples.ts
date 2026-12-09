import { badge, button } from "@spinjs/primitives";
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
 */
import type { ClassDoc } from "./example.ts";

export interface IconExample {
  /** What this example is showing. Rendered as the row's label. */
  readonly name: string;
  /** The markup, exactly as a consumer would write it. */
  readonly html: string;
  /**
   * The authored snippet shown in the Code tab: the typed calls as a
   * consumer writes them, before compilation. `html` is the built output
   * the Preview renders; `source` is what a reader copies.
   */
  readonly source?: string;
}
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

const row = (inner: string): string =>
  `<div class="${ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}">
${inner}
        </div>`;

export const iconFixtureNote =
  "Glyph sizes from the theme's icon ladder. The step is set against the root, so it is a jump you can see rather than two pixels of prose.";

export const ICON_EXAMPLES: readonly IconExample[] = [
  {
    name: "Sizes",
    html: row(
      `          <i class="${icon("plus", { size: "sm" })}"></i>
          <i class="${icon("plus")}"></i>
          <i class="${icon("plus", { size: "lg" })}"></i>`,
    ),
    source: `<div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}>
          <i class={icon("plus", { size: "sm" })}></i>
          <i class={icon("plus")}></i>
          <i class={icon("plus", { size: "lg" })}></i>
        </div>`,
  },
  {
    name: "Sizes · at the size they read",
    html: row(
      `          <p class="${ui({ textStyle: "body" })}"><i class="${icon("plus", { size: "sm" })}"></i> Deploy</p>
          <p class="${ui({ textStyle: "body" })}"><i class="${icon("plus")}"></i> Deploy</p>
          <p class="${ui({ textStyle: "body" })}"><i class="${icon("plus", { size: "lg" })}"></i> Deploy</p>`,
    ),
    source: `<div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}>
          <p class={ui({ textStyle: "body" })}><i class={icon("plus", { size: "sm" })}></i> Deploy</p>
          <p class={ui({ textStyle: "body" })}><i class={icon("plus")}></i> Deploy</p>
          <p class={ui({ textStyle: "body" })}><i class={icon("plus", { size: "lg" })}></i> Deploy</p>
        </div>`,
  },
  {
    name: "In a button",
    html: row(
      `          <button class="${button({})}"><i class="${icon("plus", { size: "sm" })}"></i>Deploy</button>
          <button class="${button({})}"><i class="${icon("plus")}"></i>Deploy</button>
          <button class="${button({})}"><i class="${icon("plus", { size: "lg" })}"></i>Deploy</button>`,
    ),
    source: `<div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}>
          <button class={button({})}><i class={icon("plus", { size: "sm" })}></i>Deploy</button>
          <button class={button({})}><i class={icon("plus")}></i>Deploy</button>
          <button class={button({})}><i class={icon("plus", { size: "lg" })}></i>Deploy</button>
        </div>`,
  },
  {
    name: "In a button · icon-only",
    html: row(
      `          <button class="${cx(button({}), ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1 }))}"><i class="${icon("plus", { size: "sm" })}"></i></button>
          <button class="${cx(button({}), ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1 }))}"><i class="${icon("plus")}"></i></button>
          <button class="${cx(button({}), ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1 }))}"><i class="${icon("plus", { size: "lg" })}"></i></button>`,
    ),
    source: `<div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}>
          <button class={cx(button({}), ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1 }))}><i class={icon("plus", { size: "sm" })}></i></button>
          <button class={cx(button({}), ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1 }))}><i class={icon("plus")}></i></button>
          <button class={cx(button({}), ui({ width: "auto", minWidth: tokens.height.control, paddingInline: 0, aspectRatio: 1 }))}><i class={icon("plus", { size: "lg" })}></i></button>
        </div>`,
  },
  {
    name: "In a badge",
    html: row(
      `          <badge class="${badge({})}"><i class="${icon("bell", { size: "sm" })}"></i>3 alerts</badge>
          <badge class="${badge({})}"><i class="${icon("bell")}"></i>3 alerts</badge>
          <badge class="${badge({})}"><i class="${icon("bell", { size: "lg" })}"></i>3 alerts</badge>`,
    ),
    source: `<div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}>
          <badge class={badge({})}><i class={icon("bell", { size: "sm" })}></i>3 alerts</badge>
          <badge class={badge({})}><i class={icon("bell")}></i>3 alerts</badge>
          <badge class={badge({})}><i class={icon("bell", { size: "lg" })}></i>3 alerts</badge>
        </div>`,
  },
  {
    name: "In text",
    html:
      `<p class="${ui({ textStyle: "body" })}">An icon inline with a sentence keeps the sentence's own measure, so the line wraps where the prose wraps.</p>
        <p class="${ui({ textStyle: "body" })}">Press <i class="${icon("plus")}"></i> to add an instance, or <i class="${icon("close")}"></i> to remove it.</p>
        <p class="${ui({ textStyle: "body" })}">Open <i class="${icon("compass")}"></i> for regional status, or <i class="${icon("search")}"></i> to find a deploy.</p>`,
    source: `<p class={ui({ textStyle: "body" })}>An icon inline with a sentence keeps the sentence's own measure, so the line wraps where the prose wraps.</p>
        <p class={ui({ textStyle: "body" })}>Press <i class={icon("plus")}></i> to add an instance, or <i class={icon("close")}></i> to remove it.</p>
        <p class={ui({ textStyle: "body" })}>Open <i class={icon("compass")}></i> for regional status, or <i class={icon("search")}></i> to find a deploy.</p>`,
  },
];
