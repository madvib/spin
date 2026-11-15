---
name: spin
description: |
  Build and verify UI in a Spin project using semantic HTML primitives,
  layout utilities, @spinjs/components statechart machines, the spin
  linter rules, and spin mcp.
---

# Building UI with Spin

Spin projects own a Brand: the token documents in `spin/<brand>/` that make
every element on the page. The user shapes them in Studio, or you shape them
through the `spin mcp` brand tools. Either way, markup spends the Brand —
markup never repaints it.

## How Spin divides UI work

Brand tokens live in `spin/<brand>/tokens.json` — every override the brand
states, over the design language its `$extends` names. (A monorepo may point
`themesDir` elsewhere, e.g. `packages/ui/spin/`; the shape inside is the
same.) `spin/config.json` holds project facts (`brand`, `componentsDir`,
`primitivesDir`, `include`, `exclude`, `strictness`, `icons`), and
`spin/shortcuts.json` holds real project compositions (empty shortcuts are
forbidden). Never hardcode raw hex/pixel literals or inline `style="..."`
attributes: a value the theme cannot name belongs in `tokens.json`, not in
markup or CSS.

For incremental adoption in an existing codebase with legacy UI (e.g. Mantine
or Tailwind), configure `include` / `exclude` globs in `spin/config.json`
so Spin governs only migrated paths — never suppress foreign classes with empty
shortcuts.

## Primitives & semantic role molecules first

Write native HTML and Spin custom elements instead of Tailwind `<div>` soup,
and they arrive styled from the theme: `<button>`, `<input>`, `<select>`,
`<label>`, `<dialog>`, `<table>`, `<h1>`–`<h6>`, `<p>`, `<hr>`, and
the `<card>`, `<card-header>`, `<card-title>`, `<card-description>`,
`<card-action>`, `<card-content>`, `<card-footer>`, `<field>`,
`<badge>`, `<alert>`, `<panel>`, `<stat>` family.

Never paint over an element's owned skin or typography with utility classes.
`<button class="bg-primary">` fails `spin/prefer-theme-value`: write
`<button class="primary">` — the closed variant the primitive declares. Use
`.s-xs` / `.s-sm` / `.s-lg` for size variants, `.subtle` for a quiet
bordered control, and `.ghost` / `.card-ghost` / `.bare` only when
deliberately clearing chrome.

## Utilities & role molecules for layout and surfaces

Spend semantic role molecules (`rounded-control`, `rounded-surface`,
`rounded-badge`, `shadow-control`, `shadow-surface`, `border-control`),
arrangement utilities (`flex`, `grid`, `items-center`, `justify-between`,
`gap-*`, `p-*`, `w-*`, `max-w-*`), paired surfaces (`bg-primary
text-on-primary`, `bg-surface-raised`), and named text voices
(`type-display`, `type-lead`, `type-body`, `type-label`, `type-caption`,
`type-overline`, `type-code`, `type-stat`, `type-brand`). One `type-*`
class spends the whole tuple — face, size, weight, tracking, leading — at once.
The exact catalog is [references/primitives.md](references/primitives.md).

## `.spin` components & sanctioned `<style>`

Never hand-roll combobox, select, dialog, menu, tabs, popover, or date-picker
state and ARIA. List what ships and copy an example into `spin/components/`:

```bash
npx spin component list
npx spin component copy <name> <example>
```

Copying writes `spin/components/<name>/<example>.spin`. Register once via
`import "spin/components"`, then use the custom element directly — typed props
down, `CustomEvent`s up.

Author state styling in a `.spin` component's `<style>` block using
`[data-*]` / `[aria-*]` attribute selectors rather than dynamic
`class={[...]}` signal arrays:
- **Lane 1 (`@apply` required):** paint, typography, spacing, corners
  (`rounded-control`), and elevation (`shadow-control`).
- **Lane 2 (structural CSS):** `display`, `grid-template-*`, `appearance`,
  `transform`, `outline`, `animation`/`@keyframes`, reading verified
  `var(--*)` theme custom properties (no raw literals, no `!important`).

See [references/components.md](references/components.md) for syntax and
framework usage.

## Closed-loop verification

Run your linter (`npx oxlint .` or ESLint) — or the `spin mcp`
`findings` / `component` / `utility` tools — and fix every finding (including
`spin/sanctioned-css` in `.spin` `<style>` and `spin/primitives/*.css`)
before finishing.
