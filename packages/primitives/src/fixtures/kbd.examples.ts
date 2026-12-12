import { field, fieldGroup, hide, kbd } from "@spinjs/primitives";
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
import type { ClassDoc, FixtureExample } from "./example.ts";

export type KbdExample = FixtureExample;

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
    html: `<div class="${cx(fieldGroup().root, ui({ width: "full", maxWidth: rem(16) }))}">
  <label class="${cx(fieldGroup().label, hide({}))}" for="kbd-search-services">Search services</label>
  <div class="${cx(fieldGroup().control, ui({ backgroundColor: tokens.color.field, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border_strong, borderRadius: tokens.radius.control, states: { focusWithin: { outlineWidth: tokens.focus.width, outlineStyle: "solid", outlineColor: tokens.color.focus_ring, outlineOffset: tokens.focus.offset } } }))}">
    <input id="kbd-search-services" class="${cx(field({ bare: "true" }), ui({ flex: 1, minWidth: 0, paddingInlineStart: tokens.spacing[3], paddingBlock: tokens.spacing[2], textStyle: "body-sm", color: tokens.color.text, cursor: "text", states: { focus: { outline: "none" } } }))}" type="search" placeholder="Search services">
    <span class="${ui({ display: "flex", flexShrink: 0, gap: tokens.spacing[1], paddingInline: tokens.spacing[2] })}" aria-hidden="true"><kbd class="${kbd({})}">⌘</kbd><kbd class="${kbd({})}">K</kbd></span>
  </div>
</div>`,
    source: `<div class={cx(fieldGroup().root, ui({ width: "full", maxWidth: rem(16) }))}>
  <label class={cx(fieldGroup().label, hide({}))} for="kbd-search-services">Search services</label>
  <div class={cx(fieldGroup().control, ui({ backgroundColor: tokens.color.field, borderWidth: tokens.border.width, borderStyle: "solid", borderColor: tokens.color.border_strong, borderRadius: tokens.radius.control, states: { focusWithin: { outlineWidth: tokens.focus.width, outlineStyle: "solid", outlineColor: tokens.color.focus_ring, outlineOffset: tokens.focus.offset } } }))}>
    <input id="kbd-search-services" class={cx(field({ bare: "true" }), ui({ flex: 1, minWidth: 0, paddingInlineStart: tokens.spacing[3], paddingBlock: tokens.spacing[2], textStyle: "body-sm", color: tokens.color.text, cursor: "text", states: { focus: { outline: "none" } } }))} type="search" placeholder="Search services">
    <span class={ui({ display: "flex", flexShrink: 0, gap: tokens.spacing[1], paddingInline: tokens.spacing[2] })} aria-hidden="true"><kbd class={kbd({})}>⌘</kbd><kbd class={kbd({})}>K</kbd></span>
  </div>
</div>`,
  },
];
