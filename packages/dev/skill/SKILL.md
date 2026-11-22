---
name: spin
description: |
  Build and verify UI in a Spin project using semantic HTML primitives,
  layout utilities, @spinjs/components statechart machines, build/check
  verification, advisory spin linter rules, and spin mcp.

# Building UI with Spin

Spin projects own a Brand: the token documents made by a design system and
selected by a root `spin.ts` integration. Use Spin's built-in design system
(`spin` from `@spinjs/dev/design-system`) or call `createDesignSystem(manifest)`
for a custom one. The user shapes the brand in Studio, or you shape it through
the `spin mcp` brand tools. Either way, markup spends the Brand — markup never
repaints it.

## How Spin divides UI work

Brand tokens live in `spin/<brand>/tokens.json` — every override the brand
states, over the design language its `$extends` names. An app or monorepo
package declares its design system once in a root `spin.ts` module
(auto-discovered by Vite, oxlint, ESLint, `spin lsp`, Studio, and `spin mcp`),
or uses an embedded `spin/` directory directly. Bundler config only wires the
plugin (`plugins: [spin.vite()]`); it does not hold the brand or app scope.
Another design system can be layered with
`createDesignSystem(manifest, { extends: base, prefix: "acme" })`. Studio edits
only the current project's own files; upstream design-system packages are
read-only from consumers. `spin/styles.css` is the stylesheet
entry: an import manifest (`@import "@spinjs/dev/primitives.css"` or
individual/class-mode imports plus local `./primitives/*.css` sheets), never
authored rules — extra CSS there fails the build and belongs in a primitive.
`spin/shortcuts.json` holds real
project compositions (empty shortcuts are forbidden). Never hardcode raw
hex/pixel literals, raw `.css` imports outside `spin/styles.css`, or inline
`style="..."` attributes: a value the theme cannot name belongs in
`tokens.json`, not in markup or CSS. A project primitive must not claim a
shipped selector (`body`, prose tags): document paint outside every vocabulary
lives in an ungoverned file, excluded via `include` below.

For incremental adoption in an existing codebase with legacy UI (e.g. Mantine
or Tailwind), set `include` in `spin.ts` with `!` negation globs, e.g.
`["src/**", "!src/legacy/**"]` or `["!src/legacy/**"]`. A `spin.ts` that only
narrows scope keeps everything else embedded — `{ themes, brand, include }`
over the on-disk brands, no design-system authoring needed. Omitted `include`
governs all app files; design-system files are always governed. Never suppress
foreign classes with empty shortcuts.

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

## `.spin` components & `spin/primitives/*.css`

Never hand-roll combobox, select, dialog, menu, tabs, popover, or date-picker
state and ARIA. List what ships and copy an example into `spin/components/`:

```bash
npx spin component list
npx spin component copy <name> <example>
```

Copying writes `spin/components/<name>/<example>.spin`. Style parts and slots
inline using typed noun-first bags (`{...s.Trigger({ base: "...", open: "..." })}`),
with no `<style>` block inside `.spin`. Register once via `import "spin/components"`,
then use the custom element directly — typed props down, `CustomEvent`s up.

Author custom CSS primitives in `spin/primitives/*.css` (copied via `spin primitive copy <name>`
or imported from `spin/styles.css`) using standard CSS, CSS nesting, `@apply`,
and verified `var(--*)` theme custom properties:
- Composite typography (`--font-style-*`) must be spent via `@apply type-*`.
- Raw hex/named colors, fixed length literals, `!important`, `@import`, and
  cross-sheet selector collisions fail the build at the exact line.
See [references/components.md](references/components.md) for syntax and
framework usage.

## Closed-loop verification

Lead with the build and check: run the project's build (`vite build` with
`spin.vite()`) and its check command when one is configured, and require both
to pass before finishing. The build gate is the authority on closed
vocabulary — a class the theme cannot produce fails a production build with
no lint config involved.

Lints are advisory quality gates and editor-speed mirrors, not the safety
gate. Run your linter (`npx oxlint .` or ESLint), or the `spin mcp`
`findings list` tool, and fix every finding with `findings fix` (including
`spin/themed-css` in `spin/primitives/*.css`) before finishing. Generated
lint config sets the mirror rules to `error` so editors see the build's
finding sooner; removing them from lint config does not weaken the build.
