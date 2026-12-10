import { field, kbd, label } from "@spinjs/primitives";
import { cx, rem, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
/**
 * Kbd examples — the markup a consumer writes, beside the rule that styles it.
 *
 * A bare `<kbd>>` is a keycap: it represents a key on the keyboard, not machine
 * text. The face is the platform's, so the keycap matches the surrounding
 * prose rather than imposing a monospace chip. Combinations are written as
 * separate keycaps joined by `+`, and a keycap sits inline beside text or a
 * control without leaving the line box.
 */
import type { ClassDoc } from "./example.ts";

export interface KbdExample {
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

export const KBD_CLASSES: readonly ClassDoc[] = [
  {
    name: "kbd({})",
    kind: "Base",
    description: "Keyboard input: a keycap for a key on the keyboard.",
  },
];

export const kbdFixtureNote =
  "A keycap for keyboard input — what to press, not what the computer printed. Combinations are keycaps joined by `+`.";

export const KBD_EXAMPLES: readonly KbdExample[] = [
  {
    name: "Kbd · single & modifier keys",
    html: `<div class="${ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}">
  <kbd class="${kbd({})}">⌘</kbd>
  <kbd class="${kbd({})}">⇧</kbd>
  <kbd class="${kbd({})}">⌥</kbd>
  <kbd class="${kbd({})}">⌃</kbd>
  <kbd class="${kbd({})}">Enter</kbd>
  <kbd class="${kbd({})}">Esc</kbd>
</div>`,
    source: `<div class={ui({ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: tokens.spacing[2] })}>
  <kbd class={kbd({})}>⌘</kbd>
  <kbd class={kbd({})}>⇧</kbd>
  <kbd class={kbd({})}>⌥</kbd>
  <kbd class={kbd({})}>⌃</kbd>
  <kbd class={kbd({})}>Enter</kbd>
  <kbd class={kbd({})}>Esc</kbd>
</div>`,
  },
  {
    name: "Kbd · combination",
    html: `<span><kbd class="${kbd({})}">Ctrl</kbd> + <kbd class="${kbd({})}">Enter</kbd></span>`,
    source: `<span><kbd class={kbd({})}>Ctrl</kbd> + <kbd class={kbd({})}>Enter</kbd></span>`,
  },
  {
    name: "Kbd · inline in prose",
    html: `<p class="${ui({ textStyle: "body" })}">Press <kbd class="${kbd({})}">⌘</kbd> + <kbd class="${kbd({})}">K</kbd> to jump to a service, or <kbd class="${kbd({})}">Enter</kbd> to deploy to production.</p>`,
    source: `<p class={ui({ textStyle: "body" })}>Press <kbd class={kbd({})}>⌘</kbd> + <kbd class={kbd({})}>K</kbd> to jump to a service, or <kbd class={kbd({})}>Enter</kbd> to deploy to production.</p>`,
  },
  {
    name: "Kbd · beside a control",
    html: `<label class="${cx(label({}), ui({ display: "flex", flexDirection: "row", alignItems: "center", gap: tokens.spacing[2] }))}">
  <input class="${cx(field({}), ui({ width: rem(12) }))}" type="search" placeholder="Search services" aria-label="Search services">
  <kbd class="${kbd({})}">⌘</kbd>
  <kbd class="${kbd({})}">K</kbd>
</label>`,
    source: `<label class={cx(label({}), ui({ display: "flex", flexDirection: "row", alignItems: "center", gap: tokens.spacing[2] }))}>
  <input class={cx(field({}), ui({ width: rem(12) }))} type="search" placeholder="Search services" aria-label="Search services">
  <kbd class={kbd({})}>⌘</kbd>
  <kbd class={kbd({})}>K</kbd>
</label>`,
  },
];
